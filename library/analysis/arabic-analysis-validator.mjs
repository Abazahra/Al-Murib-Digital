/**
 * Standalone structural validator for scholarly Arabic analysis.
 *
 * This module validates shape, traceability metadata, and explicit uncertainty.
 * It does NOT prove that an i'rab, tashkil, citation, or legal inference is correct.
 * It is intentionally not imported by index.html or the legacy analysis flow.
 */

const CONFIDENCE_LEVELS = new Set(["high", "medium", "low", "undetermined"]);
const SOURCE_TYPES = new Set(["primary_text", "grammar_reference", "lexicon", "tafsir", "hadith", "fiqh", "usul", "other"]);
const ARABIC_RE = /[\u0600-\u06FF]/u;

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function nonEmpty(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function addError(errors, path, message) {
  errors.push({ path, message });
}

function addWarning(warnings, path, message) {
  warnings.push({ path, message });
}

// Compare Arabic tokens without tashkeel or tatweel while preserving letters and order.
function normalizeArabicToken(value) {
  return value
    .normalize("NFC")
    .replace(/[\\u064B-\\u065F\\u0670\\u0640]/gu, "");
}

function tokenizeArabic(value) {
  if (!nonEmpty(value)) return [];
  return value.trim().split(/\\s+/u).map(normalizeArabicToken);
}

/**
 * Expected object shape:
 * {
 *   schemaVersion: 1,
 *   text: { original, vocalized, translation, sentenceType, confidence, contextNote },
 *   words: [{ index, original, vocalized, lemma, root, category, morphology,
 *             syntax: { role, caseOrState, sign, governingFactor, rationale,
 *                       confidence, alternatives: [{description, rationale}] },
 *             contextualMeaning }],
 *   structure: { description, rationale, alternatives: [] },
 *   rhetoric: [{ field, observation, textualIndicator, interpretation, confidence }],
 *   semantics: [{ type, claim, textualBasis, limits, confidence }],
 *   legalReasoning: { status, explanation, steps: [], conclusionLimits },
 *   references: [{ type, title, author, locator, quotation, verificationStatus,
 *                  verificationNote, sourceUrl }]
 * }
 */
export function validateArabicAnalysis(input) {
  const errors = [];
  const warnings = [];

  if (!isObject(input)) {
    return {
      valid: false,
      errors: [{ path: "$", message: "Hasil analisis harus berupa objek." }],
      warnings
    };
  }

  if (input.schemaVersion !== 1) {
    addError(errors, "schemaVersion", "schemaVersion harus bernilai 1.");
  }

  const text = input.text;
  if (!isObject(text)) {
    addError(errors, "text", "Bagian text wajib berupa objek.");
  } else {
    for (const field of ["original", "vocalized", "translation", "sentenceType"]) {
      if (!nonEmpty(text[field])) addError(errors, `text.${field}`, "Kolom wajib diisi.");
    }
    if (nonEmpty(text.original) && !ARABIC_RE.test(text.original)) {
      addWarning(warnings, "text.original", "Teks asli tidak terdeteksi mengandung karakter Arab; periksa masukan.");
    }
    if (nonEmpty(text.vocalized) && !ARABIC_RE.test(text.vocalized)) {
      addError(errors, "text.vocalized", "Teks berharakat harus memuat karakter Arab.");
    }
    if (text.confidence !== undefined && !CONFIDENCE_LEVELS.has(text.confidence)) {
      addError(errors, "text.confidence", "Gunakan high, medium, low, atau undetermined.");
    }
    if (text.contextNote === undefined) {
      addWarning(warnings, "text.contextNote", "Catatan konteks belum disediakan; sistem tidak boleh mengasumsikan konteks yang tidak ada.");
    }
  }

  if (isObject(text) && Array.isArray(input.words) && input.words.length > 0) {
    const originalTokens = tokenizeArabic(text.original);
    const vocalizedTokens = tokenizeArabic(text.vocalized);
    const wordTokens = input.words.map(word =>
      isObject(word) && nonEmpty(word.original) ? normalizeArabicToken(word.original) : null
    );

    if (originalTokens.length !== input.words.length) {
      addError(errors, "words", "Jumlah token words harus sama dengan jumlah token pada text.original.");
    }
    if (wordTokens.some((token, index) => token !== originalTokens[index])) {
      addError(errors, "words", "Urutan dan ejaan original setiap token harus cocok dengan text.original.");
    }
    if (vocalizedTokens.length !== originalTokens.length ||
        vocalizedTokens.some((token, index) => token !== originalTokens[index])) {
      addError(errors, "text.vocalized", "Token text.vocalized harus sejajar dengan text.original setelah harakat dan tatweel diabaikan.");
    }
  }

  if (!Array.isArray(input.words) || input.words.length === 0) {
    addError(errors, "words", "Analisis kata wajib berupa array yang tidak kosong.");
  } else {
    input.words.forEach((word, index) => {
      const path = `words[${index}]`;
      if (!isObject(word)) {
        addError(errors, path, "Setiap unsur words harus berupa objek.");
        return;
      }
      if (!Number.isInteger(word.index) || word.index < 0) {
        addError(errors, `${path}.index`, "Index token harus bilangan bulat mulai dari 0.");
      }
      for (const field of ["original", "vocalized", "category", "contextualMeaning"]) {
        if (!nonEmpty(word[field])) addError(errors, `${path}.${field}`, "Kolom wajib diisi.");
      }
      if (nonEmpty(word.vocalized) && !ARABIC_RE.test(word.vocalized)) {
        addError(errors, `${path}.vocalized`, "Bentuk token berharakat harus memuat karakter Arab.");
      }
      if (word.root === undefined || word.root === null) {
        addWarning(warnings, `${path}.root`, "Akar kata belum dinyatakan; gunakan alasan eksplisit jika tidak dapat ditentukan.");
      }
      if (!nonEmpty(word.lemma) && !nonEmpty(word.rootReason)) {
        addWarning(warnings, `${path}.lemma`, "Lema atau alasan ketidakpastian lema belum tersedia.");
      }
      if (!isObject(word.morphology)) {
        addError(errors, `${path}.morphology`, "Analisis sharaf wajib berupa objek, atau nyatakan alasan bentuk tidak dapat dianalisis.");
      } else if (!nonEmpty(word.morphology.summary) && !nonEmpty(word.morphology.limitation)) {
        addError(errors, `${path}.morphology`, "Isi ringkasan sharaf atau keterbatasan analisis.");
      }
      if (!isObject(word.syntax)) {
        addError(errors, `${path}.syntax`, "Analisis nahwu wajib berupa objek.");
      } else {
        for (const field of ["role", "caseOrState", "sign", "governingFactor", "rationale"]) {
          if (!nonEmpty(word.syntax[field])) {
            addError(errors, `${path}.syntax.${field}`, "Kolom wajib diisi; gunakan keterangan eksplisit bila tidak berlaku.");
          }
        }
        if (word.syntax.confidence !== undefined && !CONFIDENCE_LEVELS.has(word.syntax.confidence)) {
          addError(errors, `${path}.syntax.confidence`, "Tingkat keyakinan tidak dikenal.");
        }
        if (word.syntax.confidence === "undetermined" &&
            (!Array.isArray(word.syntax.alternatives) || word.syntax.alternatives.length < 2)) {
          addError(errors, `${path}.syntax.alternatives`, "Analisis kata yang belum pasti wajib menyajikan sekurang-kurangnya dua alternatif beralasan.");
        }
        if (word.syntax.alternatives !== undefined && !Array.isArray(word.syntax.alternatives)) {
          addError(errors, `${path}.syntax.alternatives`, "Alternatif i'rab harus berupa array.");
        } else if (Array.isArray(word.syntax.alternatives)) {
          word.syntax.alternatives.forEach((alternative, altIndex) => {
            if (!isObject(alternative) || !nonEmpty(alternative.description) || !nonEmpty(alternative.rationale)) {
              addError(errors, `${path}.syntax.alternatives[${altIndex}]`, "Setiap alternatif wajib memiliki description dan rationale.");
            }
          });
        }
      }
    });
  }

  if (isObject(text) && text.confidence === "undetermined" &&
      (!isObject(input.structure) || !Array.isArray(input.structure.alternatives) || input.structure.alternatives.length < 2)) {
    addError(errors, "structure.alternatives", "Teks berstatus undetermined wajib menyajikan sekurang-kurangnya dua alternatif struktur.");
  }

  if (!isObject(input.structure)) {
    addError(errors, "structure", "Analisis susunan kalimat wajib tersedia.");
  } else {
    for (const field of ["description", "rationale"]) {
      if (!nonEmpty(input.structure[field])) addError(errors, `structure.${field}`, "Kolom wajib diisi.");
    }
    if (input.structure.alternatives !== undefined && !Array.isArray(input.structure.alternatives)) {
      addError(errors, "structure.alternatives", "Alternatif struktur harus berupa array.");
    }
  }

  for (const field of ["rhetoric", "semantics"]) {
    if (!Array.isArray(input[field])) {
      addError(errors, field, "Bagian ini harus berupa array; gunakan array kosong jika tidak ditemukan.");
    } else {
      input[field].forEach((item, index) => {
        const path = `${field}[${index}]`;
        if (!isObject(item)) {
          addError(errors, path, "Unsur harus berupa objek.");
          return;
        }
        const required = field === "rhetoric"
          ? ["field", "observation", "textualIndicator", "interpretation"]
          : ["type", "claim", "textualBasis", "limits"];
        for (const key of required) {
          if (!nonEmpty(item[key])) addError(errors, `${path}.${key}`, "Kolom wajib diisi.");
        }
        if (item.confidence !== undefined && !CONFIDENCE_LEVELS.has(item.confidence)) {
          addError(errors, `${path}.confidence`, "Tingkat keyakinan tidak dikenal.");
        }
      });
    }
  }

  if (!isObject(input.legalReasoning)) {
    addError(errors, "legalReasoning", "Bagian hubungan dengan fikih/usul wajib tersedia.");
  } else {
    for (const field of ["status", "explanation", "conclusionLimits"]) {
      if (!nonEmpty(input.legalReasoning[field])) {
        addError(errors, `legalReasoning.${field}`, "Kolom wajib diisi; nyatakan secara eksplisit jika tidak relevan.");
      }
    }
    if (!Array.isArray(input.legalReasoning.steps)) {
      addError(errors, "legalReasoning.steps", "Langkah istidlal harus berupa array.");
    }
    if (input.legalReasoning.status === "conclusion" && !nonEmpty(input.legalReasoning.conclusionLimits)) {
      addError(errors, "legalReasoning.conclusionLimits", "Kesimpulan hukum wajib menyebutkan batas dan prasyaratnya.");
    }
    if (input.legalReasoning.status === "not_applicable" && input.legalReasoning.steps?.length) {
      addWarning(warnings, "legalReasoning.steps", "Langkah istidlal terisi meskipun status not_applicable.");
    }
  }

  if (!Array.isArray(input.references)) {
    addError(errors, "references", "Rujukan harus berupa array; gunakan array kosong bila belum ada.");
  } else {
    input.references.forEach((reference, index) => {
      const path = `references[${index}]`;
      if (!isObject(reference)) {
        addError(errors, path, "Rujukan harus berupa objek.");
        return;
      }
      if (!SOURCE_TYPES.has(reference.type)) addError(errors, `${path}.type`, "Jenis sumber tidak dikenal.");
      for (const field of ["title", "author", "verificationStatus", "verificationNote"]) {
        if (!nonEmpty(reference[field])) addError(errors, `${path}.${field}`, "Kolom wajib diisi.");
      }
      if (reference.verificationStatus === "verified") {
        if (!nonEmpty(reference.locator)) {
          addError(errors, `${path}.locator`, "Rujukan berstatus verified wajib memiliki lokasi yang dapat diperiksa.");
        }
        if (!nonEmpty(reference.quotation)) {
          addError(errors, `${path}.quotation`, "Rujukan berstatus verified wajib menyertakan kutipan yang diperiksa.");
        }
        if (!nonEmpty(reference.sourceUrl)) {
          addWarning(warnings, `${path}.sourceUrl`, "URL sumber tidak tersedia; pastikan lokasi rujukan tetap dapat dilacak.");
        }
      } else if (reference.verificationStatus === "unverified" && !/belum|tidak|perlu|unverified/i.test(reference.verificationNote || "")) {
        addWarning(warnings, `${path}.verificationNote`, "Jelaskan secara spesifik apa yang belum diverifikasi.");
      }
    });
  }

  if (Array.isArray(input.references) && input.references.length === 0) {
    addWarning(warnings, "references", "Tidak ada rujukan yang disertakan; jangan tampilkan klaim kutipan kitab sebagai fakta terverifikasi.");
  }

  return { valid: errors.length === 0, errors, warnings };
}
