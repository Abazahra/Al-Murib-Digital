import {books,parsePassages} from './turats/nahwu.mjs';
import {balaghaBooks} from './turats/balagha.mjs';
import {sharafBooks} from './turats/sharaf.mjs';
import {expandQuery,scorePassage} from './thematic-query.mjs';
export const catalog={tafsir:['ibn-kathir','al-kashshaf','al-jalalayn'],fiqh:['al-mabsut','al-mudawwana','al-umm','al-mughni'],hadith:['sahih-muslim','sunan-nasai','al-muwatta','sunan-darimi','sahih-bukhari','sunan-abu-dawud','sunan-ibn-majah','musnad-ahmad','sunan-tirmidhi']};
const languageBooks={nahwu:books,sharaf:sharafBooks,balagha:balaghaBooks};
export const totalBooks=16+Object.values(languageBooks).flat().length;
const decoder=new TextDecoder('utf-8',{fatal:true});
export async function searchIndexedBooks(query,{fetcher=fetch,base='./',onProgress=()=>{},signal,limit=30}={}){
 const {groups}=expandQuery(query);
 if(!groups.length)return {hits:[],errors:[],searched:0,unsupported:true};
 const hits=[],errors=[];let searched=0;
 async function get(path){const res=await fetcher(base+path,{signal});if(!res.ok)throw Error('HTTP '+res.status);return res;}
 for(const [category,ids] of Object.entries(catalog))for(const id of ids){
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
  try{
   const index=await (await get('library/'+category+'/reader-index/'+id+'.json')).json();
   if(category==='hadith'&&(!index.publication_approved||!index.redistribution_allowed))throw Error('Publication not approved');
   let path='',bytes;const local=[];
   for(const [number,c] of index.chunks.entries()){
    if(path!==c.path){bytes=new Uint8Array(await (await get(c.path)).arrayBuffer());path=c.path;}
    if(c.start_byte<0||c.end_byte>bytes.length||c.end_byte<=c.start_byte)throw Error('Invalid source offsets');
    const raw=decoder.decode(bytes.slice(c.start_byte,c.end_byte));
    const paragraphs=raw.split(/\n+/);
    for(let i=0;i<paragraphs.length;i++){
     const quote=paragraphs.slice(i,i+3).join('\n');
     if(quote.length>2500||!scorePassage(quote,groups))continue;
     const score=scorePassage(quote,groups)*100-Math.min(99,quote.length/100);
     local.push({id,category,title:index.title_id,source:index.source_uri,heading:c.heading,chunk:number,path:c.path,quote,score});
     i+=2;
    }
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
    const lines=p.quote.split(/\n+/);
    for(let i=0;i<lines.length;i++){
     const quote=lines.slice(i,i+3).join('\n');
     if(quote.length>2500||!scorePassage(quote,groups))continue;
     local.push({id:book.id,category,title:book.title,heading:p.heading,chunk,path,quote,score:scorePassage(quote,groups)*100-Math.min(99,quote.length/100),pageMarkers:p.pageMarkers});i+=2;
    }
   }
   hits.push(...local.sort((a,b)=>b.score-a.score).slice(0,limit));searched++;
  }catch(e){if(signal?.aborted)throw e;errors.push({id:book.id,message:String(e.message)});}
  onProgress({searched,failed:errors.length,total:totalBooks});
 }
 return {hits:hits.sort((a,b)=>b.score-a.score).slice(0,limit),errors,searched,unsupported:false};
}
