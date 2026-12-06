# Hold Line Support

*DRAFT for hosting at a public URL (e.g. Vercel) before the Marketplace submission. Last updated: 6 December 2026.*

Hold Line is a free Jira Cloud app. Support is best-effort by its maintainer, Demir (GitHub: demir-sama), and is the same for everyone worldwide.

## Get help

- **Bugs and questions:** open an issue at https://github.com/demir-sama/hold-line/issues (do not post personal data, secrets, or full audit exports).
- **Security problems:** `{{NEEDS_LEE: security contact email}}`. Please do not open a public issue for a vulnerability. Expect an acknowledgement within 3 working days. *(Confirm this commitment before publishing: Lee.)*
- **Privacy questions:** see the [privacy policy](./privacy-policy.md).

## Response times

Best effort. Aim: first reply within 3 working days, any day of the week except public holidays where the maintainer lives. This is not a service-level agreement. *(Confirm before publishing: Lee.)*

## Quick answers

**A change is blocked and I need it to go through.** Open the issue, open the Hold Line panel, and choose "Request a clearance". The people who own the risk (taken from the Teamwork Graph where available) are the only ones who can clear it. A clearance is for one issue, lasts a few hours, and is used up by the first move.

**Nobody can approve.** The panel says why. Ask a Jira administrator to add an approver to the freeze.

**I can't see the Hold Line panel.** Issue panels must be shown for the issue: use the panel button on the issue, or an admin can choose "Show for all work items".

**The validator isn't blocking anything.** Hold Line is added to a workflow transition as a validator (company-managed projects). Open the workflow, select the transition into the held status, and add the "Hold Line (change freeze)" validator. Make sure the freeze covers the project and that "held statuses" include the transition's target status.

**Can it block a version release?** Jira does not let apps veto a release. Hold Line flags a release made during a freeze in the audit log, and can optionally set the version back to unreleased.

**Does the Rovo agent approve things?** No. It explains and looks things up. Only a named human approver can clear an exception.

**How do I remove my data?** Uninstalling the app deletes everything it stored. Admins can also use "Reset Hold Line data" on the app page.

## Documentation

README: https://github.com/demir-sama/hold-line#readme
