// End-to-end flow with in-memory fakes for storage, Jira and the graph:
// held -> request -> owner clears -> validator lets it through -> consumed -> held again.
import { describe, it, expect, vi, beforeEach } from 'vitest';

const db = { freezes: [], clr: {}, audit: [], seq: 0 };
vi.mock('../src/infra/store.js', () => ({
  getFreezes: async () => db.freezes,
  upsertFreeze: async (f) => { db.freezes = [...db.freezes.filter((x) => x.id !== f.id), f]; },
  nextSeq: async () => ++db.seq,
  getClearances: async (k) => db.clr[k] || [],
  saveClearance: async (c) => { db.clr[c.issueKey] = [...(db.clr[c.issueKey] || []).filter((x) => x.id !== c.id), c]; return c; },
  findClearance: async (id) => Object.values(db.clr).flat().find((c) => c.id === id) || null,
  appendAudit: async (e) => { db.audit.push(e); },
  listAudit: async () => db.audit,
  getDemoMeta: async () => null, setDemoMeta: async () => {}, resetAll: async () => {},
}));
vi.mock('../src/infra/jira.js', () => ({
  getIssue: async (key) => ({ id: '1', key, summary: 'Fix rate-limit', statusName: 'In Progress', projectKey: 'NWF', projectId: '10' }),
  getProject: async () => ({ id: '10', key: 'NWF', leadId: 'lead' }),
  addComment: async () => ({}),
}));
vi.mock('../src/infra/twg.js', () => ({
  graphContext: async () => ({ available: true, teams: [{ id: 't', name: 'Routing Platform', memberIds: ['owner1', 'req1'] }], deployments: [], policyOwners: [] }),
}));

const svc = await import('../src/services/hold.js');
const { validate } = await import('../src/validator/index.js');
const { onIssueUpdated } = await import('../src/triggers/events.js');

const now = new Date();
const iso = (ms) => new Date(+now + ms).toISOString();
const move = (key, to = '10001', user = 'req1') => ({ issue: { id: '1', key }, user: { accountId: user }, transition: { to: { id: to } } });

beforeEach(() => {
  db.freezes = [{ id: 'f1', name: 'Peak', startsAt: iso(-3600e3), endsAt: iso(86400e3), projectKeys: ['NWF'], heldStatusIds: ['10001'], heldStatusNames: ['Done'] }];
  db.clr = {}; db.audit = []; db.seq = 0;
});

describe('Hold Line flow', () => {
  it('blocks, routes to graph owners, clears once, then holds again', async () => {
    expect((await validate(move('NWF-1'))).result).toBe(false);

    const req = await svc.requestException({ issueKey: 'NWF-1', requestedBy: 'req1', reason: 'Customers see errors at peak hour' });
    expect(req.ok).toBe(true);
    expect(req.request.id).toBe('HL-0001');
    expect((await svc.requestException({ issueKey: 'NWF-1', requestedBy: 'req1', reason: 'Customers see errors at peak hour' })).ok).toBe(false); // no duplicate open request

    const file = await svc.caseFile({ issueKey: 'NWF-1', cloudId: 'c' });
    expect(file.approvals.approvers).toEqual(['owner1']); // requester excluded
    expect(file.caseFile.plainText).toContain('Routing Platform');

    expect((await svc.decide({ requestId: 'HL-0001', deciderId: 'req1', cloudId: 'c', approve: true })).ok).toBe(false); // cannot self-approve
    expect((await svc.decide({ requestId: 'HL-0001', deciderId: 'stranger', cloudId: 'c', approve: true })).ok).toBe(false);
    const ok = await svc.decide({ requestId: 'HL-0001', deciderId: 'owner1', cloudId: 'c', approve: true, ttlHours: 1 });
    expect(ok.ok).toBe(true);

    expect((await validate(move('NWF-1'))).result).toBe(true); // cleared
    expect((await validate(move('NWF-2'))).result).toBe(false); // other issue still held

    await onIssueUpdated({ issue: { key: 'NWF-1' }, changelog: { items: [{ field: 'status', to: '10001' }] } });
    expect((await validate(move('NWF-1'))).result).toBe(false); // one-time: used up
    expect(db.audit.map((a) => a.type)).toEqual(expect.arrayContaining(['HOLD_BLOCKED', 'EXCEPTION_REQUESTED', 'EXCEPTION_CLEARED', 'EXCEPTION_CONSUMED']));
  });

  it('refusal keeps the line closed and records why', async () => {
    await svc.requestException({ issueKey: 'NWF-3', requestedBy: 'req1', reason: 'Please let this through now' });
    expect((await svc.decide({ requestId: 'HL-0001', deciderId: 'owner1', cloudId: 'c', approve: false, note: '' })).ok).toBe(false);
    expect((await svc.decide({ requestId: 'HL-0001', deciderId: 'owner1', cloudId: 'c', approve: false, note: 'Wait for Monday' })).ok).toBe(true);
    expect((await validate(move('NWF-3'))).result).toBe(false);
  });

  it('demo freezes allow a lone admin to clear their own request', async () => {
    db.freezes[0].demo = true;
    await svc.requestException({ issueKey: 'NWF-4', requestedBy: 'owner1', reason: 'Trying the whole flow as one person' });
    expect((await svc.decide({ requestId: 'HL-0001', deciderId: 'owner1', cloudId: 'c', approve: true })).ok).toBe(true);
  });

  it('no exception is needed or possible without an active freeze', async () => {
    db.freezes = [];
    expect((await svc.requestException({ issueKey: 'NWF-1', requestedBy: 'req1', reason: 'Nothing is frozen at all' })).ok).toBe(false);
  });

  it('validator fails open on its own errors', async () => {
    expect((await validate(undefined)).result).toBe(true);
    expect((await validate({ issue: { key: 'NWF-1' } })).result).toBe(true);
  });
});
