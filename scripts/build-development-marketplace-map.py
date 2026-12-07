"""Build conservative development-only marketplace identity overlay; never write prices."""
import json
from pathlib import Path
from collections import Counter

def build(audit, corpus):
    if corpus.get('status') != 'complete' or not audit.get('complete'):
        raise ValueError('Both complete audits required')
    rows = [dict(r, setId=s['id']) for s in audit['sets'] for r in s['rows']]
    refs = {r['id']: r for r in corpus['rows']}
    if len(refs) != len(corpus['rows']) or len({r['id'] for r in rows}) != len(rows):
        raise ValueError('Duplicate audit identities')
    if set(refs) != {r['id'] for r in rows}:
        raise ValueError('Audit identity coverage differs')
    excluded = {s['id'] for s in audit.get('setMatching', []) if s.get('excludedByAppPolicy')}
    blocked = {r['id'] for s in audit['sets'] if s['id'] in excluded for r in s['rows']}
    def ids(values):
        return {str(v) for v in values if str(v).isdigit() and int(v)>0}
    owners = Counter(p for r in corpus['rows'] for p in ids(r.get('tcgplayer', [])))
    cmowners = Counter(p for r in corpus['rows'] for p in ids(r.get('cardmarket', [])))
    approved, review = {}, []
    for r in rows:
        c = refs[r['id']]
        if r['id'] in blocked or c.get('status') != 'matched':
            continue
        tc, cm = ids(c.get('tcgplayer', [])), ids(c.get('cardmarket', []))
        entry = {}
        pid = str(r.get('productId'))
        if r.get('status') == 'candidate' and not r.get('sharedProductCandidate') and tc == {pid} and owners[pid] == 1:
            entry.update(tcgplayer=pid, setId=r['setId'], name=r['name'], number=r['number'])
        # Cardmarket references are not independently verified by TCGCSV.
        if cm and c.get('cardmarketStatus') in ('no_existing_id','disagrees'):
            review.append({'id':r['id'],'market':'cardmarket','ids':sorted(cm),'reason':c['cardmarketStatus']})
        if r.get('status') == 'unmatched' and tc:
            review.append({'id':r['id'],'market':'tcgplayer','ids':sorted(tc),'reason':'independent product identity required'})
        if entry:
            approved[r['id']] = entry
    return {'schemaVersion':1,'scope':'Development identity overlay only; finishes and prices not verified',
            'snapshot':audit.get('snapshot'),'summary':{'approved':len(approved),'review':len(review)},
            'mappings':approved,'review':review}

if __name__ == '__main__':
    root=Path('data')
    result=build(json.loads((root/'catalogue-audit.json').read_text()),json.loads((root/'cardcorpus-audit.json').read_text()))
    (root/'development-marketplace-map.json').write_text(json.dumps(result,ensure_ascii=False))
    print(json.dumps(result['summary'],indent=2))
