"""Read-only CardCorpus comparison. Data: CardCorpus (CC BY 4.0).
https://github.com/cardcorpus/pokemon-card-dataset
"""
import json, urllib.request, urllib.error, collections, pathlib, re, unicodedata, time
ROOT = 'https://pokemon.cardcorpus.com/v1/'
def get(path):
    for attempt in range(3):
        try:
            request = urllib.request.Request(ROOT+path, headers={'User-Agent': 'PokeRoulette-CatalogueAudit/1.1', 'Accept': 'application/json'})
            with urllib.request.urlopen(request, timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as exc:
            if exc.code in (401, 403, 404) or attempt == 2: raise
            time.sleep(2**attempt)
            continue
        except (urllib.error.URLError, TimeoutError):
            if attempt == 2: raise
            time.sleep(2**attempt)
def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFKD',str(s or '')).casefold() if c.isalnum() or c in '!?♀♂')
def num(s):
    s=str(s or '').split('/')[0].strip().lower()
    return str(int(s)) if s.isdigit() else s
def compare(data, fetch=get):
    sets=fetch('sets/english.json')['sets']
    available=set(fetch('marketplaces.json')['sets'])
    index=collections.defaultdict(set)
    for s in sets:
        for name in (s['name'],s['englishName']):
            index[norm(name)].add(s['id'])
    rows=[]; totals=collections.Counter()
    for group in data['sets']:
        names=index[norm(group['name'])]
        sid=next(iter(names)) if len(names)==1 else None
        cards=collections.defaultdict(list); market={}
        if sid:
            for c in fetch('sets/'+sid+'.json')['cards']:
                if c.get('language')=='en':
                    cards[(norm(c['name']),num(c.get('number',{}).get('short')))].append(c)
            if sid in available: market=fetch('marketplaces/'+sid+'.json')['cards']
        for r in group['rows']:
            matches=cards[(norm(r['name']),num(r['number']))]
            c=matches[0] if len(matches)==1 else None
            m=market.get(c['id'],{}) if c else {}
            q=r.get('existingQuote') or {}
            old=q.get('productId') if isinstance(q,dict) else None
            cm=m.get('cardmarket',[]); tc=m.get('tcgplayer',[])
            status='unmapped_set' if not sid else 'matched' if c else 'ambiguous' if matches else 'unmatched'
            cm_status='no_reference' if not cm else 'no_existing_id' if not old else 'agrees' if str(old) in list(map(str,cm)) else 'disagrees'
            totals[status]+=1; totals['cm_'+cm_status]+=1
            if c and r['status']=='unmatched': totals['previously_unmatched_identity']+=1
            if c and r['status']=='unmatched' and tc: totals['previously_unmatched_with_tcg_ids']+=1
            rows.append(dict(id=r['id'],set=sid,status=status,card=c['id'] if c else None,existingProduct=old,cardmarket=cm,tcgplayer=tc,cardmarketStatus=cm_status,variants=m.get('variants',{}),existingQuote=q))
    return dict(source='CardCorpus CC BY 4.0',scope='Exact set/name/number candidates only; no price or finish verification',summary=dict(totals),rows=rows,unmappedAuditSets=data.get('unmappedSets',[]))
if __name__=='__main__':
    p=pathlib.Path('data/catalogue-audit.json')
    data=json.loads(p.read_text(encoding='utf-8'))
    try:
        report=compare(data)
        report['status']='complete'
    except (urllib.error.URLError, TimeoutError) as exc:
        report=dict(source='CardCorpus CC BY 4.0', status='source_unavailable',
                    error=str(exc), summary={}, rows=[],
                    scope='Comparison incomplete; no matching conclusions can be drawn')
        print('::warning::CardCorpus source unavailable: '+str(exc))
    pathlib.Path('data/cardcorpus-audit.json').write_text(json.dumps(report,ensure_ascii=False),encoding='utf-8')
    print(json.dumps(report['summary'],indent=2))
