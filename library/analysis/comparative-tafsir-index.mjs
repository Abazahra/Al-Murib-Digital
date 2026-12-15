import fs from "node:fs";
import path from "node:path";
const meta=JSON.parse(fs.readFileSync("library/analysis/data/tanzil-surah-metadata-v1.json","utf8"));
const norm=s=>String(s).replace(/[\u064B-\u065F\u0670]/gu,"").replace(/[أإآٱ]/gu,"ا").replace(/ؤ/gu,"و").replace(/ئ/gu,"ي").replace(/ء/gu,"").replace(/ى/gu,"ي").replace(/ة/gu,"ه").replace(/[\s()0-9،:؛-]/gu,"");
function baghawiNumber(row){
  let label=row.replace(/^### \| *سورة */u,"").replace(/\s+(?:مدنية|مكية).*$/u,"").replace(/\s*[-–—].*$/u,"").trim();
  const n=norm(label);
  if(n==="فاتحهالكتاب")return 1;
  const aliases={"الحجر":15,"الحجرات":49,"قريش":106};
  if(aliases[n])return aliases[n];
  const matches=meta.surahs.filter(s=>{const k=norm(s.arabicName);return n===k||n.startsWith(k);});
  return matches.length===1?matches[0].number:null;
}
function build(folder,kind,source){
  const files=fs.readdirSync(folder).filter(x=>/^part-\d{2}\.mARkdown$/.test(x)).sort();
  const entries=[],parts=[],unresolved=[];
  for(const file of files){
    const text=fs.readFileSync(path.join(folder,file),"utf8");
    parts.push({name:file,characters:text.length,bytes:Buffer.byteLength(text)});
    let offset=0,line=0;
    for(const row of text.split("\n")){
      line++;
      if(kind==="jalalayn"){
        const m=row.match(/^### \|\| \[(\d+)\.(\d+)(?:-(\d+))?\]$/u);
        if(m)entries.push({sourceId:source.id,part:file,line,offsetCodeUnits:offset,surahNumber:+m[1],ayahStart:+m[2],ayahEnd:+(m[3]||m[2])});
      }else if(/^### \| سورة/u.test(row)){
        const surahNumber=baghawiNumber(row);
        if(surahNumber)entries.push({sourceId:source.id,part:file,line,offsetCodeUnits:offset,chapterOrdinal:entries.length+1,surahNumber,heading:row});
        else unresolved.push({part:file,line,offsetCodeUnits:offset,heading:row});
      }
      offset+=row.length+1;
    }
  }
  return {parts,entries,unresolved};
}
const root=process.cwd();
const j=build(path.join(root,"library/tafsir/al-jalalayn"),"jalalayn",{id:"0911Suyuti.TafsirJalalayn.Tafsir01008-ara1"});
const b=build(path.join(root,"library/tafsir/al-baghawi"),"baghawi",{id:"0510IbnMascudBaghawi.Tafsir.Shamela0000041-ara1"});
const make=(source,parts,entries,extra={})=>({schemaVersion:1,source,locatorUnit:"UTF-16 code-unit offset per part",coverage:{parts:parts.length,indexedAnchors:entries.length},parts,entries,...extra});
fs.mkdirSync("library/index/tafsir/al-jalalayn",{recursive:true});
fs.writeFileSync("library/index/tafsir/al-jalalayn/verse-index.json",JSON.stringify(make({id:"0911Suyuti.TafsirJalalayn.Tafsir01008-ara1",work:"تفسير الجلالين",authors:["المحلي","السيوطي"],provider:"OpenITI/0925AH",blob:"fccaf63db5faa80adc46beb6b2725f038e4b17f5",edition:"altafsir.com; no print edition identified",license:"CC BY-NC-SA 4.0"},j.parts,j.entries)));
fs.mkdirSync("library/index/tafsir/al-baghawi",{recursive:true});
fs.writeFileSync("library/index/tafsir/al-baghawi/chapter-index.json",JSON.stringify(make({id:"0510IbnMascudBaghawi.Tafsir.Shamela0000041-ara1",work:"معالم التنزيل",author:"الحسين بن مسعود البغوي",provider:"OpenITI/0525AH",blob:"0c35743c3414b30c50e3e3fb1aaa1e8741b0eaa8",edition:"Dar Taybah, 4th ed., 1417 AH/1997 CE",license:"CC BY-NC-SA 4.0"},b.parts,b.entries,{coveragePolicy:"surah-level only; no verse anchors inferred",unresolvedHeadings:b.unresolved,missingSurahs:meta.surahs.filter(s=>!b.entries.some(e=>e.surahNumber===s.number)).map(s=>s.number)})));
console.log(JSON.stringify({jalalayn:{parts:j.parts.length,anchors:j.entries.length,surahs:new Set(j.entries.map(x=>x.surahNumber)).size},baghawi:{parts:b.parts.length,chapters:b.entries.length,unresolved:b.unresolved,missing:meta.surahs.filter(s=>!b.entries.some(e=>e.surahNumber===s.number)).map(s=>({number:s.number,name:s.arabicName}))}},null,2));

// Rebuild after surah-name reconciliation and explicit missing-chapter accounting.

// Rebuild after three explicit Baghawi surah-name aliases were reconciled.
