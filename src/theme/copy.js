// Voice: air-traffic "hold short". Calm, exact, short sentences. No jokes in error text.
export const COPY = {
  state: { HELD: 'HOLD SHORT', REQUESTED: 'CLEARANCE REQUESTED', CLEARED: 'CLEARED TO CROSS', NO_FREEZE: 'NO FREEZE' },
  headline: {
    HELD: 'This change is held short of the line.',
    REQUESTED: 'A clearance request is with the owners.',
    CLEARED: 'Cleared to cross, once, until the time below.',
    NO_FREEZE: 'No freeze covers this issue.',
  },
  tagline: 'The freeze that knows who to ask.',
  emptyFreeze: 'No freeze declared yet. Declare one, or load the Northwind Freight demo.',
};
