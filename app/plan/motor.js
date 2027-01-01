// Rekenregels: windgrenzen, geschiktheid, planopbouw en baanschetsen. Geen schermcode.
const NIV=['Eerste keer','CWO 1','CWO 2','CWO 3'], BOOT={P:'Laser Pico',B:'Open Bic',O:'Optimist',K:'Kielboot 16 m²'};
const STANDAARD={niveau:[[3,4],[4,5],[5,6],[5,6]],boot:{P:[5,6],B:[5,6],O:[4,5],K:[6,7]},cap:{een:7,twee:8,kiel:4,boten:6}};
const r5=x=>Math.round(x/5)*5, klem=(x,a,b)=>Math.max(a,Math.min(b,x));

function windStand(inp,set,w=Math.max(inp.wind,inp.vlaag||0)){
  const laag=Math.min(...inp.niveaus), per={};
  for(const b of inp.boten){
    const bt=set.boot[b], nv=set.niveau[laag];
    const alleenBoot = b==='K'? inp.plek==='kiel' : inp.sterk;
    const let_=alleenBoot?bt[0]:Math.min(bt[0],nv[0]), stop=alleenBoot?bt[1]:Math.min(bt[1],nv[1]);
    per[b]={let:let_,stop,stand:w>=stop||inp.onweer?'stop':w>=let_?'let':'ok',door:!alleenBoot&&nv[1]<bt[1]?'niveau':'boot'};
  }
  const varen=inp.boten.filter(b=>per[b].stand!=='stop');
  const stand=!varen.length?'stop':inp.boten.some(b=>per[b].stand!=='ok')?'let':'ok';
  return {w,per,varen,stand,deels:varen.length>0&&varen.length<inp.boten.length};
}
function aantalBoten(inp,varen){
  const zw=varen.some(b=>b!=='K'), k=varen.includes('K')?+inp.kiel:0;
  if(!zw) return k;
  const crew=varen.filter(b=>b!=='K').every(b=>b==='P')?+inp.crew:1;
  return k+Math.ceil(Math.max(0,inp.n-k*4)/crew);
}
// Geeft null als de oefening mag, anders de reden waarom niet.
function waaromNiet(o,inp,set){
  if(!o||o.weg) return 'staat niet meer in de bibliotheek';
  const mist=inp.niveaus.filter(n=>!o.niveaus.includes(n));
  if(mist.length) return 'niet voor '+mist.map(n=>NIV[n]).join(' en ');
  if(o.cwo){ // nieuwe CWO-onderdelen alleen als de eis bij deze opleiding en dit niveau hoort
    const e=eisenVoor(inp); if(inp.niveaus.some(n=>n>0)&&!o.eisen.some(x=>e.has(x))) return 'geen CWO-eis voor deze opleiding en dit niveau';
  }
  if(o.soort==='wal') return inp.onweer&&!o.binnen?'kan niet binnen, en er is onweer':null;
  const s=windStand(inp,set);
  if(!s.varen.length) return inp.onweer?'onweer':'te veel wind om te varen';
  const mb=s.varen.filter(b=>!o.boten.includes(b));
  if(mb.length) return 'niet voor '+mb.map(b=>BOOT[b]).join(' en ');
  if(inp.wind<o.min) return 'heeft minstens '+o.min+' Bft nodig';
  const max=Math.min(...s.varen.map(b=>b==='K'&&o.maxK&&inp.plek==='kiel'?o.maxK:o.max));
  if(s.w>max) return 'gaat tot '+max+' Bft';
  if(o.minBoten&&aantalBoten(inp,s.varen)<o.minBoten) return 'heeft minstens '+o.minBoten+' boten nodig';
  return null;
}
// Zelfde, maar voor een onderdeel in een plan: een les op het water krijgt geen walonderdeel.
function waaromNietIn(plan,o,set){return o&&!plan.wal&&o.soort==='wal'?'is aan de wal, en deze les is op het water':waaromNiet(o,plan.inp,set)}
function toezicht(inp,set,varen){
  const uit=[], zw=varen.filter(b=>b!=='K'), k=varen.includes('K')?+inp.kiel:0;
  const cap=zw.length&&zw.every(b=>b==='P')&&+inp.crew===2?set.cap.twee:set.cap.een;
  const ruimte=(zw.length?inp.volg*cap:0)+k*set.cap.kiel;
  if(zw.length&&+inp.volg===0) uit.push('Er is geen volgboot. Laat geen zwaardboten varen zonder bemande volgboot.');
  if(inp.n>ruimte&&!(zw.length&&+inp.volg===0)) uit.push(`${inp.n} cursisten is meer dan jouw maximum van ${ruimte} met deze boten. Regel een extra volgboot met instructeur of splits de groep.`);
  const nb=aantalBoten(inp,varen)-k;if(zw.length&&inp.volg>0&&nb>inp.volg*set.cap.boten) uit.push(`Ongeveer ${nb} zwaardboten is meer dan jouw maximum van ${inp.volg*set.cap.boten}. Laat cursisten wisselen of regel een extra volgboot.`);
  if(zw.length&&inp.volg>0&&inp.plek!=='volgboot') uit.push(`Je zit zelf ${inp.plek==='pico'?'in een Pico':'op de kielboot'}. Zorg dat iemand anders de volgboot vaart.`);
  if(k>1) uit.push('Elke kielboot heeft een eigen instructeur nodig.');
  if(k&&inp.plek!=='kiel') uit.push('Zonder jou aan boord gelden voor de kielboot ook de grenzen van het niveau.');
  return {uit,vol:inp.n>ruimte};
}
function kies(pool,inp,aantal,vol,rnd,kiel){
  return pool.map(o=>({o,p:(raakt(o,inp.doel)?10:0)+(o.doelen[0]===inp.doel?4:0)+((o.eisen||[]).includes(inp.doel)?8+((o.eisen||[])[0]===inp.doel?4:0):0)+(vol&&o.compact?5:0)+(kiel&&o.boten&&o.boten.length===1?3:0)+rnd()*3.5}))
    .sort((a,b)=>b.p-a.p).slice(0,aantal).map(x=>x.o);
}
function maakPlan(inp,set,lib,rnd=Math.random){
  inp=JSON.parse(JSON.stringify(inp));
  const s=windStand(inp,set), L=+inp.duur, mag=o=>!waaromNiet(o,inp,set);
  const water=lib.filter(o=>o.soort==='oefening'&&mag(o)&&(o.id!=='o15'||inp.doel==='veilig'||inp.doel==='e_omslaan'));
  let reden='';
  const alleenWal=EISEN[inp.doel]&&!lib.some(o=>o.soort!=='wal'&&(o.eisen||[]).includes(inp.doel)&&inp.niveaus.every(n=>o.niveaus.includes(n)));
  if(inp.wal||inp.doel.startsWith('t_')||alleenWal) reden='gekozen'; else if(s.stand==='stop') reden='stop'; else if(water.length<2) reden='weinig'; else if(L<45) reden='kort';
  const items=[], vast=(id,min)=>min&&items.push({k:'vast',id,min}), oef=(o,min)=>items.push({k:o.soort,id:o.id,min,naam:o.naam});
  const rest0=t=>L-t;
  if(reden){
    const walles=lib.filter(o=>o.soort==='wal'&&mag(o)), warm=L>=60?5:0, pauze=L>=150?15:0;
    const avond=L<=45, R=rest0(10+warm+pauze), spelMin=R>=50?r5(klem(R*.2,10,25)):0;
    let spel=spelMin?kies(walles.filter(o=>o.spel),inp,1,0,rnd)[0]:null;
    let les=walles.filter(o=>o!==spel);
    if(avond){const th=les.filter(o=>o.theorie);if(th.length)les=th} // avondtheorie: korte actieve spellen
    const nr=klem(avond?2:Math.round((R-spelMin)/25),1,Math.min(6,Math.max(1,les.length)));
    const gek=kies(les,inp,nr,0,rnd), tijden=verdeel(R-(spel?spelMin:0),gek.length);
    vast('brief',5);vast('warmwal',avond?0:warm);
    gek.forEach((o,i)=>{oef(o,tijden[i]);if(pauze&&i===Math.ceil(gek.length/2)-1)vast('pauze',pauze)});
    if(spel)items.push({k:'wal',id:spel.id,min:spelMin,naam:spel.naam,spel:true});
    vast('debrief',5);
  }else{
    const tuig=L>=120?15:0, terug=L>=120?20:0, pauze=L>=210?15:0, warm=klem(r5(L*.09),5,20);
    const spellen=inp.spel===false?[]:lib.filter(o=>o.soort==='spel'&&mag(o)); // past er geen spel op het water, dan wordt er langer geoefend
    const R=rest0(10+tuig+terug+pauze+warm), spelMin=spellen.length?klem(r5(R*.2),10,30):0, nr=Math.min(water.length,R-spelMin>=60?3:2);
    const t=toezicht(inp,set,s.varen), kiel=s.varen.length===1&&s.varen[0]==='K';
    const gek=kies(water,inp,nr,t.vol,rnd,kiel).sort((a,b)=>(a.id==='o15')-(b.id==='o15')), tijden=verdeel(R-spelMin,nr);
    const spel=kies(spellen,inp,1,t.vol,rnd)[0];
    vast('tuig',tuig);vast('brief',5);vast('warm',warm);
    gek.forEach((o,i)=>{oef(o,tijden[i]);if(pauze&&i===0)vast('pauze',pauze)});
    if(spel)items.push({k:'spel',id:spel.id,min:spelMin,naam:spel.naam});
    vast('terug',terug);
    vast('debrief',5);
  }
  const tot=items.reduce((a,i)=>a+i.min,0);
  if(tot!==L){const g=items.filter(i=>i.k!=='vast')[0];if(g)g.min=Math.max(5,g.min+L-tot)}
  return {inp,items,reden,wal:!!reden};
}
function verdeel(t,n){const b=Math.floor(t/n/5)*5,u=Array(n).fill(b);let r=t-b*n;for(let i=0;r>0;i=(i+1)%n){const d=Math.min(5,r);u[i]+=d;r-=d}return u}
function maakPassend(plan){
  const v=plan.items.filter(i=>i.k==='vast').reduce((a,i)=>a+i.min,0), w=plan.items.filter(i=>i.k!=='vast');
  const R=Math.max(w.length*5,plan.inp.duur-v), som=w.reduce((a,i)=>a+i.min,0);
  w.forEach(i=>i.min=Math.max(5,r5(i.min*R/som)));
  let d=R-w.reduce((a,i)=>a+i.min,0);
  for(let i=0;d&&i<500;i++){const x=w[i%w.length],s=Math.sign(d)*Math.min(5,Math.abs(d));if(x.min+s>=5){x.min+=s;d-=s}}
}
const FOCUS=['Zoek steeds waar de wind vandaan komt.','Kleine, rustige roerbewegingen: te veel roer remt.','Kijk vaak naar je zeil: klappert het of staat het te strak?','Zit actief en gebruik je gewicht om de boot vlak te houden.'];
const WARM=['Iedereen wijst de windrichting aan en oefent aantrekken en vieren.','Ga onderweg minstens vijf keer overstag.','Vaar een stuk met zo min mogelijk roer.','Pas bij elke koerswijziging zeil en gewicht aan.'];
function vastTekst(id,plan){
  const inp=plan.inp, w=Math.max(inp.wind,inp.vlaag||0), laag=Math.min(...inp.niveaus), hoog=Math.max(...inp.niveaus), m=+(inp.datum||'').slice(5,7), plek=inp.water||'het oefenwater';
  const zw=inp.boten.some(b=>b!=='K'), uit=[];
  if(id==='tuig') return ['Boten optuigen en samen controleren.','Reddingsvest aan en vast. Koppen tellen.'];
  if(id==='brief'){
    uit.push('Doel: '+doelNaam(inp.doel).toLowerCase()+'.');
    if(plan.wal&&inp.duur<=45) return uit.concat('Niet lang praten: meteen aan de slag in teams.','Spreek af hoe je snoep verdient: meedoen, uitleggen en elkaar helpen. Vraag eerst naar allergieën en dieetwensen.');
    [...new Set([laag,hoog])].forEach(n=>uit.push((laag!==hoog?NIV[n]+': ':'Let op: ')+(laag!==hoog?FOCUS[n].toLowerCase():FOCUS[n].charAt(0).toLowerCase()+FOCUS[n].slice(1))));
    if(plan.wal) return uit.concat(inp.onweer?['Onweer: iedereen blijft binnen, weg van water, masten en open veld.']:[],'Vertel wat jullie gaan doen en waarom het aan de wal is.');
    uit.push('Blijf buiten de vaarweg. Schepen langer dan 20 meter gaan voor. Hun dode hoek is vaak ruim 350 meter.');
    if(w>=4) uit.push('Veel wind: oefen dicht onder hoger wal. Afdrijven gaat naar open water, dus de volgboot ligt aan die kant.');
    else if(inp.wind<=2) uit.push('Weinig wind: ga naar lager wal en houd afstand van oever en riet. Test eerst of je tegen de stroom in terugkomt.');
    uit.push('Spreek het terugroepsignaal af: één lang fluitsignaal.');
    if(w>=3&&zw) uit.push('Helm aangeraden vanaf 3 Bft.');
    if(w>=5&&inp.boten.includes('K')) uit.push('Kielboot: gereefd varen, instructeur direct bij het roer.');
    if(m>=1&&m<=7) uit.push('Broedrustgebieden in de Biesbosch zijn dicht tot en met eind juli. Kijk op de kaart voor je een zijwater in gaat.');
    return uit;
  }
  if(id==='warm') return ['Uitvaren naar '+plek+' als warming-up.',laag!==hoog?`${NIV[laag]}: ${WARM[laag].toLowerCase()} ${NIV[hoog]}: ${WARM[hoog].toLowerCase()}`:WARM[laag]];
  if(id==='warmwal') return inp.onweer?['Blijf binnen. Iedereen wijst op een tekening de windrichting, hoger wal en lager wal aan.']:['Ga samen naar buiten. Iedereen zoekt de windrichting en wijst hoger wal en lager wal aan.'];
  if(id==='pauze') return [plan.wal?'Even pauze met drinken.':'Boten bij elkaar op het water. Drinken, koppen tellen en wind en lucht opnieuw bekijken.'];
  if(id==='terug') return ['Samen terugvaren en netjes aanleggen.','Koppen tellen, aftuigen en opruimen.'];
  return ['Wat ging er beter dan aan het begin?','Welke ene tip neem je mee naar de volgende les?','Doel gehaald? Noteer per cursist kort: '+doelNaam(inp.doel).toLowerCase()+'.'];
}
const VASTNAAM={tuig:'Optuigen',brief:'Briefing',warm:'Warming-up: uitvaren',warmwal:'Warming-up',pauze:'Pauze',terug:'Terugvaren en aftuigen',debrief:'Debriefing'};
function klok(start,min){const [h,m]=(start||'09:30').split(':').map(Number),t=(h*60+m+min)%1440;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}

