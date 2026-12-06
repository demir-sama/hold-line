// Synthetic, worldwide demo data: "Northwind Freight", a made-up logistics company.
// No real people, no real places, no local angle. Dates are relative to "now" so the
// demo freeze is always active when seeded.

export const DEMO_COMPANY = 'Northwind Freight';
export const DEMO_REQUESTER = { id: 'demo:requester', label: 'Demo requester (synthetic)' };

export const DEMO_ISSUES = [
  { summary: 'Fix rate-limit error on the shipment tracking API', type: 'Bug' },
  { summary: 'Add pallet weight to the customs manifest export', type: 'Task' },
  { summary: 'Rework driver check-in screen for low-bandwidth depots', type: 'Task' },
  { summary: 'Patch invoice rounding on multi-currency bookings', type: 'Bug' },
  { summary: 'Warehouse scanner firmware compatibility check', type: 'Task' },
  { summary: 'Retire legacy routing endpoint v1', type: 'Task' },
  { summary: 'Add peak-season surcharge to the quote calculator', type: 'Story' },
  { summary: 'Update status emails for delayed shipments', type: 'Story' },
];

/** Index (into DEMO_ISSUES) of the issue that gets the pre-made exception request. */
export const DEMO_REQUEST_ISSUE_INDEX = 0;

export function seedPlan({ now = new Date(), projectKey, heldStatusIds, heldStatusNames = ['Done'], adminAccountId }) {
  const t = new Date(now).getTime();
  const iso = (ms) => new Date(ms).toISOString();
  return {
    versionName: '2026.12 Peak Season',
    freeze: {
      id: 'frz-demo-peak',
      name: `${DEMO_COMPANY} Peak Season Freeze`,
      startsAt: iso(t - 24 * 3600_000),
      endsAt: iso(t + 10 * 24 * 3600_000),
      projectKeys: [projectKey],
      heldStatusIds,
      heldStatusNames,
      policyUrl: '',
      policySummary:
        'During peak season only fixes for customer-facing outages may ship. Anything else waits until the freeze ends. An exception needs the owning team to agree, with a rollback plan.',
      approverAccountIds: adminAccountId ? [adminAccountId] : [],
      createdBy: adminAccountId,
      createdAt: iso(t),
      demo: true,
    },
    issues: DEMO_ISSUES,
    request: {
      issueIndex: DEMO_REQUEST_ISSUE_INDEX,
      requestedBy: DEMO_REQUESTER.id,
      requestedByLabel: DEMO_REQUESTER.label,
      reason: 'Customers see 429 errors on shipment tracking at the peak hour, and support is flooded.',
      risk: 'If this waits for the end of the freeze, tracking stays unreliable through peak volume.',
      rollback: 'Revert the single config change; the previous limit is restored in under two minutes.',
      ttlHours: 4,
    },
  };
}
