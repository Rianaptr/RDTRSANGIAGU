'use strict';
// v1.4 — Leaflet structure overlays. Data loaded on first activation per group.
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
   const col=esc(c.color),a=esc(c.accent||c.color),b='#222',w='#fff';
   const circle=`<circle cx="20" cy="20" r="14" fill="${col}" stroke="${b}" stroke-width="1.6"/>`;
   const square=`<rect x="5" y="5" width="30" height="30" rx="2" fill="${col}" stroke="${b}" stroke-width="1.4"/>`;
   const path=(d,fill=a,stroke=b,sw=1.3)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
   const text=(v,x=20,y=24,fill=b,size=11)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${fill}" font-size="${size}" font-family="Arial,sans-serif" font-weight="700">${esc(v)}</text>`;
   const bus=path('M10 11Q10 8 14 8H26Q30 8 30 11V27H10Z',a)+path('M13 12H27V19H13Z',w,'none')+`<circle cx="14" cy="28" r="3" fill="${b}"/><circle cx="26" cy="28" r="3" fill="${b}"/>`;
   switch(c.shape){
    case 'circle':return circle;
    case 'circleL':return circle+text('L',20,25,b,14);
    case 'diamond':return path('M20 3L37 20 20 37 3 20Z',col,b,1.6);
    case 'bus':return square+bus;
    case 'busC':return bus+text('C',20,39,a,10);
    case 'ferry':return path('M4 23L36 23 30 31H11Z',a,b)+path('M11 14H29V23H11ZM17 8H23V14H17Z',w,b)+path('M5 34Q10 31 15 34T25 34T35 34','none',a,2)+text('II',20,21,b,9);
    case 'power':return square+path('M23 5L12 22H20L17 35 30 16H22Z',a,b,1);
    case 'tower':return square+path('M20 8L12 32M20 8L28 32M15 24H25M17 18H23M12 32H28','none',a,2.5)+path('M13 14Q7 20 13 26M27 14Q33 20 27 26','none',w,1.8);
    case 'intake':return square+path('M20 9Q9 23 20 29Q31 23 20 9Z',a,b)+path('M8 32Q14 29 20 32T32 32','none',w,2);
    case 'plant':return square+path('M8 18L17 12 26 18V31H8ZM26 22H33V31H26Z',a,b)+path('M12 22H15V27H12ZM20 22H23V27H20Z',w,'none');
    case 'pump':return square+path('M9 26H31M13 26V16Q13 12 17 12H24V19H20V26M24 12H31M28 12V9','none',w,3)+path('M31 20Q26 25 31 29Q36 25 31 20Z',a,b,1);
    case 'ipal':return square+path('M7 12H33V29H7Z',a,b,1)+text('IPAL',20,23,w,9);
    case 'wastewater':return square+path('M8 12H32V27Q20 34 8 27Z',a,b)+path('M10 22Q15 18 20 22T30 22','none',w,2);
    case 'recycle':return square+path('M13 14L20 7 27 15 23 15 27 22 32 16 30 29 17 29 20 25 12 25 9 31 5 20 14 13 14 18 20 18','none',a,3);
    case 'evac':case 'evacBox':return (c.shape==='evacBox'?square:'')+path('M9 20L20 9 31 20H26V31H14V20Z',a,b)+path('M20 15V26M15 21L20 26 25 21','none',w,2);
    default:return square+text(c.label||'•');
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
