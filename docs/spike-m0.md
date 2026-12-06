# M0 spike checklist (needs the Forge token; Mon 7 Dec)

Goal: prove the three riskiest things on a real site in half a day, then freeze the plan.

1. `forge register` x2, `forge deploy`, `forge install` on a `forge site provision` dev site (90-day, includes Rovo; see plan.md).
2. **Validator:** does a function validator read KVS inside its time limit? Does the block message render on the transition? (Offline we only proved the logic.)
3. **Teamwork Graph:** introspect `GET https://<site>/gateway/api/graphql/twg/schema`; confirm field names for `atlassianTeamsBySpace`, `atlassianTeamMembers`, `jiraWorkItemLinkedExternalDeployments`, `confluencePageOwners`; add team display names in `src/infra/twg.js` (marked VERIFY). Remember: missing scopes silently return empty results.
4. **Events:** log the payloads of `avi:jira:updated:issue` (changelog `to` is a status id?) and `avi:jira:released:version` (`version.projectId`?).
5. **UI Kit:** issue panel shows for a judge-admin without extra clicks? `User` component renders accountIds? Rovo agent actions get `(payload, context)` with `context.accountId`?
6. **Rovo/MCP:** agent answers "Why is NWF-4 held?"; MCP tool listing works.
7. `forge lint` needs login: run it once online. `app.rovo` is rejected by the CLI 16.0.0 schema: retry with `HL_APP_ROVO=1 npm run variant:marketplace` after a CLI update.
8. Run Seed on a company-managed project with a Done status; confirm the validator can be attached via the workflow editor.
