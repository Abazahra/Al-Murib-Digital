import {loadQuran,removeTashkeel} from './reader.mjs?v=20261215b';
export function normalizeVerse(s){
 return removeTashkeel(s).replace(/\p{M}/gu,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/\u06E5/g,'').replace(/\u06E6/g,'').replace(/[^\p{L}\s]/gu,' ').replace(/\s+/g,' ').trim().replace(/(^| )الانسن(?= |$)/g,'$1الانسان').replace(/(^| )العدون(?= |$)/g,'$1العدوان').replace(/(^| )والعدون(?= |$)/g,'$1والعدوان');
}
export function identifyVerseIn(data,input){
 const q=normalizeVerse(input);
 if(!q)return {status:'not-found'};
 const exact=[],partial=[];
 for(const s of data.surahs)for(let i=0;i<s.ayahs.length;i++){
  const a=s.ayahs[i],n=normalizeVerse(a.text);
  if(n===q)exact.push({s,i});
  else if(q.split(' ').length>=4&&(' '+n+' ').includes(' '+q+' '))partial.push({s,i});
 }
 const hits=exact.length?exact:partial;
 if(hits.length!==1)return {status:hits.length?'ambiguous':'not-found',candidates:hits.length};
 const {s,i}=hits[0];
 return {status:exact.length?'exact':'partial',surah:s.number,name:s.name,ayah:s.ayahs[i].number,text:s.ayahs[i].text,previous:s.ayahs[i-1]??null,next:s.ayahs[i+1]??null,previousSurah:data.surahs.find(x=>x.number===s.number-1)?.name??null,nextSurah:data.surahs.find(x=>x.number===s.number+1)?.name??null};
}
export async function identifyVerse(input){return identifyVerseIn(await loadQuran(),input);}
