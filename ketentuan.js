'use strict';
// v1.5.2 — source tables, no inferred road class or parcel-level permission.
(()=>{
 const db=window.RDTR_KETENTUAN;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const intensityLabels=['KDB maks. (%)','KLB maks.','KDH min. (%)'];
 const buildingLabels=['Tinggi maks. (m)','Jumlah lantai maks.','GSB min. (m)','Jarak bebas antarbangunan (m)'];
 let zone='',provisions=[];
 function table(values,labels){return `<table class="pz-table"><thead><tr><th scope="col">Ketentuan</th>${['Kolektor','Lokal','Lingkungan'].map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${labels.map((label,i)=>`<tr><th scope="row">${esc(label)}</th>${values[i].map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;}
 function notes(key){return `<details class="pz-notes"><summary>Keterangan dan dasar pengaturan</summary><ol>${db.notes[key].map(n=>`<li>${esc(n)}</li>`).join('')}</ol></details><p class="itbx-source">Sumber: ${esc(db.sources[key])}.</p>`;}
 function warning(list){return list.length?'<p class="pz-warning">Lokasi memiliki Ketentuan Khusus. Nilai dasar ini dapat diperketat oleh ketentuan tersebut; lihat dokumen lengkap sebelum penerapan.</p>':'';}
 function show(tab){const item=db.zones[zone],matrix=document.getElementById('pzMatrix'),other=document.getElementById('pzOther');if(!matrix||!other)return;matrix.hidden=tab!=='itbx';other.hidden=tab==='itbx';document.querySelectorAll('[data-pz-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pzTab===tab)));if(tab==='itbx')return;
  if(!item){other.innerHTML='<p>Data subzona belum tersedia.</p>';return;}
  switch(tab){
   case 'intensitas':other.innerHTML=`<h3>Intensitas Pemanfaatan Ruang</h3>${table(item.intensitas,intensityLabels)}${warning(provisions)}${notes(tab)}`;break;
   case 'bangunan':other.innerHTML=`<h3>Ketentuan Tata Bangunan</h3>${table(item.bangunan,buildingLabels)}${warning(provisions)}${notes(tab)}`;break;
   case 'sapras':other.innerHTML=`<h3>Ketentuan Prasarana dan Sarana Minimal</h3>${item.sapras.map(s=>`<section class="pz-sapras"><h4>${esc(s.category)}</h4>${s.numbered?`<ol>${s.items.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>`:s.items.map(t=>`<p>${esc(t)}</p>`).join('')}</section>`).join('')}${notes(tab)}`;break;
  }
 }
 function context(code,list=[]){zone=code;provisions=Array.isArray(list)?list:[];show('itbx');}
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-pz-tab]');if(b){show(b.dataset.pzTab);}});
 window.RDTRZoning={context,show,table};
})();
