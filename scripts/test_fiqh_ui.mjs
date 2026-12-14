import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const html = readFileSync('index.html', 'utf8');
const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
assert.ok(inlineScripts.length >= 2, 'Expected the app config and application scripts.');

for (const [index, match] of inlineScripts.entries()) {
  new vm.Script(match[1], { filename: 'index.html:inline-script-' + (index + 1) });
}

for (const id of [
  'view-fiqh', 'nav-fiqh', 'fiqhBookSelect', 'fiqhSearchInput',
  'fiqhSearchButton', 'fiqhStatus', 'fiqhResults', 'fiqhReaderPanel',
  'fiqhReaderText'
]) {
  assert.ok(html.includes('id="' + id + '"'), 'Missing UI element: ' + id);
}

for (const name of [
  'loadFiqhLibraryUI', 'searchFiqhLibrary', 'openFiqhChunk', 'closeFiqhReader'
]) {
  assert.match(html, new RegExp('function ' + name + '\\s*\\('), 'Missing function: ' + name);
}

assert.match(html, /import\(['"]\.\/library\/index\/fiqh\/reader\.mjs['"]\)/);
assert.match(html, /const views = \\['analyze', 'history', 'kitab', 'fiqh', 'quran', 'settings'\\]/);
assert.ok(html.includes('function splitArabicText'), 'Missing long-text splitter.');
assert.ok(html.includes('MAX_LONG_TEXT_CHARS = 8000'), 'Expected a guarded initial long-text limit.');
assert.ok(html.includes('Menganalisis Bagian '), 'Expected visible per-segment progress.');
assert.ok(html.includes('segmentResults.flatMap'), 'Expected ordered aggregation of word-level results.');

console.log('PASS: ' + inlineScripts.length + ' inline scripts parse; fiqh library UI hooks and reader module path are present.');
