# Marketplace listing copy (DRAFT, nothing submitted)

Sources for limits: Marketplace listing docs https://developer.atlassian.com/platform/marketplace/listing-forge-apps/ . Re-check field limits in the Partner portal when filling in.

**App name:** Hold Line for Jira
**Tagline:** The freeze that knows who to ask.
**Category suggestions:** Project management, Workflow, Release management (pick from the portal's list)
**Pricing:** Free (Jira-only; do NOT enable multi-app compatibility: it forces paid pricing)

## Short summary (~100 chars)
Hold changes during a freeze, and send exception requests to the people who actually own the risk.

## Description

Change freezes fail in one place: the exception. Someone pings a channel, nobody knows who may say yes, and the approval lives in a chat thread.

Hold Line keeps the freeze **and** handles the exception.

**It holds the line.** Declare a freeze for projects and statuses. A workflow validator stops moves into held statuses while it is active, with a clear message and an end time.

**It knows who to ask.** Request a clearance from the issue. Hold Line builds a case file (what it touches, the risk, the rollback plan, the policy) and routes it to the owners found in the Atlassian Teamwork Graph. Falls back to a freeze approver list, then the project lead, and says which one it used. You never approve your own request.

**One issue, one time.** A clearance covers a single issue, expires on its own, and is used up by the first move.

**A trail nobody has to write.** Every block, request, clearance and refusal is logged and noted on the issue.

**Ask the clerk.** A Rovo agent ("Freeze Clerk") explains why something is held, builds the case file and names who can clear it. MCP tools let other agents look things up and file requests. Agents never grant an exception.

**Your data stays in Atlassian.** Forge-hosted storage only, account ids only, no external servers, no ads, no tracking.

## Highlights (3 bullets)
- Hard-stops moves into held statuses during a freeze (workflow validator)
- Routes exceptions to the owners found in the Teamwork Graph; one issue, one time, with an audit trail
- Rovo agent and MCP tools that explain and request, never approve

## Assets to produce (Lee-approved art direction: near-black + amber hold-short marking)
- Logo 144x144 PNG: export from `static/assets/logo.svg` (PNG renders are generated, not committed)
- Banner / highlight images 1840x900: 3 to 5 screenshots from the judging site (global page, held message on a transition, issue panel with case file, cleared state, audit log) with short amber captions
- Demo video (the Codegeist demo cut, uploaded by Lee to YouTube)

## Links to fill
- Privacy policy: `{{PRIVACY_URL}}`
- Support: `{{SUPPORT_URL}}`
- Documentation: https://github.com/demir-sama/hold-line#readme
- Terms: Atlassian Marketplace Partner agreement defaults unless Lee adds a EULA (none planned)
