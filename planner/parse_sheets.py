# Reference only: how items.json was extracted from the two published gear sheets (downloaded as .xlsx).
# The .xlsx files are not in this repository. Point H and S at fresh downloads to re-extract.
import openpyxl, json, re, sys, collections
H="/mnt/user-data/uploads/b3b81a8e-BIS_Stuff_Healer_Priest_1.xlsx";S="/mnt/user-data/uploads/a6a7d8f8-BIS_Stuff_Shadow_Priest.xlsx"
SLOTS=['Head','Neck','Shoulders','Cloak','Chest','Wrists','Hands','Waist','Legs','Feet','Rings','Trinkets','Two-Handed Weapons','One-Handed Weapons','Off-Hands','Wands']
items={}
def clean(v): return None if v is None or str(v).strip() in ('','None') else str(v).strip()
def read(f,spec):
    wb=openpyxl.load_workbook(f)
    for slot in SLOTS:
        ws=wb[slot]; lst=spec; kind='item'; rank=0; hdr=None
        for r in ws.iter_rows(min_row=1,max_row=min(ws.max_row,200)):
            a=clean(r[0].value)
            if not a: continue
            rest=[clean(c.value) for c in r[1:8]]
            if a=='Item': hdr=['Item']+[x for x in rest]; continue
            if not any(rest):
                t=a.lower()
                if t.startswith('short'): lst='holyShort'; kind='item'; rank=0
                elif t.startswith('long'): lst='holyLong'; kind='item'; rank=0
                elif t.startswith('enchant'): kind='enchant'; rank=0
                elif t.startswith('biome'): kind='biome'; rank=0
                elif a.lower()!='none': print('UNKNOWN SECTION',slot,a,file=sys.stderr)
                continue
            if a.lower()=='none': continue
            row=dict(zip(hdr,[a]+rest)) if hdr else {}
            rank+=1
            key=(slot,a.lower())
            it=items.setdefault(key,{'name':a,'slot':slot,'kind':kind,'ranks':{},'source':row.get('Drop Source'),'link':None})
            if kind!='item' and it['kind']=='item' and lst not in it['ranks']: pass
            it['ranks'][lst if kind=='item' else lst+':'+kind]=rank
            if r[0].hyperlink and r[0].hyperlink.target: it['link']=r[0].hyperlink.target
            d=it.setdefault(spec,{})
            d['stats']=' / '.join(x.replace('\n',', ') for x in [row.get('Primary Stats') or row.get('White Stats'),row.get('Secondary Stats') or row.get('Relevant Stats')] if x)
            if row.get('Item Focus'): d['focus']=row['Item Focus']
            for k in ('Difficulty to Get','Notes','Requirements'):
                if row.get(k): d[k.split()[0].lower()]=row[k].replace('\n',' ')
            if not it['source'] and row.get('Drop Source'): it['source']=row['Drop Source']
read(H,'holy'); read(S,'shadow')
out=list(items.values())
json.dump(out,open('items.json','w'),indent=0)
if __name__=='__main__':
    print(len(out),'items; both specs:',sum(1 for i in out if 'holy' in i and 'shadow' in i))
    c=collections.Counter((i['source'] or '?').split(' - ')[0].replace('\n',' ') for i in out)
    print(sorted(c.items(),key=lambda x:-x[1]))
