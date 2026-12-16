import {books,loadNahwu,searchNahwu} from './nahwu.mjs';
import {sharafBooks,loadSharaf} from './sharaf.mjs';
import {balaghaBooks,loadBalagha} from './balagha.mjs';
import {buildRulePrompt} from './rules.mjs';
export const disciplines=[{id:'nahwu',books,load:loadNahwu},{id:'sharaf',books:sharafBooks,load:loadSharaf},{id:'balagha',books:balaghaBooks,load:loadBalagha}];
export async function retrieveIntegrated(queries,{perDiscipline=3}={}){
 const coverage=[],references=[];
 for(const d of disciplines){
 const terms=Array.isArray(queries[d.id])?queries[d.id].filter(q=>typeof q==='string'&&q.trim()).slice(0,5):[];
 const loaded=await Promise.allSettled(d.books.map(b=>d.load(b.id)));
 const hits=new Map();
 loaded.forEach((r,i)=>{if(r.status==='fulfilled')for(const q of terms)for(const h of searchNahwu(r.value,q,perDiscipline)){const key=d.books[i].id+':'+h.id;if(!hits.has(key)||hits.get(key).score<h.score)hits.set(key,{...h,discipline:d.id});}});
 const ranked=[...hits.values()].sort((a,b)=>b.score-a.score);
 references.push(...ranked.slice(0,perDiscipline));
 coverage.push({discipline:d.id,queries:terms,loaded:loaded.filter(r=>r.status==='fulfilled').length,total:d.books.length,matched:ranked.length,failed:d.books.filter((b,i)=>loaded[i].status==='rejected').map(b=>b.id)});
 }
 return {coverage,references};
}
export function buildIntegratedPrompt(question,result){
 const p=buildRulePrompt(question,result.references);
 p.systemInstruction.parts[0].text+=' Bedakan analisis Nahwu, Sharaf dan Balaghah secara eksplisit. Jangan menyimpulkan disiplin yang tidak memiliki bukti. Jangan menyebut hasil ini sebagai tafsir. Hubungkan setiap klaim dengan ID rujukan.';
 p.contents[0].parts[0].text=JSON.stringify({question,coverage:result.coverage,evidence:result.references.map((r,i)=>({id:'R'+(i+1),discipline:r.discipline,title:r.title,heading:r.heading,quote:r.quote}))});
 return p;
}
