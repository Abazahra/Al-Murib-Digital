import pathlib,re,json,hashlib,collections
names='الفاتحة|البقرة|آل عمران|النساء|المائدة|الأنعام|الأعراف|الأنفال|التوبة|يونس|هود|يوسف|الرعد|إبراهيم|الحجر|النحل|الإسراء|الكهف|مريم|طه|الأنبياء|الحج|المؤمنون|النور|الفرقان|الشعراء|النمل|القصص|العنكبوت|الروم|لقمان|السجدة|الأحزاب|سبأ|فاطر|يس|الصافات|ص|الزمر|غافر|فصلت|الشورى|الزخرف|الدخان|الجاثية|الأحقاف|محمد|الفتح|الحجرات|ق|الذاريات|الطور|النجم|القمر|الرحمن|الواقعة|الحديد|المجادلة|الحشر|الممتحنة|الصف|الجمعة|المنافقون|التغابن|الطلاق|التحريم|الملك|القلم|الحاقة|المعارج|نوح|الجن|المزمل|المدثر|القيامة|الإنسان|المرسلات|النبأ|النازعات|عبس|التكوير|الانفطار|المطففين|الانشقاق|البروج|الطارق|الأعلى|الغاشية|الفجر|البلد|الشمس|الليل|الضحى|الشرح|التين|العلق|القدر|البينة|الزلزلة|العاديات|القارعة|التكاثر|العصر|الهمزة|الفيل|قريش|الماعون|الكوثر|الكافرون|النصر|المسد|الإخلاص|الفلق|الناس'.split('|')
counts=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6]
assert len(names)==len(counts)==114 and sum(counts)==6236
def norm(s):
    return ' '.join(re.sub(r'\bms\d+\b','',s).translate(str.maketrans('أإآة','اااه')).split())
lookup={norm(n):i+1 for i,n in enumerate(names)}
lookup.update({norm('المومنون'):23,norm('المنافقين'):63})
groups={'al-kashshaf':[pathlib.Path('library/tafsir/al-kashshaf/source.mARkdown')],'ibn-kathir':sorted(pathlib.Path('library/tafsir/ibn-kathir').glob('part-*.mARkdown'))}
report={}
for book,files in groups.items():
    rows=[]; rejected=[]; coverage=collections.defaultdict(set)
    for p in files:
        raw=p.read_bytes(); sha=hashlib.sha256(raw).hexdigest(); offset=0
        for n,line in enumerate(raw.splitlines(keepends=True),1):
            s=line.decode('utf-8').strip()
            clean=re.sub(r'\bms\d+\b','',s)
            m=re.match(r'^#\s*\|\s*([^:]+?)\s*:\s*\(\s*(\d+)\s*(?:[-:]\s*(\d+)\s*)?\)',clean)
            kind='pipe'
            if not m and book=='ibn-kathir':
                m=re.match(r'^#\s*>\s*الآيات\s*\(\s*([^\d]+?)\s+(\d+)\s*(?:[-:]\s*(\d+)\s*)?\)\s*<',clean)
                kind='ayat-header'
            if m:
                surah=lookup.get(norm(m[1])); start=int(m[2]); end=int(m[3] or m[2])
                row=dict(file=str(p),line=n,byteOffset=offset,sha256=sha,surah=surah,start=start,end=end,heading=s,markerType=kind)
                if surah and 1<=start<=end<=counts[surah-1]:
                    rows.append(row); coverage[surah].update(range(start,end+1))
                else: rejected.append(row)
            offset+=len(line)
    gaps={str(i):sorted(set(range(1,c+1))-coverage[i]) for i,c in enumerate(counts,1) if len(coverage[i])!=c}
    print(book,'valid ranges',len(rows),'rejected',len(rejected),'covered verses',sum(map(len,coverage.values())),'of 6236')
    if book=='ibn-kathir':
        assert not gaps, 'Ibn Kathir coverage regression'
        assert not rejected, 'Unrecognized explicit markers'
    print('gaps',json.dumps(gaps)); print('rejected',json.dumps(rejected,ensure_ascii=False))
    report[book]=dict(ranges=rows,rejected=rejected,gaps=gaps,numbering='Kufi 6236; explicit source labels only')
out=pathlib.Path('library/index/tafsir/ayah-locations.json')
out.parent.mkdir(parents=True,exist_ok=True)
out.write_text(json.dumps(dict(schemaVersion=1,books=report),ensure_ascii=False,separators=(',',':')),encoding='utf-8')
# Index records are marker locations, not verified commentary boundaries.
for book,data in report.items():
    assert all(r['start']<=r['end'] for r in data['ranges'])
    assert not data['rejected']
    for surah,ayah in [(1,2),(112,1),(107,7)]:
        hits=[r for r in data['ranges'] if r['surah']==surah and r['start']<=ayah<=r['end']]
        if book=='ibn-kathir': assert hits,(book,surah,ayah)
print('Index generated:',out,out.stat().st_size)
