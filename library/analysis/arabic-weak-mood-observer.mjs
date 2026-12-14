/**
 * Exact-match observer for selected weak-verb mudari' mood cells.
 * It distinguishes weak-radical behavior from af'al khamsah / nun al-niswa endings.
 * It does not infer missing forms or generate paradigms.
 */
const CASES = [
  {
    root: ["ق","و","ل"], id: "qaala-3ms",
    indicative: "يَقُولُ", subjunctive: "أَنْ يَقُولَ", jussive: "لَمْ يَقُلْ",
    class: "hollow-waw",
    stemChange: "shortening-of-hollow-stem-in-singular-jussive",
    endingChange: "final-sukun",
    explanation: "Pada contoh tunggal ini, batang ajwaf panjang يَقُولُ memendek menjadi يَقُلْ setelah لَمْ."
  },
  {
    root: ["ق","و","ل"], id: "qaala-3mp",
    indicative: "يَقُولُونَ", subjunctive: "أَنْ يَقُولُوا", jussive: "لَمْ يَقُولُوا",
    class: "hollow-waw",
    stemChange: "long-hollow-vowel-retained",
    endingChange: "deletion-of-afal-khamsah-nun",
    explanation: "Pada jamak mudzakkar, vokal panjang tetap; perubahan nashab dan jazm ditandai penghapusan nūn af'āl khamsah."
  },
  {
    root: ["ق","و","ل"], id: "qaala-3fp",
    indicative: "يَقُلْنَ", subjunctive: "أَنْ يَقُلْنَ", jussive: "لَمْ يَقُلْنَ",
    class: "hollow-waw",
    stemChange: "short-stem-with-nun-al-niswa",
    endingChange: "nun-al-niswa-retained",
    explanation: "Jamak muannats memakai نون النسوة; bentuk batang pendek dan nūn tetap pada ketiga keadaan."
  },
  {
    root: ["ر","م","ي"], id: "rama-3ms",
    indicative: "يَرْمِي", subjunctive: "لَنْ يَرْمِيَ", jussive: "لَمْ يَرْمِ",
    class: "defective-yaa",
    stemChange: "final-yaa-retained-in-indicative-and-subjunctive",
    endingChange: "deletion-of-final-weak-letter-in-jussive",
    explanation: "Pada tunggal mudhari', yāʾ akhir tetap pada raf' dan nashab, lalu dihapus pada jazm."
  },
  {
    root: ["ر","م","ي"], id: "rama-3md",
    indicative: "يَرْمِيَانِ", subjunctive: "لَنْ يَرْمِيَا", jussive: "لَمْ يَرْمِيَا",
    class: "defective-yaa",
    stemChange: "final-yaa-retained-before-dual-ending",
    endingChange: "deletion-of-afal-khamsah-nun",
    explanation: "Pada mutsanna, yāʾ akhir tetap sebelum alif tatsniyah; nūn af'āl khamsah dihapus pada nashab dan jazm."
  },
  {
    root: ["ر","م","ي"], id: "rama-3mp",
    indicative: "يَرْمُونَ", subjunctive: "لَنْ يَرْمُوا", jussive: "لَمْ يَرْمُوا",
    class: "defective-yaa",
    stemChange: "weak-final-not-visible-before-masculine-plural-ending",
    endingChange: "deletion-of-afal-khamsah-nun",
    explanation: "Pada jamak mudzakkar, bentuk terikat memakai akhiran وا; nūn af'āl khamsah dihapus pada nashab dan jazm."
  },
  {
    root: ["ر","م","ي"], id: "rama-3fp",
    indicative: "يَرْمِينَ", subjunctive: "لَنْ يَرْمِينَ", jussive: "لَمْ يَرْمِينَ",
    class: "defective-yaa",
    stemChange: "final-yaa-retained-with-nun-al-niswa",
    endingChange: "nun-al-niswa-retained",
    explanation: "Jamak muannats dengan نون النسوة mempertahankan bentuk yang sama pada raf', nashab, dan jazm; verba mabni 'ala al-sukun dalam محل masing-masing."
  }
];

function normalize(value) {
  return typeof value === "string"
    ? value.normalize("NFC").replace(/[\u064B-\u065F\u0670\u0640]/gu, "").replace(/\s+/gu, "")
    : "";
}

export function observeWeakVerbMood({ root, indicative, subjunctive, jussive } = {}) {
  if (!Array.isArray(root) || root.length !== 3 ||
      root.some(letter => typeof letter !== "string" || [...letter].length !== 1) ||
      ![indicative, subjunctive, jussive].every(value => typeof value === "string" && value.trim())) {
    return { status: "invalid-input", explanation: "Akar tiga radikal dan tiga bentuk mudhari' wajib disediakan." };
  }

  const match = CASES.find(item =>
    item.root.join("") === root.join("") &&
    normalize(item.indicative) === normalize(indicative) &&
    normalize(item.subjunctive) === normalize(subjunctive) &&
    normalize(item.jussive) === normalize(jussive)
  );

  if (!match) {
    return {
      status: "unrecognized-paradigm-cell",
      class: "undetermined",
      explanation: "Rangkaian bentuk tidak cocok dengan sel paradigma yang sudah diverifikasi; jangan menebak pola i'lal atau tanda i'rab."
    };
  }

  return {
    status: "recognized-paradigm-cell",
    id: match.id,
    class: match.class,
    stemChange: match.stemChange,
    endingChange: match.endingChange,
    explanation: match.explanation,
    limitation: "Hanya pencocokan sel terkurasi. Tidak menghasilkan tasrif baru dan tidak membuktikan aturan untuk dhamir atau akar lain."
  };
}
