'use strict';
// RDTR Sangia–Gu v1.6. All map operations use Leaflet 1.9.4.
(() => {
const $=id=>document.getElementById(id);
const D=window.RDTR_DATA, S=window.SIMBOLOGI;
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>v==null||v===''?'—':Number(v).toLocaleString('id-ID',{maximumFractionDigits:4});
const notice=$('mapNotice');
if(!window.L||!D||!S){notice.textContent='Leaflet atau data RDTR gagal dimuat. Periksa koneksi internet dan kelengkapan file, lalu muat ulang halaman.';notice.hidden=false;return;}
const map=L.map('map',{zoomControl:false, minZoom:8,maxZoom:20, attributionControl:true, tapHold:true, touchZoom:true});
map.attributionControl.setPrefix('<a href="https://leafletjs.com/" target="_blank" rel="noopener">Leaflet</a>');
map.attributionControl.addAttribution('Data RDTR WP Sangia–Gu');
L.control.scale({position:'bottomleft',imperial:false,maxWidth:100}).addTo(map);
// Dedicated Leaflet panes preserve overlay ordering regardless of layer toggles.
for(const [name,z] of [['rdtrZone',410],['rdtrBlock',420],['rdtrSWP',430],['rdtrWP',440],['rdtrHighlight',450],['rdtrLabels',460]]){
  const p=map.createPane(name);p.style.zIndex=z;
  if(name!=='rdtrZone')p.style.pointerEvents='none';
}
// Leaflet's own Canvas renderer (not the previous custom map engine).
const renderers={};for(const p of ['rdtrZone','rdtrBlock','rdtrSWP','rdtrWP','rdtrHighlight'])renderers[p]=L.canvas({pane:p,padding:.2});
let opacity=Number($('opacity').value)/100,active=new Set(Object.keys(S)),selected=null,gps=null;
let currentBase=null,baseToken=0;
const bases={
 osm:L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxNativeZoom:19,maxZoom:20,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>'}),
 sat:L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:19,maxZoom:20,attribution:'Tiles © Esri — Esri, Maxar, Earthstar Geographics, and the GIS User Community'})
};
function setBase(key){
  baseToken++;const token=baseToken;
  if(currentBase){currentBase.off('loading');currentBase.off('tileerror');currentBase.off('tileload');map.removeLayer(currentBase);}
  notice.hidden=true;currentBase=bases[key]||null;if(!currentBase)return;
  let errors=0,loaded=0;
  currentBase.on('loading',()=>{errors=0;loaded=0;notice.hidden=true;});
  currentBase.on('tileerror',()=>{if(token===baseToken&&++errors>0&&loaded===0){notice.textContent='Peta dasar belum tersedia. Data RDTR tetap dapat digunakan.';notice.hidden=false;}});
  currentBase.on('tileload',()=>{if(token===baseToken){loaded++;notice.hidden=true;}});
  currentBase.addTo(map);
}
const styleZone=f=>({color:'#46545c',opacity:.45,weight:.65,fillColor:(S[f.properties.KODSZN]||{}).color||'#bbb',fillOpacity:opacity});
// Group applicable special provisions under one label; never display empty categories.
function specialProvisions(p){
 const values=[];
 for(const key of ['KSMPDN_1','KRB','TEB','CAGBUD']){
  for(const part of String(p[key]??'').split(',')){
   const value=part.trim();
   if(!value||/^(tidak\s+ada|nihil|null|none|n\/a|[-–—]+)$/i.test(value))continue;
   if(!values.some(v=>v.toLowerCase()===value.toLowerCase()))values.push(value);
  }
 }
 return values;
}
// Public consultation: build a pre-filled responder URL from the clicked location.
// No response is submitted, and no personal information is collected by this site.
function feedbackURL(p,latlng,provisions){
 const url=new URL('https://docs.google.com/forms/d/e/1FAIpQLSeqy41nWGSwEUp2ILJ2_r8tvwSfBEucOSRrsvXmSOBf4Dxq5w/viewform');
 url.searchParams.set('usp','pp_url');
 const fields={
  '805672950':latlng.lat.toFixed(6),'457318491':latlng.lng.toFixed(6),
  '567859327':p.KECAMATAN,'1672234365':p.DESKEL,'769668087':p.SWP,
  '1068560257':p.BLOK,'1897984075':p.JNSPR,'812376463':p.NAMZON,
  '479357511':p.NAMSZN,'2127875567':p.KODSZN,
  '876893216':provisions.join('; ')||'Tidak Ada'
 };
 for(const [id,value] of Object.entries(fields)){
  const text=String(value??'').trim();
  url.searchParams.set('entry.'+id,text||'Tidak tersedia');
 }
 return url.toString();
}
function popupHTML(p,latlng){
 const info=[['Jenis',p.JNSPR],['Zona',p.NAMZON],['Kecamatan',p.KECAMATAN],['Desa/Kelurahan',p.DESKEL],['SWP',p.SWP],['Blok',p.BLOK],['Luas',fmt(p.LUAS)+' ha'],['Koordinat',`${latlng.lat.toFixed(6)}, ${latlng.lng.toFixed(6)}`]];
 const rows=info.filter(a=>a[1]!=null&&a[1]!=='').map(a=>`<dt>${esc(a[0])}</dt><dd>${esc(a[1])}</dd>`).join('');
 const provisions=specialProvisions(p);
 const special=provisions.length>1?`<ul class="special-values">${provisions.map(v=>`<li>${esc(v)}</li>`).join('')}</ul>`:esc(provisions[0]||'Tidak Ada');
 const remark=p.REMARK!=null&&String(p.REMARK).trim()?`<dt>Keterangan</dt><dd>${esc(p.REMARK)}</dd>`:'';
 return `<span class="chip" style="background:${(S[p.KODSZN]||{}).color||'#eee'}">${esc(p.KODSZN)}</span><h2>${esc(p.NAMSZN)}</h2><dl class="details">${rows}<dt>Ketentuan Khusus</dt><dd>${special}</dd>${remark}</dl><button type="button" class="itbx-open" data-itbx-zone="${esc(p.KODSZN)}" data-special="${esc(JSON.stringify(provisions))}">Lihat Ketentuan Zonasi</button><a class="feedback-open" href="${esc(feedbackURL(p,latlng,provisions))}" target="_blank" rel="noopener noreferrer">Beri Masukan di Lokasi Ini</a>`;
}
const highlight=L.geoJSON(null,{pane:'rdtrHighlight',renderer:renderers.rdtrHighlight,interactive:false,style:{color:'#203345',weight:2.5,fill:false}}).addTo(map);
function clearSelection(){selected=null;highlight.clearLayers();map.closePopup();}
map.on('popupclose',()=>{selected=null;highlight.clearLayers();});
const zones=L.geoJSON(D.polaruang,{pane:'rdtrZone',renderer:renderers.rdtrZone,style:styleZone,onEachFeature(f,layer){
 layer.on('click',e=>{map.closePopup();highlight.clearLayers();highlight.addData(f);selected=layer;
 L.popup({className:'rdtr-popup',minWidth:Math.min(215,Math.max(130,map.getSize().x-90)),maxWidth:Math.max(130,Math.min(315,map.getSize().x-80)),maxHeight:Math.max(75,Math.min(390,Math.floor(map.getSize().y*.48))),autoPanPadding:[18,18]})
 .setLatLng(e.latlng).setContent(popupHTML(f.properties,e.latlng)).openOn(map);});
}});
const zoneLayers=zones.getLayers();
function filterZones(){clearSelection();for(const layer of zoneLayers){const show=active.has(layer.feature.properties.KODSZN);if(show&&!zones.hasLayer(layer))zones.addLayer(layer);else if(!show&&zones.hasLayer(layer))zones.removeLayer(layer);}}
function boundary(key,pane,style){return L.geoJSON(D[key],{pane,renderer:renderers[pane],interactive:false,style:{...style,fill:false}});}
const wp=boundary('wp','rdtrWP',{color:'#233445',weight:2.6});
const swp=boundary('swp','rdtrSWP',{color:'#253e55',weight:2,dashArray:'8 5'});
const blok=boundary('blok','rdtrBlock',{color:'#6b367b',weight:1.3,dashArray:'4 3'});
function makeLabels(key,field,cls){const group=L.layerGroup();for(const f of D[key].features){const p=f.properties;if(!p._label)continue;L.marker(p._label,{pane:'rdtrLabels',interactive:false,keyboard:false,icon:L.divIcon({className:`rdtr-label ${cls}`,html:esc(p[field]||''),iconSize:[100,20],iconAnchor:[50,10]})}).addTo(group);}return group;}
const swpLabels=makeLabels('swp','SWP',''),blockLabels=makeLabels('blok','BLOK','block-label');
const layers={wp,swp,blok,polaruang:zones};
function toggle(layer,show){if(show&&!map.hasLayer(layer))layer.addTo(map);else if(!show&&map.hasLayer(layer))map.removeLayer(layer);}
function updateLabels(){toggle(swpLabels,$('swp').checked);toggle(blockLabels,$('blok').checked&&map.getZoom()>=13);}
for(const [key,layer] of Object.entries(layers)){
 toggle(layer,$(key).checked);$(key).onchange=()=>{clearSelection();toggle(layer,$(key).checked);updateLabels();};
}
map.on('zoomend',updateLabels);
function fit(){clearSelection();map.fitBounds(wp.getBounds(),{padding:[24,24],maxZoom:17});}
$('home').onclick=fit;$('zoomIn').onclick=()=>map.zoomIn();$('zoomOut').onclick=()=>map.zoomOut();
$('opacity').oninput=()=>{opacity=Number($('opacity').value)/100;$('opacityValue').textContent=$('opacity').value+'%';for(const layer of zoneLayers)layer.setStyle(styleZone(layer.feature));};
map.on('mousemove',e=>{$('coords').textContent=`${e.latlng.lat.toFixed(6)}, ${e.latlng.lng.toFixed(6)} · WGS 84`;});
for(const el of document.querySelectorAll('[name=base]'))el.onchange=()=>{if(el.checked)setBase(el.value);};
const legend=$('legend');
for(const group of ['Zona Lindung','Zona Budi Daya']){
 const g=document.createElement('div');g.className='legend-group';g.textContent=group;legend.append(g);
 for(const [code,s] of Object.entries(S).filter(([k,v])=>v.group===group).sort(([a],[b])=>a.localeCompare(b,'id',{numeric:true}))){
  const lab=document.createElement('label');lab.className='legend-row';const cb=document.createElement('input');cb.type='checkbox';cb.checked=true;cb.dataset.code=code;cb.onchange=()=>{cb.checked?active.add(code):active.delete(code);filterZones();};
  const sw=document.createElement('span');sw.className='swatch';sw.style.background=s.color;const c=document.createElement('span');c.className='legend-code';c.textContent=code;const name=document.createElement('span');name.textContent=s.name;lab.append(cb,sw,c,name);legend.append(lab);
 }
}
$('showAll').onclick=()=>{active=new Set(Object.keys(S));legend.querySelectorAll('input').forEach(x=>x.checked=true);filterZones();};
const media=window.matchMedia('(max-width:700px)');
function resizeMap(){requestAnimationFrame(()=>map.invalidateSize({pan:false}));}
function setPanel(show){$('panel').classList.toggle('hidden-panel',!show);$('togglePanel').setAttribute('aria-expanded',String(show));resizeMap();}
$('togglePanel').onclick=()=>setPanel($('panel').classList.contains('hidden-panel'));
$('closePanel').onclick=()=>setPanel(false);
setPanel(!media.matches);
const screenChange=()=>setPanel(!media.matches);if(media.addEventListener)media.addEventListener('change',screenChange);else if(media.addListener)media.addListener(screenChange);
const dialog=$('guideDialog');$('guide').onclick=()=>{if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');};$('closeGuide').onclick=()=>{if(dialog.close)dialog.close();else dialog.removeAttribute('open');};
const dm=$('detailMode');dm.textContent=window.RDTR_MOBILE?'Mode HP: geometri tampilan disederhanakan 0,5 m; luas/atribut asli.':'Mode detail asli.';const a=document.createElement('a');a.href=window.RDTR_MOBILE?'?detail=full':'?detail=mobile';a.textContent=window.RDTR_MOBILE?'Buka detail asli (lebih berat)':'Gunakan mode ringan';dm.append(document.createElement('br'),a);
$('gps').onclick=()=>{if(!navigator.geolocation){alert('GPS tidak tersedia.');return;}navigator.geolocation.getCurrentPosition(p=>{const latlng=[p.coords.latitude,p.coords.longitude];clearSelection();if(gps)map.removeLayer(gps);gps=L.circleMarker(latlng,{radius:8,color:'white',weight:3,fillColor:'#0873d7',fillOpacity:1}).addTo(map).bindPopup('Lokasi saya');map.setView(latlng,16);},()=>alert('Lokasi tidak dapat diperoleh. Izinkan akses lokasi dan gunakan HTTPS/localhost.'),{enableHighAccuracy:true,timeout:10000});};
if(window.ResizeObserver)new ResizeObserver(resizeMap).observe($('map'));window.addEventListener('resize',resizeMap);window.addEventListener('orientationchange',()=>setTimeout(resizeMap,250));
fit();updateLabels();setBase(document.querySelector('[name=base]:checked').value);
if(window.initRDTRStructure)window.initRDTRStructure(map,L,clearSelection);
window.rdtrQA={map,layers,zones,zoneLayers,fit,version:L.version};$('loadStatus').hidden=true;
})();
