// Onafhankelijke controle: rekent het antwoord opnieuw uit met andere formules dan engine.js.
require('../app/wijkt/engine.js'); const Q = globalThis.Quiz, assert = require('assert');
const N = +process.argv[2] || 300, R = Math.PI/180, stat = {};
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
function check(s){
  const fr=s.frames, g=s.wijkt, W=[Math.sin(s.wind*R),Math.cos(s.wind*R)];
  const D=s.boten.map(b=>[Math.sin(b.h*R),Math.cos(b.h*R)]);
  // zeil getekend aan lij: wereldcoordinaat van giekeinde t.o.v. rompas, tegenover de wind
  const side=s.boten.map((b,i)=>{ if(b.t!=='zeil')return null;
    const [px,py]=Q.zeilpunt(b.h,s.wind); const windRight=cross(W,D[i])>0; // wind komt van stuurboord
    assert(windRight? px<-.5 : px>.5,'zeil aan verkeerde kant'); assert(py>-1,'giek naar voren'); return px>0?'sb':'bb';});
  const other=1-g,G=s.boten[g],O=s.boten[other];
  if(s.type==='boeg'){assert.equal(side[g],'sb');assert.equal(side[other],'bb');}
  if(s.type==='loef'){assert.equal(side[0],side[1]);assert((G.x-O.x)*W[0]+(G.y-O.y)*W[1]>10,'wijker niet te loevert');}
  if(s.type==='motor'){assert.equal(G.t,'motor');assert.equal(O.t,'zeil');}
  if(s.type==='wal'){ const r=[Math.sin((s.as+90)*R),Math.cos((s.as+90)*R)],lat=b=>b.x*r[0]+b.y*r[1];
    assert(lat(O)>20 && lat(O)<27,'volger niet langs wal'); assert(Math.abs(cross(D[other],[Math.sin(s.as*R),Math.cos(s.as*R)]))<.01);
    assert(D[other][0]*r[1]*0+cross(D[other],r)<0,'wal niet aan stuurboord');
    assert(Math.abs(cross(D[g],D[other]))>.6||D[0][0]*D[1][0]+D[0][1]*D[1][1]<0,'wijker vaart evenwijdig');}
  else assert.equal(s.as,null);
  if(s.type==='oplopen'){ const back=(G.x-O.x)*D[other][0]+(G.y-O.y)*D[other][1]; assert(back<-20);assert(G.v>O.v);}
  // zonder uitwijken ontstaat echt gevaar
  const st=Q.speel(s,-1,null,s.type==='oplopen'?14:12); assert(Math.min(...st.map(f=>Math.hypot(f[0].x-f[1].x,f[0].y-f[1].y)))<3,'geen aanvaringsgevaar');
  // voorrangsboot houdt koers en vaart; wijker blijft vrij en gaat niet voorlangs
  let min=1e9; for(const f of fr){assert.equal(f[other].h,O.h);assert.equal(f[other].v,O.v);
    min=Math.min(min,Math.hypot(f[0].x-f[1].x,f[0].y-f[1].y));}
  assert(min>=13,'te dichtbij '+min);
  for(let i=1;i<fr.length;i++){const l=k=>cross([fr[k][g].x-O.x,fr[k][g].y-O.y],D[other]);
    if(Math.sign(l(i))!==Math.sign(l(i-1))){const a=(fr[i][g].x-fr[i][other].x)*D[other][0]+(fr[i][g].y-fr[i][other].y)*D[other][1];assert(a<0,'voorlangs');}}
  // eerst vrij, en ook na het filmpje niet alsnog naar elkaar toe; overstag maximaal 115 graden
  if(s.type!=='oplopen')for(const f of Q.speel(s,g,s.man,40))assert(Math.hypot(f[0].x-f[1].x,f[0].y-f[1].y)>=13,'later alsnog dichtbij');
  if(s.man.soort==='overstag')assert(Math.abs(s.man.delta)<=115,'te grote draai');
  if(s.type==='oplopen'){const e=fr[fr.length-1],a=(e[g].x-e[other].x)*D[other][0]+(e[g].y-e[other].y)*D[other][1];assert(a>5,'niet voorbij '+a);
    let lat=null; for(const f of fr){const x=f[g].x-f[other].x,y=f[g].y-f[other].y; if(Math.abs(x*D[other][0]+y*D[other][1])<2)lat=cross([x,y],D[other]);} // >0 = stuurboord
    if(G.t==='zeil'&&O.t==='zeil')assert(cross(W,D[other])>0?lat>0:lat<0,'niet aan loef'); else assert(lat<0,'niet aan bakboord'); if(G.t==='zeil')assert(cross(W,D[other])>0?lat>0:lat<0,'zeiler niet aan loef');}
  if(s.type!=='oplopen'&&s.man.soort!=='vaart'){let langs=false,p=null;for(const f of fr){const l=Math.sign(cross([f[g].x-f[other].x,f[g].y-f[other].y],D[other]));if(p!==null&&l!==p)langs=true;p=l;}
    assert.equal(/ langs\.$/.test(Q.manTekst(s)),langs,'tekst klopt niet met film');}
  const zin=Q.uitleg(s); assert.equal(zin.split('.').length,2,'meer dan een zin'); assert(zin.toLowerCase().startsWith(Q.naam(g)));
  assert(/art\. 6\./.test(Q.artikel(s)));
}
let n=0; for(const lv of [1,2,3]) for(const t of ['boeg','loef','motor','oplopen','wal']){ const c={},p={},kleur=[0,0];
  for(let i=0;i<N;i++){const s=Q.maak(t,lv,i*7919+lv*101); try{check(s)}catch(e){console.error(t,lv,s.seed,e.message);process.exitCode=1;} n++;
    c[s.man.soort]=(c[s.man.soort]||0)+1; const k=s.boten[s.wijkt].t[0]+'>'+s.boten[1-s.wijkt].t[0]+(s.anders?'!'+s.anders:''); p[k]=(p[k]||0)+1; kleur[s.wijkt]++;}
  console.log(lv,t,JSON.stringify(c),JSON.stringify(p),'rood/geel',kleur.join('/')); }
for(const lv of[1,2,3])for(let i=0;i<50;i++){const r=Q.ronde(lv,i);assert.equal(r.length,10);assert.equal(new Set(r.map(x=>x.type)).size,5);}
assert.deepEqual(Q.maak('wal',3,5),Q.maak('wal',3,5));
console.log(process.exitCode?'FOUT':'OK',n,'scenes');
