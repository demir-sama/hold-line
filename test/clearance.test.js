import { describe, it, expect } from 'vitest';
import * as c from '../src/domain/clearance.js';
import { resolveApprovers, SOURCE } from '../src/domain/approvers.js';

const now = new Date('2026-12-10T12:00:00Z');
const base = { id: 'HL-0001', issueKey: 'NWF-1', freezeId: 'f1', requestedBy: 'u-req', reason: 'Customers see errors at peak hour', now };

describe('createRequest', () => {
  it('needs a real reason', () => {
    expect(c.createRequest({ ...base, reason: 'short' }).ok).toBe(false);
    expect(c.createRequest({ ...base, reason: '   ' }).ok).toBe(false);
  });
  it('creates a REQUESTED record with a clamped ttl', () => {
    const r = c.createRequest({ ...base, ttlHours: 999 });
    expect(r.ok).toBe(true);
    expect(r.value.status).toBe('REQUESTED');
    expect(r.value.requestedTtlHours).toBe(24);
    expect(c.createRequest({ ...base, ttlHours: 'x' }).value.requestedTtlHours).toBe(4);
  });
  it('ids look like HL-0007', () => expect(c.newClearanceId(7)).toBe('HL-0007'));
});

describe('deciding', () => {
  const req = c.createRequest(base).value;
  it('requester cannot approve their own request', () => {
    expect(c.canDecide({ request: req, deciderId: 'u-req', approverIds: ['u-req', 'u-own'] }).ok).toBe(false);
  });
  it('demo freezes may allow self clearance', () => {
    expect(c.canDecide({ request: req, deciderId: 'u-req', approverIds: ['u-req'], allowSelf: true }).ok).toBe(true);
  });
  it('only listed approvers may decide', () => {
    expect(c.canDecide({ request: req, deciderId: 'u-rando', approverIds: ['u-own'] }).ok).toBe(false);
    expect(c.canDecide({ request: req, deciderId: 'u-own', approverIds: ['u-own'] }).ok).toBe(true);
  });
  it('closed requests cannot be decided again', () => {
    const done = c.grant(req, { deciderId: 'u-own', now });
    expect(c.canDecide({ request: done, deciderId: 'u-own', approverIds: ['u-own'] }).ok).toBe(false);
  });
  it('grant sets an expiry from the ttl', () => {
    const g = c.grant(req, { deciderId: 'u-own', ttlHours: 2, now });
    expect(g.status).toBe('CLEARED');
    expect(g.expiresAt).toBe('2026-12-10T14:00:00.000Z');
  });
  it('refusing needs a note', () => {
    expect(c.refuse(req, { deciderId: 'u-own', note: '' }).ok).toBe(false);
    expect(c.refuse(req, { deciderId: 'u-own', note: 'Wait for Monday' }).value.status).toBe('REFUSED');
  });
  it('lazy expiry and consumption', () => {
    const g = c.grant(req, { deciderId: 'u-own', ttlHours: 1, now });
    expect(c.effectiveStatus(g, new Date('2026-12-10T12:30:00Z'))).toBe('CLEARED');
    expect(c.effectiveStatus(g, new Date('2026-12-10T13:00:00Z'))).toBe('EXPIRED');
    expect(c.consume(g, now).status).toBe('CONSUMED');
  });
});

describe('resolveApprovers', () => {
  const teams = [{ name: 'Routing Platform', memberIds: ['a', 'b', 'u-req'] }];
  it('prefers the graph and drops the requester', () => {
    const r = resolveApprovers({ teams, freezeApproverIds: ['z'], projectLeadId: 'lead', requesterId: 'u-req' });
    expect(r.source).toBe(SOURCE.GRAPH);
    expect(r.approvers).toEqual(['a', 'b']);
    expect(r.ownerTeams).toEqual(['Routing Platform']);
  });
  it('falls back to the freeze list, then the lead, then nobody with a reason', () => {
    expect(resolveApprovers({ freezeApproverIds: ['z'], requesterId: 'u-req' }).source).toBe(SOURCE.FREEZE_LIST);
    expect(resolveApprovers({ projectLeadId: 'lead', requesterId: 'u-req' }).source).toBe(SOURCE.PROJECT_LEAD);
    const none = resolveApprovers({ projectLeadId: 'u-req', requesterId: 'u-req' });
    expect(none.source).toBe(SOURCE.NONE);
    expect(none.notes.join(' ')).toMatch(/administrator/);
  });
  it('a team made only of the requester falls through', () => {
    const r = resolveApprovers({ teams: [{ name: 'T', memberIds: ['u-req'] }], projectLeadId: 'lead', requesterId: 'u-req' });
    expect(r.source).toBe(SOURCE.PROJECT_LEAD);
  });
  it('allowSelf keeps the requester eligible', () => {
    expect(resolveApprovers({ freezeApproverIds: ['u-req'], requesterId: 'u-req', allowSelf: true }).approvers).toEqual(['u-req']);
  });
});
