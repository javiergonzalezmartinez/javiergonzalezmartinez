import numpy as np,csv,scipy.sparse as sp,time,json,shapely,pyarrow.parquet as pq,pickle,sys
from scipy.sparse.csgraph import dijkstra,connected_components
from scipy.spatial import cKDTree
z=np.load('g.npz');a,b,h,km,xy,s,f0,f1,cl,sub=[z[k] for k in('a','b','h','km','xy','s','f0','f1','cl','sub')];N=len(xy)
M=list(csv.DictReader(open('municipios_es.csv')))
la=np.array([float(m['latitude']) for m in M]);lo=np.array([float(m['longitude']) for m in M]);pob=np.array([int(m['population']) for m in M])
P=lambda la,lo:np.c_[np.asarray(lo)*111.32*np.cos(np.radians(40)),np.asarray(la)*110.95]
G0=sp.coo_matrix((np.maximum(h,1e-6),(a,b)),(N,N)).tocsr()
n,l=connected_components(G0,False);big=np.bincount(l)
def snap(la,lo,mn):
    i=np.where(big[l]>mn)[0];d,j=cKDTree(P(xy[i,1],xy[i,0])).query(P(la,lo));return d,i[j]
d,nodo=snap(la,lo,1500);w=d>12;d2,n2=snap(la[w],lo[w],25);nodo[w]=n2;d[w]=d2
pen=~np.isin([int(m['province_code']) for m in M],[7,35,38,51,52]);gor=big.argmax();w=pen&(l[nodo]!=gor)
i=np.where(l==gor)[0];d2,j=cKDTree(P(xy[i,1],xy[i,0])).query(P(la[w],lo[w]));nodo[w]=i[j];d[w]=d2;print('reenganchados',w.sum(),d2)
xy=np.vstack([xy,[[-2.938,35.292]]]);iM=next(k for k,m in enumerate(M) if m['municipality']=='Melilla');nodo[iM]=N;d[iM]=0;N+=1
print('peor enganche',d.max(),M[d.argmax()]['municipality'])
# barcos: a, b, horas de travesía (sin puerto)
PT={'Barcelona':(41.354,2.166),'Valencia':(39.445,-.322),'Denia':(38.843,.113),'Palma':(39.554,2.628),'Ibiza':(38.909,1.442),'Formentera':(38.733,1.417),'Mao':(39.888,4.268),'Ciutadella':(39.989,3.823),'Alcudia':(39.838,3.135),
'Algeciras':(36.135,-5.441),'Ceuta':(35.891,-5.315),'Malaga':(36.714,-4.419),'Almeria':(36.833,-2.47),'Melilla':(35.292,-2.934),'Cadiz':(36.540,-6.282),'LasPalmas':(28.142,-15.418),'SantaCruz':(28.472,-16.243),'Arrecife':(28.967,-13.535),'PRosario':(28.494,-13.858),
'Corralejo':(28.740,-13.862),'PBlanca':(28.862,-13.833),'Cristianos':(28.048,-16.717),'Gomera':(28.087,-17.109),'LaPalma':(28.678,-17.767),'Hierro':(27.785,-17.900)}
B=[('Barcelona','Palma',7.5),('Valencia','Palma',8),('Denia','Ibiza',3.5),('Barcelona','Mao',9),('Palma','Ibiza',4),('Ibiza','Formentera',.6),('Alcudia','Ciutadella',2),('Algeciras','Ceuta',1.2),('Malaga','Melilla',7.5),('Almeria','Melilla',7.5),
('Cadiz','LasPalmas',36),('Cadiz','SantaCruz',42),('LasPalmas','SantaCruz',2),('LasPalmas','Arrecife',7),('LasPalmas','PRosario',6),('Corralejo','PBlanca',.6),('Cristianos','Gomera',1),('Cristianos','LaPalma',3.5),('Cristianos','Hierro',2.7)]
pn={}
for k,(y,x) in PT.items():
    dd,i=snap([y],[x],1500)
    if dd[0]>6: dd,i=snap([y],[x],25)
    pn[k]=i[0]
    if k=='Melilla': pn[k]=N-1
    elif dd[0]>3: print('puerto lejos',k,dd)
bk=[]
for p,q,t in B:
    (y1,x1),(y2,x2)=PT[p],PT[q];bk.append(np.hypot((y1-y2)*110.95,(x1-x2)*111.32*np.cos(np.radians((y1+y2)/2)))*1.06)
