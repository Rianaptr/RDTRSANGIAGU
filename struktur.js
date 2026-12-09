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
 function symbol(c){
   if(c.radius){const r=c.radius;return `<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><circle cx="20" cy="20" r="${r}" fill="white" stroke="${esc(c.color)}" stroke-width="2"/><circle cx="20" cy="20" r="${r-4}" fill="${esc(c.color)}"/><text x="20" y="20.5" text-anchor="middle" dominant-baseline="middle" fill="white" font-size="${c.label==='PPL'?6:8}" font-weight="800">${esc(c.label)}</text></svg>`;}
   return c.kind==='point'?`<svg viewBox="0 0 32 26" width="32" height="26" aria-hidden="true"><rect x="3" y="2" width="26" height="22" rx="4" fill="${esc(c.color)}" stroke="white" stroke-width="2"/><text x="16" y="13.5" text-anchor="middle" dominant-baseline="middle" fill="white" font-size="10" font-weight="800">${esc(c.label)}</text></svg>`:`<svg viewBox="0 0 32 26" width="32" height="26" aria-hidden="true"><line x1="2" y1="13" x2="30" y2="13" stroke="${esc(c.color)}" stroke-width="${c.weight}" stroke-dasharray="${esc(c.dash)}" stroke-linecap="round"/></svg>`;
 }
 function popup(g,c,f,e){
   const p=f.properties,loc=e.latlng;
   const info=[['Sistem',g.name],['Status',p.STTS||p.STATUS],[g.id==='pusat'?'Nama pusat pelayanan':'Keterangan',p.REMARK],['Sumber',p.SUMBER],['Koordinat',`${loc.lat.toFixed(6)}, ${loc.lng.toFixed(6)}`]];
   const rows=info.filter(r=>valid(r[1])).map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join('');
   clearSelection();
   L.popup({className:'rdtr-popup structure-popup',minWidth:Math.min(215,Math.max(130,map.getSize().x-90)),maxWidth:Math.max(130,Math.min(315,map.getSize().x-80)),maxHeight:Math.max(75,Math.min(390,Math.floor(map.getSize().y*.48))),autoPanPadding:[18,18]})
    .setLatLng(loc).setContent(`<div class="structure-popup-tag">${symbol(c)}<span>Rencana Struktur Ruang</span></div><h2>${esc(p.NAMOBJ)}</h2><dl class="details">${rows}</dl>`).openOn(map);
 }
 function layerFor(g,c,features){
   return L.geoJSON({type:'FeatureCollection',features:features.filter(f=>f.category===c.id)},{
    pane:c.kind==='point'?'rdtrStructurePoints':'rdtrStructureLines',renderer,style:{color:c.color,weight:c.weight,opacity:.96,dashArray:c.dash||null,lineCap:'round',lineJoin:'round',className:'rdtr-structure-line',bubblingMouseEvents:false},
    pointToLayer:(f,latlng)=>L.marker(latlng,{pane:'rdtrStructurePoints',icon:L.divIcon({className:'rdtr-structure-marker',html:symbol(c),iconSize:c.radius?[40,40]:[32,26],iconAnchor:c.radius?[20,20]:[16,13]}),title:(g.id==='pusat'?f.properties.REMARK:f.properties.NAMOBJ),alt:(g.id==='pusat'?f.properties.REMARK:f.properties.NAMOBJ),keyboard:true,bubblingMouseEvents:false}),
    onEachFeature:(f,layer)=>{layer.on('click',e=>popup(g,c,f,e));}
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
