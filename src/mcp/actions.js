// Tools exposed through the rovo:mcp module. Same rule as the agent: look and request, never grant.
import * as svc from '../services/hold.js';
import { readArgs } from '../agent/args.js';
export { getHoldStatus, listClearances } from '../agent/actions.js';

export async function requestExceptionTool(payload, context) {
  try {
    const { accountId, issueKey } = readArgs(payload, context);
    if (!issueKey) return { ok: false, error: 'Tell me a valid issue key, for example NWF-12.' };
    if (!accountId) return { ok: false, error: 'No signed-in user on this call, so nothing was requested.' };
    const r = await svc.requestException({ issueKey, requestedBy: accountId, reason: payload.reason, risk: payload.risk, rollback: payload.rollback, ttlHours: payload.ttlHours });
    return r.ok ? { ok: true, requestId: r.request.id, next: 'A listed approver must open the issue and clear it in the Hold Line panel.' } : { ok: false, error: r.errors.join(' ') };
  } catch (e) {
    console.error('mcp request error', e?.message);
    return { ok: false, error: 'Could not create the request. Nothing was changed.' };
  }
}
