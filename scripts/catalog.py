"""Read public SSBB category links, product specifications and IDR offers."""
import datetime as dt
import html
import json
from pathlib import Path
import re
import subprocess
import sys
import time

BASE = 'https://bluescopestore.ssbb.co.id/'
CATEGORIES = ['atap-berwarna', 'atap-pasiran', 'baja-ringan', 'dinding']
CACHE = Path(sys.argv[1]) if len(sys.argv)>1 else None

def read(path):
    if CACHE:
        key = ('next' if '?' in path else path[7:-5]) if path.startswith('produk/') else path
        return (CACHE / key).read_text()
    time.sleep(.4)
    return subprocess.check_output(['curl','-fsS','--max-time','18','--retry','1',BASE+path], text=True)

def number(value):
    m=re.search(r'\d+(?:[.,]\d+)?',str(value))
    return float(m[0].replace(',','.')) if m else None

def match(pattern, text):
    m=re.search(pattern,text,re.I)
    return m[1] if m else ''

def refresh_cover(path, group):
    images=group.get('image')
    url=images[0] if isinstance(images,list) and images else images
    if not isinstance(url,str) or not url.startswith(BASE+'media/catalog/product/'):
        return
    try:
        photo=subprocess.check_output(['curl','-fsS','--max-time','10','--max-filesize','8388608',url])
        if photo.startswith(b'\x89PNG\r\n\x1a\n') and photo.endswith(b'IEND\xaeB`\x82'):
            (Path('photos') / (path[:-5]+'.png')).write_bytes(photo)
    except (OSError,subprocess.CalledProcessError) as error:
        print('Using saved photo:',path,error,file=sys.stderr)

def parse(path, category, t):
    schema=json.JSONDecoder().raw_decode(t[t.index('[{"@context"'):])[0]
    group=next(v for v in schema if v.get('@type') in ('ProductGroup','Product'))
    variants=group.get('hasVariant',[group])
    v=variants[0]
    title=html.unescape(match(r'<title>([^<]+)',t)).strip()
    if not title: raise ValueError('No title')
    specs={html.unescape(k.strip()):html.unescape(x.strip()) for k,x in re.findall(r'class="spec-k">([^<]+)</span>\s*<span class="spec-v">([^<]+)',t)}
    unit=match(r'class="pdp-price-unit">\s*/(lembar|batang)',t)
    kind='stone' if category=='atap-pasiran' else 'plain'
    if category=='baja-ringan':
        kind='batten' if re.search(r'Reng|Batten',title+' '+specs.get('Tipe Kategori Produk','')+' '+match('profil (reng)',t),re.I) else 'frame' if re.search('C75|kanal C',title,re.I) else 'unknown'
    elif re.search('spandek|trimdek|klip.?lok|regency|supreme deck',title,re.I):
        kind='clip' if re.search('klip.?lok',title,re.I) else 'trim' if 'trimdek' in title.lower() else 'span'
    elif 'deck' in title.lower():
        kind='deck'
    az=number(match(r'AZ\s*(\d+)',specs.get('Massa Pelapisan','')))
    width=number(match(r'([\d.,]+)\s*mm',specs.get('Lebar Efektif','')))
    length=number(specs.get('Panjang Produk (cm)'))
    length=round(length*10) if length else None
    effective=number(match(r'panjang efektif\s*:?\s*([0-9.,]+)\s*m\b',t))
    effective=round(effective*1000) if effective else None
    dims=re.search(r'Ukuran efektif:\s*(\d+)\s*x\s*(\d+)\s*cm',t,re.I)
    if dims and width==int(dims[1])*10: effective=int(dims[2])*10
    pitch=number(match(r'Jarak reng:\s*([\d.,]+)\s*cm',t))
    weight=number(match(r'Berat:\s*(?:&plusmn;|±)?\s*([\d.,]+)\s*kg per',t))
    prices=set()
    bmt_values=set()
    for item in variants:
        offer=item.get('offers',{})
        if offer.get('priceCurrency')!='IDR' or not offer.get('availability','').endswith('/InStock'): continue
        price=float(offer.get('price') or 0)
        if price>0 and price.is_integer(): prices.add(int(price))
        prop=[z['value'] for z in item.get('additionalProperty',[]) if '(BMT)' in z['name']]
        bmt_values.add(number(specs.get('Ketebalan (BMT)') or next(iter(prop),'') or
            match(r'(\d[.,]\d+)\s*(?:mm\s*)?\(BMT\)',item.get('name','')+' '+title) or match(r'Tebal baja \(BMT\):\s*([\d.,]+)',t)))
    bmt=next(iter(bmt_values)) if len(bmt_values)==1 else None
    price=min(prices) if prices else None
    issues=[]
    frame=kind in ('frame','batten')
    if kind in ('unknown','deck'): issues.append('type')
    if not bmt or not 0<bmt<5: issues.append('BMT')
    if not az: issues.append('AZ')
    if not price or len(prices)>1: issues.append('price')
    if unit!=('batang' if frame else 'lembar'): issues.append('unit')
    if not length or (not frame and (not width or not effective or effective>length)): issues.append('size')
    warranty=[next((number(v) for k,v in specs.items() if k.startswith('Garansi '+term)),None) for term in ('Korosi','Ketahanan Warna')]
    if not CACHE and not issues: refresh_cover(path,group)
    colors=[]
    for variant in variants:
        if not variant.get('offers',{}).get('availability','').endswith('/InStock'): continue
        color=variant.get('color') or variant.get('name','').split('-')[-1].strip()
        if isinstance(color,str) and color and re.search('[a-z]',color,re.I) and not color.endswith(' mm') and color not in colors: colors.append(color)
    return dict(colors=colors,id=path[:-5],title=title,warranty=warranty,kind=kind,az=az,bmt=bmt,unit=unit,price=price,
                width=width,length=length,effective=effective,pitch=pitch,weight=weight,issues=issues)

def build():
    links={}
    for cat in CATEGORIES:
        root='produk/'+cat+'.html'
        for page in range(1,11):
            t=read(root+('?p='+str(page) if page>1 else ''))
            paths=re.findall(r'href="'+re.escape(BASE)+r'([a-z0-9-]+\.html)"',t)
            for path in paths:
                if path not in ('promo.html','produk.html'): links.setdefault(path,[]).append(cat)
            if not paths: raise ValueError('Category unavailable: '+cat)
            if root+'?p='+str(page+1) not in t: break
    result=[]
    for path,categories in sorted(links.items()):
        try:
            item=parse(path,categories[0],read(path))
            item['categories']=list(dict.fromkeys(categories))
            result.append(item)
        except Exception as error: print(path,error,file=sys.stderr)
    if not any("dinding" in p["categories"] for p in result): raise ValueError("Wall listings unavailable")
    if len(result)<len(links)*.75 or not all(any(p['kind']==k and not p['issues'] for p in result) for k in ['frame','batten','stone','plain']):
        raise ValueError('Incomplete catalog')
    timestamp=max(p.stat().st_mtime for p in CACHE.glob('*.html')) if CACHE else time.time()
    return dict(checked=dt.datetime.fromtimestamp(timestamp,dt.timezone.utc).isoformat(),missing=len(links)-len(result),items=result)

if __name__=='__main__':
    payload=build()
    Path('catalog.json').write_text(json.dumps(payload,ensure_ascii=False,indent=2))
    print(len(payload['items']),'SSBB products')
