import {normalizeArabic,tokenizeArabic} from "../index/fiqh/reader.mjs";
const url=new URL("../nahwu/ajurrumiyyah-openiti.txt",import.meta.url);
export function parseAjurrumiyyah(raw){
 const marker="#META#Header#End#";
 if(!raw.includes(marker)) throw new Error("Missing OpenITI header");
 const sections=[]; let heading="مدخل", lines=[], pages=[];
 function flush(){if(lines.length)sections.push({id:"aj-"+sections.length,heading,quote:lines.join("\n"),pageMarkers:[...new Set(pages)]});lines=[];pages=[];}
 for(const line of raw.split(marker)[1].split(/\r?\n/)){
  if(/^###\s*\|/.test(line)){flush();heading=line.replace(/^###\s*\|\s*/,"");}
  else if(line.trim()){lines.push(line);pages.push(...(line.match(/PageV\d+P\d+/g)||[]));}
 }
 flush();return sections;
}
export async function loadAjurrumiyyah(){const r=await fetch(url);if(!r.ok)throw new Error("Source HTTP "+r.status);return parseAjurrumiyyah(await r.text());}
export function searchAjurrumiyyah(sections,query){
 const tokens=tokenizeArabic(query);if(!tokens.length)return [];
 return sections.map(s=>{const h=normalizeArabic(s.heading),t=new Set(tokenizeArabic(s.quote));return {...s,score:tokens.reduce((n,k)=>n+(t.has(k)?1:0)+(h.split(" ").includes(k)?4:0),0),matched:tokens.every(k=>t.has(k)||h.split(" ").includes(k))};}).filter(s=>s.matched).sort((a,b)=>b.score-a.score);
}
