import React, { useEffect, useState, useCallback } from 'react';
import ForgeReconciler, { Box, Stack, Inline, Heading, Text, Button, Textfield, TextArea, Select, Form, FormSection, Label, Tag, TagGroup, User, SectionMessage, useProductContext } from '@forge/react';
import { invoke } from '@forge/bridge';
import { StateLozenge, Loading, Problem, holdBar, calmBar, clearBar, fmt } from './shared.jsx';
import { COPY } from '../theme/copy.js';

const TTL_OPTIONS = [1, 2, 4, 8, 24].map((h) => ({ label: `${h} hour${h > 1 ? 's' : ''}`, value: h }));

function App() {
  const context = useProductContext();
  const issueKey = context?.extension?.issue?.key;
  const [data, setData] = useState(null);
  const [cf, setCf] = useState(null);
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    if (!issueKey) return;
    const s = await invoke('issueState', { issueKey });
    if (!s.ok) return setProblem(s.errors);
    setProblem(null);
    setData(s);
    const open = s.clearances.find((c) => c.status === 'REQUESTED') || s.clearances.find((c) => c.status === 'CLEARED');
    if (s.state !== 'NO_FREEZE') {
      const c = await invoke('caseFile', { issueKey, requestId: open?.id });
      setCf(c.ok ? c : null);
    } else setCf(null);
  }, [issueKey]);

  useEffect(() => { load().catch(() => setProblem(['Could not reach Hold Line.'])); }, [load]);

  const act = async (name, payload) => {
    setBusy(true);
    const r = await invoke(name, payload).catch(() => ({ ok: false, errors: ['Could not reach Hold Line.'] }));
    setBusy(false);
    if (!r.ok) setProblem(r.errors); else { setProblem(null); setShowForm(false); await load(); }
  };

  if (!issueKey) return <Loading label="Waiting for the issue" />;
  if (problem && !data) return <Problem errors={problem} />;
  if (!data) return <Loading label="Checking the line" />;

  const open = data.clearances.find((c) => c.status === 'REQUESTED');
  const live = data.clearances.find((c) => c.status === 'CLEARED');
  const bar = data.state === 'HELD' ? holdBar : data.state === 'CLEARED' ? clearBar : calmBar;
  const iCanDecide = open && cf?.approvals?.approvers?.includes(data.me) && (open.requestedBy !== data.me || data.freeze?.demo === true);

  return (
    <Stack space="space.200">
      <Box xcss={bar}>
        <Stack space="space.100">
          <Inline space="space.100" alignBlock="center"><StateLozenge state={data.state} /><Text weight="bold">{COPY.headline[data.state]}</Text></Inline>
          {data.freeze && <Text>{data.freeze.name}: until {fmt(data.freeze.endsAt)}. Held: {(data.freeze.heldStatusNames || []).join(', ') || 'selected statuses'}.</Text>}
          {live && <Text>Clearance {live.id} expires {fmt(live.expiresAt)}. It is used up by the first move across the line.</Text>}
        </Stack>
      </Box>

      {problem && <Problem errors={problem} />}

      {cf && (
        <Stack space="space.100">
          <Heading size="small">Case file</Heading>
          {cf.caseFile.sections.map((s) => (
            <Stack key={s.title} space="space.050">
              <Text weight="bold">{s.title}</Text>
              {s.lines.map((l, i) => <Text key={i}>{l}</Text>)}
            </Stack>
          ))}
          {cf.approvals.approvers.length > 0 && (
            <Stack space="space.050">
              <Text weight="bold">Who can clear this ({cf.approvals.sourceLabel || cf.approvals.source})</Text>
              <Inline space="space.100" shouldWrap>{cf.approvals.approvers.map((id) => <User key={id} accountId={id} />)}</Inline>
            </Stack>
          )}
          {cf.caseFile.dataNotes.map((n, i) => <Text key={i} size="small">{n}</Text>)}
        </Stack>
      )}

      {data.state === 'HELD' && !showForm && <Button appearance="primary" onClick={() => setShowForm(true)}>Request a clearance</Button>}
      {showForm && <RequestForm busy={busy} onCancel={() => setShowForm(false)} onSubmit={(v) => act('requestException', { issueKey, ...v })} />}

      {iCanDecide && <DecideBar busy={busy} onApprove={(ttlHours) => act('decide', { requestId: open.id, approve: true, ttlHours })} onRefuse={(note) => act('decide', { requestId: open.id, approve: false, note })} />}
      {open && !iCanDecide && <Text>Waiting on a listed owner. You cannot clear your own request.</Text>}
    </Stack>
  );
}

function RequestForm({ onSubmit, onCancel, busy }) {
  const [v, setV] = useState({ reason: '', risk: '', rollback: '', ttlHours: 4 });
  const set = (k) => (e) => setV({ ...v, [k]: e?.target ? e.target.value : e });
  const ok = v.reason.trim().length >= 10;
  return (
    <Stack space="space.100">
      <Label labelFor="reason">Why must this cross the line?</Label>
      <TextArea id="reason" value={v.reason} onChange={set('reason')} placeholder="At least 10 characters" />
      <Label labelFor="risk">Risk if it waits</Label>
      <TextArea id="risk" value={v.risk} onChange={set('risk')} />
      <Label labelFor="rb">Rollback plan</Label>
      <TextArea id="rb" value={v.rollback} onChange={set('rollback')} />
      <Label labelFor="ttl">Clearance lasts</Label>
      <Select inputId="ttl" options={TTL_OPTIONS} defaultValue={TTL_OPTIONS[2]} onChange={(o) => setV({ ...v, ttlHours: o.value })} />
      <Inline space="space.100">
        <Button appearance="primary" isDisabled={!ok || busy} onClick={() => onSubmit(v)}>{busy ? 'Sending…' : 'Send to the owners'}</Button>
        <Button appearance="subtle" onClick={onCancel}>Cancel</Button>
      </Inline>
    </Stack>
  );
}

function DecideBar({ onApprove, onRefuse, busy }) {
  const [note, setNote] = useState('');
  return (
    <Stack space="space.100">
      <Heading size="small">Your decision</Heading>
      <Inline space="space.100">
        <Button appearance="primary" isDisabled={busy} onClick={() => onApprove(4)}>Clear for 4 hours</Button>
        <Button isDisabled={busy} onClick={() => onApprove(1)}>Clear for 1 hour</Button>
      </Inline>
      <Textfield value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason, if refusing (required)" />
      <Button appearance="danger" isDisabled={busy || note.trim().length < 3} onClick={() => onRefuse(note)}>Refuse</Button>
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
