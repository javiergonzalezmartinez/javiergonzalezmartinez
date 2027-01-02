import numpy as np,json,shapely,pyarrow.parquet as pq,struct,gzip,csv,time
z=np.load('g.npz');xy=np.vstack([z['xy'],[[-2.938,35.292]]]);cl=z['cl']
u=np.load('u.npz');m=u['used'];A,B,H,KM,S,F0,F1=[u[k][m] for k in('A','BB','H','KM','S','F0','F1')];nodo,d,ci=u['nodo'],u['d'],u['ci']
N=len(xy);ne=len(A)
geo=shapely.from_wkb(pq.read_table('seg.parquet',columns=['geometry'])['geometry'].to_numpy(zero_copy_only=False))
C={'motorway':0,'trunk':1,'primary':2,'secondary':3};ec=np.array([C[cl[s]] if s>=0 else 4 for s in S])
deg=np.bincount(np.r_[A,B],minlength=N);fix=(deg!=2);fix[nodo]=True
o=np.argsort(np.r_[A,B],kind='stable');oe=np.r_[np.arange(ne),np.arange(ne)][o];st=np.searchsorted(np.r_[A,B][o],np.arange(N+1))
done=np.zeros(ne,bool);out=[]
def pts(e,frm):
    s=S[e]
    if s<0: p=[tuple(xy[A[e]]),tuple(xy[B[e]])];return p if frm==A[e] else p[::-1]
    g=shapely.ops.substring(geo[s],F0[e],F1[e],True);c=list(g.coords);a=xy[frm]
    if np.hypot(c[0][0]-a[0],c[0][1]-a[1])>np.hypot(c[-1][0]-a[0],c[-1][1]-a[1]):c=c[::-1]
    return c
import shapely.ops
t=time.time()
for n in np.where(fix&(deg>0))[0]:
    for e in oe[st[n]:st[n+1]]:
        if done[e]:continue
        cur=n;h=k=0.;P=[tuple(xy[n])];cc=np.zeros(5)
        while True:
            done[e]=True;h+=H[e];k+=KM[e];cc[ec[e]]+=max(KM[e],1e-6);P+=pts(e,cur)[1:]
            cur=B[e] if A[e]==cur else A[e]
            if fix[cur]:break
            e=[x for x in oe[st[cur]:st[cur+1]] if not done[x]][0]
        if cur!=n: out.append([n,cur,h*60,k,int(cc.argmax()),P])
best={}
for r in out:
    q=(min(r[0],r[1]),max(r[0],r[1]))
    if q not in best or best[q][2]>r[2]:best[q]=r
out=list(best.values())
# podar callejones sin municipio
nf=np.zeros(N,bool);nf[nodo]=True
print('aristas',len(out),time.time()-t)
import pickle;pickle.dump((out,nodo,d,ci,xy),open('c.pkl','wb'))
