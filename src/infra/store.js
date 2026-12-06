// Forge hosted key-value storage. Everything the app persists lives here: nothing leaves Atlassian.
// Privacy rule: store opaque Atlassian accountIds only, never names, emails or avatars.
import { kvs, WhereConditions } from '@forge/kvs';

const K = {
  freezes: 'freezes',
  seq: 'seq',
  clr: (issueKey) => `clr:${issueKey}`,
  req: (id) => `req:${id}`,
  audit: (ts, n) => `audit:${ts}:${n}`,
  demo: 'demo:meta',
  acct: (id) => `acct:${id}`,
};

export async function getFreezes() {
  return (await kvs.get(K.freezes)) || [];
}
export async function saveFreezes(list) {
  await kvs.set(K.freezes, list);
}
export async function upsertFreeze(freeze) {
  const list = await getFreezes();
  const i = list.findIndex((f) => f.id === freeze.id);
  if (i >= 0) list[i] = freeze;
  else list.push(freeze);
  await saveFreezes(list);
  return freeze;
}
export async function removeFreeze(id) {
  await saveFreezes((await getFreezes()).filter((f) => f.id !== id));
}

export async function nextSeq() {
  const n = ((await kvs.get(K.seq)) || 0) + 1;
  await kvs.set(K.seq, n);
  return n;
}

export async function getClearances(issueKey) {
  return (await kvs.get(K.clr(issueKey))) || [];
}
export async function saveClearance(c) {
  const list = await getClearances(c.issueKey);
  const i = list.findIndex((x) => x.id === c.id);
  if (i >= 0) list[i] = c;
  else list.push(c);
  await kvs.set(K.clr(c.issueKey), list);
  await kvs.set(K.req(c.id), c.issueKey);
  // Track which accounts we reference, for the personal-data reporting job.
  for (const id of [c.requestedBy, c.clearedBy, c.refusedBy]) if (id && !id.startsWith('demo:')) await touchAccount(id);
  return c;
}
export async function findClearance(id) {
  const issueKey = await kvs.get(K.req(id));
  if (!issueKey) return null;
  return (await getClearances(issueKey)).find((c) => c.id === id) || null;
}

export async function appendAudit(entry) {
  const ts = String(Date.now()).padStart(15, '0');
  await kvs.set(K.audit(ts, Math.random().toString(36).slice(2, 6)), entry);
  if (entry.actor && !String(entry.actor).startsWith('demo:')) await touchAccount(entry.actor);
}
export async function listAudit(limit = 50) {
  const out = [];
  let cursor;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith('audit:')).limit(100);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany();
    out.push(...page.results.map((r) => r.value));
    cursor = page.nextCursor;
  } while (cursor && out.length < 500);
  return out.sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, limit);
}

export async function getDemoMeta() {
  return (await kvs.get(K.demo)) || null;
}
export async function setDemoMeta(m) {
  await kvs.set(K.demo, m);
}

export async function touchAccount(accountId) {
  await kvs.set(K.acct(accountId), { accountId, updatedAt: new Date().toISOString() });
}
export async function listAccounts() {
  const out = [];
  let cursor;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith('acct:')).limit(100);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany();
    out.push(...page.results.map((r) => r.value));
    cursor = page.nextCursor;
  } while (cursor);
  return out;
}
export async function eraseAccount(accountId) {
  await kvs.delete(K.acct(accountId));
  // Audit and clearance rows keep the opaque id only; erasing means replacing it.
  for (const c of await listAllClearances()) {
    let changed = false;
    for (const f of ['requestedBy', 'clearedBy', 'refusedBy']) {
      if (c[f] === accountId) { c[f] = 'erased:account-closed'; changed = true; }
    }
    if (changed) await kvs.set(K.clr(c.issueKey), (await getClearances(c.issueKey)).map((x) => (x.id === c.id ? c : x)));
  }
}
async function listAllClearances() {
  const out = [];
  let cursor;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith('clr:')).limit(100);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany();
    for (const r of page.results) out.push(...r.value);
    cursor = page.nextCursor;
  } while (cursor);
  return out;
}

export async function resetAll() {
  for (const prefix of ['clr:', 'req:', 'audit:', 'demo:']) {
    let cursor;
    do {
      let q = kvs.query().where('key', WhereConditions.beginsWith(prefix)).limit(100);
      if (cursor) q = q.cursor(cursor);
      const page = await q.getMany();
      for (const r of page.results) await kvs.delete(r.key);
      cursor = page.nextCursor;
    } while (cursor);
  }
  await kvs.delete(K.freezes);
}

/** Used by the uninstall hook: delete every key this app owns. */
export async function eraseEverything() {
  await resetAll();
  for (const prefix of ['acct:']) {
    let cursor;
    do {
      let q = kvs.query().where('key', WhereConditions.beginsWith(prefix)).limit(100);
      if (cursor) q = q.cursor(cursor);
      const page = await q.getMany();
      for (const r of page.results) await kvs.delete(r.key);
      cursor = page.nextCursor;
    } while (cursor);
  }
  await kvs.delete(K.seq);
}
