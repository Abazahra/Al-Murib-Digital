import {normalizeArabic} from '../index/fiqh/reader.mjs';
export function tokenizeTafsir(value){
 return normalizeArabic(String(value??'').replace(/\bPageV\d+P\d+\b|\bms\d+\b|@QB@|@QE@/g,' ')).match(/\p{Script=Arabic}+/gu)??[];
}
const root=new URL('../tafsir/',import.meta.url);
async function get(url){const r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);return r;}
async function verified(url,size,sha){const bytes=await (await get(url)).arrayBuffer();const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(bytes.byteLength!==size||hash!==sha)throw Error('Source checksum mismatch');return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
export const tafsirBooks=[{id:'al-kashshaf',title:'الكشاف',uri:'0538JarAllahZamakhshari.Kashshaf.JK001496-ara1'},{id:'ibn-kathir',title:'تفسير القرآن العظيم',uri:'0774IbnKathir.TafsirQuran.JK000161-ara2'}];
export async function searchTafsir(id,query,limit=3){
 const book=tafsirBooks.find(b=>b.id===id);if(!book)throw Error('Unknown Tafsir');
 const phrase=tokenizeTafsir(query);const terms=[...new Set(phrase)];if(!terms.length)return {references:[],failed:[],loaded:0,total:0};
 const manifest=await (await get(id==='ibn-kathir'?new URL('ibn-kathir/integrity-manifest.json',root):new URL('../index/tafsir/al-kashshaf/build-manifest.json',import.meta.url))).json();
 const parts=id==='ibn-kathir'?manifest.parts:[{path:'source.mARkdown',bytes:manifest.source_bytes,sha256:manifest.source_checksum_sha256}];
 const references=[],failed=[];let loaded=0;
 for(const part of parts){
 try{
 const raw=await verified(new URL(id+'/'+part.path,root),part.bytes,part.sha256);
 loaded++;
 const marker='#META#Header#End#';let start=raw.includes(marker)?raw.indexOf(marker)+marker.length:0;
 function scan(end){const quote=raw.slice(start,end);const tokens=tokenizeTafsir(quote);if(terms.every(t=>tokens.includes(t))){const exact=tokens.some((_,i)=>phrase.every((t,j)=>tokens[i+j]===t));
 const contextual=/(?:قوله|قال تعالى|تفسير|سورة|الآية|الاية)/u.test(quote);
 const introductory=/(?:مقدمة المؤلف|مقدمة المحقق|مقدمة الكتاب|خطبة الكتاب)/u.test(quote);
 const score=100*Number(exact)+20*Number(contextual)-40*Number(introductory)+terms.reduce((s,t)=>s+Math.min(3,tokens.filter(x=>x===t).length),0);
 const relevance={exactPhrase:exact,contextCue:contextual,introductionCue:introductory};references.push({bookId:id,title:book.title,sourceUri:book.uri,sourceFile:part.path,quote,startOffset:start,endOffset:end,pageMarkers:quote.match(/PageV\d+P\d+/g)||[],score,relevance,matchType:'text-search-not-verse-verification'});references.sort((a,b)=>b.score-a.score);if(references.length>limit)references.pop();}start=end;}
 for(const m of raw.matchAll(/PageV\d+P\d+/g))if(m.index+m[0].length-start>=500)scan(m.index+m[0].length);
 if(start<raw.length)scan(raw.length);
 }catch(e){failed.push({path:part.path,error:String(e.message)});}
 }
 const exactReferences=references.filter(r=>r.relevance.exactPhrase);
 return {references:exactReferences.length?exactReferences:references,failed,loaded,total:parts.length,phraseFallback:!exactReferences.length&&references.length>0};
}
