"""Local evidence for review. No network requests or account secrets."""
import argparse
import csv
from collections import Counter
import json
from pathlib import Path
import plistlib
import re
import zipfile

ROOT = Path(__file__).resolve().parents[1]
URL = re.compile(r'https?://([a-zA-Z0-9._-]+)',re.I)
MARKER = 'Array.prototype.push.apply(window.LorefyMangaData,'


def table(path, header, rows):
    with path.open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.writer(f)
        writer.writerow(header)
        for row in rows:
            writer.writerow(["'"+v if isinstance(v,str) and v.startswith(('=','+','-','@','\t','\r')) else v for v in row])


def inventory(out):
    sources=[]
    for p in sorted((ROOT/'uploads/catalog-sources').glob('*.json')):
        meta=json.loads(p.read_text('utf-8-sig'))
        field=next((k for k in ('records','links','replacements','parts','fixes') if k in meta),None)
        sources.append([p.name,field,len(meta[field]) if field else '',meta.get('license','unconfirmed'),
                        meta.get('licenseUrl',''),meta.get('sourceUrl',''),meta.get('contentsLicense','')])
    table(out/'source-ledger.csv',['Build input','Count unit','Count','Recorded license (verify scope)','Terms','Origin','Contents license'],sources)
    hosts=Counter()
    counts=Counter()
    def record(name,item):
        counts[name]+=1
        domains=sorted(set(x.lower() for x in URL.findall(json.dumps(item,ensure_ascii=False))))
        hosts.update(domains)
        return [name,item.get('id',''),item.get('title',item.get('name','')),item.get('type',''),
                '|'.join(domains),bool(item.get('synopsis') or item.get('description')),str(item.get('license') or '')[:120]]
    def rows():
        for p in sorted((ROOT/'uploads').glob('lorefy-data-part*.js')):
            data=p.read_text('utf8').split(MARKER,1)[1]
            for item in json.JSONDecoder().raw_decode(data.lstrip())[0]:
                yield record('bundled',item)
        for p in sorted((ROOT/'ios-web/output/api-catalog').glob('*.json')):
            for item in json.loads(p.read_text('utf8')).get('works',[]):
                yield record('expansion',item)
        s=(ROOT/'uploads/lorefy-character-catalog.js').read_text('utf8').split('global.LorefyCharacterCatalog =',1)[1]
        casts=json.JSONDecoder().raw_decode(s.lstrip())[0]
        for group in casts.values():
            for item in group:
                yield record('cast',item)
    table(out/'catalog-records.csv',['Record set','Source ID','Title','Type','Hosts referenced','Has synopsis','License field (verify)'],rows())
    table(out/'catalog-domains.csv',['Host','Records referencing host'],hosts.most_common())
    print('Source records, including overlaps',dict(counts),'hosts',len(hosts))


def inspect(ipa,out):
    with zipfile.ZipFile(ipa) as archive:
        plist=next(n for n in archive.namelist() if re.fullmatch('Payload/[^/]+.app/Info.plist',n))
        info=plistlib.loads(archive.read(plist))
        if info.get('CFBundleIdentifier')!='com.lorefy.app':
            raise ValueError('Expected the Lorefy store bundle')
        prefix=out/('build-'+info['CFBundleVersion'])
        keys=('CFBundleIdentifier','CFBundleShortVersionString','CFBundleVersion','DTSDKName','DTXcode','MinimumOSVersion','UIDeviceFamily')
        summary={k:info.get(k) for k in keys}
        rows=[]
        manifests={}
        for name in archive.namelist():
            if not name.endswith('/PrivacyInfo.xcprivacy'):
                continue
            manifest=plistlib.loads(archive.read(name))
            manifests[name]=manifest
            for item in manifest.get('NSPrivacyCollectedDataTypes',[]):
                label='NSPrivacyCollectedDataType'
                rows.append([name,item[label].removeprefix(label),item.get(label+'Linked','unknown'),
                             item.get(label+'Tracking','unknown'),' | '.join(x.removeprefix(label+'Purpose') for x in item.get(label+'Purposes',[]))])
        table(prefix.with_suffix('.csv'),['Manifest','Type','Linked','Tracking','Purposes'],rows)
        prefix.with_suffix('.json').write_text(json.dumps({'build':summary,'manifests':manifests},indent=2),encoding='utf8')
        print(summary,'manifests',len(manifests),'distinct types',len(set(x[1] for x in rows)))


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('out',type=Path)
    parser.add_argument('--ipa',type=Path)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    inventory(args.out)
    if args.ipa:
        inspect(args.ipa,args.out)
