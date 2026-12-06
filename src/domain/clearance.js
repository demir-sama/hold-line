// Exception ("clearance") lifecycle. Pure functions return new objects; the store
// layer persists them. Only a human click may grant: nothing in agent/ or mcp/ calls grant().

export const STATUS = Object.freeze({
  REQUESTED: 'REQUESTED',
  CLEARED: 'CLEARED',
  REFUSED: 'REFUSED',
  CONSUMED: 'CONSUMED',
  EXPIRED: 'EXPIRED',
});

export const DEFAULT_TTL_HOURS = 4;
export const MAX_TTL_HOURS = 24;

export function newClearanceId(seq) {
  return `HL-${String(seq).padStart(4, '0')}`;
}

export function createRequest({ id, issueKey, freezeId, requestedBy, requestedByLabel, reason, risk, rollback, ttlHours, now = new Date() }) {
  const errors = [];
  if (!issueKey) errors.push('issueKey is required');
  if (!freezeId) errors.push('freezeId is required');
  if (!requestedBy) errors.push('requestedBy is required');
  if (!reason || String(reason).trim().length < 10) errors.push('Say why this cannot wait (at least 10 characters).');
  if (errors.length) return { ok: false, errors };
  const hours = clampTtl(ttlHours);
  return {
    ok: true,
    value: {
      id,
      issueKey,
      freezeId,
      requestedBy,
      requestedByLabel: requestedByLabel || undefined, // only for synthetic demo requesters
      reason: String(reason).trim().slice(0, 1000),
      risk: String(risk || '').trim().slice(0, 1000),
      rollback: String(rollback || '').trim().slice(0, 1000),
      requestedTtlHours: hours,
      status: STATUS.REQUESTED,
      createdAt: new Date(now).toISOString(),
    },
  };
}

export function clampTtl(h) {
  const n = Number(h);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_TTL_HOURS;
  return Math.min(n, MAX_TTL_HOURS);
}

export function canDecide({ request, deciderId, approverIds = [], allowSelf = false }) {
  if (!request || request.status !== STATUS.REQUESTED) return { ok: false, why: 'This request is no longer open.' };
  if (!deciderId) return { ok: false, why: 'Unknown user.' };
  if (deciderId === request.requestedBy && !allowSelf) return { ok: false, why: 'You cannot approve your own request.' };
  if (!approverIds.includes(deciderId)) return { ok: false, why: 'You are not one of the people who may approve this exception.' };
  return { ok: true };
}

export function grant(request, { deciderId, ttlHours, now = new Date() }) {
  const hours = clampTtl(ttlHours ?? request.requestedTtlHours);
  const t = new Date(now);
  return {
    ...request,
    status: STATUS.CLEARED,
    clearedBy: deciderId,
    decidedAt: t.toISOString(),
    expiresAt: new Date(t.getTime() + hours * 3600_000).toISOString(),
  };
}

export function refuse(request, { deciderId, note, now = new Date() }) {
  if (!note || String(note).trim().length < 3) return { ok: false, errors: ['A reason is required to refuse.'] };
  return {
    ok: true,
    value: { ...request, status: STATUS.REFUSED, refusedBy: deciderId, refusalNote: String(note).trim().slice(0, 500), decidedAt: new Date(now).toISOString() },
  };
}

export function consume(c, now = new Date()) {
  return { ...c, status: STATUS.CONSUMED, consumedAt: new Date(now).toISOString() };
}

/** Lazy expiry: derive the status to show without needing a scheduled job. */
export function effectiveStatus(c, now = new Date()) {
  if (c.status === STATUS.CLEARED && Date.parse(c.expiresAt) <= new Date(now).getTime()) return STATUS.EXPIRED;
  return c.status;
}
