// Deterministic bilingual query expansion; never generates source quotations.
export const normalizeArabic = s => s.normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي');
const concepts = [
[/\b(pemimpin|penguasa|raja|kepala negara)\b/,['إمام','حاكم','أمير','سلطان','ولاة']],
[/\b(zalim|kezaliman|aniaya|sewenang-wenang)\b/,['ظلم','ظالم','جائر','جور']],
[/\b(jual beli|perdagangan)\b/,['بيع','بيوع']],
[/\b(kredit|cicilan|angsuran)\b/,['تقسيط','أجل','نسيئة']],
[/\b(suap|sogok)\b/,['رشوة','راشي','مرتشي']],
[/\b(amanah)\b/,['أمانة','أمانات']],
[/\b(guru|pengajar)\b/,['معلم','شيخ','أستاذ']],
[/\b(murid|pelajar|santri)\b/,['متعلم','طالب']],
[/\b(adab|etika)\b/,['أدب','آداب']],
[/\b(orang tua|ayah|ibu)\b/,['والدين','والد','والدة']],
[/\b(riba|bunga bank)\b/,['ربا','ربوي']],
[/\b(menuntut ilmu|belajar)\b/,['طلب العلم','تعلم']],
[/\b(nafkah)\b/,['نفقة','نفقات']],
[/\b(shalat|salat|sholat|sembahyang)\b/,["صلاة","صلوات"]],
[/\b(puasa|shaum)\b/,["صوم","صيام"]],
[/\b(zakat)\b/,["زكاة"]],
[/\b(sedekah|shadaqah|sodakoh)\b/,["صدقة","صدقات"]],
[/\b(haji|ibadah haji)\b/,["حج","حجاج"]],
[/\b(wudhu|wudu|wudlu)\b/,["وضوء"]],
[/\b(nikah|pernikahan|perkawinan)\b/,["نكاح","زواج"]],
[/\b(talak|cerai|perceraian)\b/,["طلاق"]],
[/\b(waris|warisan)\b/,["ميراث","مواريث","فرائض"]],
[/\b(utang|hutang|pinjaman)\b/,["دين","قرض"]],
[/\b(wakaf)\b/,["وقف","أوقاف"]],
[/\b(yatim)\b/,["يتيم","يتامى"]],
[/\b(tetangga)\b/,["جار","جيران"]],
[/\b(sabar|kesabaran)\b/,["صبر"]],
[/\b(syukur|bersyukur)\b/,["شكر"]],
[/\b(taubat|tobat)\b/,["توبة"]],
[/\b(ikhlas|keikhlasan)\b/,["إخلاص"]],
[/\b(jujur|kejujuran)\b/,["صدق"]],
[/\b(bohong|dusta)\b/,["كذب"]],
[/\b(adil|keadilan)\b/,["عدل","قسط"]],
[/\b(musyawarah)\b/,["شورى","مشاورة"]],
[/\b(fitnah)\b/,["فتنة","فتن"]],
[/\b(ghibah|menggunjing)\b/,["غيبة"]],
[/\b(masjid)\b/,["مسجد","مساجد"]],
[/\b(jenazah|mayat)\b/,["جنازة","جنائز","ميت"]],
[/\b(suami)\b/,["زوج"]],
[/\b(istri|isteri)\b/,["زوجة","امرأة"]],
[/\b(anak|keturunan)\b/,["ولد","أولاد","ذرية"]],
[/\b(hak|kewajiban)\b/,["حق","حقوق","واجب"]],
[/\b(perbedaan pendapat|ikhtilaf)\b/,["اختلاف","خلاف"]],
[/\b(ulama)\b/,["علماء","عالم"]],
[/\b(nahwu|tata bahasa)\b/,["نحو","إعراب"]],
[/\b(sharaf|sorof)\b/,["صرف","تصريف"]],
[/\b(balaghah)\b/,["بلاغة"]],
[/\b(majas|metafora)\b/,["مجاز","استعارة"]],
[/\b(kalimat|jumlah)\b/,["جملة","كلام"]],
[/\b(kata kerja|fiil)\b/,["فعل"]],
[/\b(kata benda|isim)\b/,["اسم"]]
];
export function expandQuery(query){
 const q=query.toLowerCase().normalize('NFKC').replace(/\b(?:dholim|dzolim|dzalim|zholim|zolim)\b/g,'zalim');
 const groups=concepts.filter(([pattern])=>pattern.test(q)).map(([,terms])=>terms.map(normalizeArabic));
 if(/[\u0600-\u06ff]/.test(q)) groups.push([normalizeArabic(q.trim())]);
 return {query:q,groups};
}
export function scorePassage(passage,groups){
 if(!groups.length)return 0;
 const normalized=normalizeArabic(passage);
 // Conservative relation filter for ruler-as-oppressor, not mere co-occurrence.
 const rulerGroup=groups.some(g=>g.includes('سلطان')&&g.includes('حاكم'));
 const injusticeGroup=groups.some(g=>g.includes('ظلم')&&g.includes('جائر'));
 if(rulerGroup&&injusticeGroup){
  const ruler='(?:امام|حاكم|امير|سلطان|ملك|والي)';
  const adj='(?:جائر|ظالم)';
  const text=normalized.replace(/~~|PageV\d+P\d+|ms\d+/g,' ').replace(/\s+/g,' ');
  const direct=new RegExp('(?:^|[^ء-ي])(?:[وبفل]?ال)?'+ruler+'\\s+(?:ال)?'+adj+'(?:$|[^ء-ي])');
  const action=new RegExp('(?:^|[^ء-ي])(?:[وف]?)(?:ظلم|يظلم|جار|يجور)\\s+(?:ال)?'+ruler+'(?:$|[^ء-ي])');
  const possessive=new RegExp('(?:^|[^ء-ي])(?:[وبف]?)(?:ظلم|جور)\\s+(?:ال)?'+ruler+'(?:$|[^ء-ي])');
  if(!direct.test(text)&&!action.test(text)&&!possessive.test(text))return 0;
 }
 const matched=groups.map(terms=>terms.some(term=>normalized.includes(term)));
 return matched.every(Boolean)?matched.length:0;
}
