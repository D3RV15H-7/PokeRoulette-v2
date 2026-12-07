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

# Only deterministic set aliases; never use fuzzy similarity to assign a group.
import re

def setnorm(value):
    value = unicodedata.normalize('NFKD', str(value or '')).casefold()
    value = ''.join(c for c in value if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9]', '', value.replace('&', ' and '))

SERIES = {'ex': ['EX'], 'dp': ['DP', 'Diamond and Pearl'],
          'bw': ['BW', 'Black and White'], 'xy': ['XY'],
          'sm': ['SM', 'Sun and Moon'], 'swsh': ['SWSH', 'Sword and Shield'],
          'sv': ['SV', 'Scarlet and Violet'], 'me': ['ME', 'Mega Evolution']}
PROMOS = {'basep': ['Wizards Black Star Promos', 'WotC Promo', 'WotC Promos'],
          'np': ['Nintendo Promos', 'Nintendo Black Star Promos'],
          'hgssp': ['HGSS Promos', 'HGSS Black Star Promos', 'HeartGold SoulSilver Promos']}
SUBSETS = {'exu': ['Unseen Forces Unown', 'Unseen Forces Unown Collection'],
           'cel25cc': ['Celebrations Classic Collection', 'Celebrations: Classic Collection'],
           'sma': ['Hidden Fates Shiny Vault'], 'swsh4.5sv': ['Shining Fates Shiny Vault'],
           'swsh12.5gg': ['Crown Zenith Galarian Gallery'],
           '30th-c': ['30th Classic Collection', '30th Celebration Classic Collection']}

def aliases(sid, name):
    sid = str(sid or '')
    names = [name] + PROMOS.get(sid, []) + SUBSETS.get(sid, [])
    match = re.fullmatch(r'(swsh|sv|sm|xy|bw|dp|ex|me)(\d+(?:\.\d+)?[bw]?)', sid)
    if match:
        prefix, number = match.groups()
        for series in SERIES[prefix]:
            names.extend([f'{series} {name}', f'{series} {number} {name}',
                          f'{series} {number.zfill(2)} {name}'])
    for prefix, series_names in SERIES.items():
        if sid == prefix+'p':
            for series in series_names:
                names.extend([f'{series} Promos', f'{series} Black Star Promos', f'{series} Promo Cards'])
    if re.fullmatch(r'20\d{2}(?:bw|xy|sm|swsh|sv)', sid):
        year = sid[:4]
        names.extend([f"McDonald's {year}", f"McDonald's Promos {year}", f"McDonald's {year} Collection"])
    if sid.endswith('tg') and sid.startswith('swsh'):
        names.extend([f'SWSH {name}', f'Sword and Shield {name}'])
    return {setnorm(n) for n in names if n}

GROUP_OVERRIDES = {'2021swsh': (2782, "McDonald's 25th Anniversary Promos"),
 '30th': (24722, 'ME: 30th Celebration'),
 '30th-c': (24837, 'ME: 30th Celebration Classic Collection'),
 'bog': (1455, 'Best of Promos'),
 'ecard1': (1375, 'Expedition'),
 'exu': (1398, 'EX Unseen Forces'),
 'mee': (24461, 'MEE: Mega Evolution Energies'),
 'mep': (24451, 'ME: Mega Evolution Promo'),
 'ru1': (1433, 'Rumble'),
 'sm1': (1863, 'SM Base Set'),
 'sv01': (22873, 'SV01: Scarlet & Violet Base Set'),
 'sv03.5': (23237, 'SV: Scarlet & Violet 151'),
 'sve': (24382, 'SVE: Scarlet & Violet Energies'),
 'svp': (22872, 'SV: Scarlet & Violet Promo Cards'),
 'swsh1': (2585, 'SWSH01: Sword & Shield Base Set'),
 'swsh10tg': (3068, 'SWSH10: Astral Radiance Trainer Gallery'),
 'swsh11tg': (3172, 'SWSH11: Lost Origin Trainer Gallery'),
 'swsh12.5gg': (17689, 'SWSH: Crown Zenith: Galarian Gallery'),
 'swsh12tg': (17674, 'SWSH12: Silver Tempest Trainer Gallery'),
 'swsh9tg': (3020, 'SWSH09: Brilliant Stars Trainer Gallery'),
 'swshp': (2545, 'SWSH: Sword & Shield Promo Cards'),
 'xy1': (1387, 'XY Base Set')}


def resolve_group(sid, name, groups, all_groups):
    if sid in GROUP_OVERRIDES:
        gid, expected = GROUP_OVERRIDES[sid]
        matches = [g for g in all_groups if str(g['groupId']) == str(gid) and setnorm(g['name']) == setnorm(expected)]
        return matches, 'explicit_group' if len(matches)==1 else 'explicit_group_unavailable'
    exact = groups.get(norm(name), []) if name else []
    if len(exact) == 1:
        return exact, 'exact'
    if len(exact) > 1:
        return exact, 'ambiguous_exact'
    keys = aliases(sid, name)
    matches = [g for g in all_groups if setnorm(g['name']) in keys]
    return matches, 'alias' if len(matches)==1 else 'ambiguous_alias' if matches else 'unresolved'

