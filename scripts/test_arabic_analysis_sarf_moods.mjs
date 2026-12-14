import assert from "node:assert/strict";
import fs from "node:fs";

const f=JSON.parse(fs.readFileSync(new URL("../library/analysis/fixtures/sarf-moods-kataba.json",import.meta.url),"utf8"));
assert.equal(f.schemaVersion,1);
assert.equal(f.cases.length,5);
const byId=Object.fromEntries(f.cases.map(x=>[x.id,x]));
const expected={
 "3ms":["يَكْتُبُ","أَنْ يَكْتُبَ","لَمْ يَكْتُبْ","ضمة ظاهرة","فتحة ظاهرة","سكون ظاهر"],
 "3md":["يَكْتُبَانِ","أَنْ يَكْتُبَا","لَمْ يَكْتُبَا","ثبوت النون","حذف النون","حذف النون"],
 "3mp":["يَكْتُبُونَ","أَنْ يَكْتُبُوا","لَمْ يَكْتُبُوا","ثبوت النون","حذف النون","حذف النون"],
 "2fs":["تَكْتُبِينَ","أَنْ تَكْتُبِي","لَمْ تَكْتُبِي","ثبوت النون","حذف النون","حذف النون"],
 "3fp":["يَكْتُبْنَ","أَنْ يَكْتُبْنَ","لَمْ يَكْتُبْنَ","ثبوت نون النسوة؛ مبني على السكون","مبني على السكون في محل نصب","مبني على السكون في محل جزم"]
};
for(const [id,v] of Object.entries(expected)){
 const c=byId[id]; assert.ok(c, id);
 assert.equal(c.indicative,v[0]); assert.equal(c.subjunctive,v[1]); assert.equal(c.jussive,v[2]);
 assert.equal(c.indicativeMark,v[3]); assert.equal(c.subjunctiveMark,v[4]); assert.equal(c.jussiveMark,v[5]);
}
assert.equal(byId["3md"].subjunctive,"أَنْ يَكْتُبَا");
assert.equal(byId["3md"].jussive,"لَمْ يَكْتُبَا");
assert.notEqual(byId["3md"].indicative,byId["3md"].subjunctive);
assert.equal(byId["3fp"].indicative,byId["3fp"].subjunctive.replace("أَنْ ",""));
assert.equal(byId["3fp"].indicative,byId["3fp"].jussive.replace("لَمْ ",""));
assert.ok(f.limitations.some(x=>x.includes("nun al-niswa")));
assert.ok(f.source.sourceUrl.startsWith("https://"));
console.log("Curated mudari mood and i'rab tests passed.");
