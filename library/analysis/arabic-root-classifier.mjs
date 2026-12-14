/**
 * Conservative triliteral Form I root classifier.
 * This classifies root-letter positions only; it does not predict conjugated forms.
 */
const WEAK = new Set(["و", "ي"]);
const HAMZA = "ء";

export function classifyTriliteralRoot(root) {
  if (!Array.isArray(root) || root.length !== 3 ||
      root.some(letter => typeof letter !== "string" || [...letter].length !== 1)) {
    return { valid: false, class: "undetermined", reason: "Akar harus berupa tiga radikal tunggal." };
  }

  const weakPositions = root
    .map((letter, index) => WEAK.has(letter) ? index : -1)
    .filter(index => index >= 0);
  const hasHamza = root.includes(HAMZA);

  if (weakPositions.length >= 2) {
    if (hasHamza) {
      return { valid: true, class: "mixed-weak-hamzated", weakPositions, reason: "Akar memiliki sekurang-kurangnya dua radikal lemah sekaligus hamzah; perlu pemeriksaan leksikal." };
    }
    const className = weakPositions[1] - weakPositions[0] === 1
      ? "lafif-maqrun"
      : "lafif-mafruq";
    return { valid: true, class: className, weakPositions, reason: "Dua radikal lemah teridentifikasi pada posisi akar." };
  }

  if (weakPositions.length === 1) {
    if (hasHamza) {
      return { valid: true, class: "mixed-weak-hamzated", weakPositions, reason: "Akar mengandung radikal lemah dan hamzah; klasifikasi sederhana perlu pemeriksaan leksikal." };
    }
    const position = weakPositions[0];
    return {
      valid: true,
      class: position === 0 ? "assimilated" : position === 1 ? "hollow" : "defective",
      weakPositions,
      reason: `Satu radikal lemah berada pada posisi ${position + 1}.`
    };
  }

  if (hasHamza) {
    return { valid: true, class: "hamzated", weakPositions: [], reason: "Hamzah merupakan salah satu radikal dan tidak ditemukan radikal lemah." };
  }

  if (root[1] === root[2]) {
    return { valid: true, class: "geminate", weakPositions: [], reason: "Radikal kedua dan ketiga identik." };
  }

  return { valid: true, class: "sound", weakPositions: [], reason: "Tidak ditemukan radikal lemah, hamzah, atau penggandaan radikal kedua-ketiga." };
}
