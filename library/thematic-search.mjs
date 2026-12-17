import {books,parsePassages} from './turats/nahwu.mjs';
import {balaghaBooks} from './turats/balagha.mjs';
import {sharafBooks} from './turats/sharaf.mjs';
import {expandQuery,scorePassage,normalizeArabic} from './thematic-query.mjs';
export const catalog={tafsir:['ibn-kathir','al-kashshaf','al-jalalayn'],fiqh:['al-mabsut','al-mudawwana','al-umm','al-mughni'],hadith:['sahih-muslim','sunan-nasai','al-muwatta','sunan-darimi','sahih-bukhari','sunan-abu-dawud','sunan-ibn-majah','musnad-ahmad','sunan-tirmidhi']};
const languageBooks={nahwu:books,sharaf:sharafBooks,balagha:balaghaBooks};
export const totalBooks=16+Object.values(languageBooks).flat().length;
// Use browser-managed HTTP cache, not an unbounded in-memory corpus.
const decoder=new TextDecoder('utf-8',{fatal:true});

// Preserve contiguous source text, prefer substantive body over headings.
export function contextualMatches(raw,groups){
 const normalized=normalizeArabic(raw);
 if(!groups.length||!groups.every(terms=>terms.some(term=>normalized.includes(term))))return [];
 const lines=raw.split('\n'),hits=[];
 for(let i=0;i<lines.length;i++){
  const core=lines.slice(i,i+3).join('\n');
  if(core.length>2500||!scorePassage(core,groups))continue;
  let start=Math.max(0,i-2),end=Math.min(lines.length,i+5);
  let quote=lines.slice(start,end).join('\n');
  if(quote.length>2500){start=i;end=Math.min(lines.length,i+3);quote=core;}
  const body=quote.split('\n').filter(line=>!/^\s*###/.test(line)).join('\n').replace(/PageV\d+P\d+/g,'');
  const bodyMatch=scorePassage(body,groups)>0;
  const words=normalizeArabic(body).replace(/~~|PageV\d+P\d+|ms\d+/g,' ').split(/\s+/).filter(Boolean);
  let closest=Infinity;
  for(let j=0;j<words.length;j++){
   for(let k=1;k<=Math.min(24,words.length-j);k++){
    if(k>=closest)break;
    if(scorePassage(words.slice(j,j+k).join(' '),groups)){closest=k;break;}
   }
  }
  const clauses=body.split(/[،؛.!؟\n]+/).filter(c=>scorePassage(c,groups)>0).length;
  const score=100*groups.length+100*Number(bodyMatch)+(Number.isFinite(closest)?60/closest:0)+Math.min(3,clauses)*15;
  hits.push({quote,score,kind:bodyMatch?'body':'heading-context'});
  i=end-1;
 }
 return hits;
}
export async function searchIndexedBooks(query,{fetcher=fetch,base='./',onProgress=()=>{},signal,limit=30}={}){
 const {groups}=expandQuery(query);
 if(!groups.length)return {hits:[],errors:[],searched:0,unsupported:true};
 const hits=[],errors=[];let searched=0;
 async function get(path){const res=await fetcher(base+path,{signal,cache:'force-cache'});if(!res.ok)throw Error('HTTP '+res.status);return res;}
 for(const [category,ids] of Object.entries(catalog))for(const id of ids){
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
  try{
   const index=await (await get('library/'+category+'/reader-index/'+id+'.json')).json();
   if(category==='hadith'&&(!index.publication_approved||!index.redistribution_allowed))throw Error('Publication not approved');
   let path='',bytes;const local=[];
   for(const [number,c] of index.chunks.entries()){
    if(path!==c.path){bytes=new Uint8Array(await (await get(c.path)).arrayBuffer());path=c.path;}
    if(c.start_byte<0||c.end_byte>bytes.length||c.end_byte<=c.start_byte)throw Error('Invalid source offsets');
    const raw=decoder.decode(bytes.subarray(c.start_byte,c.end_byte));
    for(const match of contextualMatches(raw,groups))local.push({id,category,title:index.title_id,source:index.source_uri,heading:c.heading,chunk:number,path:c.path,...match});
   }
   hits.push(...local.sort((a,b)=>b.score-a.score).slice(0,limit));searched++;
  }catch(e){if(signal?.aborted)throw e;errors.push({id,message:String(e.message)});}
  onProgress({searched,failed:errors.length,total:totalBooks});
 }
 for(const [category,items] of Object.entries(languageBooks))for(const book of items){
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
  try{
   const path='library/'+book.path.replace(/^\.\.\//,'');
   const bytes=await (await get(path)).arrayBuffer();
   if(book.sha){const digest=await crypto.subtle.digest('SHA-256',bytes);const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');if(hex!==book.sha)throw Error('Source checksum mismatch');}
   const passages=parsePassages(decoder.decode(bytes),book);
   const local=[];
   for(const [chunk,p] of passages.entries()){
    for(const match of contextualMatches(p.quote,groups))local.push({id:book.id,category,title:book.title,heading:p.heading,chunk,path,pageMarkers:p.pageMarkers,...match});
   }
   hits.push(...local.sort((a,b)=>b.score-a.score).slice(0,limit));searched++;
  }catch(e){if(signal?.aborted)throw e;errors.push({id:book.id,message:String(e.message)});}
  onProgress({searched,failed:errors.length,total:totalBooks});
 }
 const ranked=hits.sort((a,b)=>b.score-a.score);
 const byBook=new Map();
 for(const hit of ranked){if(!byBook.has(hit.id))byBook.set(hit.id,[]);byBook.get(hit.id).push(hit);}
 const diverse=[];
 for(let round=0;diverse.length<limit;round++){
  const batch=Array.from(byBook.values(),items=>items[round]).filter(Boolean).sort((a,b)=>b.score-a.score);
  if(!batch.length)break;
  diverse.push(...batch.slice(0,limit-diverse.length));
 }
 return {hits:diverse,matchedBooks:byBook.size,errors,searched,unsupported:false};
}
