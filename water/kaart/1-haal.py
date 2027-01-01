import sys,time,json,urllib.request,re
import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc
import shapely
rel=sys.argv[1]; W,S,E,N=4.55,51.675,4.96,51.835
f=fs.S3FileSystem(anonymous=True,region='us-west-2')
for th,t in [('base','water'),('base','land_use'),('base','land_cover')]:
  t0=time.time()
  d=ds.dataset(f'overturemaps-us-west-2/{rel}theme={th}/type={t}/',filesystem=f,format='parquet')
  q=(pc.field('bbox','xmin')<E)&(pc.field('bbox','xmax')>W)&(pc.field('bbox','ymin')<N)&(pc.field('bbox','ymax')>S)
  T=d.to_table(columns=['geometry','subtype','class','names'] if t!='land_cover' else ['geometry','subtype'],filter=q).to_pylist()
  out=[{'type':'Feature','properties':{'s':r.get('subtype'),'c':r.get('class'),'n':(r.get('names') or {}).get('primary')},'geometry':json.loads(shapely.to_geojson(shapely.from_wkb(r['geometry'])))} for r in T]
  json.dump({'type':'FeatureCollection','features':out},open(t+'.geojson','w')); print(t,len(out),round(time.time()-t0))
