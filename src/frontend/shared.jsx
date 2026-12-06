import React from 'react';
import { Box, Inline, Stack, Heading, Text, Lozenge, SectionMessage, Spinner, xcss } from '@forge/react';
import { COPY } from '../theme/copy.js';

// Art direction: near-black + amber "hold short" markings. UI Kit only allows Atlassian design
// tokens, so amber is carried by the warning tokens; the near-black comes from dark mode + the logo.
export const holdBar = xcss({ backgroundColor: 'color.background.warning', borderColor: 'color.border.warning', borderStyle: 'solid', borderWidth: 'border.width', borderRadius: 'border.radius', padding: 'space.150' });
export const calmBar = xcss({ backgroundColor: 'color.background.neutral', borderRadius: 'border.radius', padding: 'space.150' });
export const clearBar = xcss({ backgroundColor: 'color.background.success', borderRadius: 'border.radius', padding: 'space.150' });

export const STATE_LOZENGE = { HELD: ['moved', COPY.state.HELD], REQUESTED: ['inprogress', COPY.state.REQUESTED], CLEARED: ['success', COPY.state.CLEARED], NO_FREEZE: ['default', COPY.state.NO_FREEZE] };

export function StateLozenge({ state }) {
  const [appearance, label] = STATE_LOZENGE[state] || STATE_LOZENGE.NO_FREEZE;
  return <Lozenge appearance={appearance} isBold>{label}</Lozenge>;
}

export function Loading({ label = 'Loading' }) {
  return (
    <Inline space="space.100" alignBlock="center">
      <Spinner size="small" label={label} />
      <Text>{label}…</Text>
    </Inline>
  );
}

/** Never a blank screen: any failed call shows this. */
export function Problem({ errors, onRetry }) {
  return (
    <SectionMessage appearance="warning" title="Hold Line could not do that">
      <Stack space="space.100">
        {(errors || ['Unknown problem.']).map((e, i) => <Text key={i}>{e}</Text>)}
        <Text>Nothing was changed.</Text>
      </Stack>
    </SectionMessage>
  );
}

export function fmt(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(+d) ? '' : d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}
