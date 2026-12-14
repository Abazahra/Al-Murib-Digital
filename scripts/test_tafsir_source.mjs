import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
const dir=path.join(process.cwd(),"library/tafsir/ibn-kathir");
const files=fs.readdirSync(dir).filter(x=>/^part-\d{2}\.mARkdown$/.test(x)).sort();
assert.equal(files.length,18,"Harus tersedia tepat 18 bagian sumber.");
assert.equal(files[0],"part-01.mARkdown");
assert.equal(files.at(-1),"part-18.mARkdown");
for(let i=1;i<=18;i++){
 const name=`part-${String(i).padStart(2,"0")}.mARkdown`;
 const bytes=fs.readFileSync(path.join(dir,name));
 assert.ok(bytes.length>0,name+" tidak boleh kosong.");
 assert.doesNotThrow(()=>new TextDecoder("utf-8",{fatal:true}).decode(bytes),name+" harus UTF-8 valid.");
}
console.log("Tafsir Ibn Kathir 18-part source integrity tests passed.");
