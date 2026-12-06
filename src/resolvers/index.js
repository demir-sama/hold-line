// UI Kit resolver: the only backend the frontends talk to. Every call returns
// { ok, ... } and never throws, so the UI can always render a friendly state.
import Resolver from '@forge/resolver';
import * as svc from '../services/hold.js';
import * as jira from '../infra/jira.js';
import * as store from '../infra/store.js';
import { BRAND, variant } from '../infra/variant.js';

const resolver = new Resolver();
const safe = (fn) => async (req) => {
  try {
    return await fn(req);
  } catch (e) {
    console.error('resolver error', e?.message);
    return { ok: false, errors: [friendly(e)] };
  }
};
const friendly = (e) =>
  e?.status === 403 ? 'You do not have permission for that in Jira.' : 'Something went wrong. Nothing was changed. Try again, or open the audit log.';

const ctx = (req) => ({ accountId: req.context.accountId, cloudId: req.context.cloudId });

resolver.define('about', safe(async () => ({ ok: true, brand: BRAND, variant: variant() })));

resolver.define('issueState', safe(async (req) => {
  const issueKey = req.payload?.issueKey || req.context.extension?.issue?.key;
  return { ok: true, ...(await svc.holdStatus({ issueKey })), me: ctx(req).accountId };
}));

resolver.define('requestException', safe(async (req) => {
  const { issueKey, reason, risk, rollback, ttlHours } = req.payload || {};
  return svc.requestException({ issueKey, reason, risk, rollback, ttlHours, requestedBy: ctx(req).accountId });
}));

resolver.define('caseFile', safe(async (req) => ({ ok: true, ...(await svc.caseFile({ issueKey: req.payload?.issueKey, requestId: req.payload?.requestId, cloudId: ctx(req).cloudId })) })));

resolver.define('decide', safe(async (req) => {
  const { requestId, approve, ttlHours, note } = req.payload || {};
  return svc.decide({ requestId, approve: !!approve, ttlHours, note, deciderId: ctx(req).accountId, cloudId: ctx(req).cloudId });
}));

resolver.define('setup', safe(async () => {
  const [freezes, projects, demo] = await Promise.all([store.getFreezes(), jira.listProjects(), store.getDemoMeta()]);
  return { ok: true, freezes, projects, demo };
}));

resolver.define('declareFreeze', safe(async (req) => {
  const p = req.payload || {};
  if (!p.name || !p.startsAt || !p.endsAt || !(p.projectKeys || []).length || !(p.heldStatusIds || []).length) {
    return { ok: false, errors: ['Name, start, end, at least one project and at least one held status are required.'] };
  }
  const freeze = { id: p.id || `frz-${Date.now()}`, name: String(p.name).slice(0, 80), startsAt: p.startsAt, endsAt: p.endsAt, projectKeys: p.projectKeys, heldStatusIds: p.heldStatusIds, heldStatusNames: p.heldStatusNames || [], policyUrl: p.policyUrl || '', policySummary: String(p.policySummary || '').slice(0, 1000), approverAccountIds: p.approverAccountIds || [], createdBy: ctx(req).accountId, createdAt: new Date().toISOString() };
  return { ok: true, freeze: await svc.declareFreeze({ freeze, actor: ctx(req).accountId }) };
}));

resolver.define('projectStatuses', safe(async (req) => ({ ok: true, statuses: await jira.getProjectStatuses(req.payload?.projectKey) })));
resolver.define('seedDemo', safe(async (req) => svc.seedDemo({ projectKey: req.payload?.projectKey, adminAccountId: ctx(req).accountId })));
resolver.define('resetDemo', safe(async () => svc.resetDemo()));
resolver.define('audit', safe(async () => ({ ok: true, entries: (await svc.listAudit(100)).map((e) => ({ ...e, text: svc.describeEntry(e) })) })));

export const handler = resolver.getDefinitions();
