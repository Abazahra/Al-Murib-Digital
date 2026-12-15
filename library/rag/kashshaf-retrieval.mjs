

const base=new URL('../index/tafsir/al-kashshaf/',import.meta.url), source=new URL('../tafsir/al-kashshaf/source.mARkdown',import.meta.url);
const norm=s=>s.normalize('NFC').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/[\u0600-\u06ff]/g,c=>/\p{M}/u.test(c)?'':c).replace(/ـ/g,'').toLowerCase().replace(/[^\p{L}\p{N}ء-يٱ]/gu,' ').trim().split(/\s+/).filter(Boolean);
async function get(url){const r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);return r}
async function packed(name){const r=await get(new URL(name,base));return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()}
let loading;
async function load(){const [raw,manifest]=await Promise.all([get(source).then(r=>r.arrayBuffer()),get(new URL('build-manifest.json',base)).then(r=>r.json())]);const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');if(hash!==manifest.source_checksum_sha256)throw Error('Checksum sumber tidak cocok');const text=new TextDecoder('utf-8',{fatal:true}).decode(raw);const marker='#META#Header#End#';if(!text.includes(marker))throw Error('Header tidak ditemukan');return {text:text.slice(text.indexOf(marker)+marker.length),manifest}}
function find(text,query){const wanted=norm(query),out=[],window=[];if(!wanted.length)return out;const clean=text.replace(/PageV\d+P\d+|^[ \t]*(?:#+[ \t]*|~~[ \t]*)/gm,m=>' '.repeat(m.length));for(const m of clean.matchAll(/\S+/g)){for(const token of norm(m[0])){window.push({token,start:m.index,end:m.index+m[0].length});if(window.length>wanted.length)window.shift();if(window.length===wanted.length&&window.every((v,i)=>v.token===wanted[i])){out.push({start:window[0].start,end:window.at(-1).end});if(out.length>=20)return out}}}return out}
async function indexedFind(text,query,manifest){
 const words=norm(query);
 if(words.length!==1||words[0].length<2||!globalThis.DecompressionStream)return {hits:find(text,query),mode:'teks lengkap'};
 try{
 const [chunks,index]=await (indexLoading??=Promise.all([packed('chunks.json.gz'),packed('search-index.json.gz')]));
 if([chunks,index].some(x=>x.source_checksum_sha256!==manifest.source_checksum_sha256))throw Error('Indeks tidak cocok');
 const ids=index.terms[words[0]]??[];
 if(!Array.isArray(ids)||ids.length>chunks.chunks.length/2)return {hits:find(text,query),mode:'teks lengkap'};
 const bytes=new TextEncoder().encode(text),baseOffset=manifest.source_bytes-bytes.length,decoder=new TextDecoder('utf-8',{fatal:true}),hits=[];
 let last=0,chars=0;
 for(const id of ids){
 const c=chunks.chunks[id],start=c.start_byte-baseOffset,end=c.end_byte-baseOffset;
 if(start<last||end>bytes.length||end<=start)throw Error('Offset indeks tidak valid');
 chars+=decoder.decode(bytes.subarray(last,start)).length;
 const part=decoder.decode(bytes.subarray(start,end));
 for(const h of find(part,query)){hits.push({start:h.start+chars,end:h.end+chars});if(hits.length>=20)return {hits,mode:'indeks'};}
 chars+=part.length;last=end;
 }
 return {hits,mode:'indeks'};
 }catch(e){indexLoading=null;return {hits:find(text,query),mode:'teks lengkap (cadangan)'};}
}
let indexLoading;
async function searchWithFragments(text,query,manifest){
 const exact=await indexedFind(text,query,manifest);
 if(exact.hits.length)return exact;
 const words=norm(query);
 if(words.length<4)return exact;
 const fragments=[];
 for(let i=0;i+3<=words.length;i+=2)fragments.push(words.slice(i,i+3).join(' '));
 const hits=[];
 for(const fragment of fragments.slice(0,8)){
  for(const h of find(text,fragment).slice(0,3)){
   if(!hits.some(x=>Math.abs(x.start-h.start)<180))hits.push({...h,fragment});
  }
  if(hits.length>=20)break;
 }
 return {hits:hits.slice(0,20),mode:hits.length?'kecocokan potongan ayat (bukan verifikasi tafsir ayat)':'tidak ditemukan'};
}

export async function retrieveKashshaf(query){
 const {text,manifest}=await (loading??=load()).catch(e=>{loading=null;throw e});
 const {hits,mode}=await searchWithFragments(text,query,manifest);
 const encoder=new TextEncoder(), offset=manifest.source_bytes-encoder.encode(text).length;
 const references=await Promise.all(hits.slice(0,2).map(async h=>{
 let start=Math.max(0,h.start-300),end=Math.min(text.length,h.end+300);
 if(start>0&&/[\uDC00-\uDFFF]/.test(text[start]))start--;
 if(end<text.length&&/[\uDC00-\uDFFF]/.test(text[end]))end++;
 const quote=text.slice(start,end), bytes=encoder.encode(quote);
 const startByte=offset+encoder.encode(text.slice(0,start)).length;
 const checksum=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 return {title:'Tafsir al-Kashshaf',author:'Al-Zamakhsyari',source:'OpenITI',sourceUri:manifest.source_uri,license:'CC BY-NC-SA 4.0',heading:'Kandidat kutipan — '+mode,quote,sourceFile:'library/tafsir/al-kashshaf/source.mARkdown',part:1,startByte,endByte:startByte+bytes.length,checksum,matchedTerms:h.fragment?[h.fragment]:norm(query)};
 }));
 return {searched:true,references,note:'Al-Kashshaf: '+mode+'. Kecocokan teks bukan bukti tafsir ayat.'};
}