# Conservative normalization: preserve gameplay suffixes and collector prefixes.
PROMO_PREFIX = {'swshp':'swsh','smp':'sm','xyp':'xy','bwp':'bw','dpp':'dp','hgssp':'hgss','svp':'svp','mep':'mep'}

def number_key(value, sid):
    v = norm(value).split('/')[0].strip()
    v = re.sub(r'\s+', '', v)
    m = re.fullmatch(r'([a-z]*)(\d+)([a-z]*)', v)
    if not m: return v
    prefix, digits, suffix = m.groups()
    if prefix == PROMO_PREFIX.get(sid): prefix = ''
    return prefix + str(int(digits)) + suffix

def name_key(value):
    v = unicodedata.normalize('NFKD', str(value or '')).casefold()
    v = ''.join(c for c in v if not unicodedata.combining(c))
    v = v.replace('♀',' female ').replace('♂',' male ')
    # Only explicit artwork descriptions, never arbitrary parenthetical text.
    v = re.sub(r'\s*\((?:full art|alternate art|alt art|illustration rare|special illustration rare|ultra rare|secret rare|hyper rare|double rare|rainbow rare)\)\s*$', '', v)
    v = re.sub(r'\s+-\s+(?:full art|alternate art|alt art|illustration rare|special illustration rare|ultra rare|secret rare|hyper rare|double rare|rainbow rare)$', '', v)
    v = re.sub(r"[’'`.]", '', v)
    return re.sub(r'[\s‐‑–—-]+', ' ', v).strip()

def descriptor_key(name, number):
    v = name_key(name)
    n = norm(number).split('/')[0]
    m = re.search(r'\s*\((\d+)\)$', v)
    if m and n.isdigit() and int(m.group(1)) == int(n):
        v = v[:m.start()]
    v = re.sub(r'\s*\((?:secret|prime|special)\)$', '', v)
    if re.search(r'\s+' + re.escape(n) + r'/\d+$', v):
        v = re.sub(r'\s+\d+/\d+$', '', v)
    v = re.sub(r'^nidoran\s+(?:f|female)$', 'nidoran female', v)
    v = re.sub(r'^nidoran\s+(?:m|male)$', 'nidoran male', v)
    v = re.sub(r'\s*(?:◇| prism star)$', ' prism star', v)
    return v.strip()

def normalized_key(name, number, sid):
    return name_key(name), number_key(number, sid)


