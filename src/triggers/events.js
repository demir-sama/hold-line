import * as store from '../infra/store.js';
import * as jira from '../infra/jira.js';
import { isFreezeActive } from '../domain/freeze.js';
import { auditEntry } from '../domain/audit.js';
import { consume, STATUS } from '../domain/clearance.js';
import { privacy } from '@forge/api';

export async function onInstalled() {
  await store.appendAudit(auditEntry('APP_INSTALLED', {})); // our own install counter for tester tracking
}

// Soft hold: version releases cannot be blocked by Forge, only detected after the fact.
export async function onVersionReleased(event) {
  try {
    if (event?.selfGenerated) return;
    const v = event?.version;
    if (!v?.projectId) return;
    const project = await jira.getProject(String(v.projectId));
    const freezes = await store.getFreezes();
    const hit = freezes.find((f) => isFreezeActive(f) && f.projectKeys?.includes(project.key));
    if (!hit) return;
    await store.appendAudit(auditEntry('VERSION_RELEASED_DURING_FREEZE', { versionName: v.name, freezeName: hit.name, actor: event.atlassianId }));
    if (hit.softHoldUnrelease) await jira.unreleaseVersion(v.id);
  } catch (e) { console.error('onVersionReleased', e?.message); }
}

// One-time use: a clearance is consumed by the first real move into a held status.
export async function onIssueUpdated(event) {
  try {
    if (event?.selfGenerated) return;
    const statusChange = (event?.changelog?.items || []).find((i) => i.field === 'status');
    if (!statusChange) return;
    const key = event.issue?.key;
    const list = await store.getClearances(key);
    const freezes = await store.getFreezes();
    const live = list.find((c) => c.status === STATUS.CLEARED && Date.parse(c.expiresAt) > Date.now());
    if (!live) return;
    const f = freezes.find((x) => x.id === live.freezeId);
    if (!f || !(f.heldStatusIds || []).map(String).includes(String(statusChange.to))) return;
    await store.saveClearance(consume(live));
    await store.appendAudit(auditEntry('EXCEPTION_CONSUMED', { id: live.id, issueKey: key, actor: event.atlassianId }));
  } catch (e) { console.error('onIssueUpdated', e?.message); }
}

// Personal data reporting (Atlassian privacy requirement for apps that keep account references).
// https://developer.atlassian.com/platform/forge/runtime-reference/privacy-api/
export async function reportPersonalData() {
  try {
    const accounts = await store.listAccounts();
    for (let i = 0; i < accounts.length; i += 90) {
      const batch = accounts.slice(i, i + 90).map((a) => ({ accountId: a.accountId, updatedAt: a.updatedAt }));
      const updates = await privacy.reportPersonalData(batch);
      for (const u of updates) if (u.status === 'closed') await store.eraseAccount(u.accountId);
    }
  } catch (e) { console.error('reportPersonalData', e?.message); }
}

// Pre-uninstall: erase everything we stored (55 s budget). No personal data may outlive the install.
export async function onUninstall() {
  try {
    await store.eraseEverything();
  } catch (e) { console.error('onUninstall', e?.message); }
}
