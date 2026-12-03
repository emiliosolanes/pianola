/* ============================================================
   INSTRUMENTS — xylophone, drums and guitar, each played by a
   friendly monster while the other two dance. The piano is the
   original app in index.html; this file only takes over when
   another instrument is chosen. It reuses audio(), master, slow,
   setSlow(), celebrate(), parts/runFx() and the overlays.
   ============================================================ */
(function(){
const MIDI = n=>{const m=n.match(/^([A-G])(#|b)?(-?\d)$/); if(!m) return null;
  return 12*(+m[3]+1)+NOTE[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0);};
const hz = m=>440*Math.pow(2,(m-69)/12);
// "C4 D4:.5 | E4:2" -> [{midi,beats,lyric}]
function notes(str, lyrics){
  const lyr=(lyrics||'').trim().split(/\s+/).filter(Boolean).map(w=>w==='~'?'':w.replace(/_/g,' ')); let li=0;
  return str.trim().split(/\s+/).filter(t=>t!=='|').map(t=>{const [n,d]=t.split(':'); return {midi:MIDI(n),beats:d?parseFloat(d):1,lyric:lyr[li++]||''};});
}

/* ---------- the monsters (original characters) ---------- */
const MONSTERS = {
  xilo:  {name:'Lila',  color:'#9b6be0', dark:'#6b3fb0', belly:'#c9a8f5'},
  bombo: {name:'Bombo', color:'#3fbf7f', dark:'#23895a', belly:'#a7e8c5'},
  rasgu: {name:'Rasgu', color:'#ff8a3d', dark:'#d0601b', belly:'#ffd0a8'}
};
function eye(x,y,r,col){
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="rgba(0,0,0,.15)" stroke-width="1.5"/>
    <circle cx="${x+r*.15}" cy="${y+r*.15}" r="${r*.55}" fill="#24304a"/><circle cx="${x+r*.35}" cy="${y-r*.1}" r="${r*.2}" fill="#fff"/>
    <circle class="lid" cx="${x}" cy="${y}" r="${r+.8}" fill="${col}"/>`;
}
function monsterSVG(kind){
  const M=MONSTERS[kind], c=M.color, d=M.dark; let top='', body='', face='', tool='';
  if(kind==='xilo'){
    top=`<path d="M38 46 L30 22 L50 40Z M82 46 L90 22 L70 40Z" fill="#ffe08a" stroke="${d}" stroke-width="2"/>`;
    body=`<circle cx="60" cy="86" r="46" fill="${c}"/>`+[[30,50,12],[46,42,13],[62,40,13],[78,44,12],[92,54,10]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('')
      +`<ellipse cx="60" cy="104" rx="26" ry="20" fill="${M.belly}"/>`;
    face=eye(60,74,17,c)+`<path d="M46 96 Q60 110 74 96 Q60 102 46 96Z" fill="#3a1d5c"/>`;
    tool='mallet';
  }else if(kind==='bombo'){
    body=`<rect x="14" y="40" width="92" height="94" rx="34" fill="${c}"/><ellipse cx="60" cy="108" rx="28" ry="20" fill="${M.belly}"/>`
      +`<circle cx="22" cy="58" r="7" fill="${d}"/><circle cx="98" cy="58" r="7" fill="${d}"/>`;
    face=eye(44,72,12,c)+eye(76,72,12,c)+`<path d="M40 92 Q60 112 80 92Z" fill="#17402b"/><path d="M48 93 l4 6 l4 -6 M64 93 l4 6 l4 -6" fill="#fff"/>`;
    tool='stick';
  }else{
    top=`<path d="M60 40 Q58 26 66 14" stroke="${d}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="66" cy="13" r="7" fill="#ffd23f"/>`;
    body=`<ellipse cx="60" cy="88" rx="42" ry="50" fill="${c}"/><ellipse cx="60" cy="110" rx="24" ry="20" fill="${M.belly}"/>`
      +`<circle cx="36" cy="58" r="4" fill="${d}"/><circle cx="86" cy="64" r="5" fill="${d}"/><circle cx="80" cy="118" r="4" fill="${d}"/>`;
    face=eye(42,72,9,c)+eye(60,62,10,c)+eye(78,72,9,c)+`<path d="M46 92 Q60 106 74 92" stroke="#5a2a0c" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    tool='hand';
  }
  const cheeks=`<circle cx="32" cy="94" r="7" fill="#ff7aa8" opacity=".45"/><circle cx="88" cy="94" r="7" fill="#ff7aa8" opacity=".45"/>`;
  const toolAt=(x,y,dir)=> tool==='mallet' ? `<line x1="${x}" y1="${y}" x2="${x+dir*14}" y2="${y-22}" stroke="#8a5a2b" stroke-width="4" stroke-linecap="round"/><circle cx="${x+dir*15}" cy="${y-24}" r="7" fill="#ff5d73"/>`
    : tool==='stick' ? `<line x1="${x}" y1="${y}" x2="${x+dir*18}" y2="${y-26}" stroke="#e7c48f" stroke-width="5" stroke-linecap="round"/>` : '';
  const arm=(side)=>{const L=side==='l', sx=L?26:94, hx=L?8:112, dir=L?-1:1;
    return `<g class="arm ${side}"><path d="M${sx} 84 Q${L?10:110} 88 ${hx} 104" stroke="${c}" stroke-width="11" fill="none" stroke-linecap="round"/>${toolAt(hx,104,dir)}<circle cx="${hx}" cy="104" r="7" fill="${d}"/></g>`;};
  return `<svg viewBox="0 0 120 140" aria-hidden="true"><g class="whole">${top}${arm('l')}${arm('r')}
    <ellipse cx="42" cy="134" rx="13" ry="7" fill="${d}"/><ellipse cx="78" cy="134" rx="13" ry="7" fill="${d}"/>
    ${body}${cheeks}${face}</g></svg>`;
}

/* ---------- sounds ---------- */
let noiseBuf=null;
function noise(){ const c=audio(); if(!noiseBuf){ noiseBuf=c.createBuffer(1,c.sampleRate,c.sampleRate); const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; }
  const s=c.createBufferSource(); s.buffer=noiseBuf; return s; }
function env(g,t,peak,dec){ g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(peak,t+.003); g.gain.exponentialRampToValueAtTime(.0001,t+dec); }
function xyloSound(midi){
  const c=audio(), t=c.currentTime, f=hz(midi);
  [[1,.55,1.2],[3.98,.22,.3],[9.1,.06,.08]].forEach(([mul,amp,dec])=>{
    const o=c.createOscillator(), g=c.createGain(); o.type='sine'; o.frequency.value=f*mul; env(g,t,amp,dec); o.connect(g); g.connect(master); o.start(t); o.stop(t+dec+.05);});
}
function bell(midi,len=.8,when=0,amp=.26){ // soft music-box voice for the melody behind drums and guitar
  const c=audio(), t=c.currentTime+when, f=hz(midi);
  [[1,'triangle',amp],[2,'sine',amp*.3]].forEach(([mul,type,a])=>{
    const o=c.createOscillator(), g=c.createGain(); o.type=type; o.frequency.value=f*mul; env(g,t,a,Math.max(.4,len)); o.connect(g); g.connect(master); o.start(t); o.stop(t+len+.5);});
}
function drumSound(kind){
  const c=audio(), t=c.currentTime;
  const tone=(f0,f1,dec,amp,type='sine')=>{const o=c.createOscillator(), g=c.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+dec*.5);
    env(g,t,amp,dec); o.connect(g); g.connect(master); o.start(t); o.stop(t+dec+.05);};
  const hiss=(type,freq,dec,amp,q=.7)=>{const n=noise(), f=c.createBiquadFilter(), g=c.createGain(); f.type=type; f.frequency.value=freq; f.Q.value=q;
    env(g,t,amp,dec); n.connect(f); f.connect(g); g.connect(master); n.start(t); n.stop(t+dec+.05);};
  if(kind==='bombo'){ tone(150,42,.5,1); hiss('lowpass',900,.03,.4); }
  else if(kind==='caja'){ hiss('highpass',1400,.22,.55); tone(220,170,.12,.35,'triangle'); }
  else if(kind==='charles'){ hiss('highpass',7500,.08,.4); }
  else if(kind==='platillo'){ hiss('highpass',4200,1.7,.38); hiss('bandpass',9000,.9,.25,.5); }
  else if(kind==='tomA'){ tone(280,190,.45,.75); hiss('bandpass',1200,.05,.15); }
  else if(kind==='tomG'){ tone(160,105,.65,.85); hiss('bandpass',700,.05,.15); }
}
// plucked string (Karplus-Strong), one buffer per pitch, made once
const ks={};
function pluck(midi,when=0,amp=.55){
  const c=audio();
  if(!ks[midi]){ const sr=c.sampleRate, N=Math.round(sr/hz(midi)), len=Math.floor(sr*2.4), buf=c.createBuffer(1,len,sr), d=buf.getChannelData(0);
    let p=0; for(let i=0;i<N;i++){ p=p*.5+(Math.random()*2-1)*.5; d[i]=p; }
    const damp=midi<50?.997:.995;
    for(let i=N;i<len;i++) d[i]=damp*.5*(d[i-N]+d[i-N+1]);
    ks[midi]=buf; }
  const t=c.currentTime+when, s=c.createBufferSource(), g=c.createGain(), lp=c.createBiquadFilter();
  s.buffer=ks[midi]; lp.type='lowpass'; lp.frequency.value=3800; g.gain.value=amp;
  s.connect(lp); lp.connect(g); g.connect(master); s.start(t);
}

/* ---------- instruments ---------- */
const SOLFA=['Do','Re','Mi','Fa','Sol','La','Si'];
const RAINBOW=['#e63946','#f4842a','#f2b705','#3cae4c','#17a89b','#2f7fdd','#8b5aa6'];
// xylophone bars: C4..G5 (white notes), sounding an octave higher
const BARS=['C4','D4','E4','F4','G4','A4','B4','C5','D5','E5','F5','G5'].map((n,i)=>({id:n,midi:MIDI(n),name:SOLFA[i%7],color:RAINBOW[i%7],i}));
const PADS=[
  {id:'platillo',code:'P',name:'Platillo',color:'#f28c28',cym:true,s:.8},
  {id:'tomA',    code:'T',name:'Timbal',  color:'#2f7fdd',s:.78},
  {id:'charles', code:'H',name:'Charles', color:'#f2b705',cym:true,s:.72},
  {id:'caja',    code:'C',name:'Caja',    color:'#e63946',s:.86},
  {id:'bombo',   code:'B',name:'Bombo',   color:'#3cae4c',s:1},
  {id:'tomG',    code:'G',name:'Timbal',  color:'#8b5aa6',s:.9}
];
const PAD_BY_CODE={}; PADS.forEach(p=>PAD_BY_CODE[p.code]=p);
const OPEN=[40,45,50,55,59,64];   // guitar strings, low E on top
const CHORDS=[
  {id:'C', name:'Do',  color:'#e63946',v:[null,48,52,55,60,64]},
  {id:'G', name:'Sol', color:'#2f7fdd',v:[43,47,50,55,59,67]},
  {id:'F', name:'Fa',  color:'#3cae4c',v:[null,null,53,57,60,65]},
  {id:'Am',name:'La m',color:'#8b5aa6',v:[null,45,52,57,60,64]}
];
const CHORD_BY_ID={}; CHORDS.forEach(c=>CHORD_BY_ID[c.id]=c);

/* ---------- songs for each instrument ----------
   xilo:     melody with notes Do4..Sol5 (no sharps), like the piano songs.
   bateria:  melody (heard when the child hits the right drum) + pads,
             a pattern of drum letters that repeats: B bombo, C caja,
             H charles, P platillo, T timbal agudo, G timbal grave.
             end: drum for the last hit.
   guitarra: steps [chord, melody heard after strumming it, lyrics].   */
const ISONGS={
 xilo:[
  {id:'escalera', title:'La escalera', emoji:'🪜', sub:'Sube y baja deslizando el dedo', tempo:120,
   melody:'C4 D4 E4 F4 G4 A4 B4 C5:2 | C5 B4 A4 G4 F4 E4 D4 C4:2', lyrics:'Do Re Mi Fa Sol La Si Do Do Si La Sol Fa Mi Re Do'},
  {id:'tobogan', title:'El tobogán', emoji:'🛝', sub:'Arrastra el dedo por todas', tempo:160,
   melody:'C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 F5 G5:2 | G5 F5 E5 D5 C5 B4 A4 G4 F4 E4 D4 C4:2', lyrics:''},
  {id:'patitos', title:'Los patitos', emoji:'🦆', sub:'Melodía popular', tempo:108,
   melody:'C4 D4 E4 F4 G4:2 G4:2 | A4 A4 A4 A4 G4:4 | A4 A4 A4 A4 G4:4 | F4 F4 F4 F4 E4:2 E4:2 | D4 D4 D4 D4 C4:4',
   lyrics:'Los pa- ti- tos na- dan en el a- gua_a- zul, en el a- gua_a- zul, ha- cen cua cua cua cua, co- mo ha- go yo.'},
  {id:'alegria', title:'Himno de la alegría', emoji:'🎉', sub:'Beethoven', tempo:112,
   melody:'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4:1.5 D4:.5 D4:2 | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:.5 C4:2',
   lyrics:'Es- cu- cha her- ma- no la can- ción de la a- le- grí- a, el can- to a- le- gre del que es- pe- ra_un nue- vo dí- a.'},
  {id:'buns', title:'Hot Cross Buns', emoji:'🥯', sub:'Inglés', tempo:100,
   melody:'E4 D4 C4:2 | E4 D4 C4:2 | C4:.5 C4:.5 C4:.5 C4:.5 D4:.5 D4:.5 D4:.5 D4:.5 | E4 D4 C4:2',
   lyrics:'Hot cross buns! Hot cross buns! One a pen- ny, two a pen- ny, hot cross buns!'},
  {id:'free', title:'Tocar libre', emoji:'🎶', sub:'Sin canción', free:true}
 ],
 bateria:[
  {id:'colores', title:'Todos los colores', emoji:'🌈', sub:'Un tambor de cada color', tempo:96,
   melody:'C4 E4 G4 C5 G4 E4 | C4 E4 G4 C5:2', pads:'B C H T G P B C H T G P', lyrics:''},
  {id:'pumpum', title:'Pum, pum, ¡chas!', emoji:'💥', sub:'Bombo, bombo y caja', tempo:104,
   melody:'C4 C4 G4:2 | D4 D4 G4:2 | E4 E4 C5:2 | G4 G4 C4:2', pads:'B B C', end:'P',
   lyrics:'pum pum ¡chas! pum pum ¡chas! pum pum ¡chas! pum pum ¡chas!'},
  {id:'marcha', title:'La marcha de los monstruos', emoji:'👾', sub:'Canción de la casa', tempo:116,
   melody:'C4 E4 G4 E4 | C4 E4 G4:2 | A4 G4 F4 E4 | D4 E4 C4:2 | C4 E4 G4 E4 | C4 E4 G4:2 | A4 B4 C5 A4 | G4 E4 C4:2', pads:'B H C H', end:'P',
   lyrics:'Ya vie- nen los mons- truos, ya vie- nen a bai- lar, ya vie- nen los mons- truos, ¡y_a- quí se van a que- dar!'},
  {id:'yankee', title:'Yankee Doodle', emoji:'🪶', sub:'Inglés', tempo:120,
   melody:'C4 C4 D4 E4 C4 E4 D4 G3 | C4 C4 D4 E4 C4:2 B3:2 | C4 C4 D4 E4 F4 E4 D4 C4 | B3 G3 A3 B3 C4:2 C4:2', pads:'B C T G', end:'P',
   lyrics:'Yan- kee Doo- dle went to town a- rid- ing on a po- ny, stuck a fea- ther in his cap and called it ma- ca- ro- ni.'},
  {id:'free', title:'Tocar libre', emoji:'🥁', sub:'Sin canción', free:true}
 ],
 guitarra:[
  {id:'dosol', title:'Do, Sol, Do', emoji:'🎸', sub:'Rasguea con Rasgu', tempo:90,
   steps:[['C'],['G'],['C'],['G'],['C'],['F'],['G'],['C']]},
  {id:'monstruos', title:'La canción de los monstruos', emoji:'👾', sub:'Canción de la casa', tempo:104,
   steps:[['C','C4 E4 G4 E4:2','Sal- ta_y sal- ta'],['Am','A4 A4 G4 E4:2','mons- truo ver- de,'],['F','F4 F4 E4 D4:2','bai- la_y bai- la,'],['G','G3 B3 D4 F4 G4:2','¡mu- cho ru- í- do!'],
     ['C','C4 E4 G4 E4:2','Sal- ta_y sal- ta'],['Am','A4 A4 G4 E4:2','mons- truo li- la,'],['F','F4 F4 E4 D4:2','gi- ra_y gi- ra,'],['G','G3 B3 D4 F4:2','y_a- ho- ra...'],['C','E4 D4 C4:3','¡a dor- mir!']]},
  {id:'cucaracha', title:'La cucaracha', emoji:'🪳', sub:'Popular mexicana', tempo:132,
   steps:[['C','G3:.5 G3:.5 G3:.5 C4 E4:1.5','La cu- ca- ra- cha,'],['C','G3:.5 G3:.5 G3:.5 C4 E4:1.5','la cu- ca- ra- cha,'],['G','C4 C4:.5 B3:.5 B3:.5 A3:.5 A3:.5 G3:2','ya no pue- de ca- mi- nar,'],
     ['G','G3:.5 G3:.5 G3:.5 B3 D4:1.5','por- que no tie- ne,'],['G','G3:.5 G3:.5 G3:.5 B3 D4:1.5','por- que le fal- ta'],['C','G4:.5 A4:.5 G4:.5 F4:.5 E4:.5 D4:.5 C4:2','u- na pa- ti- ta de_a- trás.']]},
  {id:'free', title:'Tocar libre', emoji:'🎸', sub:'Sin canción', free:true}
 ]
};
const INSTS=[
  {id:'piano',   name:'Pianola',  em:'🎹', sub:'Las canciones de siempre'},
  {id:'xilo',    name:'Xilófono', em:'🎶', sub:'Con Lila', mon:'xilo', dancers:['bombo','rasgu']},
  {id:'bateria', name:'Batería',  em:'🥁', sub:'Con Bombo', mon:'bombo', dancers:['xilo','rasgu']},
  {id:'guitarra',name:'Guitarra', em:'🎸', sub:'Con Rasgu', mon:'rasgu', dancers:['bombo','xilo']}
];

/* ---------- state ---------- */
const $=id=>document.getElementById(id);
let inst='piano', isong=null, steps=[], si=0, idemo=null, phrase=[], elOf={}, selChord='C';
const store=(k,v)=>{try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v);}catch(e){}};

/* ---------- DOM: switcher, stage, play area, menu ---------- */
const bar=document.querySelector('.bar');
bar.insertAdjacentHTML('afterbegin',`<div class="instsw"><button class="arr" id="iPrev" aria-label="Instrumento anterior">◀</button>
  <button class="round inst" id="iBtn" aria-label="Elegir instrumento">🎹</button><button class="arr" id="iNext" aria-label="Instrumento siguiente">▶</button></div>`);
$('app').insertAdjacentHTML('beforeend',`<div class="stage" id="stage"><div class="track" id="track"><div class="rail" id="rail"></div></div>
  <div class="monsters" id="monsters"></div><div class="floor"></div></div><div class="play" id="play"></div>`);
document.body.insertAdjacentHTML('beforeend',`<div class="ov" id="imenu" hidden><div class="ovhead"><h2>¿Qué tocamos?</h2>
  <button class="round" id="closeI" aria-label="Cerrar">✕</button></div><div class="imenu" id="igrid"></div></div>`);
// keep the celebration on top of the new menu
$('yay').after($('fx'));

function monEl(kind,cls=''){return `<div class="mon ${cls}" data-mon="${kind}">${monsterSVG(kind)}</div>`;}
function buildMenu(){
  $('igrid').innerHTML=INSTS.map(I=>`<button class="icard${I.id===inst?' sel':''}" data-i="${I.id}"><span class="pic">${I.mon?monEl(I.mon):I.em}</span>
    <span class="t">${I.em} ${I.name}</span><span class="lg">${I.sub}</span></button>`).join('');
  $('igrid').querySelectorAll('.icard').forEach(b=>b.onclick=()=>{audio(); $('imenu').hidden=true; setInst(b.dataset.i);});
}
$('iBtn').onclick=()=>{audio(); buildMenu(); $('imenu').hidden=false;};
$('closeI').onclick=()=>$('imenu').hidden=true;
const step=d=>{audio(); const i=INSTS.findIndex(x=>x.id===inst); setInst(INSTS[(i+d+INSTS.length)%INSTS.length].id);};
$('iPrev').onclick=()=>step(-1); $('iNext').onclick=()=>step(1);

/* ---------- monsters dancing ---------- */
function retrigger(el,cls,ms){el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); clearTimeout(el['_'+cls]); el['_'+cls]=setTimeout(()=>el.classList.remove(cls),ms);}
let beatN=0;
function dance(big){
  const ms=$('monsters').querySelectorAll('.mon'); if(!ms.length) return; beatN++;
  ms.forEach((m,i)=>{ if(m.classList.contains('party')) return;
    if(!m.classList.contains('side')) retrigger(m,'hit',260);
    if(m.classList.contains('side')||big) retrigger(m, i===0?'sway':(big&&beatN%4===0?'spin':'hop'), 560);
  });
}
function party(){ $('monsters').querySelectorAll('.mon').forEach(m=>{m.classList.add('party'); setTimeout(()=>m.classList.remove('party'),2600);}); }

/* ---------- building each instrument ---------- */
function buildPlay(){
  const P=$('play'); P.innerHTML=''; elOf={};
  if(inst==='xilo'){
    P.innerHTML=`<div class="xylo" id="xylo">${BARS.map(b=>`<div class="lam" data-k="${b.id}" style="--c:${b.color};--i:${b.i}"><span class="nm">${b.name}</span></div>`).join('')}</div>`;
    P.querySelectorAll('.lam').forEach(el=>elOf[el.dataset.k]=el);
    slideToPlay($('xylo'),'.lam',id=>hit(id));
  }else if(inst==='bateria'){
    P.innerHTML=`<div class="drums">${PADS.map(p=>`<div class="cell"><div class="pad${p.cym?' cym':''}" data-k="${p.id}" style="--c:${p.color};--s:${p.s}"><span class="pn">${p.name}</span></div></div>`).join('')}</div>`;
    P.querySelectorAll('.pad').forEach(el=>{elOf[el.dataset.k]=el; el.addEventListener('pointerdown',e=>{e.preventDefault(); hit(el.dataset.k);});});
  }else if(inst==='guitarra'){
    P.innerHTML=`<div class="guit"><div class="chords">${CHORDS.map(c=>`<button class="chord" data-k="${c.id}" style="--c:${c.color}">${c.name}</button>`).join('')}</div>
      <div class="body" id="gbody"><div class="hole"></div><div class="bridge"></div>${OPEN.map((m,i)=>`<div class="str" data-s="${i}" style="top:${18+i*12.8}%;--w:${7-i*.9}px"></div>`).join('')}<span class="tip">rasguea ↕</span></div></div>`;
    P.querySelectorAll('.chord').forEach(el=>{elOf[el.dataset.k]=el; el.addEventListener('pointerdown',e=>{e.preventDefault(); hit(el.dataset.k);});});
    strummer($('gbody'));
    selectChord(selChord);
  }
}
// tap, or slide the finger to play every bar it crosses
function slideToPlay(box,sel,fn){
  const fingers={};
  box.addEventListener('pointerdown',e=>{const el=e.target.closest(sel); if(!el) return; e.preventDefault(); fingers[e.pointerId]=el.dataset.k; fn(el.dataset.k);});
  box.addEventListener('pointermove',e=>{ if(!(e.pointerId in fingers)) return;
    const h=document.elementFromPoint(e.clientX,e.clientY), el=h&&h.closest('#play '+sel);
    if(el&&el.dataset.k!==fingers[e.pointerId]){fingers[e.pointerId]=el.dataset.k; fn(el.dataset.k);} });
  const lift=e=>{delete fingers[e.pointerId];};
  ['pointerup','pointercancel'].forEach(t=>box.addEventListener(t,lift));
}
// guitar: drag across the strings to strum, tap a string to pluck it
function strummer(body){
  const fingers={};
  const strY=()=>[...body.querySelectorAll('.str')].map(s=>{const r=s.getBoundingClientRect(); return r.top+r.height/2;});
  const ring=i=>{const s=body.querySelectorAll('.str')[i]; retrigger(s,'ring',360); const m=CHORD_BY_ID[selChord].v[i]; pluck(m??OPEN[i],0,m==null?.18:.5);};
  body.addEventListener('pointerdown',e=>{ e.preventDefault(); const ys=strY();
    let best=0; ys.forEach((y,i)=>{if(Math.abs(y-e.clientY)<Math.abs(ys[best]-e.clientY)) best=i;});
    fingers[e.pointerId]={y:e.clientY,counted:false};
    if(Math.abs(ys[best]-e.clientY)<28){ ring(best); strumDone(fingers[e.pointerId]); } });
  body.addEventListener('pointermove',e=>{ const f=fingers[e.pointerId]; if(!f) return; const ys=strY();
    const a=Math.min(f.y,e.clientY), b=Math.max(f.y,e.clientY), order=e.clientY>f.y?[0,1,2,3,4,5]:[5,4,3,2,1,0];
    let any=false; order.forEach(i=>{ if(ys[i]>a&&ys[i]<=b){ ring(i); any=true; } });
    f.y=e.clientY; if(any) strumDone(f); });
  const lift=e=>{delete fingers[e.pointerId];};
  ['pointerup','pointercancel'].forEach(t=>body.addEventListener(t,lift));
}
function strumDone(f){ if(f.counted) return; f.counted=true; dance(false); check(selChord,true); }
function selectChord(id){ selChord=id; Object.values(elOf).forEach(el=>el.classList&&el.classList.toggle('sel',el.dataset.k===id)); }
function strum(id,when=0){ CHORD_BY_ID[id].v.forEach((m,i)=>{ if(m!=null) pluck(m,when+i*.018,.42); });
  const b=$('gbody'); if(b) b.querySelectorAll('.str').forEach((s,i)=>CHORD_BY_ID[id].v[i]!=null&&retrigger(s,'ring',360)); }

/* ---------- playing ---------- */
function sound(id){
  if(inst==='xilo') xyloSound(BARS.find(b=>b.id===id).midi+12);
  else if(inst==='bateria') drumSound(id);
  else if(inst==='guitarra'){ selectChord(id); strum(id); }
}
function flashEl(el){ if(!el) return; el.classList.add('down'); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove('down'),160); }
function hit(id){
  if(idemo) stopIDemo();
  sound(id); flashEl(elOf[id]); dance(false);
  check(id,false);
}
function check(id,fromStrum){
  if(!isong||isong.free||si>=steps.length) return;
  const st=steps[si];
  if(st.target===id){
    if(fromStrum&&inst!=='guitarra') return;
    playStep(st,false); burst(si); si++; renderI(); dance(true);
    if(si>=steps.length) setTimeout(celebrate, inst==='guitarra'?Math.min(2500,stepLen(st)*1000):450);
  }else if(!fromStrum){
    const t=elOf[st.target]; if(t){ t.classList.remove('wiggle'); void t.offsetWidth; t.classList.add('wiggle'); setTimeout(()=>t.classList.remove('wiggle'),450); }
  }
}
const beat=()=>60/((isong&&isong.tempo||100)*(slow?.6:1));
const stepLen=st=>st.mel&&st.mel.length? st.mel.reduce((a,n)=>a+n.beats,0)*beat() : st.beats*beat();
// the melody behind the drums and the guitar
function playStep(st,withInstrument){
  if(withInstrument){ sound(st.target); flashEl(elOf[st.target]); }
  if(inst==='bateria'&&st.mel) bell(st.mel.midi+12, Math.max(.5,st.beats*beat()*1.2));
  if(inst==='guitarra'&&st.mel){ phrase.forEach(clearTimeout); phrase=[]; let t=0;
    st.mel.forEach(n=>{ bell(n.midi+12, Math.max(.45,n.beats*beat()*1.1), t, .3); t+=n.beats*beat(); }); }
}

/* ---------- songs ---------- */
function loadISong(id){
  stopIDemo(); const list=ISONGS[inst]; isong=list.find(s=>s.id===id)||list[0]; si=0; steps=[];
  if(inst==='xilo'&&!isong.free) steps=notes(isong.melody,isong.lyrics).map(n=>{const b=BARS.find(x=>x.midi===n.midi); return {target:b.id,beats:n.beats,lyric:n.lyric,color:b.color,label:b.name};});
  if(inst==='bateria'&&!isong.free){ const pat=isong.pads.split(/\s+/), ns=notes(isong.melody,isong.lyrics);
    steps=ns.map((n,i)=>{const p=PAD_BY_CODE[(i===ns.length-1&&isong.end)?isong.end:pat[i%pat.length]]; return {target:p.id,beats:n.beats,lyric:n.lyric,color:p.color,label:'',mel:n};}); }
  if(inst==='guitarra'&&!isong.free) steps=isong.steps.map(([ch,mel,ly])=>{const C=CHORD_BY_ID[ch]; return {target:ch,beats:2,lyric:ly||'',color:C.color,label:C.name,mel:mel?notes(mel):null};});
  $('sEm').textContent=isong.emoji; $('sTitle').textContent=isong.title;
  $('listen').hidden=$('restart').hidden=$('slow').hidden=!!isong.free;
  store('pianola-song-'+inst,isong.id);
  $('rail').innerHTML=steps.map((s,i)=>`<div class="bub" id="b${i}" style="--c:${s.color}"><div class="dot">${s.label}</div><div class="ly">${esc(s.lyric)}</div></div>`).join('');
  $('track').classList.toggle('empty',!steps.length);
  renderI();
}
function renderI(){
  if(!isong) return;
  Object.values(elOf).forEach(el=>el.classList.remove('target'));
  const done=si>=steps.length;
  if(!done&&elOf[steps[si].target]) elOf[steps[si].target].classList.add('target');
  steps.forEach((s,i)=>{const b=$('b'+i); b.classList.toggle('done',i<si); b.classList.toggle('cur',i===si);});
  const w=$('track').clientWidth, bw=$('rail').firstElementChild?$('rail').firstElementChild.offsetWidth:76;
  $('rail').style.transform=`translateX(${Math.min(0,w*.3-(Math.min(si,steps.length-1)+.5)*bw)}px)`;
  $('prog').textContent=isong.free?'':`${Math.min(si,steps.length)} / ${steps.length}`;
}
function burst(i){
  const b=$('b'+i); if(!b) return; const r=b.querySelector('.dot').getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
  for(let k=0;k<14;k++) parts.push({kind:'spark',x,y,vx:(Math.random()-.5)*12,vy:(Math.random()-.5)*12,g:.15,r:3+Math.random()*4,c:steps[i].color,a:0,va:0,life:25+Math.random()*12});
  runFx();
}
function startIDemo(){
  audio(); if(idemo){stopIDemo();return;}
  si=0; renderI(); $('listen').classList.add('on'); let i=0;
  const go=()=>{
    if(i>=steps.length){stopIDemo(); si=0; renderI(); return;}
    const st=steps[i]; si=i; renderI(); playStep(st,true); dance(true);
    i++; idemo=setTimeout(go,stepLen(st)*1000);
  };
  idemo=setTimeout(go,150);
}
function stopIDemo(){ if(idemo){clearTimeout(idemo); idemo=null;} $('listen').classList.remove('on'); }
function iPicker(){
  $('cats').innerHTML=''; const g=$('grid'); g.innerHTML='';
  ISONGS[inst].forEach(s=>{const b=document.createElement('button'); b.className='card'+(isong&&isong.id===s.id?' sel':'');
    b.innerHTML=`<span class="em">${s.emoji}</span><span class="t">${esc(s.title)}</span><span class="lg">${esc(s.sub||'')}</span>`;
    b.onclick=()=>{audio(); $('picker').hidden=true; loadISong(s.id);}; g.appendChild(b);});
  $('picker').hidden=false;
}

/* ---------- switching instrument ---------- */
function setInst(id){
  if(!INSTS.find(x=>x.id===id)) id='piano';
  stopDemo(); stopIDemo(); inst=id; store('pianola-inst',id);
  const I=INSTS.find(x=>x.id===id); $('iBtn').textContent=I.em; $('iBtn').setAttribute('aria-label','Instrumento: '+I.name);
  $('app').classList.toggle('alt',id!=='piano');
  if(id==='piano'){ $('monsters').innerHTML=''; $('play').innerHTML=''; elOf={}; let s=null; try{s=localStorage.getItem('piano-song');}catch(e){} loadSong(s||'twinkle'); requestAnimationFrame(sizeSvg); return; }
  $('monsters').innerHTML=monEl(I.dancers[0],'side')+monEl(I.mon)+monEl(I.dancers[1],'side');
  buildPlay(); loadISong(store('pianola-song-'+id)||ISONGS[id][0].id);
}

/* the bar buttons and the celebration work for every instrument */
const P={pick:$('pick').onclick, listen:$('listen').onclick, restart:$('restart').onclick, slow:$('slow').onclick, again:$('again').onclick, more:$('more').onclick};
const alt=()=>inst!=='piano';
$('pick').onclick=()=>{ if(!alt()) return P.pick(); audio(); iPicker(); };
$('listen').onclick=()=>{ if(!alt()) return P.listen(); startIDemo(); };
$('restart').onclick=()=>{ if(!alt()) return P.restart(); audio(); stopIDemo(); si=0; renderI(); };
$('slow').onclick=()=>{ if(!alt()) return P.slow(); audio(); setSlow(!slow); if(idemo){stopIDemo(); startIDemo();} };
$('again').onclick=()=>{ if(!alt()) return P.again(); $('yay').hidden=true; si=0; renderI(); };
$('more').onclick=()=>{ if(!alt()) return P.more(); $('yay').hidden=true; iPicker(); };
const pianoCelebrate=celebrate;
window.celebrate=celebrate=function(){ pianoCelebrate(); if(alt()) party(); };
// the piano redraws itself when its (now hidden) staff resizes; send that to the current instrument instead
const pianoRender=render;
window.render=render=function(){ if(alt()) return renderI(); pianoRender(); };
addEventListener('resize',()=>{ if(alt()) renderI(); });

setInst(store('pianola-inst')||'piano');
})();
