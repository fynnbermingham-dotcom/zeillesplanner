{
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const vandaag=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const kopie=x=>JSON.parse(JSON.stringify(x));
const ls={get(k,d){try{return JSON.parse(localStorage.getItem('ezb:plan-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('ezb:plan-'+k,JSON.stringify(v));return true}catch{return false}}};

// ---------- Opslag: direct op het toestel, daarna naar de database van deze pagina ----------
const data=ls.get('data',{bibliotheek:{},plannen:{},instellingen:{}}); let vuil=ls.get('vuil',{}), db=null, dbStaat='laden', bezig=false;
const bewaarLokaal=()=>ls.set('data',data)&&ls.set('vuil',vuil);
function zet(col,id,waarde){if(waarde===null)delete data[col][id];else data[col][id]=kopie(waarde);vuil[col+'/'+id]=Date.now()+Math.random();const ok=bewaarLokaal();if(!ok&&!db)toast('Bewaren lukt niet op dit toestel. Maak een pdf als reserve.');stuur()}
let binnen=new Set();
async function stuur(){
  if(!db||bezig||binnen.size<3)return;bezig=true;
  try{for(let k;(k=Object.keys(vuil)[0]);){const [c,id]=k.split('/'),st=vuil[k],v=data[c][id];if(v===undefined)await db.doc(k).delete();else await db.doc(k).set(kopie(v));if(vuil[k]===st)delete vuil[k];bewaarLokaal()}dbStaat='ok'}
  catch(e){dbStaat='fout';setTimeout(stuur,20000)}
  bezig=false;opslagTekst();
}
async function koppel(){
  try{db=window.claude?.use?await window.claude.use('db'):null}catch{db=null}
  if(!db){dbStaat='lokaal';opslagTekst();return}
  setTimeout(()=>{if(dbStaat==='laden'){dbStaat='fout';opslagTekst()}},10000);
  for(const c of ['bibliotheek','plannen','instellingen'])
    db.collection(c).onSnapshot(sn=>{
      if(sn.metadata.fromCache)return;
      const nw={};sn.docs.forEach(d=>nw[d.id]=kopie(d.data()));
      for(const k in vuil){const [vc,id]=k.split('/');if(vc===c){if(data[c][id]===undefined)delete nw[id];else nw[id]=data[c][id]}}
      const anders=JSON.stringify(nw)!==JSON.stringify(data[c]);data[c]=nw;binnen.add(c);if(binnen.size===3&&!Object.keys(vuil).length)dbStaat='ok';
      bewaarLokaal();stuur();opslagTekst();if(anders)alles();
    },()=>{dbStaat='fout';db=null;opslagTekst()});
}
function opslagTekst(){$('opslag').textContent={laden:'Bewaarde gegevens worden opgehaald.',ok:'Alles is bewaard in je account en staat ook op je andere apparaten.',lokaal:'Alles is alleen op dit toestel bewaard.',fout:'Geen verbinding met de opslag. Wijzigingen staan op dit toestel en worden later verstuurd.'}[dbStaat]}

const inst=()=>{const s=kopie(STANDAARD),e=data.instellingen.main;if(e){['niveau','boot','cap'].forEach(k=>{if(e[k])s[k]=Object.assign(s[k],e[k])})}return s};
const BASIS=[...OEFENINGEN,...WALLESSEN], basis=id=>BASIS.find(o=>o.id===id);
const lib=()=>{const m=new Map(BASIS.map(o=>[o.id,o]));for(const [id,o] of Object.entries(data.bibliotheek))m.set(id,{...o,id});return [...m.values()].filter(o=>!o.weg)};
const vind=id=>lib().find(o=>o.id===id);

// ---------- Invoer ----------
const begin={wind:3,vlaag:0,niveaus:[1],boten:['P'],doel:'overstag',n:8,volg:1,kiel:1,crew:2,plek:'volgboot',duur:180,start:'09:30',opl:'Jeugdzeilen 2-mans',water:'boei A6',datum:vandaag(),onweer:false,sterk:false,wal:false,spel:false,spelRegel:1};
const middag=t=>(t||'')>='12:00'; // spellen op het water staan standaard alleen 's middags aan
const oud=ls.get('concept',null); let inp={...begin,...(oud?.inp||{}),datum:vandaag(),onweer:false,...(oud?.inp?.spelRegel?{}:{spel:middag(oud?.inp?.start),spelRegel:1})}, plan=oud?.plan||null, terugStapel=[];
if(inp.opl==='Jeugdzeilen')inp.opl=+inp.crew===1?'Jeugdzeilen 1-mans':'Jeugdzeilen 2-mans';
const bewaarConcept=()=>ls.set('concept',{inp,plan});
const chips=(el,naam,lijst,aan)=>{el.innerHTML=lijst.map(([v,t])=>`<label class="chip"><input type="checkbox" id="${naam}-${v}" value="${v}" ${aan.includes(v)?'checked':''}><span>${esc(t)}</span></label>`).join('')};
function vulDoelen(){
  const e=[...eisenVoor(inp)],opt=(k,v)=>`<option value="${k}">${esc(v)}</option>`;
  if(EISEN[inp.doel]&&!e.includes(inp.doel))inp.doel='overstag';
  $('doel').innerHTML=(e.length?`<optgroup label="CWO-eisen">${e.map(k=>opt(k,EISEN[k])).join('')}</optgroup>`:'')+`<optgroup label="Algemeen">${Object.entries(DOELEN).map(([k,v])=>opt(k,v)).join('')}</optgroup>`;
  $('doel').value=inp.doel;
}
$('duur').innerHTML=[[30,'30 min (theorie)'],[60,'1 uur'],[90,'1,5 uur'],[120,'2 uur'],[150,'2,5 uur'],[180,'3 uur (ochtend)'],[210,'3,5 uur'],[240,'4 uur (middag)']].map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
$('vlaag').innerHTML='<option value="0">Niet apart</option>'+[2,3,4,5,6,7,8,9].map(v=>`<option>${v}</option>`).join('');
$('fniv').innerHTML='<option value="">Alle</option>'+NIV.map((n,i)=>`<option value="${i}">${n}</option>`).join('');
const VELD=['doel','n','volg','kiel','crew','plek','duur','start','opl','water','datum','vlaag'], GETAL=['n','volg','kiel','crew','duur','vlaag'];
function vulInvoer(){
  if(inp.opl==='Jeugdzeilen')inp.opl=+inp.crew===1?'Jeugdzeilen 1-mans':'Jeugdzeilen 2-mans';
  vulDoelen();
  chips($('niveaus'),'niv',NIV.map((n,i)=>[i,n]),inp.niveaus);chips($('boten'),'boot',Object.entries(BOOT),inp.boten);
  VELD.forEach(k=>$(k).value=inp[k]);['onweer','sterk','wal','spel'].forEach(k=>$(k).checked=inp[k]);toonWind();
}
function toonWind(){
  // Eén windknop: hij geldt voor het plan dat openstaat.
  const set=inst(),basisinp=plan?{...plan.inp,wind:inp.wind}:inp,s0=w=>windStand({...basisinp,wind:w,vlaag:0,onweer:false},set);
  $('wind').innerHTML=Array.from({length:9},(_,w)=>{const st=s0(w).stand;return `<button type="button" id="w${w}" class="${st}" aria-pressed="${w===inp.wind}" aria-label="${w} Beaufort: ${{ok:'binnen de grens',let:'waarschuwing',stop:'stop'}[st]}">${w}${w===8?'+':''}</button>`}).join('');
  const s=windStand(basisinp,set);
  $('samen').textContent='Les instellen: '+[inp.niveaus.map(n=>NIV[n]).join(' + '),inp.boten.map(b=>BOOT[b]).join(', '),inp.n+' cursisten'].join(', ');
  $('windtekst').textContent=basisinp.onweer?'Onweer: niet varen.':s.stand==='stop'?`Stop: ${s.w} Bft is te veel voor deze groep.`:s.stand==='let'?`Let op: ${s.w} Bft zit op of boven een grens van deze groep.`:`${s.w} Bft past binnen je grenzen voor deze groep.`;
  $('kiel-l').hidden=!inp.boten.includes('K');$('crew-l').hidden=!inp.boten.includes('P');
}
$('wind').onclick=e=>{const b=e.target.closest('button');if(!b)return;const w=+b.id.slice(1);inp.wind=w;if(inp.vlaag&&inp.vlaag<w){inp.vlaag=0;$('vlaag').value=0}
  if(plan&&plan.inp.wind!==w){onthoud();plan.inp.wind=w;if(plan.inp.vlaag&&plan.inp.vlaag<w)plan.inp.vlaag=0;toonPlan()}
  toonWind();$('w'+w).focus({preventScroll:true});bewaarConcept()};
$('invoer').addEventListener('input',e=>{
  const t=e.target,id=t.id;
  if(id.startsWith('niv-')||id.startsWith('boot-')){
    const niv=id.startsWith('niv-'),k=niv?'niveaus':'boten',v=[...$(niv?'niveaus':'boten').querySelectorAll('input:checked')].map(x=>niv?+x.value:x.value);
    if(!v.length){t.checked=true;toast(niv?'Kies minstens één niveau.':'Kies minstens één boot.');return}
    inp[k]=v;
    if(!niv){if(v.join()==='K')inp.plek='kiel';else if(!v.includes('K')&&inp.plek==='kiel')inp.plek='volgboot';if(!v.includes('P')&&inp.plek==='pico')inp.plek='volgboot';$('plek').value=inp.plek}
  }else if(['onweer','sterk','wal','spel'].includes(id))inp[id]=t.checked;
  else if(VELD.includes(id)){
    const was=middag(inp.start);
    if(GETAL.includes(id)){if(t.value===''||isNaN(t.value))return;inp[id]=klem(Math.round(+t.value),+(t.min||0),+(t.max||999))}else inp[id]=t.value;
    if(id==='opl'){inp.boten=t.value==='Kielboot'?['K']:inp.boten.filter(b=>b!=='K');if(!inp.boten.length)inp.boten=['P'];inp.plek=t.value==='Kielboot'?'kiel':inp.plek==='kiel'?'volgboot':inp.plek;if(/mans/.test(t.value))inp.crew=t.value.includes('1')?1:2;vulInvoer()}
    if(id==='duur'&&inp.duur===240&&inp.start==='09:30'){inp.start='14:30';$('start').value=inp.start}
    if(id==='duur'&&inp.duur===180&&inp.start==='14:30'){inp.start='09:30';$('start').value=inp.start}
    if(id==='duur'&&inp.duur===30){inp.start='19:30';$('start').value=inp.start}
    if(middag(inp.start)!==was){inp.spel=!was;$('spel').checked=inp.spel}
  }
  vulDoelen();toonWind();bewaarConcept();
});
$('invoer').addEventListener('change',e=>{if(GETAL.includes(e.target.id))e.target.value=inp[e.target.id]});
koppelGroep();
$('invoer').onsubmit=e=>{e.preventDefault();cur=0;nieuwPlan(inp);$('instel').open=false;$('plan').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
// ---------- Groep uit Voortgang: aantal, niveau, boten en wat nog open staat ----------
function toonOpen(){
  const g=Gedeeld.groep($('groep').value),l=g?Gedeeld.openEisen(g.leerlingen).slice(0,5):[];
  $('groepopen').innerHTML=!l.length?'':`<p style="margin:10px 0 6px">Dit staat bij deze groep nog het meest open. Tik om er een les van te maken.</p><div class="rij">${l.map(x=>`<button type="button" data-eis="${x.eis}">${esc(EISEN[x.eis])} (${x.n} van ${g.leerlingen.length})</button>`).join('')}</div>`;
}
function toonGroepen(){
  const gs=Gedeeld.groepen(),was=$('groep').value||inp.groep||'';$('groepvak').hidden=!gs.length;
  $('groep').innerHTML='<option value="">Zelf invullen</option>'+gs.map(g=>`<option value="${esc(g.id)}">${esc(g.naam)} (${g.leerlingen.length})</option>`).join('');
  $('groep').value=gs.some(g=>g.id===was)?was:'';toonOpen();
}
function koppelGroep(){
  toonGroepen();
  $('groep').onchange=()=>{const g=Gedeeld.groep($('groep').value);inp.groep=g?g.id:'';
    if(g){Object.assign(inp,Gedeeld.lesInvoer(g.leerlingen,inst().cap.kiel));inp.plek=inp.boten.join()==='K'?'kiel':inp.plek==='kiel'||(inp.plek==='pico'&&!inp.boten.includes('P'))?'volgboot':inp.plek;vulInvoer()}
    toonOpen();bewaarConcept()};
  $('groepopen').onclick=e=>{const b=e.target.closest('[data-eis]');if(!b)return;const k=b.dataset.eis;inp.doel=k;
    if(k.startsWith('t_')){inp.duur=30;inp.start='19:30';inp.spel=false}else if(inp.duur<60){inp.duur=180;inp.start='09:30';inp.spel=false}
    vulInvoer();if(inp.doel!==k){toast('Dit onderdeel hoort niet bij elk niveau in deze groep. Kies één niveau.');return}
    cur=0;nieuwPlan(inp);toonWind();$('instel').open=false;$('plan').scrollIntoView()};
  addEventListener('storage',e=>{if(e.key===Gedeeld.SLEUTEL)toonGroepen()});
}
function onthoud(){if(plan){terugStapel.push(kopie(plan));if(terugStapel.length>20)terugStapel.shift()}}
function nieuwPlan(i,extra){onthoud();plan=maakPlan({...i,...extra},inst(),lib());plan.naam='';toonPlan()}

// ---------- Plan ----------
function windMeld(p){
  const i=p.inp,set=inst(),s=windStand(i,set),uit=[];
  if(i.onweer)uit.push({s:'stop',kop:'Onweer: niet varen',t:'Onweer: niet varen. Blijf aan de wal tot het onweer weg is.'});
  else for(const b of i.boten){const x=s.per[b];if(x.stand==='ok')continue;
    const grens=x.door==='niveau'?NIV[Math.min(...i.niveaus)]:BOOT[b];
    uit.push(x.stand==='stop'?{s:'stop',kop:`Te veel wind voor ${grens}`,t:`Stop: ${s.w} Bft is te veel voor ${grens}${x.door==='niveau'?' in de '+BOOT[b]:''}. Je stopgrens is ${x.stop} Bft.`}:{s:'let',kop:`Let op: veel wind voor ${grens}`,t:`Waarschuwing: ${s.w} Bft. Voor ${grens} waarschuw je vanaf ${x.let} Bft en stop je bij ${x.stop} Bft.`})}
  return uit;
}
let cur=0;
const kaartjes=()=>[...($('rol')?.children||[])];
function pasHoogte(){const rol=$('rol'),c=kaartjes()[cur];if(rol&&c&&c.offsetHeight)rol.style.height=c.offsetHeight+14+'px'}
function merk(){const n=kaartjes().length;if(!n)return;pasHoogte();$('teller').textContent=`${cur+1} van ${n}`;$('vorige').disabled=cur===0;$('volgende').disabled=cur===n-1;document.querySelectorAll('.tijd button').forEach((b,k)=>k===cur?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))}
function rolNaar(k,zacht){const rol=$('rol'),c=kaartjes();if(!rol||!c.length)return;cur=klem(k,0,c.length-1);
  rol.scrollTo({left:c[cur].offsetLeft-(rol.clientWidth-c[cur].offsetWidth)/2,behavior:zacht&&!matchMedia('(prefers-reduced-motion:reduce)').matches?'smooth':'instant'});merk()}
function leesRol(){const rol=$('rol');if(!rol||!rol.clientWidth)return;const m=rol.scrollLeft+rol.clientWidth/2,c=kaartjes();
  const was=cur;let best=0;c.forEach((x,k)=>{if(Math.abs(x.offsetLeft+x.offsetWidth/2-m)<Math.abs(c[best].offsetLeft+c[best].offsetWidth/2-m))best=k});cur=best;merk();if(cur!==was&&rol.getBoundingClientRect().top<0)rol.scrollIntoView({block:'start'})}
function meters(o,x,i){
  if(o.soort==='wal')return '';
  const max=i.boten.length===1&&i.boten[0]==='K'&&i.plek==='kiel'&&o.maxK?o.maxK:o.max;
  return `<div class="meter"><span>Wind</span><span role="img" aria-label="Kan van ${+o.min} tot ${+max} Bft, nu ${i.wind}">${[1,2,3,4,5,6,7,8].map(q=>`<i class="${q===i.wind?'nu':q>=o.min&&q<=max?'v':''}"></i>`).join('')}</span></div>`;
}
function waaromDoelNiet(i){
  const o=lib().find(x=>x.soort==='oefening'&&(x.eisen||[]).includes(i.doel));
  const r=o&&waaromNiet(o,i,inst());
  return r?`${o.naam}: ${r}.`:'Dat doel past niet bij dit niveau, deze boten of deze wind.';
}
const planTitel=p=>p.naam||(p.inp.doel.startsWith('t_')?'Avondtheorie: '+doelNaam(p.inp.doel).replace('Theorie: ',''):(p.wal?'Walles ':'Lesplan ')+doelNaam(p.inp.doel).toLowerCase().replace('bpr','BPR'));
function toonPlan(){
  const el=$('plan'),foc=document.activeElement?.id;if(!plan){el.innerHTML='';return}
  const i=plan.inp,set=inst(),s=windStand(i,set),meld=windMeld(plan),tot=plan.items.reduce((a,x)=>a+x.min,0),varend=!plan.wal;
  const fouten=plan.items.map(x=>x.k==='vast'?null:waaromNietIn(plan,vind(x.id),set)), nFout=fouten.filter(Boolean).length;
  const zorg=varend?toezicht(i,set,s.varen.length?s.varen:i.boten).uit:[];
  let h=`<div class="kopd"><div><h2>${esc(planTitel(plan))}</h2><p class="soort">${esc([i.opl,i.niveaus.map(n=>NIV[n]).join(' + '),i.n+' cursisten',i.boten.map(b=>BOOT[b]).join(', '),i.wind+' Bft'].join(', '))}</p></div></div>`;
  const alarm=meld.length&&(varend||s.stand==='stop'||i.onweer);
  if(alarm){
    const stop=meld.some(m=>m.s==='stop');
    h+=`<div class="alarm ${stop?'stop':'let'}" role="alert"><h3>${esc((meld.find(m=>m.s==='stop')||meld[0]).kop)}</h3>${meld.map(m=>`<p>${esc(m.t)}</p>`).join('')}`;
    if(stop&&!i.onweer){
      const op=[];const w=s.w;
      if(!(i.boten.length===1&&i.boten[0]==='K')&&w<set.boot.K[1])op.push(['a-kiel','Aan boord van de kielboot']);
      if(!i.sterk&&i.boten.some(b=>b!=='K'&&w<set.boot[b][1]))op.push(['a-sterk','Sterke, zwaardere zeiler in elke boot']);
      if(!plan.wal)op.push(['a-wal','Maak een walles']);
      h+=`<p>${plan.wal?'Dit is daarom een walles.':'Laat deze groep niet zelfstandig varen.'} ${op.length>(plan.wal?0:1)?'Wil je toch het water op, kies dan een andere opzet. Meevaren in de motorboot kan ook als jij dat veilig vindt.':''}</p><div class="rij">${op.map(([id,t])=>`<button id="${id}">${t}</button>`).join('')}</div>`;
    }
    h+='</div>';
  }
  if(plan.wal&&plan.reden==='weinig')h+=`<p class="meld">Er passen te weinig oefeningen bij dit niveau, deze boten en ${i.wind} Bft. Daarom is dit een walles.</p>`;
  if(plan.wal&&plan.reden==='kort')h+='<p class="meld">Deze les is te kort om te varen. Daarom is dit een theorie- of walles.</p>';
  if(varend&&!plan.items.some(x=>x.k==='oefening'&&(vind(x.id)&&raakt(vind(x.id),i.doel))))h+=`<p class="meld">Geen gekozen oefening past bij het doel "${esc(doelNaam(i.doel))}". ${esc(waaromDoelNiet(i))} Kies een ander doel, een andere wind of wissel een oefening.</p>`;
  if(varend&&i.spel!==false&&!plan.items.some(x=>x.k==='spel'||x.spel))h+=`<p class="meld">Geen spel op het water past bij deze wind, dit niveau en deze boten. Die tijd gaat naar de oefeningen.</p>`;
  if(plan.wal&&plan.items.some(x=>x.k==='wal'&&x.min>45))h+='<p class="meld">Er zijn weinig passende walonderdelen voor deze lesduur. Maak de les korter of voeg er zelf toe onder Oefeningen.</p>';
  if(zorg.length)h+=`<div class="alarm let"><h3>Toezicht</h3>${zorg.map(z=>`<p>${esc(z)}</p>`).join('')}</div>`;
  if(nFout&&varend)h+=`<div class="meld"><p class="lt">${nFout===1?'1 onderdeel past':nFout+' onderdelen passen'} niet meer bij deze les.</p>${s.stand==='stop'?'':'<button id="vervang" style="margin-top:8px">Vervang door passende oefeningen</button>'}</div>`;
  if(plan.wal&&['stop','weinig'].includes(plan.reden)&&s.stand!=='stop'&&i.wind>0)h+='<button id="water-weer">Probeer een plan op het water</button>';
  if(tot!==i.duur)h+=`<div class="meld"><p>Het plan duurt ${Math.abs(tot-i.duur)} minuten ${tot>i.duur?'langer':'korter'} dan de les.</p><button id="passend" style="margin-top:8px">Maak passend</button></div>`;
  let t=0;
  const n=plan.items.length+1;cur=klem(cur,0,n-1);
  const kaarten=plan.items.map((x,k)=>{
    const van=klok(i.start,t);t+=x.min;const o=x.k==='vast'?null:vind(x.id);
    const titel=x.k==='vast'?VASTNAAM[x.id]:o?o.naam:x.naam||'Oefening';
    let b=`<article class="krt k${k%8}" aria-label="Kaart ${k+1}: ${esc(titel)}"><div class="cijfers"><span>${van}</span><span>${x.min} min</span></div>${fouten[k]?'<div class="stem">Kan niet</div>':''}<div><h3>${esc(titel)}</h3>${x.k==='vast'?'':`<p class="soort">${x.k==='spel'||x.spel?'Spel':x.k==='wal'?'Aan de wal':'Oefening'}</p>`}</div>`;
    if(fouten[k])b+=`<p class="past">Past niet: ${esc(fouten[k])}.</p>`;
    if(x.k==='vast')b+=`<ul>${vastTekst(x.id,plan).map(q=>`<li>${esc(q)}</li>`).join('')}</ul>`;
    else if(!o)b+='<p class="past">Deze oefening staat niet meer in de bibliotheek. Kies een andere.</p>';
    else b+=oefHtml(o,i.niveaus)+meters(o,x,i);
    return b+`<div class="rij"><span class="stap"><button id="m${k}" data-min="${k}" aria-label="5 minuten korter" ${x.min<=5?'disabled':''}>−</button><output>${x.min} min</output><button id="p${k}" data-plus="${k}" aria-label="5 minuten langer">+</button></span>${x.k==='vast'?'':`<button data-wissel="${k}" id="s${k}">Wissel kaart</button>`}</div></article>`;
  });
  t=plan.items.reduce((a,x)=>a+x.min,0);
  kaarten.push(`<article class="krt k7" aria-label="Laatste kaart: einde"><div class="cijfers"><span>${klok(i.start,t)}</span></div><h3>Einde van de les</h3><p>Bewaar of print je plan.</p><button class="vol" id="bewaar" style="background:var(--geel)">${plan.id?'Wijzigingen bewaren':'Plan bewaren'}</button><button id="print">Printen (pdf, 1 pagina)</button><button id="nog">Ander voorstel</button><button id="undo" ${terugStapel.length?'':'disabled'}>Ongedaan maken</button></article>`);
  h+=`<div class="tijd">${plan.items.map((x,k)=>`<button class="k${k%8}" data-ga="${k}" style="flex:${x.min} 1 0" aria-label="Ga naar kaart ${k+1}"></button>`).join('')}</div><div class="rolbar"><button data-stap="-1" id="vorige">Vorige</button><output id="teller" aria-live="polite"></output><button data-stap="1" id="volgende">Volgende</button></div><div class="rol" id="rol" tabindex="0" aria-label="Kaarten van de les, veeg opzij">${kaarten.join('')}</div>`;
  el.innerHTML=h;rolNaar(cur,false);let wacht;$('rol').onscroll=()=>{clearTimeout(wacht);wacht=setTimeout(leesRol,80)};if(foc&&$(foc)&&el.contains($(foc)))$(foc).focus({preventScroll:true});bewaarConcept();
}
function svg(naam){
  const v=schetsVormen(naam);if(!v)return '';const pt=p=>p.map(q=>q.map(n=>n.toFixed(1)).join()).join(' ');
  return `<svg viewBox="0 0 120 84" role="img" aria-label="Baanschets: ${esc(SCHETSEN[naam].naam)}, wind van boven">${v.map(s=>s.t==='l'?`<polyline points="${pt(s.p)}" fill="none" stroke="${s.k}" stroke-width="${s.b}" stroke-linejoin="round" ${s.s?'stroke-dasharray="2.4 1.8"':''}/>`:s.t==='v'?`<polygon points="${pt(s.p)}" fill="${s.k}" ${s.r?`stroke="${s.r}" stroke-width=".5"`:''}/>`:s.t==='c'?`<circle cx="${s.x}" cy="${s.y}" r="${s.r}" fill="${s.k}" stroke="${s.rk}" stroke-width=".5"/>`:`<text x="${s.x}" y="${s.y+1.6}" font-size="5.4" font-family="Barlow,sans-serif" font-weight="600" text-anchor="middle" fill="${s.k}">${esc(s.s)}</text>`).join('')}</svg>`;
}
function oefHtml(o,niv){
  const g=niv&&niv.length>1,lo=g?` voor ${NIV[Math.min(...niv)]}`:'',ho=g?` voor ${NIV[Math.max(...niv)]}`:'',sch=o.soort!=='wal'?svg(o.schets):'';
  return `<div class="${sch?'oefg':''}">${sch?`<div>${sch}</div>`:''}<div class="twee" style="grid-template-columns:none"><p><b>Doel.</b> ${esc(o.doel)}</p><p><b>Opzet.</b> ${esc(o.opzet)}</p>${o.letop?`<p class="lt">Let op: ${esc(o.letop)}</p>`:''}</div></div><div><b>Veelgemaakte fouten</b><ul>${(o.fouten||[]).map(f=>`<li>${esc(f)}</li>`).join('')}</ul></div><div class="twee"><p><b>Makkelijker${lo}.</b> ${esc(o.makkelijker)}</p><p><b>Moeilijker${ho}.</b> ${esc(o.moeilijker)}</p></div>`;
}
function vervangFout(){
  const set=inst(),i=plan.inp;let open=0;
  plan.items.forEach(x=>{if(x.k==='vast'||!waaromNietIn(plan,vind(x.id),set))return;const c=kandidaten(x)[0];if(c)zetOef(x,c);else if(x.k==='spel'||x.spel)x.uit=true;else open++});
  if(plan.items.some(x=>x.uit)){plan.items=plan.items.filter(x=>!x.uit);maakPassend(plan)}
  if(open){const v=maakPlan(i,set,lib());if(v.wal){plan={...v,naam:plan.naam,id:plan.id};toast('Te weinig passende oefeningen. Dit is nu een walles.')}else plan.items=v.items}
}
const zetOef=(x,o)=>{const spel=x.k==='spel'||x.spel;x.id=o.id;x.naam=o.naam;x.k=o.soort;if(spel&&o.soort==='wal')x.spel=true;else delete x.spel};
function kandidaten(x){
  const i=plan.inp,set=inst(),in_=new Set(plan.items.map(q=>q.id)),spel=x.k==='spel'||x.spel;
  return lib().filter(o=>!in_.has(o.id)&&(plan.wal?o.soort==='wal':o.soort===(spel?'spel':'oefening'))&&!waaromNiet(o,i,set))
    .sort((a,b)=>raakt(b,i.doel)-raakt(a,i.doel)||a.naam.localeCompare(b.naam,'nl'));
}
$('plan').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.ga!==undefined)return rolNaar(+d.ga,true);
  if(d.stap)return rolNaar(cur+ +d.stap,true);
  if(d.min||d.plus){onthoud();const x=plan.items[+(d.min??d.plus)];x.min=klem(x.min+(d.min?-5:5),5,240);return toonPlan()}
  if(d.wissel)return wissel(+d.wissel);
  const i=plan.inp;
  switch(b.id){
        case 'vervang':onthoud();vervangFout();return toonPlan();
    case 'passend':onthoud();maakPassend(plan);return toonPlan();
    case 'a-kiel':{const n=Math.ceil(i.n/inst().cap.kiel);return herbouw({boten:['K'],plek:'kiel',opl:'Kielboot',kiel:n,wal:false})}
    case 'a-sterk':return herbouw({sterk:true,wal:false,boten:i.boten.filter(q=>q!=='K'&&windStand(i,inst()).w<inst().boot[q][1])});
    case 'a-wal':return herbouw({wal:true});
    case 'water-weer':return herbouw({wal:false});
    case 'nog':return herbouw({});
    case 'undo':if(terugStapel.length){plan=terugStapel.pop();inp.wind=plan.inp.wind;toonPlan();toonWind()}return;
    case 'bewaar':return bewaarDlg();
    case 'print':return print();
  }
};
function herbouw(extra){const {naam,id}=plan;onthoud();plan=maakPlan({...plan.inp,...extra},inst(),lib());plan.naam=naam;if(id)plan.id=id;cur=0;toonPlan();toonWind();$('plan').scrollIntoView()}
async function print(){
  if(!window.jspdf)return toast('De pdf-functie is nog niet geladen. Controleer je internet en probeer opnieuw.');
  const p=plan;const m=p.wal&&windStand(p.inp,inst()).stand!=='stop'?[]:windMeld(p);if(!p.wal)toezicht(p.inp,inst(),windStand(p.inp,inst()).varen).uit.forEach(t=>m.push({s:'let',t}));
  const {doc}=maakPdf({...p,naam:planTitel(p)},vind,inst(),m);
  const naam=`${(p.naam||'lesplan-'+p.inp.doel).replace(/[^\w\- ]+/g,'').trim().replace(/ +/g,'-')||'lesplan'}-${p.inp.datum||vandaag()}.pdf`,blob=doc.output('blob');
  if(dl)try{await dl.save({filename:naam,data:blob});toast('Pdf klaar. Open hem en kies printen.')}catch(e){if(e.code!=='declined')toast(e.code==='host_unavailable'?'Open deze pagina in je browser om de pdf te bewaren.':'De pdf kon niet worden bewaard. Probeer het opnieuw.')}
  else if(!window.claude?.use){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=naam;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}
  else toast('Pdf bewaren kan hier niet. Open de pagina in je browser.');
}
let dl=null;(async()=>{try{dl=await window.claude?.use?.('downloads')||null}catch{}})();

// ---------- Vensters ----------
const D=$('dlg'),kopD=t=>`<div class="kopd"><h2 id="dlgkop">${esc(t)}</h2><button id="dicht" type="button">Sluit</button></div>`;
const open_=h=>{D.innerHTML=h;if(!D.open)D.showModal();D.scrollTop=0;$('dicht').onclick=()=>D.close()};
function wissel(k){
  const x=plan.items[k],c=kandidaten(x),doel=plan.inp.doel;
  open_(kopD('Kies een andere')+`<p class="soort">${c.length?'Alleen onderdelen die passen bij niveau, boten en wind.':'Er is geen andere die past bij niveau, boten en wind. Voeg er een toe onder Oefeningen.'}</p><div class="lijst">${c.map(o=>`<button data-id="${esc(o.id)}"><b>${esc(o.naam)}</b><span>${esc(o.doel)}</span><span class="soort">${raakt(o,doel)?'Past bij het lesdoel':esc(o.doelen.map(q=>DOELEN[q]).filter(Boolean).join(', '))}</span></button>`).join('')}</div>`);
  D.querySelector('.lijst').onclick=e=>{const b=e.target.closest('button');if(!b)return;onthoud();zetOef(plan.items[k],vind(b.dataset.id));D.close();toonPlan()};
}
function bewaarDlg(){
  const stel=plan.naam||`${doelNaam(plan.inp.doel)} ${plan.inp.niveaus.map(n=>NIV[n]).join('+')}`;
  open_(kopD('Plan bewaren')+`<form id="bf"><label>Naam<input id="bnaam" maxlength="60" required value="${esc(stel)}"></label><div class="rij"><button class="vol">Bewaren</button>${plan.id?'<button type="button" id="kop">Bewaren als kopie</button>':''}</div></form>`);
  const doe=nieuw=>{const n=$('bnaam').value.trim();if(!n)return;plan.naam=n;if(nieuw||!plan.id)plan.id='p'+Date.now().toString(36);zet('plannen',plan.id,{...plan,bewaard:Date.now()});D.close();toonPlan();toonPlannen();toast('Plan bewaard.')};
  $('bf').onsubmit=e=>{e.preventDefault();doe(false)};if($('kop'))$('kop').onclick=()=>doe(true);
}
function toonPlannen(){
  const l=Object.entries(data.plannen).sort((a,b)=>(b[1].bewaard||0)-(a[1].bewaard||0));
  $('plannen').innerHTML=l.length?l.map(([id,p])=>`<div><b>${esc(p.naam)}</b><span class="soort">${esc([(p.inp.datum||'').split('-').reverse().join('-'),p.inp.niveaus.map(n=>NIV[n]).join(' + '),p.inp.wind+' Bft',p.inp.duur+' min',p.wal?'walles':''].filter(Boolean).join(', '))}</span><ul>${p.items.map(x=>`<li>${esc(x.k==='vast'?VASTNAAM[x.id]:vind(x.id)?.naam||x.naam||'Oefening')}, ${+x.min} min</li>`).join('')}</ul><div class="rij" style="margin-top:6px"><button data-open="${esc(id)}">Openen</button><button class="rood" data-weg="${esc(id)}">Verwijderen</button></div></div>`).join(''):'<p>Je hebt nog geen plannen bewaard. Maak een lesplan en kies onderaan "Plan bewaren".</p>';
}
$('plannen').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.open){onthoud();const id=b.dataset.open;plan={...kopie(data.plannen[id]),id};inp={...begin,...kopie(plan.inp),spel:plan.inp.spel??plan.items.some(x=>x.k==='spel'||x.spel),spelRegel:1};cur=0;vulInvoer();toonPlan();toonWind();location.hash='plan';setTimeout(()=>$('plan').scrollIntoView(),50)}
  else{const id=b.dataset.weg,p=data.plannen[id];if(!p)return;zet('plannen',id,null);if(plan?.id===id)delete plan.id;toonPlannen();toonPlan();toast('Plan verwijderd.',()=>{zet('plannen',id,p);toonPlannen()})}};

// ---------- Bibliotheek ----------
const SOORT={oefening:'Oefening',spel:'Spel',wal:'Walles'};
function toonLib(){
  const z=$('zoek').value.trim().toLowerCase(),s=$('fsoort').value,n=$('fniv').value;
  const l=lib().filter(o=>(!s||o.soort===s)&&(n===''||o.niveaus.includes(+n))&&(!z||(o.naam+' '+o.doel+' '+o.opzet+' '+[...o.doelen,...(o.eisen||[])].map(doelNaam).join(' ')).toLowerCase().includes(z)));
  $('lib').innerHTML=l.map(o=>`<button data-id="${esc(o.id)}"><b>${esc(o.naam)}</b>${o.soort!=='wal'?svg(o.schets):''}<span>${esc(o.doel)}</span><span>${esc(o.opzet)}</span><span class="soort">${SOORT[o.soort]}, ${esc(o.niveaus.map(q=>NIV[q]).join(', '))}${o.soort==='wal'?'':`, ${+o.min} tot ${+o.max} Bft${o.maxK&&o.maxK!==o.max?` (kielboot ${+o.maxK})`:''}`}</span></button>`).join('')||'<p>Niets gevonden. Pas je zoekwoord of filter aan.</p>';
  $('terugzet').hidden=!Object.entries(data.bibliotheek).some(([id,o])=>o.weg&&basis(id));
}
['zoek','fsoort','fniv'].forEach(k=>$(k).oninput=toonLib);
$('terugzet').onclick=()=>{Object.entries(data.bibliotheek).forEach(([id,o])=>{if(o.weg&&basis(id))zet('bibliotheek',id,null)});alles();toast('Standaardoefeningen staan terug.')};
$('nieuw').onclick=()=>bewerk({id:'e'+Date.now().toString(36),naam:'',soort:'oefening',niveaus:[1],boten:['P','B','O'],min:1,max:3,doelen:['overstag'],schets:'halfOver',doel:'',opzet:'',fouten:[],makkelijker:'',moeilijker:'',letop:'',nieuw:true});
$('lib').onclick=e=>{const b=e.target.closest('button');if(!b)return;const o=vind(b.dataset.id);
  open_(kopD(o.naam)+`<p class="soort">${SOORT[o.soort]}, ${esc(o.niveaus.map(q=>NIV[q]).join(', '))}${o.soort==='wal'?'':'. '+esc(o.boten.map(q=>BOOT[q]).join(', '))}</p><div style="display:grid;gap:14px;margin:12px 0">${oefHtml(o)}</div><button class="vol" id="wijzig">Wijzigen</button>`);$('wijzig').onclick=()=>bewerk(kopie(o))};
function bewerk(o){
  const nr=(id,v,leeg)=>`<select id="${id}">${leeg?'<option value="">Zelfde</option>':''}${[0,1,2,3,4,5,6,7,8].map(q=>`<option ${v===q?'selected':''}>${q}</option>`).join('')}</select>`,ta=(id,l,v)=>`<label>${l}<textarea id="${id}">${esc(v)}</textarea></label>`;
  open_(kopD(o.nieuw?'Nieuwe oefening':'Oefening wijzigen')+`<form id="of"><label>Naam<input id="e-naam" maxlength="60" required value="${esc(o.naam)}"></label>
  <label>Soort<select id="e-soort">${Object.entries(SOORT).map(([k,v])=>`<option value="${k}" ${o.soort===k?'selected':''}>${v}</option>`).join('')}</select></label>
  <label class="chip" id="e-spel-l"><input type="checkbox" id="e-spel" ${o.spel?'checked':''}><span>Ook als spel te gebruiken</span></label><label class="chip" id="e-bin-l"><input type="checkbox" id="e-bin" ${o.binnen?'checked':''}><span>Kan binnen (ook bij onweer)</span></label>
  <fieldset><legend>Geschikt voor</legend><div class="rij" id="e-niv"></div></fieldset>
  <div id="e-water" style="display:grid;gap:14px"><fieldset><legend>Boten</legend><div class="rij" id="e-boot"></div></fieldset>
  <div class="vel"><label>Vanaf Bft${nr('e-min',o.min)}</label><label>Tot en met Bft${nr('e-max',o.max)}</label><label>Kielboot tot en met${nr('e-maxk',o.maxK,1)}</label><label>Minstens zoveel boten<input id="e-mb" type="number" min="1" max="9" value="${+o.minBoten||1}"></label></div>
  <label>Baanschets<select id="e-sch"><option value="">Geen</option>${Object.entries(SCHETSEN).map(([k,v])=>`<option value="${k}" ${o.schets===k?'selected':''}>${esc(v.naam)}</option>`).join('')}</select></label><div class="sch" id="e-schv" style="max-width:320px"></div></div>
  <fieldset><legend>Past bij lesdoel</legend><div class="rij" id="e-doelen"></div></fieldset>
  ${ta('e-doel','Doel van de oefening',o.doel)}${ta('e-opzet','Opzet',o.opzet)}${ta('e-fout','Veelgemaakte fouten (één per regel)',(o.fouten||[]).join('\n'))}${ta('e-mak','Makkelijker',o.makkelijker)}${ta('e-moe','Moeilijker',o.moeilijker)}${ta('e-let','Let op',o.letop)}
  <p class="lt" id="e-err" role="alert"></p><div class="rij"><button class="vol">Bewaren</button>${o.nieuw?'':'<button type="button" class="rood" id="e-weg">Verwijderen</button>'}${basis(o.id)&&data.bibliotheek[o.id]?'<button type="button" id="e-std">Standaardtekst terugzetten</button>':''}</div></form>`);
  chips($('e-niv'),'en',NIV.map((n,i)=>[i,n]),o.niveaus);chips($('e-boot'),'eb',Object.entries(BOOT),o.boten||[]);chips($('e-doelen'),'ed',Object.entries(DOELEN),o.doelen);
  const vw=()=>{$('e-schv').innerHTML=svg($('e-sch').value);$('e-water').hidden=$('e-soort').value==='wal';$('e-bin-l').hidden=$('e-spel-l').hidden=$('e-soort').value!=='wal'};vw();$('e-sch').onchange=$('e-soort').onchange=vw;
  const aan=id=>[...$(id).querySelectorAll('input:checked')].map(x=>x.value),v=id=>$(id).value.trim();
  $('of').onsubmit=e=>{e.preventDefault();const wal=v('e-soort')==='wal',n={...o,naam:v('e-naam'),soort:v('e-soort'),niveaus:aan('e-niv').map(Number),doelen:aan('e-doelen'),doel:v('e-doel'),opzet:v('e-opzet'),fouten:v('e-fout').split('\n').map(x=>x.trim()).filter(Boolean),makkelijker:v('e-mak'),moeilijker:v('e-moe'),letop:v('e-let')};delete n.nieuw;delete n.spel;
    delete n.binnen;if(wal){n.spel=$('e-spel').checked;n.binnen=$('e-bin').checked}else{n.boten=aan('e-boot');n.min=+v('e-min');n.max=+v('e-max');n.minBoten=klem(+v('e-mb')||1,1,9);n.schets=v('e-sch');delete n.maxK;if(v('e-maxk')!=='')n.maxK=+v('e-maxk')}
    const f=!n.naam?'Geef een naam.':!n.niveaus.length?'Kies minstens één niveau.':!wal&&!n.boten.length?'Kies minstens één boot.':!wal&&n.min>n.max?'De laagste windkracht is hoger dan de hoogste.':!wal&&n.maxK<n.min?'De grens voor de kielboot ligt onder de laagste windkracht.':'';
    if(f){$('e-err').textContent=f;return}
    zet('bibliotheek',o.id,n);D.close();alles();toast('Oefening bewaard.')};
  if($('e-weg'))$('e-weg').onclick=()=>{const vr=data.bibliotheek[o.id]||null;zet('bibliotheek',o.id,basis(o.id)?{...o,weg:true}:null);D.close();alles();toast('Oefening verwijderd.',()=>{zet('bibliotheek',o.id,vr);alles()})};
  if($('e-std'))$('e-std').onclick=()=>{zet('bibliotheek',o.id,null);D.close();alles();toast('Standaardtekst staat terug.')};
}

// ---------- CWO ----------
const KORT=['I','II','III'];
function toonCwo(){
  const o=$('c-opl').value,n=+$('c-niv').value,l=CWO[o][n-1],alle=lib();
  const rij=k=>{const m=alle.filter(x=>(x.eisen||[]).includes(k)&&x.niveaus.includes(n)&&(x.soort==='wal'||x.boten.some(b=>o==='k'?b==='K':b!=='K')));
    return `<div class="eis"><h3>${esc(EISEN[k].replace('Theorie: ',''))}</h3><div class="rij">${m.map(x=>`<button data-id="${esc(x.id)}">${esc(x.naam)}</button>`).join('')||'<p>Nog geen oefening. Voeg er zelf een toe.</p>'}</div><button class="vol" data-les="${k}">Maak hier een les van</button></div>`};
  $('cwolijst').innerHTML=`<h2>Op het water</h2>${l.p.map(rij).join('')}<h2>Theorie</h2>${l.t.map(rij).join('')}`;
}
$('c-opl').innerHTML=Object.entries(OPL).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
$('c-niv').innerHTML=KORT.map((v,i)=>`<option value="${i+1}">CWO ${v}</option>`).join('');
$('c-opl').onchange=$('c-niv').onchange=toonCwo;
$('cwolijst').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.id){const o=vind(b.dataset.id);return open_(kopD(o.naam)+`<div style="display:grid;gap:14px;margin:12px 0">${oefHtml(o)}</div>`)}
  const k=b.dataset.les,o=$('c-opl').value,kiel=o==='k',theorie=k.startsWith('t_');
  Object.assign(inp,{niveaus:[+$('c-niv').value],opl:OPL[o],boten:kiel?['K']:inp.boten.filter(x=>x!=='K'),plek:kiel?'kiel':inp.plek==='kiel'?'volgboot':inp.plek,doel:k,wal:false});if(kiel)inp.kiel=Math.min(8,Math.ceil(inp.n/inst().cap.kiel));
  if(!inp.boten.length)inp.boten=['P'];
  if(!kiel){inp.crew=o.endsWith('1')?1:2;if(o.endsWith('2'))inp.boten=['P'];if(inp.plek==='pico'&&!inp.boten.includes('P'))inp.plek='volgboot'}
  if(theorie){inp.duur=30;inp.start='19:30';inp.spel=false}else if(inp.duur<60){inp.duur=180;inp.start='09:30';inp.spel=false}
  cur=0;vulInvoer();nieuwPlan(inp);toonWind();bewaarConcept();location.hash='plan';setTimeout(()=>$('plan').scrollIntoView(),50)};

