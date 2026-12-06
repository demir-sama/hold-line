// Offline manifest validation using the schema bundled with the installed Forge CLI
// (`forge lint` itself needs a login). Usage: node scripts/validate-manifest.mjs
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
const globalRoot = execSync('npm root -g', { encoding: 'utf8' }).trim();
const candidates = [join(globalRoot, '@forge/cli/node_modules/@forge/manifest'), join(process.env.HOME || '', '.local/lib/node_modules/@forge/cli/node_modules/@forge/manifest')];
let mod;
for (const c of candidates) { try { mod = createRequire(import.meta.url)(c); break; } catch {} }
if (!mod) { console.error('Could not find @forge/manifest bundled with @forge/cli'); process.exit(2); }
const res = await mod.validate(false);
const errs = res.errors || [];
console.log(res.success ? 'MANIFEST VALID' : `MANIFEST INVALID (${errs.length})`);
for (const e of errs) console.log(`- ${e.message}${e.reference ? `  [${e.reference}]` : ''}${e.details ? `\n    ${e.details}` : ''}`);
for (const w of res.warnings || []) console.log(`warn: ${w.message}`);
process.exit(res.success ? 0 : 1);
