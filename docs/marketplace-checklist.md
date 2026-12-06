# Marketplace track checklist (Hold Line)

Codegeist bonus rule (see plan.md 1.4): the Marketplace bonus needs only the **listing or the review ticket** by the deadline. Plan: submit the Marketplace copy by **Mon 14 Dec** and capture the ticket.

Docs: https://developer.atlassian.com/platform/marketplace/listing-forge-apps/ , https://developer.atlassian.com/platform/marketplace/security-privacy-tab (see plan.md source index for the exact URLs fetched).

| # | Item | Who | Status |
|---|---|---|---|
| 1 | Atlassian account (demirsamahash@gmail.com) | Lee | open |
| 2 | Marketplace partner profile + partner verification | Lee (legal name allowed on this official form) | open |
| 3 | Forge API token into the vault | Lee | open |
| 4 | `forge register` x2 (judging app id, marketplace app id) | Box after token | blocked on 3 |
| 5 | Host privacy + support pages (docs/privacy-policy.md, support.md via `site/`) | Box (Vercel, no spend) | drafted |
| 6 | Privacy & Security tab answers | Box drafts, Lee reviews | drafted below |
| 7 | Listing copy + assets | Box | copy drafted; screenshots after first deploy |
| 8 | Production deploy of the Marketplace copy, install on a dev site, test | Box | blocked on 3-4 |
| 9 | Submit listing for review, record ticket | Lee clicks submit unless token/permissions allow Box | open |

## Privacy & Security tab: draft answers (verify against the live form)
- Data stored outside Atlassian ("End-User Data egress"): **None.** No egress declared in the manifest.
- Where data is stored: **Forge hosted storage (KVS) only**; account ids, issue keys, free-text reasons, freeze config, audit log.
- Data residency: **Supported** (Forge KVS-only app, eligible for PINNED status); in-scope data listed in the privacy policy section 2.
- Personal data reporting: **Implemented** (`privacy.reportPersonalData`, daily scheduled trigger, erase on closed account, erase on uninstall).
- Third-party sub-processors: **None.** AI features run on Atlassian's Rovo platform.
- Vulnerability disclosure contact: `{{NEEDS_LEE}}`.

## Permission justifications (one line each, for the listing)
- read:jira-work: read the issue being moved (key, status, project) and versions to decide and explain holds.
- write:jira-work: add the audit comment; create demo issues when an admin presses Seed.
- read:jira-user: show who may clear an exception.
- manage:jira-project: create the demo release version for the seeded data.
- read:graph:*: read which team owns the project, linked deployments and policy page owners as the signed-in user, to route exceptions.
- storage:app: store freezes, clearances and the audit log in Forge hosted storage.
- report:personal-data: report stored account ids to Atlassian as required.

## Risks and notes
- `manage:jira-project` is a broad scope for a demo seeder. If review pushes back, drop Seed's version creation in the Marketplace variant (Seed can be judging-only via `HL_VARIANT`).
- An app submitted to Marketplace cannot also be installed by link, hence two apps.
- Never enable multi-app compatibility (paid listing required).
- Do not claim anything in the listing that is not built.