// ---------- Grenzen ----------
function toonGrens(){
  const s=inst(),sel=(g,k,j,v)=>`<select id="g-${g}-${k}-${j}" aria-label="${j?'Stop':'Waarschuwing'}">${[1,2,3,4,5,6,7,8,9].map(q=>`<option ${q===v?'selected':''}>${q}</option>`).join('')}</select>`;
  const tab=(t,g,r)=>`<h2 style="margin:6px 0 8px">${t}</h2><table><thead><tr><th></th><th>Waarschuwing</th><th>Stop</th></tr></thead><tbody>${r.map(([k,n,x])=>`<tr><td><b>${esc(n)}</b>${x?`<br><span class="soort">${x}</span>`:''}</td><td>${sel(g,k,0,s[g][k][0])}</td><td>${sel(g,k,1,s[g][k][1])}</td></tr>`).join('')}</tbody></table>`;
  $('grens').innerHTML=tab('Per niveau','niveau',NIV.map((n,i)=>[i,n,['CWO noemt zwakke wind','CWO: tot en met 3 Bft','CWO: tot en met 4 Bft','CWO: tot en met 5 Bft'][i]]))+'<div style="height:20px"></div>'+tab('Per boot','boot',Object.entries(BOOT).map(([k,n])=>[k,n,k==='K'?'met jou aan boord':'']))
  +`<p style="margin:14px 0">In een zwaardboot telt de laagste van niveau en boot. Zit er een sterke zeiler of instructeur in elke boot, dan telt alleen de boot. Dat geldt ook voor de kielboot met jou aan boord. Heb je windvlagen ingevuld, dan telt de hoogste waarde.</p><h2 style="margin:20px 0 8px">Groepsgrootte</h2><div class="vel"><label>Cursisten per volgboot<input id="c-een" type="number" min="1" max="30" value="${s.cap.een}"></label><label>Per volgboot bij 2 in een Pico<input id="c-twee" type="number" min="1" max="30" value="${s.cap.twee}"></label><label>Zwaardboten per volgboot<input id="c-boten" type="number" min="1" max="20" value="${s.cap.boten}"></label><label>Cursisten per kielboot<input id="c-kiel" type="number" min="1" max="12" value="${s.cap.kiel}"></label></div><p class="soort" style="margin-top:8px">Beginwaarden volgens de Richtlijnen 2026 van Watersport Academy.</p><button id="g-std" style="margin-top:16px">Beginwaarden terugzetten</button>`;
}
$('grens').addEventListener('change',e=>{
  const s=inst(),t=e.target,[a,g,k,j]=t.id.split('-');
  if(a==='g'){s[g][k][+j]=+t.value;const p=s[g][k];if(p[0]>=p[1]){if(+j)p[0]=Math.max(1,p[1]-1);else p[1]=Math.min(9,p[0]+1);if(p[0]>=p[1])p[0]=p[1]-1;toast('Stop ligt altijd boven de waarschuwing. De andere waarde is aangepast.')}}
  else if(a==='c'){if(!+t.value){toonGrens();return}s.cap[g]=klem(Math.round(+t.value),1,+t.max)}
  zet('instellingen','main',s);const f=t.id;alles();$(f)?.focus();
});
$('grens').onclick=e=>{if(e.target.id==='g-std'){const v=data.instellingen.main||null;zet('instellingen','main',null);alles();toast('Beginwaarden staan terug.',()=>{zet('instellingen','main',v);alles()})}};

let tt;function toast(t,undo){const el=$('toast');el.textContent=t+' ';if(undo){const b=document.createElement('button');b.textContent='Ongedaan maken';b.onclick=()=>{undo();el.hidden=true};el.append(b)}el.hidden=false;clearTimeout(tt);tt=setTimeout(()=>el.hidden=true,undo?8000:4000)}
const VIEWS=['plan','cwo','oefeningen','bewaard','grenzen'];
function route(){const h=location.hash.slice(1),v=VIEWS.includes(h)?h:'plan';VIEWS.forEach(x=>$('v-'+x).hidden=x!==v);document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));scrollTo(0,0);if(v==='plan')rolNaar(cur,false)}
addEventListener('hashchange',route);
addEventListener('resize',pasHoogte);document.fonts?.ready.then(pasHoogte);
function alles(){toonCwo();toonWind();toonPlan();toonLib();toonPlannen();toonGrens()}
if(!plan)plan=maakPlan(inp,inst(),lib());else inp.wind=plan.inp.wind;
vulInvoer();alles();opslagTekst();route();koppel();
window.claude?.hot?.snapshot?.(()=>({inp,plan}));
}
