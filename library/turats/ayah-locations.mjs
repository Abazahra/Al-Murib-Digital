const root=new URL('../../',import.meta.url);
export async function loadAyahLocations(){
 const r=await fetch(new URL('library/index/tafsir/ayah-locations.json',root));
 if(!r.ok) throw Error('Indeks ayat belum tersedia');
 const index=await r.json();
 if(index.schemaVersion!==1||!index.books) throw Error('Format indeks tidak valid');
 return index;
}
export function findAyahLocations(index,book,surah,ayah){
 if(!Number.isInteger(surah)||surah<1||surah>114||!Number.isInteger(ayah)||ayah<1||ayah>286) throw Error('Nomor surah atau ayat tidak valid');
 const data=index.books[book];
 if(!data) throw Error('Kitab tidak tersedia');
 return data.ranges.filter(r=>r.surah===surah&&r.start<=ayah&&r.end>=ayah).sort((a,b)=>(a.markerType==='pipe'?0:1)-(b.markerType==='pipe'?0:1)||a.file.localeCompare(b.file)||a.byteOffset-b.byteOffset);
}
export async function verifyAyahLocation(row){
 if(!/^library\/tafsir\/(?:al-kashshaf\/source|ibn-kathir\/part-\d{2})\.mARkdown$/.test(row.file)) throw Error('Lokasi sumber tidak valid');
 const r=await fetch(new URL(row.file,root));
 if(!r.ok) throw Error('Sumber tidak tersedia');
 const bytes=new Uint8Array(await r.arrayBuffer());
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(sha!==row.sha256) throw Error('Checksum sumber tidak cocok');
 const start=row.byteOffset;
 if(!Number.isInteger(start)||start<0||start>=bytes.length||(start>0&&bytes[start-1]!==10)) throw Error('Offset tidak valid');
 let end=bytes.indexOf(10,start);if(end<0)end=bytes.length;
 const heading=new TextDecoder('utf-8',{fatal:true}).decode(bytes.slice(start,end)).trim();
 if(heading!==row.heading) throw Error('Penanda sumber tidak cocok');
 return {...row,heading,matchType:'explicit-source-marker',notice:'Lokasi penanda ayat, bukan batas pembahasan tafsir terverifikasi.'};
}
