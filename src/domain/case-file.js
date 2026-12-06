// Deterministic case file. The Rovo agent explains this; it never invents it.
import { formatUtc } from './freeze.js';

export function buildCaseFile({ issue, freeze, request, twg, approvals }) {
  const dataNotes = [];
  if (!twg || twg.available === false) {
    dataNotes.push(
      twg?.error
        ? `Teamwork Graph unavailable: ${twg.error}`
        : 'No Teamwork Graph data found on this site. Showing what Jira itself knows.',
    );
  }

  const touches = [];
  touches.push(`${issue.key}: ${issue.summary || '(no summary)'}`);
  if (issue.statusName) touches.push(`Current status: ${issue.statusName}`);
  if (request?.reason) touches.push(`Why it cannot wait: ${request.reason}`);
  if (request?.risk) touches.push(`Risk if it waits: ${request.risk}`);
  if (request?.rollback) touches.push(`Rollback plan: ${request.rollback}`);
  for (const d of twg?.deployments || []) touches.push(`Linked deployment: ${d.title || d.id}${d.environment ? ` (${d.environment})` : ''}`);
  for (const p of twg?.pullRequests || []) touches.push(`Linked pull request: ${p.title || p.id}`);

  const owner = [];
  if (approvals?.ownerTeams?.length) owner.push(`Owning team: ${approvals.ownerTeams.join(', ')}`);
  else owner.push('Owning team: not found in the graph');
  if (issue.assigneeLabel) owner.push(`Assignee: ${issue.assigneeLabel}`);
  for (const o of twg?.policyOwners || []) owner.push(`Policy page owner: ${o.label || o.id}`);

  const who = [];
  who.push(`Approvers come from: ${sourceLabel(approvals?.source)}`);
  who.push(`${approvals?.approvers?.length || 0} eligible approver(s) (the requester is excluded on real freezes)`);
  for (const n of approvals?.notes || []) who.push(n);

  const policy = [];
  if (freeze?.policyUrl) policy.push(`Policy: ${freeze.policyUrl}`);
  if (freeze?.policySummary) policy.push(freeze.policySummary);

  const header = freeze
    ? `${freeze.name} holds ${freeze.heldStatusNames?.join(', ') || 'selected statuses'} until ${formatUtc(freeze.endsAt)}.`
    : 'No active freeze.';

  return {
    header,
    sections: [
      { id: 'touches', title: 'What this touches', lines: touches },
      { id: 'owner', title: 'Who owns the risk', lines: owner },
      { id: 'approvers', title: 'Who can approve', lines: who },
      ...(policy.length ? [{ id: 'policy', title: 'The policy', lines: policy }] : []),
    ],
    dataNotes,
    plainText: toPlainText(header, { touches, owner, who, policy }, dataNotes),
  };
}

function sourceLabel(s) {
  return (
    { 'teamwork-graph': 'the Teamwork Graph (team linked to the project)', 'freeze-approver-list': 'the approver list on the freeze', 'project-lead': 'the project lead (fallback)', none: 'nobody (needs an admin)' }[s] || 'unknown'
  );
}

function toPlainText(header, s, notes) {
  const block = (t, ls) => (ls.length ? `${t}\n${ls.map((l) => `- ${l}`).join('\n')}` : '');
  return [header, block('What this touches', s.touches), block('Who owns the risk', s.owner), block('Who can approve', s.who), block('The policy', s.policy), block('Data notes', notes)]
    .filter(Boolean)
    .join('\n\n');
}
