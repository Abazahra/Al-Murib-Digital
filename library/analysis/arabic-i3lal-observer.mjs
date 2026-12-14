/**
 * Conservative i'lal observation for three explicitly attested Form I pairs.
 * This is a pattern recognizer, not a productive conjugator or universal rule engine.
 */
const PATTERNS = [
  {
    id: "wasala-yasilu",
    root: ["و", "ص", "ل"],
    perfect: "وَصَلَ",
    imperfect: "يَصِلُ",
    class: "assimilated",
    operation: "initial-weak-radical-not-surfaced-in-imperfect",
    explanation: "Radikal wāw pertama tampak pada perfect وَصَلَ dan tidak tampak pada imperfect يَصِلُ.",
    evidence: "direct-pair"
  },
  {
    id: "qala-yaqulu",
    root: ["ق", "و", "ل"],
    perfect: "قَالَ",
    imperfect: "يَقُولُ",
    class: "hollow",
    operation: "medial-weak-radical-realized-as-long-vowel-in-perfect",
    explanation: "Radikal wāw tengah merupakan bagian akar ق-و-ل; pada pasangan ini perfect menampilkan ā panjang, sedangkan imperfect menampilkan ū panjang.",
    evidence: "direct-pair"
  },
  {
    id: "rama-yarmi",
    root: ["ر", "م", "ي"],
    perfect: "رَمَى",
    imperfect: "يَرْمِي",
    class: "defective",
    operation: "final-weak-radical-alternation",
    explanation: "Radikal yāʾ akhir tampak sebagai alif maqṣūrah pada perfect رَمَى dan sebagai ī pada imperfect يَرْمِي.",
    evidence: "direct-pair"
  }
];

function normalizeArabic(value) {
  return typeof value === "string"
    ? value.normalize("NFC").replace(/[\u064B-\u065F\u0670\u0640]/gu, "").replace(/\s+/gu, "")
    : "";
}

export function detectKnownI3lalPair({ root, perfect, imperfect } = {}) {
  if (!Array.isArray(root) || root.length !== 3 ||
      root.some(letter => typeof letter !== "string" || [...letter].length !== 1) ||
      typeof perfect !== "string" || typeof imperfect !== "string") {
    return { status: "invalid-input", class: "undetermined", explanation: "Masukkan akar tiga radikal serta bentuk perfect dan imperfect." };
  }

  const match = PATTERNS.find(item =>
    item.root.join("") === root.join("") &&
    normalizeArabic(item.perfect) === normalizeArabic(perfect) &&
    normalizeArabic(item.imperfect) === normalizeArabic(imperfect)
  );

  if (!match) {
    return {
      status: "unrecognized-pair",
      class: "undetermined",
      explanation: "Pasangan bentuk tidak cocok dengan pola leksikal yang telah diverifikasi. Jangan menyimpulkan aturan i'lal otomatis."
    };
  }

  return {
    status: "recognized-example",
    patternId: match.id,
    class: match.class,
    operation: match.operation,
    explanation: match.explanation,
    evidence: match.evidence,
    limitation: "Pengenalan pasangan contoh saja; tidak membuktikan semua tasrif akar ini atau menerapkan kaidah ke akar lain."
  };
}
