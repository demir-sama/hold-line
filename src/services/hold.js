// Application service: the single place where domain rules meet storage, Jira and the graph.
// Resolvers (UI), Rovo actions and MCP tools all call these. Nothing here grants an exception
// on behalf of an agent: decide() needs a human accountId that the UI resolver supplies.
import * as store from '../infra/store.js';
import * as jira from '../infra/jira.js';
import * as twg from '../infra/twg.js';
import { evaluateHold, projectKeyOf, formatUtc } from '../domain/freeze.js';
import * as clr from '../domain/clearance.js';
import { resolveApprovers } from '../domain/approvers.js';
import { buildCaseFile } from '../domain/case-file.js';
import { auditEntry, auditCommentAdf, describeEntry } from '../domain/audit.js';
import { seedPlan, DEMO_COMPANY } from '../domain/seed.js';

export async function holdStatus({ issueKey, now = new Date() }) {
  const [freezes, clearances] = await Promise.all([store.getFreezes(), store.getClearances(issueKey)]);
  const issue = await jira.getIssue(issueKey);
  const projectKey = projectKeyOf(issueKey);
  const covering = freezes.filter((f) => f.projectKeys?.includes(projectKey));
  // Use the issue's own current status as a proxy to show state; the validator decides on real transitions.
  const activeFreeze = covering.find((f) => Date.parse(f.startsAt) <= +now && +now < Date.parse(f.endsAt));
  const mine = clearances.map((c) => ({ ...c, status: clr.effectiveStatus(c, now) }));
  const live = mine.find((c) => c.status === clr.STATUS.CLEARED);
  const open = mine.find((c) => c.status === clr.STATUS.REQUESTED);
  let state = 'NO_FREEZE';
  if (activeFreeze) state = live ? 'CLEARED' : open ? 'REQUESTED' : 'HELD';
  return { state, issue: { key: issue.key, summary: issue.summary, statusName: issue.statusName }, freeze: activeFreeze || null, clearances: mine };
}

export async function requestException({ issueKey, requestedBy, reason, risk, rollback, ttlHours, now = new Date(), requestedByLabel }) {
  const status = await holdStatus({ issueKey, now });
  if (!status.freeze) return { ok: false, errors: ['No active freeze covers this issue, so no exception is needed.'] };
  const open = status.clearances.find((c) => c.status === clr.STATUS.REQUESTED && c.requestedBy === requestedBy);
  if (open) return { ok: false, errors: [`You already have an open request (${open.id}) for this issue.`] };
  const id = clr.newClearanceId(await store.nextSeq());
  const r = clr.createRequest({ id, issueKey, freezeId: status.freeze.id, requestedBy, requestedByLabel, reason, risk, rollback, ttlHours, now });
  if (!r.ok) return r;
  await store.saveClearance(r.value);
  await store.appendAudit(auditEntry('EXCEPTION_REQUESTED', { id, issueKey, actor: requestedBy }, now));
  return { ok: true, request: r.value };
}

export async function caseFile({ issueKey, cloudId, requestId, now = new Date() }) {
  const status = await holdStatus({ issueKey, now });
  const issue = await jira.getIssue(issueKey);
  const request = requestId
    ? status.clearances.find((c) => c.id === requestId)
    : status.clearances.find((c) => c.status === clr.STATUS.REQUESTED) || status.clearances.at(-1);
  let twgCtx;
  try {
    twgCtx = await twg.graphContext({ cloudId, issue, freeze: status.freeze });
  } catch (e) {
    twgCtx = { available: false, error: e.message };
  }
  const project = await jira.getProject(issue.projectKey).catch(() => null);
  const approvals = resolveApprovers({
    teams: twgCtx.teams || [],
    freezeApproverIds: status.freeze?.approverAccountIds || [],
    projectLeadId: project?.leadId,
    requesterId: request?.requestedBy,
    allowSelf: status.freeze?.demo === true,
  });
  return { caseFile: buildCaseFile({ issue, freeze: status.freeze, request, twg: twgCtx, approvals }), approvals, request: request || null, state: status.state };
}

