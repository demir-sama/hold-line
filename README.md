# Hold Line

**The freeze that knows who to ask.**

Hold Line is a change-freeze guard for Jira Cloud, built on Atlassian Forge for Codegeist 2026. It does the part other freeze apps skip: the **exception**.

- **Holds the line.** A workflow validator (`jira:workflowValidator`) stops moves into held statuses while a freeze is active.
- **Knows who to ask.** An exception request carries a case file and goes to the owners found through the **Teamwork Graph** (team linked to the project, linked deployments, policy page owners), with deterministic fallbacks (freeze approver list, then project lead). You can never approve your own request.
- **One issue, one time.** A clearance covers one issue, expires, and is consumed by the first move.
- **Audit trail.** Every block, request, clearance and refusal is logged and noted on the issue.
- **Rovo.** The *Freeze Clerk* agent explains and builds case files; MCP tools expose lookups and request filing. Agents never grant.

> Status: scaffold (6 Dec 2026). Domain logic and tests are done; the Forge deploy and live-site spike are next. See [docs/spike-m0.md](docs/spike-m0.md).

## Problem
A freeze fails at the exception: someone pings a channel, nobody knows who may say yes, and the approval lives in a chat thread.

## How it works
```mermaid
flowchart LR
  U[Person moves issue to Done] --> V{{Workflow validator<br/>jira:workflowValidator}}
  V -- KVS: freeze + clearance --> K[(Forge KVS)]
  V -- held --> M[Blocked with end time]
  M --> P[Issue panel: request clearance]
  P --> S[Request service]
  S --> G[Teamwork Graph<br/>as current user]
  G --> C[Case file + owners]
  C --> O[Owner clears<br/>one issue, one time]
  O --> K
  O --> A[Audit log + issue comment]
  K --> V
  R[Rovo agent / MCP tools] -- read, request only --> S
```

Code layout: `src/domain` pure rules (tested), `src/services` orchestration, `src/infra` Forge/Jira/graph adapters, `src/validator`, `src/resolvers` + `src/frontend` (UI Kit), `src/agent` + `src/mcp`, `src/triggers`.

## Two apps from one codebase
An app submitted to the Marketplace cannot also be shared by install link, so the repo renders two manifests:

```bash
npm run variant:judging       # Forge install-link copy for judges
npm run variant:marketplace   # Marketplace-submitted copy
```
Each uses its own Forge app id (`variants/*.json` or `HL_APP_ID`). Runtime flavour is the `HL_VARIANT` environment variable.

## Setup (once you have a Forge API token)
```bash
npm ci
export FORGE_EMAIL=...            # Atlassian account email
export FORGE_API_TOKEN=...        # never commit this
npm run variant:judging
forge register                    # writes the app id into the variant file / HL_APP_ID
forge deploy --environment development
forge install                     # choose Jira and your site
```
Then open **Apps → Hold Line**, pick a project with a Done status, press **Seed demo data**, add the *Hold Line (change freeze)* validator to the transition into Done, and open a seeded issue.

## Develop
```bash
npm test                          # domain + flow tests (no Forge login needed)
node scripts/validate-manifest.mjs   # offline manifest validation
```

## Privacy
Stores account ids only, in Forge hosted storage; no egress. See [docs/privacy-policy.md](docs/privacy-policy.md).

## Credits
Built by Demir ([demir-sama](https://github.com/demir-sama)). MIT licensed. All demo data is synthetic ("Northwind Freight").
