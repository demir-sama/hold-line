# Hold Line Privacy Policy

*DRAFT for hosting at a public URL (e.g. Vercel) before the Marketplace submission. Last updated: 6 December 2026.*

Hold Line ("the app") is a free Forge app for Jira Cloud that holds changes during a change freeze and routes exception requests to the right owners. It is built and maintained by Demir (GitHub: demir-sama).

This policy says what the app stores, where, why, and how to get it removed. It applies to everyone, everywhere.

## 1. Where your data lives

Hold Line runs entirely on Atlassian's Forge platform. It stores data only in **Forge hosted storage** inside Atlassian's infrastructure. It has **no external servers, no database of its own and no outbound network access** (its manifest declares no egress). The developer does not receive a copy of your data.

Because the app stores data only in Forge hosted storage, it is designed to be eligible for Atlassian data residency: where your site's data residency is pinned, the app's stored data follows it. The in-scope data is listed in section 2. See: https://developer.atlassian.com/platform/forge/data-residency/

## 2. What the app stores

| Data | Why | Contains personal data? |
|---|---|---|
| Freeze definitions: name, start and end time, project keys, held status ids, optional policy link and summary, optional approver account ids | To know when to hold a change | Approver account ids only |
| Exception requests and clearances: issue key, free-text reason, risk and rollback notes, status, expiry, and the Atlassian **account id** of the requester and the decider | To record who asked for and who allowed an exception | Account ids; free text if you type personal details into it (please do not) |
| Audit log: event type, issue key, time, and account id of the person involved | To give admins a trail of every block, request, clearance and refusal | Account ids |
| A list of account ids the app has stored, with the time each was last used | To meet Atlassian's personal data reporting requirement | Account ids |

The app stores **account ids only**. It does not store names, email addresses or profile pictures. Display names and avatars are fetched from Jira at the moment they are shown and are not kept.

## 3. What the app reads from Atlassian

To do its job the app reads Jira issues, projects and versions, and it reads Atlassian Teamwork Graph data (which team is linked to a project, linked deployments, owners of a linked policy page) **as the signed-in user, at the time they ask**. It writes a short comment on an issue when an exception is cleared or refused. Each permission is listed with its reason on the Marketplace listing.

## 4. What the app does not do

- It does not sell, share, or transfer your data to anyone.
- It does not use your data to train AI models. The optional Rovo agent (Freeze Clerk) and MCP tools run inside Atlassian's platform and use only what the app's own functions return to the signed-in user.
- It does not include advertising or third-party analytics.
- It does not make decisions about people. An agent can look up and explain, but only a named human approver can grant an exception.

## 5. Personal data reporting and erasure

Hold Line reports the account ids it stores to Atlassian's personal data reporting API, at least once a day, as Atlassian requires. If Atlassian tells the app an account was closed, the app erases that account id from its records and replaces it with `erased:account-closed`. Details: https://developer.atlassian.com/platform/forge/user-privacy-guidelines/

When the app is **uninstalled**, it runs a clean-up step that deletes everything it stored.

Admins can also delete all Hold Line data at any time from the app page ("Reset Hold Line data").

## 6. Retention

Data is kept while the app is installed so that the audit trail stays useful. Account ids are removed on account closure or uninstall as described above.

## 7. Security

The app relies on the security controls of the Forge platform (see Atlassian's Forge security documentation) and is built to meet Atlassian's Marketplace cloud security requirements. Report a vulnerability through the support page.

## 8. Demo data

The "Seed demo data" button creates made-up data for a fictional company ("Northwind Freight") in a Jira project you choose. It contains no real people or companies.

## 9. Your rights and questions

Because the developer holds no copy of your data, requests to access or delete it are handled by your Jira site administrators (they own the data) and by Atlassian. For questions about this policy contact the developer through the support page: `{{SUPPORT_URL}}`.

## 10. Changes

If this policy changes materially, the new version is published at this URL with a new date, and the Marketplace listing is updated.
