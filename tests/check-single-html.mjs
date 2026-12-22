// Run after pnpm build: bundle the published library entry and CSS into one HTML string.
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import process from 'node:process';
import { setTimeout } from 'node:timers';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { JSDOM, VirtualConsole } from 'jsdom';

const entry = [
  "import React from 'react';",
  "import { createRoot } from 'react-dom/client';",
  "import { MarkdownView } from './dist/index.js';",
  "createRoot(document.getElementById('root')).render(React.createElement(MarkdownView, {content: '# Bundle check\\n\\n[bad](javascript:alert)'}));",
].join('\n');
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), loader: 'js' },
  bundle: true, write: false, platform: 'browser', format: 'iife', metafile: true,
  define: { 'process.env.NODE_ENV': '"production"' },
});
assert.equal(result.outputFiles.length, 1);
for (const output of Object.values(result.metafile.outputs)) {
  assert.deepEqual(output.imports, [], 'bundle contains runtime imports');
}
const css = await readFile('dist/style.css', 'utf8');
assert.doesNotMatch(css, /@import\s|url\s*\(/i, 'CSS contains external resource references');
const script = result.outputFiles[0].text;
assert.doesNotMatch(script, /<\/script/i, 'inline script would terminate early');
const html = '<!doctype html><html><head><style>' + css + '</style></head><body><div id="root"></div><script>' + script + '</script></body></html>';
const errors = [];
const virtualConsole = new VirtualConsole();
virtualConsole.on('jsdomError', (error) => errors.push(error));
const dom = new JSDOM(html, { runScripts: 'dangerously', virtualConsole });
await new Promise((resolve) => setTimeout(resolve, 100));
assert.deepEqual(errors, []);
assert.equal(dom.window.document.querySelector('h1')?.textContent, 'Bundle check');
assert.equal(dom.window.document.querySelector('a')?.getAttribute('href'), '#');
assert.equal(dom.window.document.querySelectorAll('script[src], link[href], iframe[src]').length, 0);
dom.window.close();
process.stdout.write('single HTML: ' + Buffer.byteLength(html) + ' bytes; bundled imports: 0; jsdom render OK\n');
