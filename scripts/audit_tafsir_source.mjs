import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const root = process.cwd();
const folder = path.join(root, "library/tafsir/ibn-kathir");
const expected = Array.from({length:18},(_,i)=>`part-${String(i+1).padStart(2,"0")}.mARkdown`);
const pagePattern = /PageV\d+P\d+/g;
const arabicPattern = /[\u0621-\u064A\u066E-\u06D3]+/gu;
const report = { sourceId:"0774IbnKathir.TafsirQuran.JK000161-ara2", expectedParts:18, verifiedParts:0, totalBytes:0, utf8Characters:0, arabicTokenOccurrences:0, pageMarkers:0, parts:[] };
const decoder = new TextDecoder("utf-8",{fatal:true});
for (const name of expected) {
  const file = path.join(folder,name);
  if (!fs.existsSync(file)) throw new Error("Bagian tafsir hilang: "+name);
  const bytes = fs.readFileSync(file);
  const text = decoder.decode(bytes);
  const pages = text.match(pagePattern) ?? [];
  const tokens = text.match(arabicPattern) ?? [];
  report.verifiedParts++;
  report.totalBytes += bytes.length;
  report.utf8Characters += [...text].length;
  report.arabicTokenOccurrences += tokens.length;
  report.pageMarkers += pages.length;
  report.parts.push({name,bytes:bytes.length,sha256:crypto.createHash("sha256").update(bytes).digest("hex"),characters:[...text].length,pageMarkers:pages.length});
}
if (report.verifiedParts !== 18) throw new Error("Jumlah bagian tafsir tidak lengkap.");
console.log("TAFSIR SOURCE STRUCTURAL AUDIT (not scholarly proofreading)");
console.log(JSON.stringify(report,null,2));
console.log("Catatan: pemeriksaan ini memastikan kelengkapan berkas dan UTF-8, bukan validitas tafsir, ketepatan ayat, atau akurasi kutipan.");
