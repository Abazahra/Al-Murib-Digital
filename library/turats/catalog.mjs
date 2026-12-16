const root = new URL("../../", import.meta.url);
async function json(path) {
  const r = await fetch(new URL(path,root));
  if (!r.ok) throw new Error("Catalog HTTP "+r.status);
  return r.json();
}
export async function loadTuratsCatalog() {
  const [registry,fiqh,kashshaf] = await Promise.all([
    json("library/sources.json"),json("library/index/fiqh/catalog.json"),
    json("library/index/tafsir/al-kashshaf/build-manifest.json")
  ]);
  return registry.sources.filter(s=>s.title_ar && s.discipline).map(s=>{
    const f=fiqh.books.find(b=>b.book_id===s.id);
    const k=kashshaf.book_id===s.id?kashshaf:null;
    const adapter=f?"fiqh":k?"kashshaf":s.id==="nahwu-al-ajurrumiyyah"&&s.text_imported?"ajurrumiyyah":null;
    return {...s,adapter,chunkCount:f?.chunk_count??k?.chunk_count??null,
      readiness:adapter==="ajurrumiyyah"?"chapter-search":adapter?"indexed":s.text_imported?"imported":"metadata",
      searchReady:!!adapter,readerReady:!!adapter};
  });
}
export function filterTuratsCatalog(books,{discipline="",query="",readyOnly=false}={}) {
  const norm=v=>String(v??"").normalize("NFC").replace(/[أإآٱ]/g,"ا").replace(/[\p{M}ـ]/gu,"").toLowerCase().trim();
  return books.filter(b=>(!discipline||b.discipline===discipline)&&(!readyOnly||b.searchReady)&&norm([b.title_ar,b.title_id,b.author].join(" ")).includes(norm(query)));
}
