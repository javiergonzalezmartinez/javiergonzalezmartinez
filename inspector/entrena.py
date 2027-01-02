"""Aprende cómo son las piezas buenas y lo deja listo para el navegador.
Uso: python entrena.py VISA_DIR split.csv pesos.pth SALIDA producto ancho alto
Solo ve fotos de piezas buenas. Las de prueba (buenas y con defecto) no se usan para nada de aquí:
las puntúa después mide.mjs con el mismo motor que la web."""
import sys,csv,io,json,re,numpy as np,torch,torch.nn.functional as F
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
from red import load,CFG
visa,split,pth,out,cls,W,H=*sys.argv[1:6],int(sys.argv[6]),int(sys.argv[7]); M=int(sys.argv[8]) if len(sys.argv)>8 else 2000
torch.manual_seed(0); rng=np.random.default_rng(0)
def webp(r): # la misma compresión para aprender, medir y enseñar
    b=io.BytesIO(); Image.open(f"{visa}/{r['image']}").convert('RGB').resize((W,H),Image.BICUBIC).save(b,'WEBP',quality=86,method=4); return b.getvalue()
R=[r for r in csv.DictReader(open(split)) if r['object']==cls]
L={r['image']:r['label'] for r in csv.DictReader(open(f'{visa}/{cls}/image_anno.csv'))}
tr=[r for r in R if r['split']=='train']; te=[r for r in R if r['split']=='test']; rng.shuffle(tr)
cal,fit=tr[:150],tr[150:650]
dec=lambda b:np.asarray(Image.open(io.BytesIO(b)).convert('RGB'))
with ThreadPoolExecutor(4) as e:
    Bf=list(e.map(webp,fit)); Bc=list(e.map(webp,cal)); Bt=list(e.map(webp,te)); X=np.stack(list(e.map(dec,Bf)))
net=load(pth)
# --- pesos: normalización fundida en la convolución y enteros de 8 bits por canal de salida ---
def funde(c,b):
    g=b.weight/torch.sqrt(b.running_var+b.eps); return (c.weight*g[:,None,None,None]).detach(),(b.bias-b.running_mean*g).detach()
pares=[(net._conv_stem,net._bn0)]
for b in net._blocks:
    if b.e>1: pares.append((b._expand_conv,b._bn0))
    pares+= [(b._depthwise_conv,b._bn1),(b._project_conv,b._bn2)]
bins=[];
with torch.no_grad():
    for c,b in pares:
        w,t=funde(c,b); s=w.abs().amax((1,2,3)).clamp(min=1e-8)/127; q=(w/s[:,None,None,None]).round().clamp(-127,127)
        c.weight.copy_(q*s[:,None,None,None]); c.bias=torch.nn.Parameter(t.clone())
        b.weight.fill_(1); b.bias.zero_(); b.running_mean.zero_(); b.running_var.fill_(1-b.eps)   # a partir de aquí la red es la cuantizada
        q=q.numpy().astype(np.int8); q=q.transpose(2,3,1,0) if c.groups==1 else q.transpose(2,3,1,0) # [fila][col][entrada][salida]
        bins.append((q.ravel(),s.numpy().astype('<f4'),t.numpy().astype('<f4')))
open(f'{out}/red.bin','wb').write(b''.join(s.tobytes()+t.tobytes() for _,s,t in bins)+b''.join(q.tobytes() for q,_,_ in bins))
json.dump([[len(q),len(s)] for q,s,_ in bins],open(f'{out}/red.json','w'))
def feat(x,esc):
    with torch.inference_mode():
        a,b=net(torch.from_numpy(x).permute(0,3,1,2).float()); a=F.avg_pool2d(a,3,1,1)
        b=F.interpolate(F.avg_pool2d(b,3,1,1),size=a.shape[-2:],mode='bilinear'); return torch.cat([a,b],1)/esc
f=feat(X[:16],1); esc=torch.cat([f[:,:40].std((0,2,3))*40**.5,f[:,40:].std((0,2,3))*112**.5])[None,:,None,None]
P=[]
for i in range(0,len(X),8):
    z=feat(X[i:i+8],esc).permute(0,2,3,1).flatten(0,2); P.append(z[torch.randperm(len(z))[:len(z)//12]])
P=torch.cat(P); P=P[torch.randperm(len(P))[:60000]]
G=P@torch.randn(P.shape[1],32)/32**.5; d=torch.full((len(P),),1e9); ix=[0]
for _ in range(M-1): # los M trozos más distintos entre sí
    d=torch.minimum(d,((G-G[ix[-1]])**2).sum(1)); ix.append(int(d.argmax()))
B=P[ix]; s=B.abs().amax(0)/127; q=(B/s).round().numpy().astype(np.int8)
open(f'{out}/{cls}.bin','wb').write(esc.flatten().numpy().astype('<f4').tobytes()+s.numpy().astype('<f4').tobytes()+q.tobytes())
# --- fotos de ajuste y de prueba, tal como las verá el navegador ---
import os; os.makedirs(f'{out}/fotos/{cls}',exist_ok=True); meta=[]
for g,RR,BB in (('a',cal,Bc),('p',te,Bt)):
    for r,b in zip(RR,BB):
        n=re.sub(r'\W','',r['image'].split('/')[-2][0]+r['image'].split('/')[-1].split('.')[0]); m=None
        open(f'{out}/fotos/{cls}/{g}{n}.webp','wb').write(b)
        if r['mask']:
            k=(np.asarray(Image.open(f"{visa}/{r['mask']}"))>0); k=k.any(-1) if k.ndim==3 else k
            k=np.asarray(Image.fromarray(k.astype(np.uint8)*255).resize((W//8,H//8),Image.BOX))>0; m=[int(i) for i in np.flatnonzero(k)]
        meta.append(dict(id=g+n,g=g,mal=r['label']!='normal',tipo=L.get(r['image'],''),m=m))
json.dump(dict(W=W,H=H,M=M,buenas=len(fit),fotos=meta),open(f'{out}/{cls}.meta.json','w')); print(cls,len(fit),len(cal),len(te))
