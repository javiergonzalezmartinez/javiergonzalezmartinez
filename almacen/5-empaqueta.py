import pickle,numpy as np,gzip,base64,json,csv,shapely,os
from shapely.geometry import LineString,box,shape,Polygon,MultiPolygon
out,nodo,d,ci,xy=pickle.load(open('c.pkl','rb'))
M=list(csv.DictReader(open('municipios_es.csv')))
ns=np.unique([r[0] for r in out]+[r[1] for r in out]+list(nodo))
c=xy[ns];cell=(np.floor((c[:,1]-27)/.25)*200);col=(c[:,0]+19)
o=np.lexsort((np.where(cell/200%2==0,col,-col),cell));ns=ns[o];ix={n:i for i,n in enumerate(ns)}
Q=1000
def vi(b,n):
    while n>127:b.append(n&127|128);n>>=7
    b.append(n)
zz=lambda n:n*2 if n>=0 else -n*2-1
b=bytearray();q=np.round(xy[ns]*Q).astype(int);p=(0,0)
for x,y in q.tolist(): vi(b,zz(x-p[0]));vi(b,zz(y-p[1]));p=(x,y)
rn=len(b);E=[]
for a,z,mi,km,cl,P in out:
    i,j=ix[a],ix[z]
    if i>j:i,j,P=j,i,P[::-1]
    E.append((i,j,mi,km,cl,P))
E.sort(key=lambda r:(r[0],r[1]));pi=0;np_=0
for i,j,mi,km,cl,P in E:
    vi(b,i-pi);pi=i;vi(b,j-i);vi(b,round(mi*10));vi(b,round(km*10))
    s=np.round(np.array(LineString(P).simplify(.0028).coords)*Q).astype(int).tolist()[1:-1]
    vi(b,len(s)*5+cl);p=q[i].tolist();np_+=len(s)
    for x,y in s: vi(b,zz(x-p[0]));vi(b,zz(y-p[1]));p=(x,y)
print('nodos',len(ns),'aristas',len(E),'puntos',np_,'km',sum(r[3] for r in E))
g=lambda x:len(gzip.compress(bytes(x),9));print('red',len(b),g(b),'nodos',g(b[:rn]))
mu=sorted(range(len(M)),key=lambda k:ix[nodo[k]]);b2=bytearray();pr=0;pm=(0,0)
cod=[]
for k in mu:
    n=ix[nodo[k]];vi(b2,n-pr);pr=n;vi(b2,int(M[k]['population']));vi(b2,int(M[k]['province_code']));vi(b2,round(float(d[k])*13))
    x,y=round(float(M[k]['longitude'])*Q)-q[n][0],round(float(M[k]['latitude'])*Q)-q[n][1];vi(b2,zz(int(x)));vi(b2,zz(int(y)))
inv={k:i for i,k in enumerate(mu)}
names='\n'.join(M[k]['municipality'] for k in mu)
print('mun',g(b2),g(names.encode()))
# contornos
def arcs(t):
    s,tr=t['transform']['scale'],t['transform']['translate'];A=[]
    for a in t['arcs']:
        x=y=0;L=[]
        for dx,dy in a:x+=dx;y+=dy;L.append((x*s[0]+tr[0],y*s[1]+tr[1]))
        A.append(L)
    return A
def polys(t,ob):
    A=arcs(t);R=[]
    def ring(r):
        L=[]
        for i in r:
            a=A[i] if i>=0 else A[~i][::-1];L+=a[1 if L else 0:]
        return L
    for g_ in t['objects'][ob]['geometries']:
        if g_['type'] not in('Polygon','MultiPolygon'):continue
        pp=[g_['arcs']] if g_['type']=='Polygon' else g_['arcs']
        R.append((g_,MultiPolygon([Polygon(ring(p[0]),[q for q in map(ring,p[1:]) if len(q)>3]) for p in pp if len(ring(p[0]))>3]).buffer(0)))
    return R
pv=json.load(open('atlas/package/es/provinces.json'));AA=arcs(pv);print('ejemplo',AA[0][:2])
ps=polys(pv,'provinces');esp=shapely.union_all([p for _,p in ps]).simplify(.006)
inner=shapely.union_all([p.simplify(0).boundary for _,p in ps]).difference(shapely.union_all([p for _,p in ps]).buffer(.01).boundary.buffer(.03)).simplify(.008)
w=json.load(open('atlas/world/package/countries-10m.json'));bb=box(-19,26.5,6,46)
ve=[p.intersection(bb).simplify(.012) for g_,p in polys(w,'countries') if g_['properties']['name']!='Spain' and p.intersects(bb)]
def enc(rs):
    b=bytearray();vi(b,len(rs))
    for r in rs:
        r=np.round(np.array(r)*Q).astype(int).tolist();vi(b,len(r));p=(0,0)
        for x,y in r:vi(b,zz(x-p[0]));vi(b,zz(y-p[1]));p=(x,y)
    return b
R=lambda m,mn:[p.exterior.coords for p in (m.geoms if hasattr(m,'geoms') else [m]) if p.geom_type=='Polygon' and p.area>mn]
b3=enc(R(esp,.0006));import shapely.ops
L=shapely.ops.linemerge(inner) if inner.geom_type=='MultiLineString' else inner
b4=enc([l.coords for l in L.geoms if l.length>.05]);b5=enc([r for v in ve for r in R(v,.003)])
print('contornos',g(b3),g(b4),g(b5))
blocks=[b,b2,names.encode(),b3,b4,b5];hd=json.dumps({'n':len(ns),'e':len(E),'m':len(mu),'t':[len(x) for x in blocks],'cand':[inv[k] for k in ci]}).encode()
raw=len(hd).to_bytes(4,'little')+hd+b''.join(bytes(x) for x in blocks)
z=gzip.compress(raw,9);open('red.bin.gz','wb').write(z);print('total',len(raw),len(z))
