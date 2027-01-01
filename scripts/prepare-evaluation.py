"""Prepare a small retrospective holdout from local files; never calls APIs."""
import argparse,csv,json,hashlib
from pathlib import Path
parser=argparse.ArgumentParser()
parser.add_argument('--reviews',type=Path,required=True)
parser.add_argument('--annotations',type=Path,required=True)
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
reviews={r['review_id']:r for r in csv.DictReader(args.reviews.open(encoding='utf-8-sig'))}
annotations=[json.loads(line) for line in args.annotations.read_text(encoding='utf-8').splitlines() if line.strip()]
excluded={r['source_review_id'] for r in json.loads((root/'data/demo_sources.json').read_text(encoding='utf-8'))['sources']}
demo_texts={r['text'].strip().casefold() for r in json.loads((root/'data/demo.json').read_text(encoding='utf-8'))['records']}
products={'B09D4ZT1RH':'DYMO 4XL','B01MA3EYC5':'Rollo USB','B0C58LJRDD':'MUNBYN USB'}
records=[];references=[];provenance=[];seen=set(demo_texts)
for asin,product in products.items():
    for bucket in ['insufficient','single','multi']:
        pool=[]
        for a in annotations:
            r=reviews.get(a['review_id'])
            if not r or r['parent_asin']!=asin or a['review_id'] in excluded:continue
            if a['annotation_status'] not in ['labeled','insufficient']:continue
            kind='insufficient' if a['annotation_status']=='insufficient' else 'single' if len(a['issues'])==1 else 'multi'
            if kind!=bucket or r['review_text'].strip().casefold() in seen:continue
            pool.append((r,a))
        pool.sort(key=lambda pair:(len(pair[0]['review_text']),pair[0]['review_id']))
        if len(pool)<2:raise ValueError(f'Not enough disjoint records: {asin} {bucket}')
        offset=max(0,len(pool)//2-1)
        pair_id=f'pair-{len(records)//2+1:02}'
        for r,a in pool[offset:offset+2]:
            sample_id=f'eval-{len(records)+1:02}'
            text=r['review_text'].strip();seen.add(text.casefold())
            records.append({'id':sample_id,'product':product,'rating':int(float(r['rating'])),'text':text,
                'context':'USB 连接、4×6 直热物流标签打印机；支持范围需按历史版本核实。','pair_id':pair_id})
            references.append({'id':sample_id,'stratum':bucket,'prior_agent_annotation':a,
                'reference_status':'prior agent annotation, NOT a human gold standard'})
            provenance.append({'id':sample_id,'pair_id':pair_id,'review_id':r['review_id'],'parent_asin':asin,'date_utc':r['date_utc'],
                'text_sha256':hashlib.sha256(text.encode()).hexdigest(),'selection_stratum':bucket})
samples={'dataset':'Amazon Reviews 2023','scope':'18 retrospective records; disjoint from 8 replay examples, same source and products',
    'note':'No human timing or live-model quality scores have been collected. Pairing is approximate, not proof of causal efficiency gains.', 'records':records}
(root/'data/evaluation_samples.json').write_text(json.dumps(samples,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
with (root/'data/evaluation_reviews.csv').open('w',encoding='utf-8-sig',newline='') as f:
    writer=csv.DictWriter(f,fieldnames=['id','product','rating','text','context']);writer.writeheader();writer.writerows({k:r[k] for k in writer.fieldnames} for r in records)
for name,value in [('references_agent.json',references),('provenance.json',provenance)]:
    (root/'evaluation'/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Prepared 18 records, 9 matched pairs, no overlap with replay IDs/texts; no API calls.')
