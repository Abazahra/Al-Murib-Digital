import {expandQuery,scorePassage} from './thematic-query.mjs';
export const catalog={tafsir:['ibn-kathir','al-kashshaf','al-jalalayn'],fiqh:['al-mabsut','al-mudawwana','al-umm','al-mughni'],hadith:['sahih-muslim','sunan-nasai','al-muwatta','sunan-darimi','sahih-bukhari','sunan-abu-dawud','sunan-ibn-majah','musnad-ahmad','sunan-tirmidhi']};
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
  onProgress({searched,failed:errors.length,total:16});
 }
 return {hits:hits.sort((a,b)=>b.score-a.score).slice(0,limit),errors,searched,unsupported:false};
}
