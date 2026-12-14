import test from 'node:test';
import assert from 'node:assert/strict';
import { loadQuran, removeTashkeel } from '../library/quran/reader.mjs';

test('removeTashkeel removes Arabic vowel and Quranic annotation marks but preserves letters', () => {
  assert.equal(removeTashkeel('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'), 'بسم الله الرحمن الرحيم');
  assert.equal(removeTashkeel('قَالُوا۟'), 'قالوا');
  assert.equal(removeTashkeel('إِنَّ'), 'إن');
});

test('Quran corpus has 114 surahs and 6236 ayahs, with non-empty bare Arabic text', async () => {
  const quran = await loadQuran();
  assert.equal(quran.surahs.length, 114);
  assert.equal(quran.surahs.reduce((n, s) => n + s.ayahs.length, 0), 6236);
  for (const surah of quran.surahs) {
    assert.ok(surah.name && surah.nameArabic);
    for (const ayah of surah.ayahs) {
      assert.ok(ayah.text.length > 0, surah.number + ':' + ayah.number);
      assert.doesNotMatch(ayah.text, /[\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]/u);
    }
  }
});
