// One codebase, two Forge apps. The Forge app id differs per variant (see variants/*.json
// and scripts/render-manifest.mjs). Runtime behaviour differences are driven by one env var.
//   forge variables set --environment production HL_VARIANT judging|marketplace
export function variant() {
  const v = (process.env.HL_VARIANT || 'judging').toLowerCase();
  return v === 'marketplace' ? 'marketplace' : 'judging';
}

export const BRAND = Object.freeze({
  name: 'Hold Line',
  listingName: 'Hold Line for Jira',
  tagline: 'The freeze that knows who to ask.',
  credit: 'Built by Demir (demir-sama)',
});

export function isMarketplace() {
  return variant() === 'marketplace';
}
