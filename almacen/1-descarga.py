import pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.parquet as pq, pyarrow.fs as fs, time, os
p=os.environ.get('HTTPS_PROXY')
s=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=p) if p else fs.S3FileSystem(anonymous=True,region='us-west-2')
d=ds.dataset('overturemaps-us-west-2/release/2026-12-16.0/theme=transportation/type=segment/',filesystem=s)
print(d.schema.names, len(d.files))
f=(pc.field('bbox','xmax')>-9.6)&(pc.field('bbox','xmin')<4.6)&(pc.field('bbox','ymax')>35.8)&(pc.field('bbox','ymin')<43.95)
f2=(pc.field('bbox','xmax')>-18.3)&(pc.field('bbox','xmin')<-13.2)&(pc.field('bbox','ymax')>27.5)&(pc.field('bbox','ymin')<29.5)
c=(pc.field('subtype')=='road')&pc.field('class').isin(['motorway','trunk','primary','secondary'])
cols=[x for x in ['id','geometry','class','subclass','connectors','names','routes','speed_limits','access_restrictions','road_flags'] if x in d.schema.names]
t=time.time(); T=d.to_table(columns=cols,filter=(f|f2)&c); print(T.num_rows,time.time()-t)
pq.write_table(T,'seg.parquet')
