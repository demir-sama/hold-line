// Turns docs/privacy-policy.md and docs/support.md into static pages under site/ for hosting (e.g. Vercel).
// Uses markdown-it (dev dependency of vitest's tree, installed explicitly in package.json).
import { readFileSync, writeFileSync } from 'node:fs';
import MarkdownIt from 'markdown-it';
const md = new MarkdownIt({ html: false, linkify: true });
const shell = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>:root{color-scheme:dark}body{margin:0;background:#0b0b0c;color:#f5f0e6;font:17px/1.65 system-ui,Helvetica,Arial,sans-serif}main{max-width:760px;margin:0 auto;padding:40px 24px}a{color:#ffb000}h1,h2{letter-spacing:.02em}h1{border-bottom:6px solid #ffb000;display:inline-block;padding-bottom:6px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #3a3a3d;padding:8px;text-align:left;vertical-align:top}code{background:#1c1c1f;padding:1px 5px;border-radius:4px}</style></head><body><main><p><a href="index.html">&larr; Hold Line</a></p>${body}</main></body></html>`;
const support = process.env.SUPPORT_URL || 'https://github.com/demir-sama/hold-line/issues';
for (const [src, out, title] of [['privacy-policy', 'privacy', 'Hold Line Privacy Policy'], ['support', 'support', 'Hold Line Support']]) {
  const text = readFileSync(new URL(`../docs/${src}.md`, import.meta.url), 'utf8').replaceAll('{{SUPPORT_URL}}', support).replace(/\]\(\.\/privacy-policy\.md\)/g, '](privacy.html)');
  writeFileSync(new URL(`../site/${out}.html`, import.meta.url), shell(title, md.render(text)));
}
console.log('site/ built');
