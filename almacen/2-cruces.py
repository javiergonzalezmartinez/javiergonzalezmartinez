import pyarrow.parquet as pq, numpy as np, time, pickle, struct, shapely
t=time.time()
T=pq.read_table('seg.parquet',columns=['geometry','class','subclass','connectors'])
geo=shapely.from_wkb(T['geometry'].to_numpy(zero_copy_only=False))
cl=np.array(T['class'].to_pylist()); sub=np.array([s or '' for s in T['subclass'].to_pylist()])
x0=shapely.get_coordinates(shapely.get_point(geo,0))
print('load',time.time()-t)
# proyección equirectangular local por coordenada, longitudes geodésicas aprox.
co,ix=shapely.get_coordinates(geo,return_index=True)
dy=np.diff(co[:,1])*110.95; dx=np.diff(co[:,0])*111.32*np.cos(np.radians((co[1:,1]+co[:-1,1])/2))
d=np.hypot(dx,dy); d[ix[1:]!=ix[:-1]]=0
L=np.bincount(ix[1:],d,len(geo))
c=T['connectors'].combine_chunks(); off=c.offsets.to_numpy(); v=c.values
at=v.field('at').to_numpy(zero_copy_only=False); ids=v.field('connector_id').dictionary_encode(); cid=ids.indices.to_numpy()
seg=np.repeat(np.arange(len(geo)),np.diff(off))
o=np.lexsort((at,seg)); at=at[o];cid=cid[o];seg=seg[o]
m=seg[1:]==seg[:-1]
a=cid[:-1][m];b=cid[1:][m];s=seg[:-1][m];f0=at[:-1][m];f1=at[1:][m]
km=L[s]*(f1-f0)
V={'motorway':82,'trunk':68,'primary':58,'secondary':47}
sp=np.array([V[q] for q in cl],float); sp[sub=='link']=45
h=km/sp[s]
# coordenada de cada conector
p=shapely.get_coordinates(shapely.line_interpolate_point(geo[seg],at,normalized=True))
N=cid.max()+1; xy=np.zeros((N,2)); xy[cid]=p
np.savez('g.npz',a=a,b=b,s=s,f0=f0,f1=f1,km=km,h=h,xy=xy,cl=cl,sub=sub)
print(N,len(a),km.sum(),time.time()-t)
