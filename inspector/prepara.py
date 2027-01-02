"""Reúne lo medido y lo deja en docs/inspector-de-calidad/datos. Uso: python prepara.py SALIDA
Las fotos de la web salen por sorteo con semilla fija: 12 buenas y 12 con defecto de cada producto."""
import sys,json,glob,base64,shutil,os,numpy as np
out=sys.argv[1]; d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../docs/inspector-de-calidad/datos'); shutil.rmtree(d,ignore_errors=True); os.makedirs(d+'/fotos')
shutil.copy(f'{out}/red.bin',d)
for c in ['capsules','pcb1','pcb2','pcb3','pcb4']:
    m=json.load(open(f'{out}/{c}.meta.json')); S={r['id']:r for f in glob.glob(f'{out}/{c}.[0-9].json') for r in json.load(open(f))}
    w,h=m['W']//8,m['H']//8; F=m['fotos']; T=[f for f in F if f['g']=='p']; assert len(S)==len(F); rng=np.random.default_rng(7); web=[]
    for mal in (False,True):
        g=[f for f in T if f['mal']==mal]
        for i in sorted(rng.permutation(len(g))[:12]):
            f=g[i]; r=S[f['id']]; a=np.frombuffer(base64.b64decode(r['mapa']),np.uint8).reshape(h,w); a=a.reshape(h//2,2,w//2,2).max((1,3))
            k=np.zeros(w*h,bool); k[f['m'] or []]=1; k=k.reshape(h//2,2,w//2,2).any((1,3))
            web.append(dict(id=f['id'],mal=mal,tipo=f['tipo'] if mal else '',s=r['s'],j=r['j'],mapa=base64.b64encode(a.tobytes()).decode(),defecto=np.flatnonzero(k).tolist())); shutil.copy(f"{out}/fotos/{c}/{f['id']}.webp",f"{d}/fotos/{c}-{f['id']}.webp")
    sitio=[] # si el punto más raro cae en el defecto (o a menos de 16 píxeles)
    for f in T:
        if f['mal'] and f['m']: j=S[f['id']]['j']; sitio.append([S[f['id']]['s'],int(min(max(abs(j%w-i%w),abs(j//w-i//w)) for i in f['m'])<=2)])
    json.dump(dict(W=m['W'],H=m['H'],aprendidas=m['buenas'],ajuste=sorted(S[f['id']]['s'] for f in F if f['g']=='a'),prueba=[[S[f['id']]['s'],int(f['mal']),f['tipo'] if f['mal'] else ''] for f in T],sitio=sitio,fotos=web),open(f'{d}/{c}.json','w'),separators=(',',':'),ensure_ascii=False)
    shutil.copy(f'{out}/{c}.bin',d)
# las miniaturas de los botones
from PIL import Image
for c in ['capsules','pcb1','pcb2','pcb3','pcb4']:
    f=next(x for x in json.load(open(f'{d}/{c}.json'))['fotos'] if not x['mal']); i=Image.open(f"{d}/fotos/{c}-{f['id']}.webp"); w,h=i.size; i.crop((int(w*.12),int(h*.16),int(w*.88),int(h*.84))).resize((256,154),Image.LANCZOS).save(f'{d}/mini-{c}.webp',quality=82)
