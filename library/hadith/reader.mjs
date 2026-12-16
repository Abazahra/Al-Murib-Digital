// Browser-compatible reader primitives. No source is bundled.
export function tokens(text) {
  return (text.normalize('NFC').replace(/\p{Mn}|ـ/gu,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').match(/[\u0621-\u063a\u0641-\u064a]+/g)||[]);
}
export function search(postings,query) {
  const terms=tokens(query);
  if(!terms.length) return [];
  return [...new Set(postings[terms[0]]||[])].filter(n=>terms.every(t=>(postings[t]||[]).includes(n))).sort((a,b)=>a-b);
}
async function digest(bytes) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function readChunk(bytes,chunk,manifest) {
  if(manifest.publication_approved!==true || manifest.redistribution_allowed!==true || !['verified_open','public_domain_reviewed'].includes(manifest.status)) throw Error('Source not approved');
  if(await digest(bytes)!==manifest.sha256) throw Error('Source checksum mismatch');
  const {start_byte:a,end_byte:b}=chunk;
  if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<0||b<=a||b>bytes.length) throw Error('Invalid byte range');
  const part=bytes.slice(a,b);
  if(await digest(part)!==chunk.text_sha256) throw Error('Chunk checksum mismatch');
  return new TextDecoder('utf-8',{fatal:true}).decode(part);
}
