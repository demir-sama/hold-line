// Teamwork Graph adapter (Preview API). All calls run AS THE CURRENT USER: Forge cannot call
// the graph as the app. Curated queries only (raw Cypher is closed to new apps).
// Docs: https://developer.atlassian.com/platform/teamwork-graph/curated-queries/
//
// SPIKE M0 TODO (marked VERIFY): the exact return fields of each curated query must be
// confirmed against the live schema: GET https://<site>/gateway/api/graphql/twg/schema
// Until then we select only __typename and id, which every node has, and every call is
// wrapped so a schema surprise degrades to { available:false } instead of an error screen.
import api from '@forge/api';

const QUERY_PREFIX = 'holdline'; // company-name prefix convention from the docs

export const ari = {
  project: (cloudId, projectId) => `ari:cloud:jira:${cloudId}:project/${projectId}`,
  issue: (cloudId, issueId) => `ari:cloud:jira:${cloudId}:issue/${issueId}`,
  confluencePage: (cloudId, pageId) => `ari:cloud:confluence:${cloudId}:page/${pageId}`,
};

export function accountIdFromUserAri(userAri) {
  const m = /^ari:cloud:identity::user\/(.+)$/.exec(userAri || '');
  return m ? m[1] : null;
}

export function pageIdFromUrl(url) {
  const m = /\/pages\/(\d+)/.exec(url || '');
  return m ? m[1] : null;
}

async function run(query, variables) {
  const res = await api.asUser().requestTeamworkGraph(query, variables);
  const body = await res.json();
  if (body.errors?.length) throw new Error(body.errors.map((e) => e.message).join('; ').slice(0, 300));
  return body.data;
}

const nodes = (conn) => (conn?.edges || []).map((e) => e.node).filter(Boolean);

export async function teamsForProject({ cloudId, projectId }) {
  // VERIFY: field name atlassianTeamsBySpace(spaceAri) per the curated query catalogue.
  const q = `query ${QUERY_PREFIX}_teamsBySpace($spaceAri: ID!) {
    atlassianTeamsBySpace(spaceAri: $spaceAri, first: 25) { edges { node { __typename id } } }
  }`;
  const data = await run(q, { spaceAri: ari.project(cloudId, projectId) });
  const teams = nodes(data.atlassianTeamsBySpace).map((n) => ({ id: n.id, name: n.id }));
  for (const t of teams) t.memberIds = await membersOfTeam(t.id);
  return teams;
}

async function membersOfTeam(teamAri) {
  const q = `query ${QUERY_PREFIX}_teamMembers($teamAri: ID!) {
    atlassianTeamMembers(teamAri: $teamAri, first: 25) { edges { node { __typename id } } }
  }`;
  const data = await run(q, { teamAri });
  return nodes(data.atlassianTeamMembers).map((n) => accountIdFromUserAri(n.id)).filter(Boolean);
}

export async function deploymentsForIssue({ cloudId, issueId }) {
  const q = `query ${QUERY_PREFIX}_deployments($id: ID!) {
    jiraWorkItemLinkedExternalDeployments(id: $id, first: 25) { edges { node { __typename id } } }
  }`;
  const data = await run(q, { id: ari.issue(cloudId, issueId) });
  return nodes(data.jiraWorkItemLinkedExternalDeployments).map((n) => ({ id: n.id, title: n.id }));
}

export async function policyOwners({ cloudId, policyUrl }) {
  const pageId = pageIdFromUrl(policyUrl);
  if (!pageId) return [];
  const q = `query ${QUERY_PREFIX}_pageOwners($id: ID!) {
    confluencePageOwners(id: $id, first: 25) { edges { node { __typename id } } }
  }`;
  const data = await run(q, { id: ari.confluencePage(cloudId, pageId) });
  return nodes(data.confluencePageOwners).map((n) => ({ id: accountIdFromUserAri(n.id) || n.id }));
}

/** Everything the case file wants from the graph, never throwing. */
export async function graphContext({ cloudId, issue, freeze }) {
  const out = { available: true, teams: [], deployments: [], policyOwners: [], pullRequests: [] };
  const errors = [];
  const attempt = async (label, fn, assign) => {
    try { assign(await fn()); } catch (e) { errors.push(`${label}: ${e.message}`); }
  };
  await attempt('teams', () => teamsForProject({ cloudId, projectId: issue.projectId }), (v) => (out.teams = v));
  await attempt('deployments', () => deploymentsForIssue({ cloudId, issueId: issue.id }), (v) => (out.deployments = v));
  if (freeze?.policyUrl) await attempt('policy owners', () => policyOwners({ cloudId, policyUrl: freeze.policyUrl }), (v) => (out.policyOwners = v));
  const gotAnything = out.teams.length || out.deployments.length || out.policyOwners.length;
  if (!gotAnything) {
    out.available = false;
    if (errors.length) out.error = errors.join(' | ').slice(0, 300);
  }
  return out;
}
