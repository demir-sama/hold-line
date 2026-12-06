// Pure freeze logic. No Forge imports here, so it is unit-testable and shared by
// the validator, resolvers, agent actions and MCP tools.

/** @typedef {{id:string,name:string,startsAt:string,endsAt:string,projectKeys:string[],heldStatusIds:string[],heldStatusNames?:string[],policyUrl?:string,policySummary?:string,approverAccountIds?:string[],createdBy?:string,createdAt?:string}} Freeze */

export function isFreezeActive(freeze, now = new Date()) {
  if (!freeze) return false;
  const t = new Date(now).getTime();
  const start = Date.parse(freeze.startsAt);
  const end = Date.parse(freeze.endsAt);
  if (Number.isNaN(start) || Number.isNaN(end)) return false; // malformed freeze never blocks by accident
  return t >= start && t < end;
}

export function projectKeyOf(issueKey) {
  if (typeof issueKey !== 'string') return '';
  const i = issueKey.lastIndexOf('-');
  return i > 0 ? issueKey.slice(0, i) : '';
}

export function coversProject(freeze, projectKey) {
  if (!freeze || !projectKey) return false;
  const keys = freeze.projectKeys || [];
  return keys.length === 0 ? false : keys.includes(projectKey);
}

export function holdsStatus(freeze, toStatusId) {
  if (!freeze) return false;
  return (freeze.heldStatusIds || []).map(String).includes(String(toStatusId));
}

/** Is a clearance live right now for this issue and freeze? */
export function isClearanceLive(c, { issueKey, freezeId, now = new Date() }) {
  if (!c || c.status !== 'CLEARED') return false;
  if (c.issueKey !== issueKey) return false;
  if (freezeId && c.freezeId !== freezeId) return false;
  const exp = Date.parse(c.expiresAt);
  if (Number.isNaN(exp)) return false;
  return new Date(now).getTime() < exp;
}

/**
 * Decide what the workflow validator should do.
 * Returns { held, code, freeze, clearance, message }.
 * Fail-safe rule: bad or missing data on the freeze side never blocks (we do not
 * hold the whole site hostage), but a live freeze with no clearance always blocks.
 */
export function evaluateHold({ freezes = [], clearances = [], issueKey, toStatusId, now = new Date() }) {
  const projectKey = projectKeyOf(issueKey);
  const active = freezes.find(
    (f) => isFreezeActive(f, now) && coversProject(f, projectKey) && holdsStatus(f, toStatusId),
  );
  if (!active) return { held: false, code: 'NO_FREEZE' };
  const clearance = clearances.find((c) => isClearanceLive(c, { issueKey, freezeId: active.id, now }));
  if (clearance) return { held: false, code: 'CLEARED', freeze: active, clearance };
  return {
    held: true,
    code: 'HELD',
    freeze: active,
    message: holdMessage(active),
  };
}

export function holdMessage(freeze) {
  const until = formatUtc(freeze.endsAt);
  return `HELD by "${freeze.name}" until ${until}. Open the Hold Line panel on this issue to request an exception.`;
}

export function formatUtc(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'an unknown time';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} UTC`;
}
