import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';

const html = readFileSync('index.html', 'utf8');
const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
assert.ok(inlineScripts.length >= 2, 'Expected the app config and application scripts.');

for (const [index, match] of inlineScripts.entries()) {
  const tag=match[0].slice(0,match[0].indexOf('>')+1);
  if (/\btype\s*=\s*["']module["']/i.test(tag)) {
    const check=spawnSync(process.execPath,['--input-type=module','--check'],{input:match[1],encoding:'utf8'});
    assert.equal(check.status,0,'Module syntax error: '+check.stderr);
  } else {
    new vm.Script(match[1], { filename: 'index.html:inline-script-' + (index + 1) });
  }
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
assert.match(html, /const views = \['analyze', 'history', 'kitab', 'fiqh', 'quran', 'settings'\]/);
assert.ok(html.includes('function splitArabicText'), 'Missing long-text splitter.');
assert.ok(html.includes('function splitArabicText(text, maxChunkWords = 2)'), 'Arabic analysis must use batches of at most two words.');
const splitter = html.match(/function splitArabicText\(text, maxChunkWords = 2\) \{[\s\S]*?\n        \}/);
assert.ok(splitter, 'Missing two-word batch splitter implementation.');
const splitterContext = {};
vm.runInNewContext(splitter[0] + '\nthis.splitArabicText = splitArabicText;', splitterContext);
assert.deepEqual(Array.from(splitterContext.splitArabicText('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ')), ['بِسْمِ اللَّهِ', 'الرَّحْمَٰنِ الرَّحِيمِ'], 'Arabic text must be split into ordered batches of no more than two whitespace-delimited words.');

assert.ok(html.includes('MAX_LONG_TEXT_CHARS = 8000'), 'Expected a guarded initial long-text limit.');
assert.ok(html.includes('Menganalisis Bagian '), 'Expected visible per-segment progress.');
assert.ok(html.includes('segmentResults.flatMap'), 'Expected ordered aggregation of word-level results.');

console.log('PASS: ' + inlineScripts.length + ' inline scripts parse; fiqh library UI hooks and reader module path are present.');


const countHelper = html.match(/function countArabicWords\(text\) \{[\s\S]*?\n        \}/);
assert.ok(countHelper, 'Missing Arabic word-count validator.');
const countContext = {};
vm.runInNewContext(countHelper[0] + '\nthis.countArabicWords = countArabicWords;', countContext);
const sampleVerse = 'وٱلذين يؤمنون بمآ أنزل إليك ومآ أنزل من قبلك وبٱلاخرة هم يوقنون';
assert.equal(countContext.countArabicWords(sampleVerse), 12, 'The sample Quran verse must be counted as 12 words.');
assert.equal(countContext.countArabicWords('وٱلذين يؤمنون'), 2, 'Two-word input must be counted correctly.');
assert.equal(countContext.countArabicWords('   '), 0, 'Whitespace-only input must be counted as zero.');
assert.ok(html.includes('item.data.words.length >= countArabicWords(rawText)'), 'Incomplete cached analyses must not be reused.');
assert.ok(html.includes('const expectedWordCount = countArabicWords(segment);'), 'AI output must be checked against the actual whitespace-delimited word count.');
