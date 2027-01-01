// Eén A4 staand. De tekst krimpt stap voor stap tot alles past.
const pdfTekst=s=>String(s??'').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/[^\n\x20-\x7e\xa0-\xff]/g,'');
function maakPdf(plan,vind,set,meld){
  const {jsPDF}=window.jspdf;let best=null;
  for(const s of [1.12,1.05,1,.94,.88,.82,.76,.7,.64,.58,.52]){best=teken(new jsPDF({unit:'mm',format:'a4'}),s);if(best.y<=288)break}
  return best;
  function teken(d,s){
    const X=11,W=188,f=9.4*s,lh=f*.352778*1.2;let y=11;
    const stijl=(z=f,b='normal',k='#0c2b2e')=>{d.setFont('helvetica',b);d.setFontSize(z);d.setTextColor(k)};
    const tk=(t,x,w,b='normal',z=f,k)=>{stijl(z,b,k);const r=d.splitTextToSize(pdfTekst(t),w);const h=z*.352778*1.2;d.text(r,x,y+z*.3);y+=r.length*h};
    const lab=(l,t,x,w)=>{stijl(f,'bold');const b=d.getTextWidth(l+' ');stijl(f);const alle=d.splitTextToSize(pdfTekst(t),w-b);d.setFont('helvetica','bold');d.text(l,x,y+f*.3);d.setFont('helvetica','normal');
      const eerste=alle[0]||'';d.text(eerste,x+b,y+f*.3);y+=lh;const over=pdfTekst(t).trim().slice(eerste.length).trim();if(over){const r=d.splitTextToSize(over,w);d.text(r,x,y+f*.3);y+=r.length*lh}};
    const i=plan.inp;
    d.setFillColor('#0b4a4f');d.rect(0,0,210,17,'F');stijl(17,'bold','#ffffff');d.text(pdfTekst(plan.naam||'Lesplan').slice(0,60),X,10.5);
    y=19;const vl=i.vlaag>i.wind?` (vlagen ${i.vlaag})`:'';
    tk([i.datum&&i.datum.split('-').reverse().join('-'),i.opl,i.niveaus.map(n=>NIV[n]).join(' + '),i.n+' cursisten',i.boten.map(b=>BOOT[b]).join(', '),i.wind+' Bft'+vl,i.volg+' volgboot'+(+i.volg===1?'':'en'),i.water].filter(Boolean).join('  |  '),X,W,'bold');y+=1;
    for(const m of meld){stijl(f,'bold');const r=d.splitTextToSize(pdfTekst(m.t),W-5),h=r.length*lh+2;d.setFillColor(m.s==='stop'?'#c92c1a':'#f4b71c');d.rect(X,y,W,h,'F');d.setTextColor(m.s==='stop'?'#ffffff':'#0c2b2e');d.text(r,X+2.5,y+1+f*.3);y+=h+1}
    let t=0;
    for(const it of plan.items){
      d.setDrawColor('#0c2b2e');d.setLineWidth(.3);d.line(X,y,X+W,y);y+=1.2;
      const van=klok(i.start,t);t+=it.min;const boven=y,o=it.k==='vast'?null:vind(it.id);
      stijl(f*1.12,'bold');d.text(van,X,y+f*.34);stijl(f*.92);d.text(it.min+' min',X,y+f*.34+lh);
      const x=X+17,w=W-17;
      if(!o){
        if(it.k==='vast'){stijl(f*1.08,'bold');const nm=VASTNAAM[it.id];d.text(nm,x,y+f*.33);const b=Math.max(28,d.getTextWidth(nm)+3);const r=vastTekst(it.id,plan).join('  ');stijl(f);const rr=d.splitTextToSize(pdfTekst(r),w-b);d.text(rr,x+b,y+f*.33);y+=Math.max(2,rr.length)*lh+.8}
        else{tk((it.naam||'Oefening')+' (verwijderd uit de bibliotheek)',x,w,'bold');y=Math.max(y,boven+2*lh)}
        continue;
      }
      const vm=o.soort!=='wal'&&schetsVormen(o.schets),sw=vm?46*Math.min(1,s+.08):0,sh=sw*.7,tx=x+(sw?sw+3:0),tw=w-(sw?sw+3:0);
      if(vm)pdfSchets(d,vm,x,boven,sw);
      tk((it.k==='spel'||it.spel?'Spel: ':'')+o.naam,tx,tw,'bold',f*1.14);
      const fout=waaromNietIn(plan,o,set);if(fout)tk('LET OP: past niet bij deze les ('+fout+').',tx,tw,'bold',f,'#c92c1a');
      const g=i.niveaus.length>1,lo=NIV[Math.min(...i.niveaus)],ho=NIV[Math.max(...i.niveaus)];
      lab('Doel:',o.doel,tx,tw);lab('Opzet:',o.opzet,tx,tw);lab('Fouten:',(o.fouten||[]).join('; '),tx,tw);
      lab(g?`Makkelijker (${lo}):`:'Makkelijker:',o.makkelijker,tx,tw);lab(g?`Moeilijker (${ho}):`:'Moeilijker:',o.moeilijker,tx,tw);
      if(o.letop)lab('Let op:',o.letop,tx,tw);
      y=Math.max(y,boven+sh)+1;
    }
    d.setDrawColor('#0c2b2e');d.line(X,y,X+W,y);y+=1;stijl(f,'bold');d.text(klok(i.start,t)+'  einde',X,y+f*.33);y+=lh;
    return {doc:d,y,s};
  }
}
function pdfSchets(d,vm,x,y,w){
  const k=w/120,P=p=>[x+p[0]*k,y+p[1]*k];d.setFillColor('#dff0ed');d.rect(x,y,w,84*k,'F');
  for(const v of vm){
    if(v.t==='t'){d.setFont('helvetica','normal');d.setFontSize(5.6*k*2.6);d.setTextColor(v.k);d.text(pdfTekst(v.s),x+v.x*k,y+v.y*k+.6,{align:'center'});continue}
    if(v.t==='c'){d.setFillColor(v.k);d.setDrawColor(v.rk);d.setLineWidth(.15);d.circle(x+v.x*k,y+v.y*k,v.r*k,'FD');continue}
    const p=v.p.map(P),dl=p.slice(1).map((q,i)=>[q[0]-p[i][0],q[1]-p[i][1]]);
    if(v.t==='v'){d.setFillColor(v.k);d.setDrawColor(v.r||v.k);d.setLineWidth(.15);d.lines(dl,...p[0],[1,1],'FD',true)}
    else{d.setDrawColor(v.k);d.setLineWidth(v.b*k);d.setLineDashPattern(v.s?[1,.8]:[],0);d.lines(dl,...p[0],[1,1],'S',false);d.setLineDashPattern([],0)}
  }
}
