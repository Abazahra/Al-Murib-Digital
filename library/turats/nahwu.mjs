import {tokenizeTafsir as orderedTokens} from "./tafsir.mjs";
import {parseAjurrumiyyah} from "./ajurrumiyyah.mjs";
export const books=[
{id:"ajurrumiyyah",title:"الآجرومية",path:"../nahwu/ajurrumiyyah-openiti.txt"},
{id:"alfiyya",title:"ألفية ابن مالك",path:"../nahwu/alfiyya/source.mARkdown",sha:"13b351a0a02d9060fdedbb5db568544718eb4e89bef323f5572b8a26c0921ca0"},
{id:"ibn-aqil",title:"شرح ابن عقيل",path:"../nahwu/ibn-aqil/source.mARkdown",sha:"e1ff360de168d989d4d048ea12b7e9816ab12140324059ebdb8a9ed0ddfadbe1"},
{id:"qatr-nada",title:"متن قطر الندى",path:"../nahwu/qatr-nada/source.mARkdown",sha:"2d9241beca1b138187ace8f6782d5eed68f3864f402ec1d5fc90fdeb306ceb9d"},
{id:"sharh-qatr-nada",title:"شرح قطر الندى",path:"../nahwu/sharh-qatr-nada/source.mARkdown",sha:"03d7e5452f3068179200329c6197fc2ad4e4eb288da00ec515ac877179069e19"},
{id:"mughni-labib",title:"مغني اللبيب",path:"../nahwu/mughni-labib/source.mARkdown",sha:"57f5142f72a1d4a01a16c5ecdfda5ecb07b2a7a03ab2fc13b3e7202a6e7a686b"}
];
export function parsePassages(raw,book){
 if(book.id==="ajurrumiyyah"||book.id==="qatr-nada")return parseAjurrumiyyah(raw).map(s=>({...s,bookId:book.id,title:book.title}));
 const marker="#META#Header#End#";
 const offset=raw.indexOf(marker);
 if(offset<0)throw new Error("Missing source header");
 const body=raw.slice(offset+marker.length);
 const passages=[];let start=0;
 function add(end){const quote=body.slice(start,end);if(quote.trim())passages.push({id:book.id+"-"+passages.length,bookId:book.id,title:book.title,heading:"",quote,pageMarkers:quote.match(/PageV\d+P\d+/g)||[],startOffset:offset+marker.length+start,endOffset:offset+marker.length+end});start=end;}
 for(const m of body.matchAll(/PageV\d+P\d+/g))if(m.index+m[0].length-start>=500)add(m.index+m[0].length);
 add(body.length);return passages;
}
export async function loadNahwu(id){
 const book=books.find(b=>b.id===id);if(!book)throw new Error("Unknown book");
 const r=await fetch(new URL(book.path,import.meta.url));if(!r.ok)throw new Error("Source HTTP "+r.status);
 const bytes=await r.arrayBuffer();
 if(book.sha){const digest=await crypto.subtle.digest("SHA-256",bytes);const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");if(hex!==book.sha)throw new Error("Source checksum mismatch");}
 return parsePassages(new TextDecoder("utf-8",{fatal:true}).decode(bytes),book);
}
export function searchNahwu(passages,query,limit=20){
 const phrase=orderedTokens(query),q=[...new Set(phrase)];if(!q.length)return [];
 const exact=(tokens)=>tokens.some((_,i)=>phrase.every((t,j)=>tokens[i+j]===t));
 return passages.map(p=>{
 const tokens=orderedTokens(p.quote),heading=orderedTokens(p.heading||"");
 const matched=q.every(k=>tokens.includes(k)||heading.includes(k));
 const exactPhrase=exact(tokens),exactHeading=exact(heading);
 const score=100*Number(exactPhrase)+60*Number(exactHeading)+q.reduce((s,k)=>s+Math.min(3,tokens.filter(t=>t===k).length)+4*Number(heading.includes(k)),0);
 return {...p,matched,score,relevance:{exactPhrase,exactHeading}};
 }).filter(p=>p.matched).sort((a,b)=>b.score-a.score).slice(0,limit);
}
export async function searchAllNahwu(query,limitPerBook=5){
 const results=await Promise.allSettled(books.map(async b=>({bookId:b.id,title:b.title,hits:searchNahwu(await loadNahwu(b.id),query,limitPerBook)})));
 return results.map((r,i)=>r.status==="fulfilled"?r.value:{bookId:books[i].id,title:books[i].title,error:String(r.reason),hits:[]});
}
