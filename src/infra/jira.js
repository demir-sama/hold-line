// Jira REST helpers. Server-side only. asApp for system writes (audit comments, seed),
// asUser where the caller's own permissions must apply.
import api, { route } from '@forge/api';

async function json(res, what) {
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    const e = new Error(`${what} failed: ${res.status} ${body.slice(0, 200)}`);
    e.status = res.status;
    throw e;
  }
  return res.status === 204 ? null : res.json();
}

export async function getIssue(issueKey, as = 'app') {
  const call = as === 'user' ? api.asUser() : api.asApp();
  const res = await call.requestJira(route`/rest/api/3/issue/${issueKey}?fields=summary,status,assignee,project,issuetype`);
  const d = await json(res, `get issue ${issueKey}`);
  return {
    id: d.id,
    key: d.key,
    summary: d.fields.summary,
    statusId: d.fields.status?.id,
    statusName: d.fields.status?.name,
    assigneeId: d.fields.assignee?.accountId,
    assigneeLabel: d.fields.assignee?.displayName, // display only, never stored
    projectKey: d.fields.project?.key,
    projectId: d.fields.project?.id,
  };
}

export async function getProject(keyOrId) {
  const res = await api.asApp().requestJira(route`/rest/api/3/project/${keyOrId}`);
  const d = await json(res, `get project ${keyOrId}`);
  return { id: d.id, key: d.key, name: d.name, leadId: d.lead?.accountId };
}

export async function getProjectStatuses(projectKey) {
  const res = await api.asApp().requestJira(route`/rest/api/3/project/${projectKey}/statuses`);
  const types = await json(res, 'project statuses');
  const map = new Map();
  for (const t of types) for (const s of t.statuses) map.set(s.id, { id: s.id, name: s.name });
  return [...map.values()];
}

export async function addComment(issueKey, adfBody) {
  const res = await api.asApp().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: adfBody }),
  });
  return json(res, 'add comment');
}

export async function createIssue({ projectKey, summary, issueTypeName = 'Task', fixVersionName }) {
  const fields = { project: { key: projectKey }, summary, issuetype: { name: issueTypeName } };
  if (fixVersionName) fields.fixVersions = [{ name: fixVersionName }];
  const res = await api.asApp().requestJira(route`/rest/api/3/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  });
  return json(res, 'create issue');
}

export async function ensureVersion({ projectId, name }) {
  const list = await json(await api.asApp().requestJira(route`/rest/api/3/project/${projectId}/versions`), 'list versions');
  const found = list.find((v) => v.name === name);
  if (found) return found;
  const res = await api.asApp().requestJira(route`/rest/api/3/version`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, projectId: Number(projectId), description: 'Synthetic demo release (Northwind Freight)' }),
  });
  return json(res, 'create version');
}

export async function unreleaseVersion(versionId) {
  const res = await api.asApp().requestJira(route`/rest/api/3/version/${versionId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ released: false }),
  });
  return json(res, 'unrelease version');
}

export async function listProjects() {
  const res = await api.asApp().requestJira(route`/rest/api/3/project/search?maxResults=50&orderBy=name`);
  const d = await json(res, 'list projects');
  return d.values.map((p) => ({ id: p.id, key: p.key, name: p.name, style: p.style }));
}
