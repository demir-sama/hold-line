import { describe, it, expect } from 'vitest';
import { evaluateHold, isFreezeActive, projectKeyOf, formatUtc } from '../src/domain/freeze.js';

const now = new Date('2026-12-10T12:00:00Z');
const freeze = { id: 'f1', name: 'Peak', startsAt: '2026-12-09T00:00:00Z', endsAt: '2026-12-20T00:00:00Z', projectKeys: ['NWF'], heldStatusIds: ['10001'] };
const live = { id: 'HL-0001', issueKey: 'NWF-1', freezeId: 'f1', status: 'CLEARED', expiresAt: '2026-12-10T14:00:00Z' };

describe('evaluateHold', () => {
  it('holds a move into a held status during an active freeze', () => {
    const r = evaluateHold({ freezes: [freeze], clearances: [], issueKey: 'NWF-1', toStatusId: '10001', now });
    expect(r.held).toBe(true);
    expect(r.message).toContain('Peak');
    expect(r.message).toContain('2026-12-20 00:00 UTC');
  });
  it('lets other statuses through', () => {
    expect(evaluateHold({ freezes: [freeze], issueKey: 'NWF-1', toStatusId: '3', now }).held).toBe(false);
  });
  it('lets other projects through', () => {
    expect(evaluateHold({ freezes: [freeze], issueKey: 'ABC-1', toStatusId: '10001', now }).held).toBe(false);
  });
  it('does nothing outside the window', () => {
    expect(evaluateHold({ freezes: [freeze], issueKey: 'NWF-1', toStatusId: '10001', now: new Date('2026-12-21T00:00:00Z') }).held).toBe(false);
    expect(evaluateHold({ freezes: [freeze], issueKey: 'NWF-1', toStatusId: '10001', now: new Date('2026-12-08T00:00:00Z') }).held).toBe(false);
  });
  it('a live clearance for that issue lets it through', () => {
    const r = evaluateHold({ freezes: [freeze], clearances: [live], issueKey: 'NWF-1', toStatusId: '10001', now });
    expect(r.held).toBe(false);
    expect(r.code).toBe('CLEARED');
  });
  it('a clearance for another issue does not', () => {
    expect(evaluateHold({ freezes: [freeze], clearances: [{ ...live, issueKey: 'NWF-2' }], issueKey: 'NWF-1', toStatusId: '10001', now }).held).toBe(true);
  });
  it('an expired clearance does not', () => {
    expect(evaluateHold({ freezes: [freeze], clearances: [{ ...live, expiresAt: '2026-12-10T11:00:00Z' }], issueKey: 'NWF-1', toStatusId: '10001', now }).held).toBe(true);
  });
  it('a consumed or merely requested clearance does not', () => {
    for (const status of ['CONSUMED', 'REQUESTED', 'REFUSED']) {
      expect(evaluateHold({ freezes: [freeze], clearances: [{ ...live, status }], issueKey: 'NWF-1', toStatusId: '10001', now }).held).toBe(true);
    }
  });
  it('a clearance from a different freeze does not', () => {
    expect(evaluateHold({ freezes: [freeze], clearances: [{ ...live, freezeId: 'other' }], issueKey: 'NWF-1', toStatusId: '10001', now }).held).toBe(true);
  });
  it('a malformed freeze never blocks', () => {
    expect(isFreezeActive({ ...freeze, startsAt: 'nope' }, now)).toBe(false);
    expect(evaluateHold({ freezes: [{ ...freeze, endsAt: undefined }], issueKey: 'NWF-1', toStatusId: '10001', now }).held).toBe(false);
  });
  it('a freeze with no projects covers nothing', () => {
    expect(evaluateHold({ freezes: [{ ...freeze, projectKeys: [] }], issueKey: 'NWF-1', toStatusId: '10001', now }).held).toBe(false);
  });
  it('status ids compare as strings', () => {
    expect(evaluateHold({ freezes: [{ ...freeze, heldStatusIds: [10001] }], issueKey: 'NWF-1', toStatusId: '10001', now }).held).toBe(true);
  });
});

describe('helpers', () => {
  it('projectKeyOf', () => {
    expect(projectKeyOf('NWF-12')).toBe('NWF');
    expect(projectKeyOf('MY-PROJ-3')).toBe('MY-PROJ');
    expect(projectKeyOf(undefined)).toBe('');
  });
  it('formatUtc', () => {
    expect(formatUtc('bad')).toBe('an unknown time');
  });
});
