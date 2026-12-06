// Rovo agent actions. READ-ONLY (actionVerb GET) by design: an agent can look, explain and
// name approvers, but granting an exception is a human click in the UI.
import * as svc from '../services/hold.js';
import { readArgs } from './args.js';

const ids = readArgs;
const need = (issueKey) => (issueKey ? null : 'Tell me a valid issue key, for example NWF-12.');

async function guard(fn) {
  try { return await fn(); } catch (e) { console.error('agent action error', e?.message); return { error: 'I could not read that issue. Check the key and that you can see it.' }; }
}

export async function getHoldStatus(payload, context) {
  const { issueKey } = ids(payload, context);
  return guard(async () => need(issueKey) ? { error: need(issueKey) } : (({ state, freeze, issue, clearances }) => ({ state, issue, freeze: freeze && { name: freeze.name, endsAt: freeze.endsAt, heldStatuses: freeze.heldStatusNames }, clearances: clearances.map((c) => ({ id: c.id, status: c.status, expiresAt: c.expiresAt })) }))(await svc.holdStatus({ issueKey })));
}

export async function buildCaseFile(payload, context) {
  const { issueKey, cloudId } = ids(payload, context);
  return guard(async () => need(issueKey) ? { error: need(issueKey) } : (({ caseFile }) => ({ caseFile: caseFile.plainText, dataNotes: caseFile.dataNotes }))(await svc.caseFile({ issueKey, cloudId })));
}

export async function findApprovers(payload, context) {
  const { issueKey, cloudId } = ids(payload, context);
  return guard(async () => need(issueKey) ? { error: need(issueKey) } : (({ approvals }) => ({ source: approvals.source, approverCount: approvals.approvers.length, ownerTeams: approvals.ownerTeams, notes: approvals.notes }))(await svc.caseFile({ issueKey, cloudId })));
}

export async function listClearances(payload, context) {
  const { issueKey } = ids(payload, context);
  return guard(async () => need(issueKey) ? { error: need(issueKey) } : (await svc.holdStatus({ issueKey })).clearances.map((c) => ({ id: c.id, status: c.status, expiresAt: c.expiresAt, reason: c.reason })));
}