ba=np.array([pn[p] for p,q,t in B]);bb=np.array([pn[q] for p,q,t in B]);bh=np.array([t for *_,t in B])
A=np.r_[a,ba];BB=np.r_[b,bb];H=np.r_[np.maximum(h,1e-6),bh+2];KM=np.r_[km,bk];S=np.r_[s,-1-np.arange(len(B))]
# arista mínima por par
lo_,hi_=np.minimum(A,BB),np.maximum(A,BB);o=np.lexsort((H,hi_,lo_));u=np.ones(len(o),bool);u[1:]=(lo_[o][1:]!=lo_[o][:-1])|(hi_[o][1:]!=hi_[o][:-1]);u&=lo_[o]!=hi_[o];o=o[u]
A,BB,H,KM,S=lo_[o],hi_[o],H[o],KM[o],S[o];F0=np.r_[f0,np.zeros(len(B))][o];F1=np.r_[f1,np.ones(len(B))][o]
G=sp.coo_matrix((H,(A,BB)),(N,N)).tocsr()
CAND='''Madrid|Getafe|Illescas|Guadalajara|Toledo|Talavera de la Reina|Ocaña|Tarancón|Cuenca|Albacete|Ciudad Real|Alcázar de San Juan|Manzanares|Ávila|Segovia|Aranda de Duero|Valladolid|Medina del Campo|Palencia|Burgos|Miranda de Ebro|Soria|Salamanca|Zamora|Benavente|León|Ponferrada|Oviedo|Gijón|Santander|Bilbao|Vitoria-Gasteiz|Donostia/San Sebastián|Pamplona/Iruña|Logroño|Tudela|Zaragoza|Calatayud|Huesca|Teruel|Lleida|Tarragona|Igualada|Barcelona|Granollers|Girona|Figueres|CAST|Sagunt/Sagunto|València|Requena|Alacant/Alicante|Elx/Elche|Murcia|Cartagena|Lorca|Almería|Motril|Granada|Jaén|Bailén|Córdoba|Antequera|Málaga|Algeciras|Jerez de la Frontera|Cádiz|Sevilla|Huelva|Mérida|Badajoz|Cáceres|Plasencia|Ourense|Lugo|A Coruña|Santiago de Compostela|Pontevedra|Vigo|Palma|Maó|Eivissa|Las Palmas de Gran Canaria|Santa Cruz de Tenerife|Ceuta|Melilla'''.split('|')
name={m['municipality']:k for k,m in enumerate(M)};ci=[]
print([k for k in name if 'Castell' in k and 'lana' in k])
CAND=[next(k for k in name if k.startswith('Castell') and k.endswith('Plana')) if c=='CAST' else c for c in CAND]
for c in CAND:
    if c in name: ci.append(name[c])
    else:
        q=[k for k in name if c[:6].lower() in k.lower()];print('??',c,q[:8])
NS=int(sys.argv[1]) if len(sys.argv)>1 else 160
rng=np.random.default_rng(1);src=list(ci)+list(rng.choice(len(M),NS,replace=False,p=np.sqrt(pob)/np.sqrt(pob).sum()))
used=np.zeros(len(A),bool)
E=sp.csr_matrix((np.arange(1,len(A)+1),(A,BB)),(N,N))
t=time.time()
def tree(i):
    D,pr=dijkstra(G,False,nodo[i],return_predecessors=True);cur=np.unique(nodo);mark=np.zeros(N,bool)
    while len(cur):
        mark[cur]=True;q=pr[cur];q=np.unique(q[q>=0]);cur=q[~mark[q]]
    v=np.where(mark&(pr>=0))[0];return np.unique(np.minimum(v,pr[v]).astype(np.int64)*N+np.maximum(v,pr[v]))
from multiprocessing import Pool
with Pool(4) as p: R=p.map(tree,src,chunksize=8)
keys=np.unique(np.concatenate(R));used=np.isin(A.astype(np.int64)*N+BB,keys)
print('usadas',used.sum(),'km',KM[used].sum(),time.time()-t)
np.savez('u.npz',used=used,A=A,BB=BB,H=H,KM=KM,S=S,F0=F0,F1=F1,nodo=nodo,d=d,ci=ci)
deg=np.bincount(np.r_[A[used],BB[used]],minlength=N);fix=np.zeros(N,bool);fix[nodo]=True;print('nodos contraídos',((deg>0)&(deg!=2)|fix).sum(),'de ellos municipios',fix.sum())
