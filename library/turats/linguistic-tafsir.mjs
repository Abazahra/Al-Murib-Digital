import {retrieveIntegrated,buildIntegratedPrompt} from './integrated.mjs';
import {tafsirBooks,searchTafsir} from './tafsir.mjs';
export async function retrieveLinguisticTafsir(queries){
 const result=await retrieveIntegrated(queries);
 const query=typeof queries.tafsir==='string'?queries.tafsir.trim():'';
 for(const book of tafsirBooks){
  if(!query){result.coverage.push({discipline:'tafsir',bookId:book.id,loaded:0,total:null,matched:0,failed:[],notice:'Tidak ada istilah pencarian Tafsir'});continue;}
  try{
   const r=await searchTafsir(book.id,query,2);
   result.references.push(...r.references.map(ref=>({...ref,discipline:'tafsir',heading:'',id:ref.bookId+':'+ref.sourceFile+':'+ref.startOffset})));
   result.coverage.push({discipline:'tafsir',bookId:book.id,loaded:r.loaded,total:r.total,matched:r.references.length,failed:r.failed,notice:'Kecocokan teks, bukan verifikasi ayat'});
  }catch(e){result.coverage.push({discipline:'tafsir',bookId:book.id,loaded:0,total:null,matched:0,failed:[String(e.message)]});}
 }
 return result;
}
export function buildLinguisticTafsirPrompt(question,result){
 const p=buildIntegratedPrompt(question,result);
 p.systemInstruction.parts[0].text=p.systemInstruction.parts[0].text.replace('Jangan menyebut hasil ini sebagai tafsir.','Pisahkan analisis linguistik dari pembahasan sumber Tafsir.');
 p.systemInstruction.parts[0].text+=' Kutipan Tafsir hanya hasil pencarian teks, bukan bukti bahwa mufasir menafsirkan ayat yang ditanyakan. Jangan mengatribusikan penafsiran ayat tertentu tanpa konteks yang cukup; nyatakan bahwa hubungan ayat belum diverifikasi.';
 const payload=JSON.parse(p.contents[0].parts[0].text);
 payload.evidence=payload.evidence.map((e,i)=>({...e,sourceUri:result.references[i].sourceUri,sourceFile:result.references[i].sourceFile,pageMarkers:result.references[i].pageMarkers,matchType:result.references[i].matchType}));
 p.contents[0].parts[0].text=JSON.stringify(payload);
 return p;
}
