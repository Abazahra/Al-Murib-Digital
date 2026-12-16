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
 p.systemInstruction.parts[0].text+=' WAJIB gunakan bahasa Indonesia untuk semua uraian; istilah, rumusan dan kutipan Arab boleh dipertahankan. Pada bagian explanation, buat subbagian Nahwu, Sharaf, Balaghah dan Tafsir secara eksplisit. Untuk Sharaf teliti akar, bentuk dan derivasi bila bukti mendukung; untuk Balaghah teliti struktur dan fungsi makna. Jangan memaksakan analisis jika bukti tidak relevan. Bedakan pengetahuan umum dari klaim yang didukung kutipan. Mukadimah atau ungkapan hamdalah biasa bukan tafsir ayat. referenceIds hanya berisi ID yang benar-benar digunakan dalam uraian, bukan semua sumber yang tersedia. Jangan membahas syarat atau khilaf yang tidak relevan hanya untuk mengisi bagian.';
 p.systemInstruction.parts[0].text+=' Atribusikan setiap pendapat khusus kepada pengarang kitab yang mendukungnya; jangan menjadikan pendapat satu mufasir sebagai ijmak atau menyalahkan pendapat lain tanpa bukti. Jika membahas alif-lam jins dan istighraq, jelaskan batas atribusi dan jangan menyatakan khilaf telah selesai. Periksa bahwa setiap ID rujukan mendukung klaim spesifik yang menyertainya. Jika sumber Sharaf atau Balaghah hanya membahas disiplin secara umum, tandai analisis bentuk kata atau retorika sebagai pengetahuan umum yang belum didukung kutipan spesifik. Jangan menyatakan tidak ada pengecualian hanya karena sumber tidak membahasnya.';
 p.systemInstruction.parts[0].text+=' Pertahankan istilah teknis Arab beserta ejaan Indonesia yang tepat, misalnya na’at (النعت), bukan nabi. Jangan membuat contoh Arab jika tidak yakin ketepatan gramatikalnya. Fokus pada lafaz dan konteks ayat yang ditanyakan; jangan mengalihkan pembahasan ke hukum basmalah atau topik lain tanpa alasan tekstual. Untuk derivasi yang diperselisihkan, termasuk أحد, jangan menetapkan akar kata tanpa bukti leksikal yang relevan. Jika bagian syarat, pengecualian atau ikhtilaf tidak relevan atau tidak didukung sumber, nyatakan demikian. Sebelum menjawab, periksa konsistensi istilah, relevansi setiap kutipan dan batas kepastian setiap klaim.';
 const payload=JSON.parse(p.contents[0].parts[0].text);
 payload.evidence=payload.evidence.map((e,i)=>({...e,sourceUri:result.references[i].sourceUri,sourceFile:result.references[i].sourceFile,pageMarkers:result.references[i].pageMarkers,matchType:result.references[i].matchType,relevance:result.references[i].relevance}));
 p.contents[0].parts[0].text=JSON.stringify(payload);
 return p;
}
