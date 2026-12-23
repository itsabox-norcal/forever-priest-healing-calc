# Builds planner/data.json (the gear tab's item data) from items.json (the two community gear sheets, already extracted).
# build.js then puts it into the page. Run: python3 planner/build.py, then npm run build (npm run build does both).
import json, re, os, collections
HERE=os.path.dirname(os.path.abspath(__file__))
items=json.load(open(os.path.join(HERE,'items.json')))
DUNGEON_FIX={'Golem Lord Argelmach':'Blackrock Depths','Dire Maul (West)':'Dire Maul: West'}
def classify(src):
    s=(src or 'Unknown').replace('\n',' ').strip()
    head=s.split(' - ')[0].strip(); low=s.lower()
    if head in DUNGEON_FIX: return 'dungeon',DUNGEON_FIX[head],s
    if '0.5' in s: return 'other','0.5 questline',''
    if any(w in low for w in ('craft','leatherworker','tailoring','engineering')): return 'other','Crafted',s
    if 'enchanter' in low or 'libram' in low or 'enchanting' in low: return 'other','Enchants and librams',s
    if 'boe' in low: return 'other','World drops (bind on equip)',s
    if 'pix xizzix' in low: return 'other','Pix Xizzix vendor (Reals)',s
    if any(w in low for w in ('reputation','pvp','honor')): return 'other','PvP and reputation',s
    if 'quest' in low or s in ('The Essence of Eranikus',): return 'other','Quests',s
    if 'darkmoon' in low: return 'other','Darkmoon Faire',s
    if ' - ' in s: return 'dungeon',head,s.split(' - ',1)[1].strip()
    return 'other','Other',s
def stats(s):
    o={'hp':0,'int':0,'spi':0,'mp5':0,'crit':0,'fx':0}
    for part in re.split(r' / |, ',s or ''):
        p=part.strip(); m=re.match(r'(\d+(?:\.\d+)?)(%?) (.+)',p)
        if re.match(r'(Use:|Effect:|Your casts|but reduce|Dying|Fade|\d+% Chance on)',p): o['fx']=1; continue
        if not m: continue
        v=float(m.group(1)); t=m.group(3).lower()
        if t.startswith('healing power') or t.startswith('spell power') or t.startswith('spell damage'): o['hp']+=v   # on the healing sheet, 'Spell Damage' means damage and healing
        elif t.startswith('spirit'): o['spi']+=v
        elif t.startswith('intellect'): o['int']+=v
        elif t.startswith('mana per'): o['mp5']+=v
        elif 'crit' in t: o['crit']+=v
    return o
def stats_sh(s):
    # Shadow scoring inputs. Conditional damage (vs Undead and so on) and use or proc effects are not counted.
    o={'sd':0,'int':0,'spi':0,'crit':0,'hit':0,'pen':0,'mp5':0,'fx':0}
    for part in re.split(r' / |, ',s or ''):
        p=part.strip(); m=re.match(r'(-?\d+(?:\.\d+)?)(%?) (.+)',p)
        if re.match(r'(On Use|Use:|Effect:|Chance on|Harmful)',p): o['fx']=1; continue
        if not m: continue
        v=float(m.group(1)); t=m.group(3).lower()
        if re.match(r'(spell damage|shadow power|spell power)',t):
            if not re.match(r'(spell damage|shadow power|spell power) vs ',t): o['sd']+=v
        elif t.startswith('intellect'): o['int']+=v
        elif t.startswith('spirit'): o['spi']+=v
        elif 'crit' in t: o['crit']+=v
        elif t.startswith('hit'): o['hit']+=v
        elif 'pierce' in t: o['pen']+=v
        elif t.startswith('mana per'): o['mp5']+=v
    return o
# Trinkets the calculator's model can value (src/model.js TRINKETS). The page scores those live from the calculator, so only the names are needed here.
import subprocess
TV=set(json.loads(subprocess.run(['node','-e',"console.log(JSON.stringify(require(process.argv[1]).TRINKETS.map(t=>t.n.toLowerCase())))",os.path.join(HERE,'..','src','model.js')],check=True,capture_output=True,text=True).stdout))
# Added by hand at Peter's request; stats from the wowsims item database (item 226948), not from either sheet.
items.append({'name':'Virtuous Belt','slot':'Waist','kind':'item','ranks':{},'source':'0.5 Questline','link':'https://forever.warcraftdb.com/data/item/226948',
  'holy':{'stats':'12 Stamina, 13 Intellect, 12 Spirit / 2 Mana Per 5 Seconds, 20 Healing Power','difficulty':'Hard'}})
# Also added by hand: the shadow waist piece of the same set (item 226954). Ranked last for shadow: lowest spell power in the slot, no hit or crit.
items.append({'name':'Virtuous Cord','slot':'Waist','kind':'item','ranks':{'shadow':7},'source':'0.5 Questline','link':'https://forever.warcraftdb.com/data/item/226954',
  'shadow':{'stats':'10 Stamina, 14 Intellect, 14 Spirit / 11 Spell Power','difficulty':'Hard'}})
# Added by hand at Peter's request; stats from the wowsims item database (item 11928).
items.append({'name':"Thaurissan's Royal Scepter",'slot':'Off-Hands','kind':'item','ranks':{},'source':'Blackrock Depths - Emperor Dagran Thaurissan','link':'https://forever.warcraftdb.com/data/item/11928',
  'holy':{'stats':'7 Stamina, 6 Intellect, 10 Spirit / 22 Healing Power','difficulty':'Medium'}})
