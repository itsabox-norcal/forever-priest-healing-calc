# Makes planner/item_meta.json: item level, quality and binding for every item ID the planner links to,
# read from the wowsims item database. Used only by the hover popup. Run by hand when items are added:
#   python3 planner/item_meta.py path/to/db.json     (then npm run build)
import json, os, re, sys
HERE=os.path.dirname(os.path.abspath(__file__))
by={x['id']:x for x in json.load(open(sys.argv[1]))['items']}
ids=set()
for d in json.load(open(os.path.join(HERE,'data.json'))):
    m=re.search(r'item=(\d+)',d.get('l') or '')
    if m: ids.add(int(m.group(1)))
out={}
for i in sorted(ids):
    x=by.get(i)
    if x: out[str(i)]=[x['scalingOptions']['0'].get('ilvl',0),x.get('quality',0),x.get('bindType',0)]   # item level, quality (2 green, 3 blue, 4 purple), bind (1 on pickup, 2 on equip)
json.dump(out,open(os.path.join(HERE,'item_meta.json'),'w'),separators=(',',':'))
print('wrote',len(out),'of',len(ids),'items')
