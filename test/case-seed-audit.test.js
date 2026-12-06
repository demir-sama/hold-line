import { describe, it, expect } from 'vitest';
import { buildCaseFile } from '../src/domain/case-file.js';
import { seedPlan, DEMO_ISSUES } from '../src/domain/seed.js';
import { auditEntry, describeEntry, auditCommentAdf } from '../src/domain/audit.js';
import { isFreezeActive } from '../src/domain/freeze.js';

const issue = { key: 'NWF-1', summary: 'Fix rate-limit error', statusName: 'In Progress' };
const freeze = { name: 'Peak', endsAt: '2026-12-20T00:00:00Z', heldStatusNames: ['Done'], policySummary: 'Only outage fixes.' };

describe('case file', () => {
  it('never renders blank when the graph has nothing', () => {
    const cf = buildCaseFile({ issue, freeze, request: { reason: 'Customers hit 429' }, twg: { available: false }, approvals: { approvers: [], source: 'none', ownerTeams: [], notes: ['Ask an admin.'] } });
    expect(cf.sections.length).toBeGreaterThanOrEqual(3);
    expect(cf.dataNotes[0]).toMatch(/Teamwork Graph/);
    expect(cf.plainText).toContain('NWF-1');
    expect(cf.plainText).toContain('Only outage fixes.');
  });
  it('shows graph facts when present', () => {
    const cf = buildCaseFile({ issue, freeze, twg: { available: true, deployments: [{ title: 'deploy-42' }] }, approvals: { approvers: ['a'], source: 'teamwork-graph', ownerTeams: ['Routing'], notes: [] } });
    expect(cf.plainText).toContain('deploy-42');
    expect(cf.plainText).toContain('Owning team: Routing');
    expect(cf.dataNotes).toEqual([]);
  });
});

describe('seed', () => {
  const plan = seedPlan({ now: new Date('2026-12-10T12:00:00Z'), projectKey: 'NWF', heldStatusIds: ['3'], adminAccountId: 'adm' });
  it('seeds an active, demo-flagged freeze', () => {
    expect(isFreezeActive(plan.freeze, new Date('2026-12-10T12:00:00Z'))).toBe(true);
    expect(plan.freeze.demo).toBe(true);
    expect(plan.freeze.approverAccountIds).toEqual(['adm']);
  });
  it('is synthetic: a fictional company, no emails, no links, no real account ids', () => {
    const text = JSON.stringify({ ...plan, freeze: { ...plan.freeze, approverAccountIds: [], createdBy: undefined } }) + DEMO_ISSUES.map((i) => i.summary).join(' ');
    expect(text).toMatch(/Northwind Freight/);
    expect(text).not.toMatch(/@|https?:\/\//);
  });
});

describe('audit', () => {
  it('describes every event type without throwing', () => {
    for (const t of ['EXCEPTION_REQUESTED', 'EXCEPTION_CLEARED', 'EXCEPTION_REFUSED', 'EXCEPTION_CONSUMED', 'HOLD_BLOCKED', 'FREEZE_DECLARED', 'VERSION_RELEASED_DURING_FREEZE', 'APP_INSTALLED', 'SOMETHING_NEW']) {
      expect(describeEntry(auditEntry(t, { issueKey: 'NWF-1', id: 'HL-0001', freezeName: 'Peak' }))).toBeTruthy();
    }
  });
  it('comment ADF is a valid doc', () => {
    const d = auditCommentAdf('hello');
    expect(d.type).toBe('doc');
    expect(d.version).toBe(1);
  });
});