def audit(data,fetch=get):
    if data.get('schemaVersion')!=1 or not data.get('cards') or not isinstance(data.get('sets'),dict): raise ValueError('Invalid shared pricing snapshot')
    groups=collections.defaultdict(list)
    all_groups = fetch('groups')
    for g in all_groups: groups[norm(g['name'])].append(g)
    byset=collections.defaultdict(list)
    for cid,c in data['cards'].items(): byset[c.get('setId')].append((cid,c))
    report={'schemaVersion':1,'source':'TCGCSV','createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'snapshot':data.get('generatedAt'),'snapshotCards':len(data['cards']),'scope':'Shared pricing snapshot; identity candidates only, finishes not verified','sets':[],'unmappedSets':[],'complete':True}
    totals=collections.Counter()
    report['setMatching'] = []
    report['cardMatchingVersion'] = 4
    report['cardMatchingMethods'] = {}
    report['sourceGroups'] = [{'groupId':g['groupId'],'name':g['name']} for g in all_groups]
    for sid,cards in byset.items():
        name=data['sets'].get(sid,{}).get('name'); matches, method = resolve_group(sid,name,groups,all_groups)
        report['setMatching'].append({'id':sid,'name':name,'count':len(cards),'method':method,'groups':[{'groupId':g['groupId'],'name':g['name']} for g in matches], 'excludedByAppPolicy':str(sid).startswith('tk-') or sid=='mfb'})
        if len(matches)!=1:
            report['unmappedSets'].append({'id':sid,'name':name,'count':len(cards)}); continue
        gid=str(matches[0]['groupId']); idx=collections.defaultdict(list); normalized=collections.defaultdict(list); bynumber=collections.defaultdict(list); quotes=collections.defaultdict(list)
        for p in fetch(gid+'/products'):
            num=next((x.get('value') for x in p.get('extendedData',[]) if x.get('name')=='Number'),None)
            if num and p.get('name') and p.get('productId'):
                idx[key(p['name'],num)].append(p)
                normalized[normalized_key(p['name'],num,sid)].append(p)
                bynumber[number_key(num,sid)].append({'productId':p['productId'],'name':p['name'],'number':num})
        for q in fetch(gid+'/prices'):
            if isinstance(q.get('marketPrice'),(int,float)) and q['marketPrice']>0: quotes[q.get('productId')].append({'finish':q.get('subTypeName'),'usd':q['marketPrice']})
        rows=[]
        for cid,c in cards:
            m=idx.get(key(c.get('name'),c.get('number')),[]) if c.get('name') and c.get('number') else []
            match_method = 'exact' if m else 'unmatched'
            if not m and c.get('name') and c.get('number'):
                m = normalized.get(normalized_key(c['name'],c['number'],sid),[])
                match_method = 'normalized' if m else 'unmatched'
            if not m and c.get('name') and c.get('number'):
                same = bynumber.get(number_key(c['number'],sid),[])
                if len({p['productId'] for p in same}) == 1:
                    m = [p for p in same if descriptor_key(p['name'],p['number']) == descriptor_key(c['name'],c['number'])]
                    if m: match_method = 'controlled_descriptor'
            m = list({p['productId']:p for p in m}.values())
            if len(m)>1: match_method = 'ambiguous'
            report['cardMatchingMethods'][match_method] = report['cardMatchingMethods'].get(match_method,0)+1
            status='candidate' if len(m)==1 else 'ambiguous' if m else 'unmatched'; pid=m[0]['productId'] if len(m)==1 else None; q=quotes.get(pid,[]) if pid else []
            totals['checked']+=1; totals[status]+=1; totals['quoted']+=bool(q); totals['missing']+=bool(q and not c.get('quote'))
            rows.append({'id':cid,'name':c.get('name'),'number':c.get('number'),'status':status,'productId':pid,'marketQuotes':q,'existingQuote':c.get('quote'),'matchMethod':match_method,'sourceName':m[0]['name'] if len(m)==1 else None,'sameNumberProducts':bynumber.get(number_key(c.get('number'),sid),[]) if status!='candidate' else []})
        reuse=collections.Counter(r['productId'] for r in rows if r['productId'] is not None)
        for row in rows:
            if row['productId'] is not None and reuse[row['productId']]>1:
                row['sharedProductCandidate']=True
        report['sets'].append({'id':sid,'name':name,'groupId':gid,'groupName':matches[0]['name'],'matchMethod':method,'rows':rows}); print(f'{name}: {len(rows)} cards',flush=True)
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
, v)
    if m and n.isdigit() and int(m.group(1)) == int(n):
        v = v[:m.start()]
    v = re.sub(r'\s*\((?:secret|prime|special)\)
    return name_key(name), number_key(number, sid)


def audit(data,fetch=get):
    if data.get('schemaVersion')!=1 or not data.get('cards') or not isinstance(data.get('sets'),dict): raise ValueError('Invalid shared pricing snapshot')
    groups=collections.defaultdict(list)
    all_groups = fetch('groups')
    for g in all_groups: groups[norm(g['name'])].append(g)
    byset=collections.defaultdict(list)
    for cid,c in data['cards'].items(): byset[c.get('setId')].append((cid,c))
    report={'schemaVersion':1,'source':'TCGCSV','createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'snapshot':data.get('generatedAt'),'snapshotCards':len(data['cards']),'scope':'Shared pricing snapshot; identity candidates only, finishes not verified','sets':[],'unmappedSets':[],'complete':True}
    totals=collections.Counter()
    report['setMatching'] = []
    report['cardMatchingVersion'] = 3
    report['cardMatchingMethods'] = {}
    report['sourceGroups'] = [{'groupId':g['groupId'],'name':g['name']} for g in all_groups]
    for sid,cards in byset.items():
        name=data['sets'].get(sid,{}).get('name'); matches, method = resolve_group(sid,name,groups,all_groups)
        report['setMatching'].append({'id':sid,'name':name,'count':len(cards),'method':method,'groups':[{'groupId':g['groupId'],'name':g['name']} for g in matches], 'excludedByAppPolicy':str(sid).startswith('tk-') or sid=='mfb'})
        if len(matches)!=1:
            report['unmappedSets'].append({'id':sid,'name':name,'count':len(cards)}); continue
        gid=str(matches[0]['groupId']); idx=collections.defaultdict(list); normalized=collections.defaultdict(list); bynumber=collections.defaultdict(list); quotes=collections.defaultdict(list)
        for p in fetch(gid+'/products'):
            num=next((x.get('value') for x in p.get('extendedData',[]) if x.get('name')=='Number'),None)
            if num and p.get('name') and p.get('productId'):
                idx[key(p['name'],num)].append(p)
                normalized[normalized_key(p['name'],num,sid)].append(p)
                bynumber[number_key(num,sid)].append({'productId':p['productId'],'name':p['name'],'number':num})
        for q in fetch(gid+'/prices'):
            if isinstance(q.get('marketPrice'),(int,float)) and q['marketPrice']>0: quotes[q.get('productId')].append({'finish':q.get('subTypeName'),'usd':q['marketPrice']})
        rows=[]
        for cid,c in cards:
            m=idx.get(key(c.get('name'),c.get('number')),[]) if c.get('name') and c.get('number') else []
            match_method = 'exact' if m else 'unmatched'
            if not m and c.get('name') and c.get('number'):
                m = normalized.get(normalized_key(c['name'],c['number'],sid),[])
                match_method = 'normalized' if m else 'unmatched'
            m = list({p['productId']:p for p in m}.values())
            if len(m)>1: match_method = 'ambiguous'
            report['cardMatchingMethods'][match_method] = report['cardMatchingMethods'].get(match_method,0)+1
            status='candidate' if len(m)==1 else 'ambiguous' if m else 'unmatched'; pid=m[0]['productId'] if len(m)==1 else None; q=quotes.get(pid,[]) if pid else []
            totals['checked']+=1; totals[status]+=1; totals['quoted']+=bool(q); totals['missing']+=bool(q and not c.get('quote'))
            rows.append({'id':cid,'name':c.get('name'),'number':c.get('number'),'status':status,'productId':pid,'marketQuotes':q,'existingQuote':c.get('quote'),'matchMethod':match_method,'sourceName':m[0]['name'] if len(m)==1 else None,'sameNumberProducts':bynumber.get(number_key(c.get('number'),sid),[]) if status!='candidate' else []})
        reuse=collections.Counter(r['productId'] for r in rows if r['productId'] is not None)
        for row in rows:
            if row['productId'] is not None and reuse[row['productId']]>1:
                row['sharedProductCandidate']=True
        report['sets'].append({'id':sid,'name':name,'groupId':gid,'groupName':matches[0]['name'],'matchMethod':method,'rows':rows}); print(f'{name}: {len(rows)} cards',flush=True)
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
, '', v)
    v = re.sub(r'\s+\d+/\d+
    return name_key(name), number_key(number, sid)


def audit(data,fetch=get):
    if data.get('schemaVersion')!=1 or not data.get('cards') or not isinstance(data.get('sets'),dict): raise ValueError('Invalid shared pricing snapshot')
    groups=collections.defaultdict(list)
    all_groups = fetch('groups')
    for g in all_groups: groups[norm(g['name'])].append(g)
    byset=collections.defaultdict(list)
    for cid,c in data['cards'].items(): byset[c.get('setId')].append((cid,c))
    report={'schemaVersion':1,'source':'TCGCSV','createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'snapshot':data.get('generatedAt'),'snapshotCards':len(data['cards']),'scope':'Shared pricing snapshot; identity candidates only, finishes not verified','sets':[],'unmappedSets':[],'complete':True}
    totals=collections.Counter()
    report['setMatching'] = []
    report['cardMatchingVersion'] = 3
    report['cardMatchingMethods'] = {}
    report['sourceGroups'] = [{'groupId':g['groupId'],'name':g['name']} for g in all_groups]
    for sid,cards in byset.items():
        name=data['sets'].get(sid,{}).get('name'); matches, method = resolve_group(sid,name,groups,all_groups)
        report['setMatching'].append({'id':sid,'name':name,'count':len(cards),'method':method,'groups':[{'groupId':g['groupId'],'name':g['name']} for g in matches], 'excludedByAppPolicy':str(sid).startswith('tk-') or sid=='mfb'})
        if len(matches)!=1:
            report['unmappedSets'].append({'id':sid,'name':name,'count':len(cards)}); continue
        gid=str(matches[0]['groupId']); idx=collections.defaultdict(list); normalized=collections.defaultdict(list); bynumber=collections.defaultdict(list); quotes=collections.defaultdict(list)
        for p in fetch(gid+'/products'):
            num=next((x.get('value') for x in p.get('extendedData',[]) if x.get('name')=='Number'),None)
            if num and p.get('name') and p.get('productId'):
                idx[key(p['name'],num)].append(p)
                normalized[normalized_key(p['name'],num,sid)].append(p)
                bynumber[number_key(num,sid)].append({'productId':p['productId'],'name':p['name'],'number':num})
        for q in fetch(gid+'/prices'):
            if isinstance(q.get('marketPrice'),(int,float)) and q['marketPrice']>0: quotes[q.get('productId')].append({'finish':q.get('subTypeName'),'usd':q['marketPrice']})
        rows=[]
        for cid,c in cards:
            m=idx.get(key(c.get('name'),c.get('number')),[]) if c.get('name') and c.get('number') else []
            match_method = 'exact' if m else 'unmatched'
            if not m and c.get('name') and c.get('number'):
                m = normalized.get(normalized_key(c['name'],c['number'],sid),[])
                match_method = 'normalized' if m else 'unmatched'
            m = list({p['productId']:p for p in m}.values())
            if len(m)>1: match_method = 'ambiguous'
            report['cardMatchingMethods'][match_method] = report['cardMatchingMethods'].get(match_method,0)+1
            status='candidate' if len(m)==1 else 'ambiguous' if m else 'unmatched'; pid=m[0]['productId'] if len(m)==1 else None; q=quotes.get(pid,[]) if pid else []
            totals['checked']+=1; totals[status]+=1; totals['quoted']+=bool(q); totals['missing']+=bool(q and not c.get('quote'))
            rows.append({'id':cid,'name':c.get('name'),'number':c.get('number'),'status':status,'productId':pid,'marketQuotes':q,'existingQuote':c.get('quote'),'matchMethod':match_method,'sourceName':m[0]['name'] if len(m)==1 else None,'sameNumberProducts':bynumber.get(number_key(c.get('number'),sid),[]) if status!='candidate' else []})
        reuse=collections.Counter(r['productId'] for r in rows if r['productId'] is not None)
        for row in rows:
            if row['productId'] is not None and reuse[row['productId']]>1:
                row['sharedProductCandidate']=True
        report['sets'].append({'id':sid,'name':name,'groupId':gid,'groupName':matches[0]['name'],'matchMethod':method,'rows':rows}); print(f'{name}: {len(rows)} cards',flush=True)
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
, '', v) if re.search(r'\s+' + re.escape(n) + r'/\d+
    return name_key(name), number_key(number, sid)


def audit(data,fetch=get):
    if data.get('schemaVersion')!=1 or not data.get('cards') or not isinstance(data.get('sets'),dict): raise ValueError('Invalid shared pricing snapshot')
    groups=collections.defaultdict(list)
    all_groups = fetch('groups')
    for g in all_groups: groups[norm(g['name'])].append(g)
    byset=collections.defaultdict(list)
    for cid,c in data['cards'].items(): byset[c.get('setId')].append((cid,c))
    report={'schemaVersion':1,'source':'TCGCSV','createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'snapshot':data.get('generatedAt'),'snapshotCards':len(data['cards']),'scope':'Shared pricing snapshot; identity candidates only, finishes not verified','sets':[],'unmappedSets':[],'complete':True}
    totals=collections.Counter()
    report['setMatching'] = []
    report['cardMatchingVersion'] = 3
    report['cardMatchingMethods'] = {}
    report['sourceGroups'] = [{'groupId':g['groupId'],'name':g['name']} for g in all_groups]
    for sid,cards in byset.items():
        name=data['sets'].get(sid,{}).get('name'); matches, method = resolve_group(sid,name,groups,all_groups)
        report['setMatching'].append({'id':sid,'name':name,'count':len(cards),'method':method,'groups':[{'groupId':g['groupId'],'name':g['name']} for g in matches], 'excludedByAppPolicy':str(sid).startswith('tk-') or sid=='mfb'})
        if len(matches)!=1:
            report['unmappedSets'].append({'id':sid,'name':name,'count':len(cards)}); continue
        gid=str(matches[0]['groupId']); idx=collections.defaultdict(list); normalized=collections.defaultdict(list); bynumber=collections.defaultdict(list); quotes=collections.defaultdict(list)
        for p in fetch(gid+'/products'):
            num=next((x.get('value') for x in p.get('extendedData',[]) if x.get('name')=='Number'),None)
            if num and p.get('name') and p.get('productId'):
                idx[key(p['name'],num)].append(p)
                normalized[normalized_key(p['name'],num,sid)].append(p)
                bynumber[number_key(num,sid)].append({'productId':p['productId'],'name':p['name'],'number':num})
        for q in fetch(gid+'/prices'):
            if isinstance(q.get('marketPrice'),(int,float)) and q['marketPrice']>0: quotes[q.get('productId')].append({'finish':q.get('subTypeName'),'usd':q['marketPrice']})
        rows=[]
        for cid,c in cards:
            m=idx.get(key(c.get('name'),c.get('number')),[]) if c.get('name') and c.get('number') else []
            match_method = 'exact' if m else 'unmatched'
            if not m and c.get('name') and c.get('number'):
                m = normalized.get(normalized_key(c['name'],c['number'],sid),[])
                match_method = 'normalized' if m else 'unmatched'
            m = list({p['productId']:p for p in m}.values())
            if len(m)>1: match_method = 'ambiguous'
            report['cardMatchingMethods'][match_method] = report['cardMatchingMethods'].get(match_method,0)+1
            status='candidate' if len(m)==1 else 'ambiguous' if m else 'unmatched'; pid=m[0]['productId'] if len(m)==1 else None; q=quotes.get(pid,[]) if pid else []
            totals['checked']+=1; totals[status]+=1; totals['quoted']+=bool(q); totals['missing']+=bool(q and not c.get('quote'))
            rows.append({'id':cid,'name':c.get('name'),'number':c.get('number'),'status':status,'productId':pid,'marketQuotes':q,'existingQuote':c.get('quote'),'matchMethod':match_method,'sourceName':m[0]['name'] if len(m)==1 else None,'sameNumberProducts':bynumber.get(number_key(c.get('number'),sid),[]) if status!='candidate' else []})
        reuse=collections.Counter(r['productId'] for r in rows if r['productId'] is not None)
        for row in rows:
            if row['productId'] is not None and reuse[row['productId']]>1:
                row['sharedProductCandidate']=True
        report['sets'].append({'id':sid,'name':name,'groupId':gid,'groupName':matches[0]['name'],'matchMethod':method,'rows':rows}); print(f'{name}: {len(rows)} cards',flush=True)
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
, v) else v
    v = re.sub(r'^nidoran\s+(?:f|female)
    return name_key(name), number_key(number, sid)


def audit(data,fetch=get):
    if data.get('schemaVersion')!=1 or not data.get('cards') or not isinstance(data.get('sets'),dict): raise ValueError('Invalid shared pricing snapshot')
    groups=collections.defaultdict(list)
    all_groups = fetch('groups')
    for g in all_groups: groups[norm(g['name'])].append(g)
    byset=collections.defaultdict(list)
    for cid,c in data['cards'].items(): byset[c.get('setId')].append((cid,c))
    report={'schemaVersion':1,'source':'TCGCSV','createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'snapshot':data.get('generatedAt'),'snapshotCards':len(data['cards']),'scope':'Shared pricing snapshot; identity candidates only, finishes not verified','sets':[],'unmappedSets':[],'complete':True}
    totals=collections.Counter()
    report['setMatching'] = []
    report['cardMatchingVersion'] = 3
    report['cardMatchingMethods'] = {}
    report['sourceGroups'] = [{'groupId':g['groupId'],'name':g['name']} for g in all_groups]
    for sid,cards in byset.items():
        name=data['sets'].get(sid,{}).get('name'); matches, method = resolve_group(sid,name,groups,all_groups)
        report['setMatching'].append({'id':sid,'name':name,'count':len(cards),'method':method,'groups':[{'groupId':g['groupId'],'name':g['name']} for g in matches], 'excludedByAppPolicy':str(sid).startswith('tk-') or sid=='mfb'})
        if len(matches)!=1:
            report['unmappedSets'].append({'id':sid,'name':name,'count':len(cards)}); continue
        gid=str(matches[0]['groupId']); idx=collections.defaultdict(list); normalized=collections.defaultdict(list); bynumber=collections.defaultdict(list); quotes=collections.defaultdict(list)
        for p in fetch(gid+'/products'):
            num=next((x.get('value') for x in p.get('extendedData',[]) if x.get('name')=='Number'),None)
            if num and p.get('name') and p.get('productId'):
                idx[key(p['name'],num)].append(p)
                normalized[normalized_key(p['name'],num,sid)].append(p)
                bynumber[number_key(num,sid)].append({'productId':p['productId'],'name':p['name'],'number':num})
        for q in fetch(gid+'/prices'):
            if isinstance(q.get('marketPrice'),(int,float)) and q['marketPrice']>0: quotes[q.get('productId')].append({'finish':q.get('subTypeName'),'usd':q['marketPrice']})
        rows=[]
        for cid,c in cards:
            m=idx.get(key(c.get('name'),c.get('number')),[]) if c.get('name') and c.get('number') else []
            match_method = 'exact' if m else 'unmatched'
            if not m and c.get('name') and c.get('number'):
                m = normalized.get(normalized_key(c['name'],c['number'],sid),[])
                match_method = 'normalized' if m else 'unmatched'
            m = list({p['productId']:p for p in m}.values())
            if len(m)>1: match_method = 'ambiguous'
            report['cardMatchingMethods'][match_method] = report['cardMatchingMethods'].get(match_method,0)+1
            status='candidate' if len(m)==1 else 'ambiguous' if m else 'unmatched'; pid=m[0]['productId'] if len(m)==1 else None; q=quotes.get(pid,[]) if pid else []
            totals['checked']+=1; totals[status]+=1; totals['quoted']+=bool(q); totals['missing']+=bool(q and not c.get('quote'))
            rows.append({'id':cid,'name':c.get('name'),'number':c.get('number'),'status':status,'productId':pid,'marketQuotes':q,'existingQuote':c.get('quote'),'matchMethod':match_method,'sourceName':m[0]['name'] if len(m)==1 else None,'sameNumberProducts':bynumber.get(number_key(c.get('number'),sid),[]) if status!='candidate' else []})
        reuse=collections.Counter(r['productId'] for r in rows if r['productId'] is not None)
        for row in rows:
            if row['productId'] is not None and reuse[row['productId']]>1:
                row['sharedProductCandidate']=True
        report['sets'].append({'id':sid,'name':name,'groupId':gid,'groupName':matches[0]['name'],'matchMethod':method,'rows':rows}); print(f'{name}: {len(rows)} cards',flush=True)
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
, 'nidoran female', v)
    v = re.sub(r'^nidoran\s+(?:m|male)
    return name_key(name), number_key(number, sid)


def audit(data,fetch=get):
    if data.get('schemaVersion')!=1 or not data.get('cards') or not isinstance(data.get('sets'),dict): raise ValueError('Invalid shared pricing snapshot')
    groups=collections.defaultdict(list)
    all_groups = fetch('groups')
    for g in all_groups: groups[norm(g['name'])].append(g)
    byset=collections.defaultdict(list)
    for cid,c in data['cards'].items(): byset[c.get('setId')].append((cid,c))
    report={'schemaVersion':1,'source':'TCGCSV','createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'snapshot':data.get('generatedAt'),'snapshotCards':len(data['cards']),'scope':'Shared pricing snapshot; identity candidates only, finishes not verified','sets':[],'unmappedSets':[],'complete':True}
    totals=collections.Counter()
    report['setMatching'] = []
    report['cardMatchingVersion'] = 3
    report['cardMatchingMethods'] = {}
    report['sourceGroups'] = [{'groupId':g['groupId'],'name':g['name']} for g in all_groups]
    for sid,cards in byset.items():
        name=data['sets'].get(sid,{}).get('name'); matches, method = resolve_group(sid,name,groups,all_groups)
        report['setMatching'].append({'id':sid,'name':name,'count':len(cards),'method':method,'groups':[{'groupId':g['groupId'],'name':g['name']} for g in matches], 'excludedByAppPolicy':str(sid).startswith('tk-') or sid=='mfb'})
        if len(matches)!=1:
            report['unmappedSets'].append({'id':sid,'name':name,'count':len(cards)}); continue
        gid=str(matches[0]['groupId']); idx=collections.defaultdict(list); normalized=collections.defaultdict(list); bynumber=collections.defaultdict(list); quotes=collections.defaultdict(list)
        for p in fetch(gid+'/products'):
            num=next((x.get('value') for x in p.get('extendedData',[]) if x.get('name')=='Number'),None)
            if num and p.get('name') and p.get('productId'):
                idx[key(p['name'],num)].append(p)
                normalized[normalized_key(p['name'],num,sid)].append(p)
                bynumber[number_key(num,sid)].append({'productId':p['productId'],'name':p['name'],'number':num})
        for q in fetch(gid+'/prices'):
            if isinstance(q.get('marketPrice'),(int,float)) and q['marketPrice']>0: quotes[q.get('productId')].append({'finish':q.get('subTypeName'),'usd':q['marketPrice']})
        rows=[]
        for cid,c in cards:
            m=idx.get(key(c.get('name'),c.get('number')),[]) if c.get('name') and c.get('number') else []
            match_method = 'exact' if m else 'unmatched'
            if not m and c.get('name') and c.get('number'):
                m = normalized.get(normalized_key(c['name'],c['number'],sid),[])
                match_method = 'normalized' if m else 'unmatched'
            m = list({p['productId']:p for p in m}.values())
            if len(m)>1: match_method = 'ambiguous'
            report['cardMatchingMethods'][match_method] = report['cardMatchingMethods'].get(match_method,0)+1
            status='candidate' if len(m)==1 else 'ambiguous' if m else 'unmatched'; pid=m[0]['productId'] if len(m)==1 else None; q=quotes.get(pid,[]) if pid else []
            totals['checked']+=1; totals[status]+=1; totals['quoted']+=bool(q); totals['missing']+=bool(q and not c.get('quote'))
            rows.append({'id':cid,'name':c.get('name'),'number':c.get('number'),'status':status,'productId':pid,'marketQuotes':q,'existingQuote':c.get('quote'),'matchMethod':match_method,'sourceName':m[0]['name'] if len(m)==1 else None,'sameNumberProducts':bynumber.get(number_key(c.get('number'),sid),[]) if status!='candidate' else []})
        reuse=collections.Counter(r['productId'] for r in rows if r['productId'] is not None)
        for row in rows:
            if row['productId'] is not None and reuse[row['productId']]>1:
                row['sharedProductCandidate']=True
        report['sets'].append({'id':sid,'name':name,'groupId':gid,'groupName':matches[0]['name'],'matchMethod':method,'rows':rows}); print(f'{name}: {len(rows)} cards',flush=True)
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
, 'nidoran male', v)
    v = re.sub(r'\s*(?:◇| prism star)
    return name_key(name), number_key(number, sid)


def audit(data,fetch=get):
    if data.get('schemaVersion')!=1 or not data.get('cards') or not isinstance(data.get('sets'),dict): raise ValueError('Invalid shared pricing snapshot')
    groups=collections.defaultdict(list)
    all_groups = fetch('groups')
    for g in all_groups: groups[norm(g['name'])].append(g)
    byset=collections.defaultdict(list)
    for cid,c in data['cards'].items(): byset[c.get('setId')].append((cid,c))
    report={'schemaVersion':1,'source':'TCGCSV','createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'snapshot':data.get('generatedAt'),'snapshotCards':len(data['cards']),'scope':'Shared pricing snapshot; identity candidates only, finishes not verified','sets':[],'unmappedSets':[],'complete':True}
    totals=collections.Counter()
    report['setMatching'] = []
    report['cardMatchingVersion'] = 3
    report['cardMatchingMethods'] = {}
    report['sourceGroups'] = [{'groupId':g['groupId'],'name':g['name']} for g in all_groups]
    for sid,cards in byset.items():
        name=data['sets'].get(sid,{}).get('name'); matches, method = resolve_group(sid,name,groups,all_groups)
        report['setMatching'].append({'id':sid,'name':name,'count':len(cards),'method':method,'groups':[{'groupId':g['groupId'],'name':g['name']} for g in matches], 'excludedByAppPolicy':str(sid).startswith('tk-') or sid=='mfb'})
        if len(matches)!=1:
            report['unmappedSets'].append({'id':sid,'name':name,'count':len(cards)}); continue
        gid=str(matches[0]['groupId']); idx=collections.defaultdict(list); normalized=collections.defaultdict(list); bynumber=collections.defaultdict(list); quotes=collections.defaultdict(list)
        for p in fetch(gid+'/products'):
            num=next((x.get('value') for x in p.get('extendedData',[]) if x.get('name')=='Number'),None)
            if num and p.get('name') and p.get('productId'):
                idx[key(p['name'],num)].append(p)
                normalized[normalized_key(p['name'],num,sid)].append(p)
                bynumber[number_key(num,sid)].append({'productId':p['productId'],'name':p['name'],'number':num})
        for q in fetch(gid+'/prices'):
            if isinstance(q.get('marketPrice'),(int,float)) and q['marketPrice']>0: quotes[q.get('productId')].append({'finish':q.get('subTypeName'),'usd':q['marketPrice']})
        rows=[]
        for cid,c in cards:
            m=idx.get(key(c.get('name'),c.get('number')),[]) if c.get('name') and c.get('number') else []
            match_method = 'exact' if m else 'unmatched'
            if not m and c.get('name') and c.get('number'):
                m = normalized.get(normalized_key(c['name'],c['number'],sid),[])
                match_method = 'normalized' if m else 'unmatched'
            m = list({p['productId']:p for p in m}.values())
            if len(m)>1: match_method = 'ambiguous'
            report['cardMatchingMethods'][match_method] = report['cardMatchingMethods'].get(match_method,0)+1
            status='candidate' if len(m)==1 else 'ambiguous' if m else 'unmatched'; pid=m[0]['productId'] if len(m)==1 else None; q=quotes.get(pid,[]) if pid else []
            totals['checked']+=1; totals[status]+=1; totals['quoted']+=bool(q); totals['missing']+=bool(q and not c.get('quote'))
            rows.append({'id':cid,'name':c.get('name'),'number':c.get('number'),'status':status,'productId':pid,'marketQuotes':q,'existingQuote':c.get('quote'),'matchMethod':match_method,'sourceName':m[0]['name'] if len(m)==1 else None,'sameNumberProducts':bynumber.get(number_key(c.get('number'),sid),[]) if status!='candidate' else []})
        reuse=collections.Counter(r['productId'] for r in rows if r['productId'] is not None)
        for row in rows:
            if row['productId'] is not None and reuse[row['productId']]>1:
                row['sharedProductCandidate']=True
        report['sets'].append({'id':sid,'name':name,'groupId':gid,'groupName':matches[0]['name'],'matchMethod':method,'rows':rows}); print(f'{name}: {len(rows)} cards',flush=True)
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
, ' prism star', v)
    return v.strip()

def normalized_key(name, number, sid):
    return name_key(name), number_key(number, sid)


def audit(data,fetch=get):
    if data.get('schemaVersion')!=1 or not data.get('cards') or not isinstance(data.get('sets'),dict): raise ValueError('Invalid shared pricing snapshot')
    groups=collections.defaultdict(list)
    all_groups = fetch('groups')
    for g in all_groups: groups[norm(g['name'])].append(g)
    byset=collections.defaultdict(list)
    for cid,c in data['cards'].items(): byset[c.get('setId')].append((cid,c))
    report={'schemaVersion':1,'source':'TCGCSV','createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'snapshot':data.get('generatedAt'),'snapshotCards':len(data['cards']),'scope':'Shared pricing snapshot; identity candidates only, finishes not verified','sets':[],'unmappedSets':[],'complete':True}
    totals=collections.Counter()
    report['setMatching'] = []
    report['cardMatchingVersion'] = 3
    report['cardMatchingMethods'] = {}
    report['sourceGroups'] = [{'groupId':g['groupId'],'name':g['name']} for g in all_groups]
    for sid,cards in byset.items():
        name=data['sets'].get(sid,{}).get('name'); matches, method = resolve_group(sid,name,groups,all_groups)
        report['setMatching'].append({'id':sid,'name':name,'count':len(cards),'method':method,'groups':[{'groupId':g['groupId'],'name':g['name']} for g in matches], 'excludedByAppPolicy':str(sid).startswith('tk-') or sid=='mfb'})
        if len(matches)!=1:
            report['unmappedSets'].append({'id':sid,'name':name,'count':len(cards)}); continue
        gid=str(matches[0]['groupId']); idx=collections.defaultdict(list); normalized=collections.defaultdict(list); bynumber=collections.defaultdict(list); quotes=collections.defaultdict(list)
        for p in fetch(gid+'/products'):
            num=next((x.get('value') for x in p.get('extendedData',[]) if x.get('name')=='Number'),None)
            if num and p.get('name') and p.get('productId'):
                idx[key(p['name'],num)].append(p)
                normalized[normalized_key(p['name'],num,sid)].append(p)
                bynumber[number_key(num,sid)].append({'productId':p['productId'],'name':p['name'],'number':num})
        for q in fetch(gid+'/prices'):
            if isinstance(q.get('marketPrice'),(int,float)) and q['marketPrice']>0: quotes[q.get('productId')].append({'finish':q.get('subTypeName'),'usd':q['marketPrice']})
        rows=[]
        for cid,c in cards:
            m=idx.get(key(c.get('name'),c.get('number')),[]) if c.get('name') and c.get('number') else []
            match_method = 'exact' if m else 'unmatched'
            if not m and c.get('name') and c.get('number'):
                m = normalized.get(normalized_key(c['name'],c['number'],sid),[])
                match_method = 'normalized' if m else 'unmatched'
            m = list({p['productId']:p for p in m}.values())
            if len(m)>1: match_method = 'ambiguous'
            report['cardMatchingMethods'][match_method] = report['cardMatchingMethods'].get(match_method,0)+1
            status='candidate' if len(m)==1 else 'ambiguous' if m else 'unmatched'; pid=m[0]['productId'] if len(m)==1 else None; q=quotes.get(pid,[]) if pid else []
            totals['checked']+=1; totals[status]+=1; totals['quoted']+=bool(q); totals['missing']+=bool(q and not c.get('quote'))
            rows.append({'id':cid,'name':c.get('name'),'number':c.get('number'),'status':status,'productId':pid,'marketQuotes':q,'existingQuote':c.get('quote'),'matchMethod':match_method,'sourceName':m[0]['name'] if len(m)==1 else None,'sameNumberProducts':bynumber.get(number_key(c.get('number'),sid),[]) if status!='candidate' else []})
        reuse=collections.Counter(r['productId'] for r in rows if r['productId'] is not None)
        for row in rows:
            if row['productId'] is not None and reuse[row['productId']]>1:
                row['sharedProductCandidate']=True
        report['sets'].append({'id':sid,'name':name,'groupId':gid,'groupName':matches[0]['name'],'matchMethod':method,'rows':rows}); print(f'{name}: {len(rows)} cards',flush=True)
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
