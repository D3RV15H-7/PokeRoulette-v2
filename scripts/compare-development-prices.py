import json, csv, os
from pathlib import Path
from collections import Counter
def read(p): return json.loads(Path(p).read_text())
a=read('_app/data/development-baseline.json'); b=read('_app/data/prices-v1.json')
counts=Counter(); changes=[]
for cid in sorted(set(a['cards'])|set(b['cards'])):
    old=a['cards'].get(cid,{}); new=b['cards'].get(cid,{})
    x=old.get('quote'); y=new.get('quote')
    counts['baseline_priced']+=bool(x); counts['development_priced']+=bool(y)
    counts['baseline_unpriced']+=bool(old and not x); counts['development_unpriced']+=bool(new and not y)
    if old and not new: counts['missing_cards']+=1
    if x and not y: counts['lost_prices']+=1
    if y and not x: counts['new_prices']+=1
    if old and new and any(old.get(k)!=new.get(k) for k in ('setId','name','number')): counts['identity_changes']+=1
    if y and y.get('via')=='cross-source verified identity and exact provider printing': counts['cross_source_fallbacks']+=1
    if x!=y or not old or not new:
        changes.append({'id':cid,'name':new.get('name',old.get('name')),'old':x,'new':y})
        if x and y and x.get('currency')==y.get('currency') and isinstance(x.get('amount'),(int,float)) and isinstance(y.get('amount'),(int,float)) and x['amount']>0 and (y['amount']/x['amount']>2 or y['amount']/x['amount']<0.5): counts['large_price_changes']+=1
report={'status':b.get('status'),'baseline':a.get('generatedAt'),'development':b.get('generatedAt'),'summary':dict(counts),'changes':changes,'approval':'manual review required'}
Path('data/development-validation.json').write_text(json.dumps(report,ensure_ascii=False))
with open('data/development-price-changes.csv','w',newline='') as f:
    w=csv.writer(f);w.writerow(['id','name','old quote','new quote'])
    for r in changes:w.writerow([r['id'],r['name'],json.dumps(r['old']),json.dumps(r['new'])])
summary='## Development pricing comparison\n\nStatus: '+str(report['status'])+'\n\n'+ '\n'.join('- '+k+': '+str(v) for k,v in counts.items())+'\n'
print(summary)
if os.getenv('GITHUB_STEP_SUMMARY'):
    with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:f.write(summary)
if b.get('status')!='ready' or counts['missing_cards'] or counts['lost_prices'] or counts['identity_changes']:
    raise SystemExit('Review required: incomplete run or potential regression')
