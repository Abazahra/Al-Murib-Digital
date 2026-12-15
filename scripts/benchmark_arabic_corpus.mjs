import fs from "node:fs";
import path from "node:path";
import { normalizeArabicToken, buildLexiconIndex, lookupArabicToken } from "../library/analysis/arabic-lexicon.mjs";
import { collectUnknownArabicForms } from "../library/analysis/arabic-candidate-miner.mjs";
import { buildCorpusCandidateReport } from "../library/analysis/corpus-candidate-report.mjs";
import { ARABIC_FUNCTION_WORDS } from "../library/analysis/arabic-function-words.mjs";
import { ARABIC_CORPUS_LEXEMES } from "../library/analysis/arabic-corpus-lexemes.mjs";

const root = process.cwd();
const catalog = JSON.parse(fs.readFileSync(path.join(root, "library/index/fiqh/catalog.json"), "utf8"));
const lexicon = [
  { id:"kataba", lemma:"كَتَبَ", root:["ك","ت","ب"], rootClass:"sound", surfaceForms:["يَكْتُبُ"], evidence:"curated-paradigm" },
  { id:"wasala", lemma:"وَصَلَ", root:["و","ص","ل"], rootClass:"assimilated", surfaceForms:["يَصِلُ"], evidence:"curated-paradigm" },
  { id:"qaala", lemma:"قَالَ", root:["ق","و","ل"], rootClass:"hollow", surfaceForms:["يَقُولُ"], evidence:"curated-paradigm" },
  { id:"ramā", lemma:"رَمَى", root:["ر","م","ي"], rootClass:"defective", surfaceForms:["يَرْمِي"], evidence:"curated-paradigm" },
  { id:"nasiya", lemma:"نَسِيَ", root:["ن","س","ي"], rootClass:"defective", surfaceForms:["يَنْسَى"], evidence:"curated-paradigm" },
  { id:"saa", lemma:"سَعَى", root:["س","ع","ي"], rootClass:"defective", surfaceForms:["يَسْعَى"], evidence:"curated-paradigm" },
  { id:"yasira", lemma:"يَسِرَ", root:["ي","س","ر"], rootClass:"assimilated", surfaceForms:["يَيْسِرُ"], evidence:"lexical-pair" }
];
const index = buildLexiconIndex([...lexicon, ...ARABIC_FUNCTION_WORDS, ...ARABIC_CORPUS_LEXEMES]);
const arabicWord = /[\u0621-\u064A\u064B-\u065F\u0670\u0640\u066E-\u06D3]+/gu;
const totals = { books:0, files:0, curatedVerbEntries:lexicon.length, curatedFunctionWordEntries:ARABIC_FUNCTION_WORDS.length, corpusSurfaceEntries:ARABIC_CORPUS_LEXEMES.length, totalLexiconEntries:lexicon.length + ARABIC_FUNCTION_WORDS.length + ARABIC_CORPUS_LEXEMES.length, arabicTokens:0, uniqueSurfaceForms:0, matchedOccurrences:0, matchedUniqueForms:0, ambiguousOccurrences:0, ambiguousUniqueForms:0, unknownOccurrences:0, unknownUniqueForms:0 };
const unique = new Set();
const sourceTexts = [];
const sourceRecords = [];
const matched = new Set();
const ambiguous = new Set();
const unknown = new Set();

for (const book of catalog.books) {
  totals.books++;
  for (const part of book.reader_source_parts) {
    const file = path.join(root, part.path);
    if (!fs.existsSync(file)) throw new Error("Sumber korpus tidak ditemukan: " + part.path);
    const source = fs.readFileSync(file, "utf8");
    sourceTexts.push(source);
    sourceRecords.push({ sourceId: part.path, text: source });
    const words = source.match(arabicWord) ?? [];
    totals.files++;
    for (const surface of words) {
      const key = normalizeArabicToken(surface);
      if (!key) continue;
      totals.arabicTokens++;
      unique.add(key);
      const result = lookupArabicToken(surface, index);
      if (result.status === "matched") {
        totals.matchedOccurrences++;
        matched.add(key);
      } else if (result.status === "ambiguous") {
        totals.ambiguousOccurrences++;
        ambiguous.add(key);
      } else if (result.status === "unknown") {
        totals.unknownOccurrences++;
        unknown.add(key);
      }
    }
  }
}
totals.uniqueSurfaceForms = unique.size;
totals.matchedUniqueForms = matched.size;
totals.ambiguousUniqueForms = ambiguous.size;
totals.unknownUniqueForms = unknown.size;
totals.matchRateByOccurrence = totals.arabicTokens ? Number((totals.matchedOccurrences / totals.arabicTokens * 100).toFixed(4)) : 0;
totals.matchRateByUniqueForm = totals.uniqueSurfaceForms ? Number((totals.matchedUniqueForms / totals.uniqueSurfaceForms * 100).toFixed(4)) : 0;
totals.ambiguousRateByOccurrence = totals.arabicTokens ? Number((totals.ambiguousOccurrences / totals.arabicTokens * 100).toFixed(4)) : 0;
totals.topUnknownForms = collectUnknownArabicForms(sourceTexts, index, { limit: 100 });
totals.topUnknownContextCandidates = buildCorpusCandidateReport(sourceRecords, index, { limit: 30, contextRadius: 80, examplesPerSource: 2 });
console.log("CORPUS COVERAGE BASELINE (curated seed lexicon; not linguistic accuracy)");
console.log(JSON.stringify(totals, null, 2));
console.log("Interpretasi: hasil ini mengukur kecocokan bentuk permukaan dengan entri awal, bukan cakupan semua akar atau keberhasilan analisis nahwu-sharaf.");
// Corpus surface lexemes remain intentionally rootless until independently reviewed.
