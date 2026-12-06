// Renders manifest.yml from manifest.template.yml + variants/<name>.json.
// Usage: node scripts/render-manifest.mjs judging|marketplace
// The app id placeholder is kept until `forge register` has produced a real id, so the file always
// renders; `forge lint` / `forge deploy` will complain about a placeholder id, which is correct.
import { readFileSync, writeFileSync } from 'node:fs';
const name = process.argv[2];
if (!['judging', 'marketplace'].includes(name)) { console.error('usage: render-manifest.mjs judging|marketplace'); process.exit(2); }
const root = new URL('../', import.meta.url);
const variant = JSON.parse(readFileSync(new URL(`variants/${name}.json`, root), 'utf8'));
const tpl = readFileSync(new URL('manifest.template.yml', root), 'utf8');
const appId = process.env.HL_APP_ID || variant.appId;
// app.rovo metadata becomes mandatory for rovo:mcp apps on 5 Jan 2027, but Forge CLI 16.0.0's bundled
// schema (checked 6 Dec 2026) still rejects it. So it is off by default and switched on with
// HL_APP_ROVO=1 once the CLI accepts it (re-check `node scripts/validate-manifest.mjs` after a CLI upgrade).
const appRovo = process.env.HL_APP_ROVO === '1' ? readFileSync(new URL('variants/app-rovo.yml', root), 'utf8').trimEnd() : '  # app.rovo metadata: off (HL_APP_ROVO=1 to include; see scripts/render-manifest.mjs)';
const out = `# GENERATED from manifest.template.yml + variants/${name}.json by scripts/render-manifest.mjs. Do not edit.\n` + tpl.replace('{{APP_ID}}', appId).replace('{{APP_ROVO}}', appRovo);
writeFileSync(new URL('manifest.yml', root), out);
console.log(`manifest.yml rendered for variant "${name}" (app id: ${appId.startsWith('PLACEHOLDER') ? 'placeholder' : appId})`);
