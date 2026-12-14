# Tafsir Analysis Layer — Design Contract

## Purpose
Add a source-grounded tafsir layer to Al-Mu'rib Digital without changing the existing UI, AI endpoint, or production analysis flow.

## Source baseline
- Imported work: تفسير القرآن العظيم, attributed to Isma'il ibn Umar Ibn Kathir (d. 774 AH).
- OpenITI URI: 0774IbnKathir.TafsirQuran.JK000161-ara2.
- Edition metadata: Dar al-Fikr, Beirut, 1401 AH / 1981 CE.
- Digital source license: CC BY-NC-SA 4.0; preserve attribution and non-commercial/share-alike restrictions.
- Text is preserved in 18 consecutive parts. The README states scholarly proofreading and application indexing remain pending.
- The transcription is not a facsimile; printed-edition quotations and page references require independent verification.

## Required analysis layers
1. Quranic locus: surah and ayah range, with exact Quran text where available and independently verified.
2. Tafsir source: exact excerpt from the imported source, source part, stable locator (page marker or other verified anchor), and checksum-backed provenance.
3. Mufassir statement: distinguish Ibn Kathir's own exposition from material he quotes or attributes to earlier authorities.
4. Riwayat: preserve attribution and wording; do not upgrade a reported narration into an authenticated hadith without separate hadith verification.
5. Linguistic analysis: connect relevant nahwu, sarf, qira'at, balaghah, and dalalah only when the tafsir passage or verified scholarly evidence supports the connection.
6. Context: asbab al-nuzul, chronology, munasabah, and siyāq must be sourced; absence of evidence must remain explicit.
7. Comparative tafsir: add other mufassirun only from separately identified, verified sources; do not blend positions.
8. Conclusion: separate direct source statement, cross-source synthesis, and system inference.

## Output and provenance contract
- Never invent a quotation, verse, hadith, attribution, sabab al-nuzul, qira'at, volume, page, or scholarly consensus.
- Every source-derived claim must carry a source identifier and exact locator. Preserve the original Arabic excerpt.
- Keep source text distinct from generated explanation and from inferred analysis.
- If the source locator is not stable or page numbering is unavailable, say so; do not manufacture a page number.
- Record disagreement and multiple interpretations rather than flattening them.
- Grammar alone cannot establish a tafsir or fiqh ruling.
- A single tafsir work is not sufficient to claim a consensus or comprehensive comparison.
- Unverified claims must be labelled pending verification, not presented as established tafsir.

## Development sequence
A. Source inventory, checksum and structural audit.
B. Verse-to-tafsir locator index with exact source offsets and page markers.
C. Tafsir evidence schema and validator.
D. Search/retrieval tests across the full imported work.
E. Human-reviewed benchmark passages before any integration.
F. Only after explicit approval, consider isolated integration. Never modify index.html or production during this preparation phase.

## Current limitations
- Full 18-part source is imported, but scholarly proofreading and application indexing are pending per the repository README.
- Do not claim verse-level coverage until the locator index has been built and audited.
