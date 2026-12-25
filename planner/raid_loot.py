# Makes planner/raid_items.json: the raid drops a priest can use, in the same shape as items.json.
# Where each item drops (raid and boss) is in raid_sources.json, read from Wowhead Forever on 17 Dec 2026:
# the "Hyjal Summit Rewards Guide" (loot by boss), the Hyjal Summit and Barrow Deeps zone pages, and a few item pages.
# Stats come from the wowsims item database (assets/database/db.json in github.com/wowsims/forever).
# Run by hand when the loot changes: python3 planner/raid_loot.py path/to/db.json   (build.py only reads the result).
import json, os, sys
HERE=os.path.dirname(os.path.abspath(__file__))
db=json.load(open(sys.argv[1])); by={x['id']:x for x in db['items']}
src=json.load(open(os.path.join(HERE,'raid_sources.json')))
SLOT={1:'Head',2:'Neck',3:'Shoulders',4:'Cloak',5:'Chest',6:'Wrists',7:'Hands',8:'Waist',9:'Legs',10:'Feet',11:'Rings',12:'Trinkets'}
MELEE=('0','1','14','15','16','20','21','22','23','24','25','26')   # strength, agility, attack power, tank stats
def num(v): return ('%g'%round(v,2))
out=[]; skipped=[]
for k,v in sorted(src.items(),key=lambda kv:int(kv[0])):
    zone,boss=v[0],v[1]; suffix=v[2] if len(v)>2 else ''   # a third entry is added to the name: the raid token copies of the Conviction pieces share their names with the crafted ones
    it=by.get(int(k))
    if not it: skipped.append(k); continue
    t=it.get('type'); ca=it.get('classAllowlist')
    if ca and 5 not in ca: continue
    if t in SLOT:
        if t in (1,3,5,6,7,8,9,10) and it.get('armorType')!=1: continue
        slot=SLOT[t]
    elif t==13:
        wt,ht=it.get('weaponType'),it.get('handType')
        if wt==5: slot='Off-Hands'
        elif wt in (2,4,8): slot='Two-Handed Weapons' if ht==4 else 'One-Handed Weapons'
        else: continue
    elif t==14 and it.get('rangedWeaponType')==5: slot='Wands'
    else: continue
    st=it['scalingOptions']['0'].get('stats',{}); g=lambda i: st.get(str(i),0)
    if any(st.get(m) for m in MELEE): continue
    heal,dmg,shadow=g(4),g(5),g(11)
    fx=[(e.get('buffName','').split(' (')[0].strip() or 'not named in the data') for e in it.get('itemEffects',[])]
    base=[]
    for i,name in ((2,'Stamina'),(3,'Intellect'),(13,'Spirit')):
        if g(i): base.append('%d %s'%(g(i),name))
    for i,name in ((32,'Arcane'),(33,'Fire'),(34,'Frost'),(35,'Nature'),(36,'Shadow')):
        if g(i): base.append('%d %s Resistance'%(g(i),name))
    extra=[]
    if g(18): extra.append('%s%% Crit Strike Chance'%num(g(18)/14))     # 14 crit rating = 1%
    if g(17): extra.append('%s%% Hit Chance'%num(g(17)/10))             # 10 hit rating = 1%
    if g(19): extra.append('%d Haste Rating'%g(19))
    if g(12): extra.append('%d Spell Pierce'%g(12))
    if g(31): extra.append('%d Mana Per 5 Seconds'%g(31))
    eff=['Effect: '+f for f in fx]
    if t==12 and it['id'] not in (278304,): continue   # 278304 Prism of Duality is kept: it is on the shadow priest Discord's best in slot lists
    #                                  # raid trinkets are all use or proc effects the planner cannot score; left out for now
    if any(g(i) for i in (6,7,8,9,10)): continue         # arcane, fire, frost, holy or nature damage: made for another class
    if not (g(3) or g(13) or g(31) or heal or dmg or shadow or g(17)): continue   # spell hit alone is enough (Decayer's Drape, Prism of Duality)
    def text(power): return ', '.join(base)+' / '+', '.join(extra+power+eff) if (extra or power or eff) else ', '.join(base)
    e={'name':it['name']+suffix,'slot':slot,'kind':'item','ranks':{},'source':(boss+' craft' if zone=='Crafted' else boss if zone=='Rep' else '%s - %s'%(zone,boss)),'link':'https://forever.warcraftdb.com/data/item/%d'%it['id']}
    is_heal_item = heal>dmg
    if heal or (not dmg and not shadow and not g(17) and not g(12)):
        p=['%d Healing Power'%heal] if is_heal_item else (['%d Spell Power'%heal] if heal else [])
        e['holy']={'stats':text(p),'difficulty':'Raid'}
    if not is_heal_item:
        p=(['%d Spell Power'%dmg] if dmg else [])+(['%d Shadow Power'%shadow] if shadow else [])
        e['shadow']={'stats':text(p),'difficulty':'Raid'}
    out.append(e)
json.dump(out,open(os.path.join(HERE,'raid_items.json'),'w'),indent=0,ensure_ascii=False)
print('wrote',len(out),'raid items; not in the item database (no stats yet):',', '.join(skipped))
