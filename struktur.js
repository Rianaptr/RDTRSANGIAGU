'use strict';
// v1.4.2 — Leaflet structure overlays. Data loaded on first activation per group.
window.initRDTRStructure=function(map,L,clearSelection){
 const root=document.getElementById('structureGroups'),config=window.RDTR_STRUCTURE_CONFIG;
 if(!root||!Array.isArray(config))return;
 const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const valid=v=>v!=null&&String(v).trim()!==''&&!/^(tidak\s+ada|nihil|null|none|n\/a|[-–—]+)$/i.test(String(v).trim());
 const paneLine=map.createPane('rdtrStructureLines');paneLine.style.zIndex=470;paneLine.style.pointerEvents='none';
 const panePoint=map.createPane('rdtrStructurePoints');panePoint.style.zIndex=480;panePoint.style.pointerEvents='none';
 // SVG line renderer keeps pointer hits limited to paths, so zone clicks still work.
 const renderer=L.svg({pane:'rdtrStructureLines',padding:.25});
 const states=[];
 function pointArtwork(c){
   const col=esc(c.color),a=esc(c.accent||c.color),b='#222',g='#7f7f7f',w='#fff';
   const circle=(fill=col,stroke=b,sw=1.6,r=13)=>`<circle cx="20" cy="20" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
   const square=(fill=col,stroke=g,sw=1.2,rx=1.5)=>`<rect x="6" y="6" width="28" height="28" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
   const path=(d,fill='none',stroke=b,sw=1.4)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
   const text=(v,x=20,y=24,fill=b,size=11,weight=700)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${fill}" font-size="${size}" font-family="Arial,sans-serif" font-weight="${weight}">${esc(v)}</text>`;
   const line=(x1,y1,x2,y2,stroke=b,sw=1.5)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"/>`;
   if(c.shape==='circle'){
     if(c.label==='SPPK') return circle('#f7c400','#555',1.4,12);
     return circle('#ff6a00','#555',1.4,12.8);
   }
   if(c.shape==='circleL'){
     return circle('#f1f63a','#555',1.4,9.5)+text('L',20,24,'#111',9,700);
   }
   switch(c.shape){
    case 'busC':
      return text('C',9,10,'#8f71d8',10,700)+line(6,16,34,16,'#8f71d8',1.2)+square('#ffffff','#999',1.1,1)
        +path('M10 17H30V24H10Z','#ffffff','#6f6f6f',1.1)+line(10,21,30,21,'#6f6f6f',1)
        +line(13,24,13,29,'#6f6f6f',1)+line(27,24,27,29,'#6f6f6f',1)+line(8,29,32,29,'#6f6f6f',1);
    case 'bus':
      return square('#ffffff','#999',1.1,1)
        +path('M10 12H30Q31 12 31 13V27Q31 28 30 28H10Q9 28 9 27V13Q9 12 10 12Z','#e53935','#b71c1c',1)
        +path('M12 14H28V20H12Z','#ffffff','#ffffff',0.8)
        +line(12,22,28,22,'#ffffff',1)+line(12,24,28,24,'#ffffff',1)
        +`<circle cx="14" cy="28" r="2.2" fill="#333"/><circle cx="26" cy="28" r="2.2" fill="#333"/>`;
    case 'ferry':
      return path('M20 8V28','#cf4e4e', '#cf4e4e',1.7)+path('M14 14H26','#cf4e4e','#cf4e4e',1.7)
        +path('M10 18Q20 31 30 18','#cf4e4e','#cf4e4e',1.7)+path('M12 24Q16 29 20 32Q24 29 28 24','#cf4e4e','#cf4e4e',1.7)
        +path('M7 34Q12 31 17 34T27 34T33 34','none','#cf4e4e',1.4);
    case 'power':
      return path('M20 8L32 14V31H8V14Z','#f7b218','#9b6f00',1.2)+path('M14 31V18H26V31','#fff','#9b6f00',1.1)
        +path('M18 18V12H22V18','none','#9b6f00',1.2);
    case 'diamond':
      if(c.label==='TK'){
        return line(20,8,20,21,'#ff2ace',2)+`<circle cx="20" cy="8" r="2.4" fill="#ff2ace"/>`+`<circle cx="20" cy="24" r="3" fill="#ff2ace"/>`;
      }
      return path('M20 7L24 18H20L24 18 17 33H20L16 22H20Z','#28b8ff','#28b8ff',1.4);
    case 'tower':
      return path('M13 32L20 10 27 32','#7fbf40','#4d8e1e',1.4)+line(16,25,24,25,'#7fbf40',1.4)+line(17,20,23,20,'#7fbf40',1.4)
        +line(14,28,26,28,'#7fbf40',1.4)+line(20,10,20,32,'#4d8e1e',1.2);
    case 'intake':
      return square('#2d6fdb','#2d6fdb',1.2,1)+path('M20 11Q14 18 14 23A6 6 0 0 0 26 23Q26 18 20 11Z','#ffffff','#ffffff',0.8);
    case 'plant':
      return square('#72a6f8','#2d6fdb',1.2,1)+path('M20 11Q14 18 14 23A6 6 0 0 0 26 23Q26 18 20 11Z','#0a58c9','#0a58c9',0.8)
        +path('M18 22C19 18 21 18 22 22','#ffffff','#ffffff',0.8);
    case 'pump':
      return circle('#24b7e7','#24b7e7',1.2,12)+path('M20 10Q13 19 13 24A7 7 0 0 0 27 24Q27 19 20 10Z','#ffffff','#ffffff',0.8)
        +path('M18 23C19 19 21 19 22 23','#24b7e7','#24b7e7',0.8);
    case 'ipal':
      if(c.label==='ND') return square('#ffffff','#b9b0a0',1.1,1)+text('PAL',20,23,'#a89d89',8,700);
      return square('#f2d85a','#b98a16',1.1,1)+text('PAL',20,23,'#9a6d00',8,700);
    case 'wastewater':
      return circle('#b67a12','#8c5a06',1.1,10)+path('M20 11A9 9 0 0 1 29 20H24A4 4 0 0 0 20 16Z','#ffffff','#ffffff',0.8)
        +path('M29 20A9 9 0 0 1 20 29V24A4 4 0 0 0 24 20Z','#ffffff','#ffffff',0.8)
        +path('M20 29A9 9 0 0 1 11 20H16A4 4 0 0 0 20 24Z','#ffffff','#ffffff',0.8)
        +path('M11 20A9 9 0 0 1 20 11V16A4 4 0 0 0 16 20Z','#ffffff','#ffffff',0.8);
    case 'recycle':
      return square('#ffffff','#b7a35c',1.1,1)
        +path('M14 17L18 11 21 16H18L20 19 24 17 23 24 16 24 18 21 15 19 12 23 10 17 14 14Z','none','#43b02a',2.1);
    case 'evac':
      return square('#ff2ace','#ff2ace',1.1,1)+path('M20 11L29 28H11Z','#ffffff','#ffffff',0.9)+path('M20 16V22M20 25V25.5','none','#ff2ace',1.8);
    case 'evacBox':
      return square('#ffffff','#ff2ace',1.1,1)+path('M20 11L29 28H11Z','#ffffff','#ff2ace',1.5)+path('M20 16V22M20 25V25.5','none','#ff2ace',1.8);
    default:
      return square('#ffffff','#999',1.1,1)+text(c.label||'•',20,24,'#333',10,700);
   }
 }
 function motifArtwork(c){
   const a=esc(c.accent||c.color),col=esc(c.color);switch(c.motif){
    case 'square':return `<rect x="-2.5" y="-2.5" width="5" height="5" fill="${a}" stroke="#fff" stroke-width=".5"/>`;
    case 'squareDot':return `<rect x="-4" y="-2" width="4" height="4" fill="${a}"/><circle cx="4" cy="0" r="2.2" fill="#eee" stroke="${col}" stroke-width=".8"/>`;
    case 'diamond':return `<path d="M-3 0L0 -3 3 0 0 3Z" fill="${a}" stroke="#fff" stroke-width=".5"/>`;
    case 'arrow':case 'arrowDot':return `<path d="M-4 -3L2 0 -4 3" fill="none" stroke="${col}" stroke-width="1.5"/>${c.motif==='arrowDot'?`<circle cx="5" cy="0" r="1.6" fill="#fff" stroke="${col}"/>`:''}`;
    case 'pipe':return `<path d="M-4 -3V3M4 -3V3M-4 0H4" fill="none" stroke="${col}" stroke-width="1.3"/>`;
    case 'drain':return `<path d="M-4 -3L2 0 -4 3" fill="none" stroke="${col}" stroke-width="1.7"/>`;
    case 'coast':return `<path d="M-4 0L0 -4 4 0" fill="none" stroke="${col}" stroke-width="1.7"/>`;
    default:return '';
   }
 }
 function symbol(c){
   if(c.kind==='point'){const size=c.size||30;return `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">${pointArtwork(c)}</svg>`;}
   const base=c.motif==='drain'?'':`<line x1="2" y1="13" x2="38" y2="13" stroke="${esc(c.color)}" stroke-width="${c.weight}" stroke-dasharray="${esc(c.dash)}" stroke-linecap="butt"/>`;
   const motif=c.motif?[8,20,32].map(x=>`<g transform="translate(${x} 13)">${motifArtwork(c)}</g>`).join(''):'';
   return `<svg viewBox="0 0 40 26" width="40" height="26" aria-hidden="true">${base}${motif}</svg>`;
 }
 // Repeated SVG motifs use the same artwork as the legend. Decoration is noninteractive.
 function decorate(layer,c){
   if(!c.motif)return;
   let group=null,frame=0;const ns='http://www.w3.org/2000/svg';
   function clear(){if(group){group.remove();group=null;}}
   function draw(){frame=0;clear();const el=layer.getElement&&layer.getElement();if(!el||!el.parentNode||!map.hasLayer(layer))return;
    let len;try{len=el.getTotalLength();}catch(_){return;}if(!Number.isFinite(len)||len<4)return;
    group=document.createElementNS(ns,'g');group.setAttribute('class','rdtr-line-motif');group.setAttribute('aria-hidden','true');group.setAttribute('pointer-events','none');
    const step=Math.max(c.motif==='drain'?13:22,len/160),start=Math.min(len/2,step/2);
    let html='';for(let d=start;d<len;d+=step){const pt=el.getPointAtLength(d),next=el.getPointAtLength(Math.min(len,d+1));const ang=Math.atan2(next.y-pt.y,next.x-pt.x)*180/Math.PI;html+=`<g transform="translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${ang.toFixed(1)})">${motifArtwork(c)}</g>`;}
    group.innerHTML=html;el.parentNode.insertBefore(group,el.nextSibling);
   }
   function schedule(){if(frame)cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);}
   layer.on('add',()=>{map.on('zoomend moveend resize',schedule);schedule();});layer.on('remove',()=>{map.off('zoomend moveend resize',schedule);if(frame)cancelAnimationFrame(frame);frame=0;clear();});
 }
 function popup(g,c,f,e){
   const p=f.properties,loc=e.latlng;
   const info=[[g.id==='pusat'?'Kelompok':'Sistem',g.name],['Status',p.STTS||p.STATUS],[g.id==='pusat'?'Nama pusat pelayanan':'Keterangan',p.REMARK],['Sumber',p.SUMBER],['Koordinat',`${loc.lat.toFixed(6)}, ${loc.lng.toFixed(6)}`]];
   const rows=info.filter(r=>valid(r[1])).map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join('');
   clearSelection();
   L.popup({className:'rdtr-popup structure-popup',minWidth:Math.min(215,Math.max(130,map.getSize().x-90)),maxWidth:Math.max(130,Math.min(315,map.getSize().x-80)),maxHeight:Math.max(75,Math.min(390,Math.floor(map.getSize().y*.48))),autoPanPadding:[18,18]})
    .setLatLng(loc).setContent(`<div class="structure-popup-tag">${symbol(c)}<span>Rencana Struktur Ruang</span></div><h2>${esc(p.NAMOBJ)}</h2><dl class="details">${rows}</dl>`).openOn(map);
 }
 function layerFor(g,c,features){
   return L.geoJSON({type:'FeatureCollection',features:features.filter(f=>f.category===c.id)},{
    pane:c.kind==='point'?'rdtrStructurePoints':'rdtrStructureLines',renderer,style:{color:c.color,weight:c.weight,opacity:c.motif==='drain'?.01:.96,dashArray:c.dash||null,lineCap:'butt',lineJoin:'round',className:'rdtr-structure-line',bubblingMouseEvents:false},
    pointToLayer:(f,latlng)=>L.marker(latlng,{pane:'rdtrStructurePoints',icon:L.divIcon({className:'rdtr-structure-marker',html:symbol(c),iconSize:[c.size||30,c.size||30],iconAnchor:[(c.size||30)/2,(c.size||30)/2]}),title:(g.id==='pusat'?f.properties.REMARK:f.properties.NAMOBJ),alt:(g.id==='pusat'?f.properties.REMARK:f.properties.NAMOBJ),keyboard:true,bubblingMouseEvents:false}),
    onEachFeature:(f,layer)=>{layer.on('click',e=>popup(g,c,f,e));if(c.kind==='line')decorate(layer,c);}
   });
 }
 function load(state){
  if(state.dataset)return Promise.resolve(state.dataset);
  if(state.promise)return state.promise;
  state.promise=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');let timer;
   function end(ok){clearTimeout(timer);tag.onload=tag.onerror=null;tag.remove();const d=window.RDTR_STRUCTURE_DATA&&window.RDTR_STRUCTURE_DATA[state.g.id];if(ok&&d&&Array.isArray(d.features))resolve(d);else reject(new Error('Data struktur ruang gagal dimuat'));}
   tag.src=state.g.file;tag.onload=()=>end(true);tag.onerror=()=>end(false);timer=setTimeout(()=>end(false),20000);document.head.appendChild(tag);
  }).then(d=>{state.dataset=d;return d;}).finally(()=>{state.promise=null;});
  return state.promise;
 }
 function status(state){
  const n=state.items.filter(x=>x.cb.checked).length;
  state.master.checked=n===state.items.length;state.master.indeterminate=n>0&&n<state.items.length;
  state.count.textContent=`${n}/${state.items.length}`;
  document.getElementById('structureActive').textContent=`${states.reduce((n,s)=>n+s.items.filter(i=>i.cb.checked).length,0)} jenis aktif`;
 }
 async function sync(state){
  const revision=++state.revision;status(state);
  for(const i of state.items)if(!i.cb.checked&&i.layer&&map.hasLayer(i.layer))map.removeLayer(i.layer);
  if(!state.items.some(i=>i.cb.checked)){state.message.textContent='';return;}
  state.message.textContent=state.dataset?'':'Memuat jaringan…';
  try{
    const d=await load(state);if(revision!==state.revision)return;
    for(const i of state.items){
     if(i.cb.checked){if(!i.layer)i.layer=layerFor(state.g,i.c,d.features);if(!map.hasLayer(i.layer))i.layer.addTo(map);}
     else if(i.layer&&map.hasLayer(i.layer))map.removeLayer(i.layer);
    }
    state.message.textContent='';
  }catch(err){if(revision!==state.revision)return;state.items.forEach(i=>{i.cb.checked=false;if(i.layer&&map.hasLayer(i.layer))map.removeLayer(i.layer);});status(state);state.message.textContent='Gagal memuat. Centang kembali untuk mencoba.';}
 }
 for(const g of config){
  const wrapper=document.createElement('div');wrapper.className='structure-group';
  const heading=document.createElement('div');heading.className='structure-heading';
  const master=document.createElement('input');master.type='checkbox';master.setAttribute('aria-label','Aktifkan semua '+g.name);
  const btn=document.createElement('button');btn.type='button';btn.className='structure-expand';btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-controls','structure-'+g.id);
  const name=document.createElement('span');name.textContent=g.name;const count=document.createElement('span');count.className='structure-count';const caret=document.createElement('span');caret.className='structure-caret';caret.textContent='▾';btn.append(name,count,caret);heading.append(master,btn);
  const children=document.createElement('div');children.className='structure-children';children.id='structure-'+g.id;children.hidden=true;
  const message=document.createElement('div');message.className='structure-message';message.setAttribute('role','status');
  const state={g,master,count,message,items:[],revision:0,promise:null,dataset:null};states.push(state);
  for(const c of g.categories){
    const label=document.createElement('label');label.className='structure-row';const cb=document.createElement('input');cb.type='checkbox';const sym=document.createElement('span');sym.className='structure-symbol';sym.innerHTML=symbol(c);const name=document.createElement('span');name.className='structure-name';name.textContent=c.name;const n=document.createElement('span');n.className='structure-feature-count';n.textContent=c.count;label.append(cb,sym,name,n);children.append(label);state.items.push({c,cb,layer:null});cb.addEventListener('change',()=>{clearSelection();sync(state);});
  }
  master.addEventListener('change',()=>{clearSelection();state.items.forEach(i=>i.cb.checked=master.checked);sync(state);});
  btn.addEventListener('click',()=>{children.hidden=!children.hidden;btn.setAttribute('aria-expanded',String(!children.hidden));caret.textContent=children.hidden?'▾':'▴';});
  wrapper.append(heading,children,message);root.append(wrapper);status(state);
 }
 document.getElementById('structureOff').addEventListener('click',()=>{clearSelection();for(const s of states){s.items.forEach(i=>i.cb.checked=false);sync(s);}});
 window.rdtrStructureQA={states,config,sync};
};
