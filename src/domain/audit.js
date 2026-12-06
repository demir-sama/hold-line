export function auditEntry(type, data, now = new Date()) {
  return { type, at: new Date(now).toISOString(), ...data };
}

// Jira comment body in Atlassian Document Format.
export function auditCommentAdf(text) {
  return { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

export function describeEntry(e) {
  switch (e.type) {
    case 'FREEZE_DECLARED': return `Freeze "${e.freezeName}" declared (${e.startsAt} to ${e.endsAt}).`;
    case 'HOLD_BLOCKED': return `${e.issueKey}: transition blocked by "${e.freezeName}".`;
    case 'EXCEPTION_REQUESTED': return `${e.id}: exception requested for ${e.issueKey}.`;
    case 'EXCEPTION_CLEARED': return `${e.id}: cleared for ${e.issueKey} until ${e.expiresAt}.`;
    case 'EXCEPTION_REFUSED': return `${e.id}: refused for ${e.issueKey}.`;
    case 'EXCEPTION_CONSUMED': return `${e.id}: used for ${e.issueKey}.`;
    case 'VERSION_RELEASED_DURING_FREEZE': return `Version "${e.versionName}" released during "${e.freezeName}" (soft hold: flagged only).`;
    default: return e.type;
  }
}