// Schetsen: alles wordt teruggebracht tot veelhoeken, lijnen, cirkels en tekst, zodat scherm en pdf hetzelfde tonen.
function glad(p,dicht){
  const n=p.length,uit=[],g=i=>dicht?p[(i+n)%n]:p[klem(i,0,n-1)];
  for(let i=0;i<(dicht?n:n-1);i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);
    for(let k=0;k<8;k++){const t=k/8,t2=t*t,t3=t2*t;uit.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3)))}}
  uit.push(dicht?uit[0]:p[n-1]);return uit;
}
function schetsVormen(naam){
  const S=SCHETSEN[naam];if(!S)return null;
  const uit=[],lijn=(p,k,b,s)=>uit.push({t:'l',p,k,b,s}),vlak=(p,k,r)=>uit.push({t:'v',p,k,r}),rond=(x,y,r,k,rk)=>uit.push({t:'c',x,y,r,k,rk}),tekst=(x,y,s,k='#0c2b2e')=>uit.push({t:'t',x,y,s,k});
  const draai=(pts,x,y,h)=>{const a=h*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return pts.map(([u,v])=>[x+u*c-v*s,y+u*s+v*c])};
  const punt=(x,y,h)=>vlak(draai([[0,-2.6],[2.2,2],[-2.2,2]],x,y,h),'#0b4a4f');
  for(const [t,...a] of S.p) if(t==='wal'){vlak([[0,0],[120,0],[120,a[0]],[0,a[0]]],'#b9a872');tekst(100,a[0]-4,'hoger wal')}
  for(const [t,...a] of S.p) if(t==='walo'){vlak([[0,a[0]],[120,a[0]],[120,84],[0,84]],'#b9a872');tekst(100,a[0]+8,'lager wal')}
  for(const [t,...a] of S.p) if(t==='pad'){
    const o=a[1]||{},p=o.recht?a[0]:glad(a[0],o.dicht);lijn(p,'#0b4a4f',.9,o.streep);
    const hk=(i)=>{const q=p[i-1],r=p[i];punt(r[0],r[1],Math.atan2(r[0]-q[0],q[1]-r[1])*180/Math.PI)};
    if(o.dicht){hk(Math.round(p.length*.13));hk(Math.round(p.length*.63))}else hk(p.length-1);
  }
  for(const [t,...a] of S.p){
    if(t==='lijn') lijn(a[0],'#c92c1a',.8,1);
    if(t==='boei') rond(a[0],a[1],2.6,'#e2402b','#0c2b2e');
    if(t==='pop'){rond(a[0],a[1],2,'#ffd23f','#0c2b2e')}
    if(t==='volg'){vlak([[a[0]-5,a[1]-2.6],[a[0]+2,a[1]-2.6],[a[0]+6,a[1]],[a[0]+2,a[1]+2.6],[a[0]-5,a[1]+2.6]],'#ffd23f','#0c2b2e');tekst(a[0],a[1]+8,'volgboot')}
    if(t==='romp'){const [x,y]=a;vlak(draai([[0,-11],[5,-3],[4.4,10],[-4.4,10],[-5,-3]],x,y,0),'#fff','#0c2b2e');lijn([[x-5,y-2],[x-34,y-2]],'#0c2b2e',1);vlak([[x-6,y-1.4],[x-32,y-1.4],[x-6,y+9]],'#f2d9d4','#c92c1a');lijn([[x+5,y+1],[x+13,y+1]],'#0c2b2e',1.6)}
    if(t==='boot'){
      const [x,y,h,z]=a;vlak(draai([[0,-7],[2.7,-2],[2.3,5.5],[-2.3,5.5],[-2.7,-2]],x,y,h),'#fff','#0c2b2e');
      let r=((h+180)%360+360)%360-180, ease=klem((Math.abs(r)-32)*.57,8,82), dir=h+180-(r>=0?1:-1)*ease;
      if(z==='los') dir=Math.abs(r)<15?h+176:180; if(z==='bak') dir=h+180-50; if(z==='bij') dir=h+180-(r>=0?1:-1)*48;
      const m=draai([[0,-2.5]],x,y,h)[0],q=dir*Math.PI/180;lijn([m,[m[0]+Math.sin(q)*8.4,m[1]-Math.cos(q)*8.4]],'#c92c1a',1.5);
      if(z==='bij'){const b=draai([[0,-7]],x,y,h)[0],e=draai([[2.6,-3]],x,y,h)[0];lijn([b,[e[0]+1,e[1]-1]],'#c92c1a',1.3)}
    }
  }
  for(const [t,...a] of S.p) if(t==='tekst') tekst(a[0],a[1],a[2]);
  lijn([[8,3],[8,12]],'#1c4fc4',1.4);vlak([[8,16],[4.8,10.5],[11.2,10.5]],'#1c4fc4');tekst(18,8,'wind','#1c4fc4');
  return uit;
}
