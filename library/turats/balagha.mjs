import {parsePassages,searchNahwu} from "./nahwu.mjs";
export const balaghaBooks=[
{id:"dalail-icjaz",title:"دلائل الإعجاز",path:"../balagha/dalail-icjaz/source.mARkdown",sha:"c83bf87124935d36b002433be45454af74c8dcefcfa496d8b636ba422e93248a"},
{id:"asrar-balagha",title:"أسرار البلاغة",path:"../balagha/asrar-balagha/source.mARkdown",sha:"d5d02a4079fc907b1b567246f72eb44bb72575fea603454968c338d121bd2d8b"}
];
export async function loadBalagha(id){
 const book=balaghaBooks.find(b=>b.id===id);if(!book)throw new Error("Unknown Balagha book");
 const r=await fetch(new URL(book.path,import.meta.url));if(!r.ok)throw new Error("Source HTTP "+r.status);
 const bytes=await r.arrayBuffer();
 const digest=await crypto.subtle.digest("SHA-256",bytes);
 const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
 if(hex!==book.sha)throw new Error("Source checksum mismatch");
 return parsePassages(new TextDecoder("utf-8",{fatal:true}).decode(bytes),book);
}
export const searchBalagha=searchNahwu;