/** Human decision. deciderId comes from the UI resolver's authenticated context. */
export async function decide({ requestId, deciderId, cloudId, approve, ttlHours, note, now = new Date() }) {
  const request = await store.findClearance(requestId);
  if (!request) return { ok: false, errors: ['Request not found.'] };
  const { approvals } = await caseFile({ issueKey: request.issueKey, cloudId, requestId, now });
  const { freeze } = await holdStatus({ issueKey: request.issueKey, now });
  const gate = clr.canDecide({ request, deciderId, approverIds: approvals.approvers, allowSelf: freeze?.demo === true });
  if (!gate.ok) return { ok: false, errors: [gate.why] };

  if (approve) {
    const cleared = clr.grant(request, { deciderId, ttlHours, now });
    await store.saveClearance(cleared);
    await store.appendAudit(auditEntry('EXCEPTION_CLEARED', { id: cleared.id, issueKey: cleared.issueKey, expiresAt: cleared.expiresAt, actor: deciderId }, now));
    await comment(cleared.issueKey, `Hold Line ${cleared.id}: cleared until ${formatUtc(cleared.expiresAt)}. Reason: ${cleared.reason}`);
    return { ok: true, clearance: cleared };
  }
  const r = clr.refuse(request, { deciderId, note, now });
  if (!r.ok) return r;
  await store.saveClearance(r.value);
  await store.appendAudit(auditEntry('EXCEPTION_REFUSED', { id: r.value.id, issueKey: r.value.issueKey, actor: deciderId }, now));
  await comment(r.value.issueKey, `Hold Line ${r.value.id}: refused. ${r.value.refusalNote}`);
  return { ok: true, clearance: r.value };
}

export async function declareFreeze({ freeze, actor }) {
  await store.upsertFreeze(freeze);
  await store.appendAudit(auditEntry('FREEZE_DECLARED', { freezeName: freeze.name, startsAt: freeze.startsAt, endsAt: freeze.endsAt, actor }));
  return freeze;
}

export async function seedDemo({ projectKey, adminAccountId, now = new Date() }) {
  const project = await jira.getProject(projectKey);
  const statuses = await jira.getProjectStatuses(projectKey);
  const done = statuses.filter((s) => /^(done|released|closed)$/i.test(s.name));
  if (!done.length) return { ok: false, errors: [`Project ${projectKey} has no Done-like status to hold. Pick a project with a Done status.`] };
  const plan = seedPlan({ now, projectKey, heldStatusIds: done.map((s) => s.id), heldStatusNames: done.map((s) => s.name), adminAccountId });
  const version = await jira.ensureVersion({ projectId: project.id, name: plan.versionName });
  const created = [];
  for (const i of plan.issues) {
    created.push(await jira.createIssue({ projectKey, summary: `[Demo] ${i.summary}`, issueTypeName: 'Task', fixVersionName: version.name }));
  }
  await declareFreeze({ freeze: plan.freeze, actor: adminAccountId });
  const target = created[plan.request.issueIndex];
  const id = clr.newClearanceId(await store.nextSeq());
  const made = clr.createRequest({ id, issueKey: target.key, freezeId: plan.freeze.id, ...plan.request, now });
  if (made.ok) await store.saveClearance(made.value);
  await store.setDemoMeta({ projectKey, issueKeys: created.map((c) => c.key), seededAt: new Date(now).toISOString(), company: DEMO_COMPANY });
  return { ok: true, projectKey, issueKeys: created.map((c) => c.key), requestId: id };
}

export async function resetDemo() {
  const meta = await store.getDemoMeta();
  await store.resetAll();
  return { ok: true, note: meta ? `Cleared Hold Line data. Demo issues ${meta.issueKeys.join(', ')} remain in Jira and can be deleted by hand.` : 'Cleared Hold Line data.' };
}

async function comment(issueKey, text) {
  try { await jira.addComment(issueKey, auditCommentAdf(text)); } catch (e) { console.error('audit comment failed', e.message); } // never fail the user action
}

export { describeEntry };
export const listAudit = store.listAudit;
export const evaluate = evaluateHold;
