import json, urllib.request, unicodedata, collections, datetime, pathlib, time, os
ROOT='https://tcgcsv.com/tcgplayer/3/'
def norm(v): return ' '.join(unicodedata.normalize('NFKC',str(v or '')).lower().split())
def key(n,num):
    num=norm(num).split('/')[0]
    return norm(n), (num.lstrip('0') or '0') if num.isdigit() else num

def get(path):
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(ROOT+path,headers={'User-Agent':'PokeRoulette catalogue audit/1.0'}),timeout=45) as r: data=json.load(r)
            if not isinstance(data.get('results'),list): raise ValueError('Invalid results')
            return data['results']
        except Exception as e:
            if attempt==2: raise RuntimeError(f'{path}: {e}') from e
            time.sleep(2**attempt)

def audit(data,fetch=get):
    if data.get('schemaVersion')!=1 or not data.get('cards') or not isinstance(data.get('sets'),dict): raise ValueError('Invalid shared pricing snapshot')
    groups=collections.defaultdict(list)
    for g in fetch('groups'): groups[norm(g['name'])].append(g)
    byset=collections.defaultdict(list)
    for cid,c in data['cards'].items(): byset[c.get('setId')].append((cid,c))
    report={'schemaVersion':1,'source':'TCGCSV','createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'snapshot':data.get('generatedAt'),'snapshotCards':len(data['cards']),'scope':'Shared pricing snapshot; identity candidates only, finishes not verified','sets':[],'unmappedSets':[],'complete':True}
    totals=collections.Counter()
    for sid,cards in byset.items():
        name=data['sets'].get(sid,{}).get('name'); matches=groups.get(norm(name),[]) if name else []
        if len(matches)!=1:
            report['unmappedSets'].append({'id':sid,'name':name,'count':len(cards)}); continue
        gid=str(matches[0]['groupId']); idx=collections.defaultdict(list); quotes=collections.defaultdict(list)
        for p in fetch(gid+'/products'):
            num=next((x.get('value') for x in p.get('extendedData',[]) if x.get('name')=='Number'),None)
            if num and p.get('name') and p.get('productId'): idx[key(p['name'],num)].append(p)
        for q in fetch(gid+'/prices'):
            if isinstance(q.get('marketPrice'),(int,float)) and q['marketPrice']>0: quotes[q.get('productId')].append({'finish':q.get('subTypeName'),'usd':q['marketPrice']})
        rows=[]
        for cid,c in cards:
            m=idx.get(key(c.get('name'),c.get('number')),[]) if c.get('name') and c.get('number') else []
            status='candidate' if len(m)==1 else 'ambiguous' if m else 'unmatched'; pid=m[0]['productId'] if len(m)==1 else None; q=quotes.get(pid,[]) if pid else []
            totals['checked']+=1; totals[status]+=1; totals['quoted']+=bool(q); totals['missing']+=bool(q and not c.get('quote'))
            rows.append({'id':cid,'name':c.get('name'),'number':c.get('number'),'status':status,'productId':pid,'marketQuotes':q,'existingQuote':c.get('quote')})
        report['sets'].append({'id':sid,'name':name,'groupId':gid,'rows':rows}); print(f'{name}: {len(rows)} cards',flush=True)
    if not totals['checked']: raise ValueError('No cards compared; refusing to publish')
    report['summary']={k:totals[k] for k in ['checked','candidate','ambiguous','unmatched','quoted','missing']}; report['summary'].update(sets=len(report['sets']),unmappedSets=len(report['unmappedSets']))
    return report

if __name__ == '__main__':
    snapshot = pathlib.Path('_app/data/prices-v1.json')
    if not snapshot.is_file():
        raise SystemExit('Pricing cache unavailable. Run Daily PokeRoulette prices successfully first, then retry the audit.')
    print(f'Using cached pricing snapshot: {snapshot.stat().st_size} bytes', flush=True)
    report = audit(json.loads(snapshot.read_text(encoding='utf-8')))
    target = pathlib.Path('data/catalogue-audit.json')
    tmp = target.with_suffix('.tmp')
    tmp.write_text(json.dumps(report, ensure_ascii=False, separators=(',', ':')))
    os.replace(tmp, target)
