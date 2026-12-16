import {parsePassages,searchNahwu} from "./nahwu.mjs";
export const sharafBooks=[
{id:"munsif",title:"المنصف",path:"../sharaf/munsif/source.mARkdown",sha:"2f4dc9e5e89245835805aa832c8fd10d24bd1cfe0b136dce4d48542470c96849"},
{id:"shafiya",title:"الشافية في علم التصريف",path:"../sharaf/shafiya/source.mARkdown",sha:"1709d24a23a2c1a435fb4ce4cb9289abccce14ba908aae6eaab4ede37cb3f1bc"},
{id:"mumti",title:"الممتع الكبير في التصريف",path:"../sharaf/mumti/source.mARkdown",sha:"1e6b0bc46c0fb3161aa9477c5a484322dbefed94bab59404d428174b3c9be1f4"}
];
export async function loadSharaf(id){
 const book=sharafBooks.find(b=>b.id===id);if(!book)throw new Error("Unknown Sharaf book");
 const r=await fetch(new URL(book.path,import.meta.url));if(!r.ok)throw new Error("Source HTTP "+r.status);
 const bytes=await r.arrayBuffer();
 const digest=await crypto.subtle.digest("SHA-256",bytes);
 const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
 if(hex!==book.sha)throw new Error("Source checksum mismatch");
 return parsePassages(new TextDecoder("utf-8",{fatal:true}).decode(bytes),book);
}
export const searchSharaf=searchNahwu;
