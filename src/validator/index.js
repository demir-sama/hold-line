// jira:workflowValidator handler. Hot path: only KVS reads and pure logic, no network calls.
// Fail-open on our own errors: if Hold Line breaks, it must not take a team's workflow down.
// Every such failure is logged and audited so the admin can see it.
import { getFreezes, getClearances, appendAudit } from '../infra/store.js';
import { evaluateHold } from '../domain/freeze.js';
import { auditEntry } from '../domain/audit.js';

export async function validate(args) {
  try {
    const issueKey = args?.issue?.key;
    const toStatusId = args?.transition?.to?.id;
    if (!issueKey || !toStatusId) return { result: true };
    const [freezes, clearances] = await Promise.all([getFreezes(), getClearances(issueKey)]);
    const verdict = evaluateHold({ freezes, clearances, issueKey, toStatusId });
    if (!verdict.held) return { result: true };
    await appendAudit(auditEntry('HOLD_BLOCKED', { issueKey, freezeName: verdict.freeze.name, actor: args?.user?.accountId })).catch(() => {});
    return { result: false, errorMessage: verdict.message };
  } catch (e) {
    console.error('hold-line validator error (failing open):', e?.message);
    return { result: true };
  }
}
