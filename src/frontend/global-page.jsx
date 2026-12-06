import React, { useEffect, useState, useCallback } from 'react';
import ForgeReconciler, { Box, Stack, Inline, Heading, Text, Button, Select, Textfield, TextArea, Label, Tabs, Tab, TabList, TabPanel, DynamicTable, Lozenge, SectionMessage, Image, Tag, DatePicker } from '@forge/react';
import { invoke } from '@forge/bridge';
import { Loading, Problem, holdBar, calmBar, fmt } from './shared.jsx';
import { COPY } from '../theme/copy.js';
import { LOGO_DATA_URI } from '../theme/logo-data.js';

function Header({ about }) {
  return (
    <Inline space="space.200" alignBlock="center">
      <Image src={LOGO_DATA_URI} alt="Hold Line mark: an amber hold-short line" width={56} height={56} />
      <Stack space="space.0">
        <Heading size="large">Hold Line</Heading>
        <Text>{COPY.tagline}</Text>
      </Stack>
      {about?.variant === 'judging' && <Tag text="Judging copy" color="yellow" />}
    </Inline>
  );
}

function App() {
  const [about, setAbout] = useState(null);
  const [setup, setSetup] = useState(null);
  const [audit, setAudit] = useState([]);
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    const [a, s, au] = await Promise.all([invoke('about'), invoke('setup'), invoke('audit')]);
    setAbout(a.ok ? a : null);
    if (!s.ok) return setProblem(s.errors);
    setProblem(null); setSetup(s); setAudit(au.ok ? au.entries : []);
  }, []);
  useEffect(() => { load().catch(() => setProblem(['Could not reach Hold Line.'])); }, [load]);

  const act = async (name, payload, okMsg) => {
    setBusy(true); setMsg(null);
    const r = await invoke(name, payload).catch(() => ({ ok: false, errors: ['Could not reach Hold Line.'] }));
    setBusy(false);
    if (!r.ok) setProblem(r.errors); else { setProblem(null); setMsg(okMsg(r)); await load(); }
  };

  if (!setup && !problem) return <Loading label="Opening Hold Line" />;
  if (!setup) return <Stack space="space.200"><Header about={about} /><Problem errors={problem} /></Stack>;

  return (
    <Stack space="space.200">
      <Header about={about} />
      {problem && <Problem errors={problem} />}
      {msg && <SectionMessage appearance="success" title="Done"><Text>{msg}</Text></SectionMessage>}
      <Tabs id="hl-tabs">
        <TabList><Tab>Freezes</Tab><Tab>Demo data</Tab><Tab>Audit log</Tab></TabList>
        <TabPanel><Freezes setup={setup} /></TabPanel>
        <TabPanel><Demo setup={setup} busy={busy} onSeed={(projectKey) => act('seedDemo', { projectKey }, (r) => `Seeded ${r.issueKeys.length} Northwind Freight issues in ${r.projectKey}. Open ${r.issueKeys[0]} and look at the Hold Line panel.`)} onReset={() => act('resetDemo', {}, (r) => r.note)} /></TabPanel>
        <TabPanel><Audit rows={audit} /></TabPanel>
      </Tabs>
    </Stack>
  );
}

function Freezes({ setup }) {
  if (!setup.freezes.length) return <Box xcss={calmBar}><Text>{COPY.emptyFreeze}</Text></Box>;
  const head = { cells: ['Freeze', 'Projects', 'Starts', 'Ends'].map((c) => ({ key: c, content: c })) };
  const rows = setup.freezes.map((f) => ({ key: f.id, cells: [f.name, (f.projectKeys || []).join(', '), fmt(f.startsAt), fmt(f.endsAt)].map((c, i) => ({ key: i, content: c })) }));
  return <DynamicTable head={head} rows={rows} />;
}

function Demo({ setup, busy, onSeed, onReset }) {
  const [project, setProject] = useState(null);
  const options = setup.projects.map((p) => ({ label: `${p.name} (${p.key})`, value: p.key }));
  return (
    <Stack space="space.150">
      <Box xcss={holdBar}><Text>Loads a made-up logistics company, Northwind Freight: eight tasks, a peak-season freeze, and one clearance request waiting on the owners. Pick a project that has a Done status and that uses a workflow where you have added the Hold Line validator.</Text></Box>
      {setup.demo && <Text>Seeded in {setup.demo.projectKey} on {fmt(setup.demo.seededAt)}: {setup.demo.issueKeys.join(', ')}</Text>}
      <Label labelFor="proj">Project</Label>
      <Select inputId="proj" options={options} placeholder="Choose a project" onChange={(o) => setProject(o.value)} />
      <Inline space="space.100">
        <Button appearance="primary" isDisabled={!project || busy} onClick={() => onSeed(project)}>{busy ? 'Working…' : 'Seed demo data'}</Button>
        <Button appearance="danger" isDisabled={busy} onClick={onReset}>Reset Hold Line data</Button>
      </Inline>
    </Stack>
  );
}

function Audit({ rows }) {
  if (!rows.length) return <Box xcss={calmBar}><Text>No events yet. Every block, request, clearance and refusal lands here.</Text></Box>;
  const head = { cells: ['When', 'What'].map((c) => ({ key: c, content: c })) };
  const body = rows.map((r, i) => ({ key: String(i), cells: [{ key: 'w', content: fmt(r.at) }, { key: 't', content: r.text }] }));
  return <DynamicTable head={head} rows={body} />;
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
