const REQUIRED_TEXT = ["surah", "ayahRange", "sourceId", "sourcePart", "sourceExcerpt", "sourceLocator", "mufassirStatement", "riwayatStatus", "linguisticNotes", "contextNotes", "systemInference"];
const ALLOWED_RIWAYAT = new Set(["quoted-ungraded", "attributed-to-authority", "independently-verified", "not-present", "unclear"]);
const ALLOWED_STATUS = new Set(["verified", "pending-verification", "not-found-in-source"]);

export function validateTafsirAnalysis(input) {
  const errors = [];
  const warnings = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { valid:false, errors:["Input harus berupa objek."], warnings };
  }
  for (const key of REQUIRED_TEXT) {
    if (typeof input[key] !== "string" || !input[key].trim()) errors.push("Field wajib kosong/tidak valid: " + key);
  }
  if (input.schemaVersion !== 1) errors.push("schemaVersion harus 1.");
  if (!Number.isInteger(input.ayahStart) || input.ayahStart < 1) errors.push("ayahStart harus bilangan positif.");
  if (!Number.isInteger(input.ayahEnd) || input.ayahEnd < input.ayahStart) errors.push("ayahEnd harus >= ayahStart.");
  if (!ALLOWED_RIWAYAT.has(input.riwayatStatus)) errors.push("riwayatStatus tidak dikenal.");
  if (!ALLOWED_STATUS.has(input.sourceVerification)) errors.push("sourceVerification tidak dikenal.");
  if (input.sourceVerification === "verified") {
    if (!input.sourceChecksum || !/^[a-f0-9]{64}$/i.test(input.sourceChecksum)) errors.push("Sumber terverifikasi wajib memiliki SHA-256.");
    if (!input.sourceLocator.trim()) errors.push("Sumber terverifikasi wajib memiliki locator.");
    if (!input.sourceExcerpt.trim()) errors.push("Sumber terverifikasi wajib memiliki kutipan asli.");
  }
  if (input.systemInference && input.systemInference.trim() && !input.inferenceBasis?.trim()) {
    warnings.push("Kesimpulan sistem belum mencantumkan dasar inferensinya.");
  }
  if (input.riwayatStatus === "quoted-ungraded" && input.hadithGrade && input.hadithGrade !== "not-assessed") {
    errors.push("Riwayat yang belum ditakhrij tidak boleh diberi derajat hadis.");
  }
  if (!Array.isArray(input.alternativeInterpretations)) errors.push("alternativeInterpretations harus berupa array.");
  if (input.contextNotes?.toLowerCase().includes("asbab") && !input.contextSource?.trim()) {
    warnings.push("Catatan asbab al-nuzul perlu sumber khusus.");
  }
  return { valid:errors.length===0, errors, warnings };
}
