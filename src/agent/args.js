// Rovo action arguments: handler(payload, context). https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-action/
// Inputs come from the LLM and may be wrong, so they are only used to LOCATE data.
// Authorization-relevant values (accountId) come from the context argument, never from inputs.
export function readArgs(payload, context) {
  const jiraCtx = payload?.context?.jira;
  const issueKey = String(payload?.issueKey || jiraCtx?.issueKey || '').trim().toUpperCase();
  return {
    issueKey: /^[A-Z][A-Z0-9_]+-\d+$/.test(issueKey) ? issueKey : '',
    cloudId: payload?.context?.cloudId,
    accountId: context?.accountId || payload?.context?.accountId,
  };
}
