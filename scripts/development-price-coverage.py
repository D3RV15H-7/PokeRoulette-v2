"""Measure usable fallback quotes without modifying the production snapshot."""
import json, math
from pathlib import Path
from collections import Counter

def evaluate(audit, overlay, snapshot):
    if audit.get('snapshot') != snapshot.get('generatedAt') or overlay.get('snapshot') != audit.get('snapshot'):
        raise ValueError('Snapshot mismatch')
    mappings=overlay['mappings']
    counts=Counter()
    candidates=[]
    for group in audit['sets']:
        for row in group['rows']:
            cid=row['id']
            if cid not in mappings: continue
            counts['approved_identities']+=1
            card=snapshot['cards'][cid]
            if card.get('quote'):
                counts['existing_quote_preserved']+=1
                continue
            if str(row.get('productId')) != mappings[cid]['tcgplayer']:
                raise ValueError('Product mismatch: '+cid)
            quotes=[q for q in row.get('marketQuotes',[]) if isinstance(q.get('usd'),(int,float)) and math.isfinite(q['usd']) and q['usd']>0]
            if not quotes:
                counts['no_market_quote']+=1
                continue
            counts['missing_quote_with_candidate']+=1
            candidates.append({'id':cid,'setId':group['id'],'name':row['name'],'number':row['number'],'productId':row['productId'],'quotes':quotes,'status':'finish_and_price_basis_verification_required'})
    return {'schemaVersion':1,'scope':'Shadow pricing coverage; no prices written; TCGCSV market is not verified 30-day average','snapshot':audit.get('snapshot'),'summary':dict(counts),'candidates':candidates}

if __name__=='__main__':
    def read(p): return json.loads(Path(p).read_text())
    result=evaluate(read('data/catalogue-audit.json'),read('data/development-marketplace-map.json'),read('_app/data/prices-v1.json'))
    Path('data/development-price-coverage.json').write_text(json.dumps(result,ensure_ascii=False))
    print(json.dumps(result['summary'],indent=2))