# Raid drops (Hyjal Summit, The Barrow Deeps) a priest can use: made by raid_loot.py from Wowhead's loot lists and the wowsims item stats. Added 17 Dec 2026 at Peter's request.
items+=json.load(open(os.path.join(HERE,'raid_items.json')))
DROP=re.compile(r"(^|/|\s)(Master's|Eternal)\s|of Shadow Wrath",re.I)
items=[i for i in items if not (DROP.search(i['name']) and 'Wand of Eternal Light' not in i['name'])]
# Best in slot shadow gear: the three sets the shadow priest Discord lists (screenshots Peter posted on 20 Dec 2026; they replaced the wowsims list he posted earlier that day). Marked "BiS" on the page.
SIMBIS={"Crown of the Hollow Queen","Crown of Conviction","Shockseed Amulet","King's Covenant","Deepburn Mantle","Mantle of Conviction","Decayer's Drape","Vest of Unshackled Beasts","Robe of Withered Boughs","Garb of Conviction","Bracers of the Unmade King","Moonwake Bands","Soulrip Staff","Wand of Forgotten Wails","Gloves of Distant Self","Gloves of Conviction","Belt of the Archmage","Leggings of Overwhelming Power","Shriekstep Slippers","Signet of Darkhallow","Warden's Signet of Brilliance","Weakness Analyzer","Prism of Duality"}
# Items Peter wants kept in the slot lists but left out of the "Where your upgrades are" table and counts.
NOUP={'redemption'}
DROP2=re.compile(r"cassandra's grace|earthenweave crown|tearfall bracers of healing|flameweave cuffs of healing|revelosh'?s? gloves of healing|crimson felt hat|felcloth hood|brewmancer nightcap|rosewine circle|glowing brightwood staff|archivist cape of healing|embrace of the wind serpent|orb of the darkmoon|tooth of gnarr|glowing eye of mordresh|theramore.*wraps|briny sash|earthenweave cord|gilded waistcord|mooncloth leggings|outrider's silk leggings / sentinel|premier mooncloth boots|runed ring.*healing|green lens of healing|earthenweave cuffs|oblivion's touch|drakestone of healing|shaper's robe|black horn necklace|quel'dorai channeling rod|guiding stave of wisdom|stormcloth vest|robes of the exalted|argent shoulders|premier mooncloth mantle|verek's loyal wraps|wyrmthalak's shackles|mooncloth shoulders|earthenweave mantle|nethergeld shoulders|mantle of lost hope|mantle of the scarlet crusade|atal'ai gloves of healing|spritewing mantle|black waistcord|magician's cord|highlander's cloth girdle|heart of the fiend|amulet of the redeemed|padre's trousers|battle healer's cloak|wisdom of the timbermaw|whipvine cord|penitent's cinch|lunar wand of healing|wand of eternal light|tome of divine right|brightly glowing stone|brilliant wand|senior designer's pantaloons",re.I)   # removed at Peter's request (Mantle of the Scarlet Crusade was added by hand on 13 Dec 2026 and hidden again the same day)
items=[i for i in items if not DROP2.search(i['name'])]
# Removed at Peter's request: anything that needs Exalted with a battleground faction.
PVP_EX=lambda s: bool(re.search(r'exalted',s or '',re.I) and re.search(r'warsong|alterac|arathi',s or '',re.I))
items=[i for i in items if not PVP_EX(i['source'])]
print('kept',len(items))
# Wowhead links: item or spell IDs looked up once from the game data (item_ids.json); anything without an ID links to a Wowhead search.
import urllib.parse
IDS=json.load(open(os.path.join(HERE,'item_ids.json')))
def wowhead(i):
    m=re.search(r'/data/(item|spell)/(\d+)',i['link'] or ''); v=[m.group(1),int(m.group(2))] if m else IDS.get(i['slot']+'|'+i['name'].lower())
    if v: return 'https://www.wowhead.com/forever/%s=%d'%(v[0],v[1])
    return 'https://www.wowhead.com/forever/search?q='+urllib.parse.quote(i['name'].split(' / ')[0])
# Item level, quality and binding for the hover popup (made by item_meta.py from the wowsims item database).
META=json.load(open(os.path.join(HERE,'item_meta.json'))) if os.path.exists(os.path.join(HERE,'item_meta.json')) else {}
def meta(link):
    m=re.search(r'item=(\d+)',link or ''); return META.get(m.group(1)) if m else None
data=[]
for i in items:
    if i['slot']=='Trinkets' and i['kind']=='biome' and i.get('holy'): i['kind']='item'
    typ,grp,det=classify(i['source'])
    h=i.get('holy',{}); sh=i.get('shadow',{}); r=i['ranks']
    data.append({'x':1 if i['name'].lower() in NOUP else 0,'n':i['name'],'s':i['slot'],'k':i['kind'],'t':typ,'g':grp,'b':det,'l':wowhead(i),
      'rs':r.get('holyShort',0),'rl':r.get('holyLong',0),'rd':r.get('shadow',0),
      'hs':h.get('stats',''),'ds':sh.get('stats',''),'f':h.get('focus',''),'d':h.get('difficulty') or sh.get('difficulty') or '','v':stats(h.get('stats')) if h else None,'tv':1 if i['name'].lower() in TV else 0,'sb':1 if i['name'] in SIMBIS else 0,'m':meta(wowhead(i)),'w':stats_sh(sh.get('stats')) if sh else None})
out=json.dumps(data,separators=(',',':'),ensure_ascii=False)
open(os.path.join(HERE,'data.json'),'w').write(out+'\n'); print('wrote planner/data.json',len(data),'items')
