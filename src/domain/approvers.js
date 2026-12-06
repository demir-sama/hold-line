// Who owns the risk and who may say yes. Graph first, then freeze list, then project lead.
// The requester is never an approver. We never return an empty answer without a reason.

export const SOURCE = Object.freeze({
  GRAPH: 'teamwork-graph',
  FREEZE_LIST: 'freeze-approver-list',
  PROJECT_LEAD: 'project-lead',
  NONE: 'none',
});

// allowSelf: only for a freeze marked demo:true (the seeded Northwind Freight freeze), so a lone
// judge on a one-person site can walk the whole flow. Real freezes never allow self-clearance.
export function resolveApprovers({ teams = [], freezeApproverIds = [], projectLeadId, requesterId, allowSelf = false }) {
  const notes = [];
  if (allowSelf) notes.push('Demo freeze: self-clearance is allowed so one person can try the whole flow. Real freezes never allow it.');
  const not = (id) => id && (allowSelf || id !== requesterId);

  const graphIds = unique(teams.flatMap((t) => t.memberIds || [])).filter(not);
  if (graphIds.length) {
    return { approvers: graphIds, source: SOURCE.GRAPH, ownerTeams: teams.map((t) => t.name), notes };
  }
  if (teams.length) notes.push('The graph lists an owning team but no eligible members besides the requester.');
  else notes.push('No team is linked to this project in the Teamwork Graph, or the graph returned no data on this site.');

  const listIds = unique(freezeApproverIds).filter(not);
  if (listIds.length) {
    notes.push('Using the approver list set on the freeze.');
    return { approvers: listIds, source: SOURCE.FREEZE_LIST, ownerTeams: [], notes };
  }
  if (not(projectLeadId)) {
    notes.push('Falling back to the project lead.');
    return { approvers: [projectLeadId], source: SOURCE.PROJECT_LEAD, ownerTeams: [], notes };
  }
  notes.push('No eligible approver found. Ask a Jira administrator to add an approver to the freeze.');
  return { approvers: [], source: SOURCE.NONE, ownerTeams: [], notes };
}

function unique(a) {
  return [...new Set(a.filter(Boolean))];
}
