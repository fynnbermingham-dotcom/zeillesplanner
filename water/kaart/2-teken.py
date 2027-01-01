# Tekent app/water/kaart.svg. Eerst 1-haal.py <release> (Overture Maps, bijv. release/2026-12-16.0/), dan dit, vanuit de map met de geojson-bestanden. Nodig: pyarrow, shapely.
import json,collections,sys
from shapely.geometry import shape,box
from shapely.ops import unary_union,transform
import math
W,S,E,N=4.700,51.6795,4.9105,51.831
K=390/(E-W); KY=K/math.cos(math.radians(51.755)); H=(N-S)*KY
pr=lambda x,y,z=None:((x-W)*K,(N-y)*KY)
fr=box(-8,-8,398,H+8)
L=lambda t:json.load(open(t+'.geojson'))['features']
def polys(t,test):
  o=[]
  for f in L(t):
    if test(f['properties']):
      g=shape(f['geometry'])
      if g.geom_type in('Polygon','MultiPolygon'):
        g=transform(pr,g).buffer(0).intersection(fr)
        if not g.is_empty:o.append(g)
  return o
def pad(g,d=1,mn=1.2):
  o=''
  for p in getattr(g,'geoms',[g]):
    if p.geom_type!='Polygon' or p.area<mn: continue
    for r in [p.exterior]+[i for i in p.interiors if abs(shape({'type':'Polygon','coordinates':[list(i.coords)]}).area)>.9]:
      pts=[(round(x,d),round(y,d)) for x,y in r.coords][:-1]; px,py=pts[0]; o+=f'M{px:g} {py:g}'; s='l'
      for x,y in pts[1:]:
        dx,dy=round(x-px,d),round(y-py,d)
        if dx==0==dy: continue
        b=f'{dy:g}'; o+=s+f'{dx:g}'+(b if b[0]=='-' else ' '+b); s=' '; px,py=x,y
      o+='z'
  return o.replace('0.','.').replace(' -','-')
def laag(ps,tol,groei=0,mn=1.2): return pad(unary_union(ps).buffer(groei).simplify(tol),1,mn)
lc=lambda s:polys('land_cover',lambda p:p['s']==s)
res=('De Gijster','Honderd en Dertig','Petrusplaat')
water=polys('water',lambda p:p['c'] not in('swimming_pool','wastewater','sea','ditch','drain','water_storage') and p['n'] not in res)
lijnen=[]
for f in L('water'):
  p=f['properties']
  if 'Line' in f['geometry']['type'] and p['c'] in('canal','river','stream'):
    g=transform(pr,shape(f['geometry'])).intersection(box(0,95,345,H))
    if not g.is_empty and g.length>7: lijnen.append(g.buffer(.42))
uit={'akker':laag(lc('crop')+polys('land_use',lambda p:p['c'] in('farmland',)),.9,.4,14),'riet':laag(lc('wetland'),.5,.3,3),'struik':laag(lc('shrub'),.9,.5,14),'bos':laag(lc('forest')+polys('land_use',lambda p:p['c']=='orchard'),.6,.4,5),
 'stad':laag(polys('land_use',lambda p:p['c'] in('residential','industrial','commercial')),.8,.6,12),'water':laag(water+lijnen,.32,.12,3),'spaar':laag(polys('water',lambda p:p['n'] in res),.3)}
for k,v in uit.items(): print(k,len(v))
json.dump(uit,open('lagen.json','w'))
C={'akker':'#ffe57a','struik':'#c3e85c','riet':'#8fd63f','bos':'#12a150','stad':'#ffa47e'}
svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 453"><!-- Kaartgegevens: OpenStreetMap (ODbL) en ESA WorldCover (CC BY 4.0), via Overture Maps. --><path fill="#daf08a" d="M0 0h390v453H0z"/>'+''.join(f'<path fill="{c}" fill-rule="evenodd" d="{uit[k]}"/>' for k,c in C.items())+f'<path fill="#06b3ea" stroke="#fff" stroke-opacity=".4" stroke-width=".8" fill-rule="evenodd" d="{uit["water"]}"/><path fill="#2b6be8" stroke="#fff" stroke-width="1.4" d="{uit["spaar"]}"/></svg>'
open(sys.argv[1],'w').write(svg); print('svg',len(svg),W,N,K,KY)
