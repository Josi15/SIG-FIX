const F = GEO.features, P = f => f.properties;
const nf = new Intl.NumberFormat('id-ID'), n1 = new Intl.NumberFormat('id-ID',{minimumFractionDigits:1,maximumFractionDigits:1});
const $ = id => document.getElementById(id);
const COL = ['#73b3d8','#2879b9','#08306b'];            // palet biru untuk peta
const BCOL = ['#2e7d9a','#dfa02f','#c2392b'];           // warna batang grafik: rendah biru, sedang kuning, tinggi merah (sesuai Gambar 2 dan 4 naskah)
F.forEach(f=>{const p=P(f);p.pps=p.pd/p.sekolah;p.gps=p.gtk/p.sekolah});
const KLS = ['Rendah','Sedang','Tinggi'];
const IND = {
  sekolah:{tab:'Sekolah',t:'Layer Sekolah',kol:'Jumlah Sekolah',u:'sekolah',d:0,
    narr:'Karimunjawa (14 sekolah) membentuk kelas rendah tersendiri karena nilainya jauh di bawah kecamatan lain. Kelas sedang (27–33 sekolah) terdiri atas Pakis Aji, Donorojo, Mlonggo, Kedung, dan Keling, sedangkan kelas tinggi (37–45 sekolah) mencakup sepuluh kecamatan dengan jumlah terbanyak di Mayong dan Welahan (masing-masing 45 sekolah).'},
  pd:{tab:'Siswa',t:'Layer Siswa',kol:'Jumlah Siswa',u:'siswa',d:0,
    narr:'Kelas rendah (1.113–2.863) hanya berisi Karimunjawa, Donorojo, dan Keling. Kelas tinggi (6.099–8.197) berisi enam kecamatan, dengan Jepara (8.197) dan Mayong (7.341) sebagai yang terbanyak. Kecamatan Jepara memiliki siswa sekitar 7,4 kali lipat Karimunjawa.'},
  gtk:{tab:'GTK',t:'Layer GTK',kol:'Jumlah GTK',u:'GTK',d:0,
    narr:'Karimunjawa (111 GTK) menjadi satu-satunya kelas rendah, sepuluh kecamatan berada pada kelas sedang (261–377), dan lima kecamatan pada kelas tinggi (412–520): Tahunan, Kalinyamatan, Welahan, Mayong, dan Jepara. Pola GTK mengikuti pola siswa, tetapi tidak sebanding persis: rentang siswa 7,4 kali, rentang GTK hanya 4,7 kali.'},
  rasio:{tab:'Rasio Siswa/GTK',t:'Rasio Siswa per GTK',kol:'Siswa/GTK',u:'siswa/GTK',d:1,
    narr:'Rata-rata kabupaten 13,8 siswa per GTK. Kelas rendah (8,4–10,0): Donorojo, Keling, Karimunjawa. Kelas sedang (12,6–14,2): Kembang, Mlonggo, Pakis Aji, Bangsri, Nalumsari, Batealit. Kelas tinggi (14,8–16,5): Welahan, Kedung, Mayong, Jepara, Kalinyamatan, Tahunan, Pecangaan. Siswa per sekolah berkorelasi kuat dengan rasio ini (r = 0,91). GTK mencakup tenaga kependidikan, sehingga rasio dibaca sebagai indikator beban layanan.'}
};
const fmt = (k,v)=> IND[k].d? n1.format(v) : nf.format(v);
const topBy = k => F.slice().sort((a,b)=>P(b)[k]-P(a)[k]);
let cur='sekolah', selected=null;

/* dropdown hero */
const hs=$('heroSel'); F.map(f=>P(f).kec).sort().forEach(k=>hs.add(new Option(k,k)));

/* peta */
const map = L.map('map',{scrollWheelZoom:false,zoomSnap:.25});
const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
const carto = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',{maxZoom:19,subdomains:'abcd',attribution:'&copy; OpenStreetMap, &copy; CARTO'});
const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:18,attribution:'Tiles &copy; Esri'});
const sty = f => ({fillColor:COL[P(f).cls[cur]],fillOpacity:1,color:'#fff',opacity:.85,weight:.9});
const layer = L.geoJSON(GEO,{style:sty,onEachFeature:(f,l)=>{
  const p=P(f);
  l.bindTooltip(p.kec,{permanent:true,direction:'center',className:'klabel'});
  l.bindPopup(()=>`<div class="pop"><h5>Kec. ${p.kec}</h5><table>
    <tr><td>Jumlah sekolah</td><td>${p.sekolah}</td></tr>
    <tr><td>Jumlah siswa</td><td>${nf.format(p.pd)}</td></tr>
    <tr><td>Jumlah GTK</td><td>${nf.format(p.gtk)}</td></tr>
    <tr><td>Siswa per GTK</td><td>${n1.format(p.rasio)}</td></tr>
    <tr><td>Siswa per sekolah</td><td>${nf.format(Math.round(p.pps))}</td></tr>
    <tr><td>GTK per sekolah</td><td>${n1.format(p.gps)}</td></tr>
    <tr><td>Sudah sinkronisasi</td><td>${p.sudah} sekolah</td></tr>
    <tr><td>Belum sinkronisasi</td><td>${p.belum} sekolah</td></tr>
    <tr><td>Persentase</td><td>${p.persen}%</td></tr></table></div>`);
  l.on({
    mouseover:e=>{if(l!==selected){e.target.setStyle({weight:2.5,color:'#f0a830',opacity:1});e.target.bringToFront()}},
    mouseout:e=>{if(l!==selected) layer.resetStyle(e.target)},
    click:()=>choose(l,p)
  });
}}).addTo(map);
L.control.layers({'OpenStreetMap':osm,'Peta terang (CARTO)':carto,'Citra satelit':sat},{'Kecamatan':layer},{collapsed:true}).addTo(map);
const bounds=L.latLngBounds([]);
layer.eachLayer(l=>{if(P(l.feature).kec!=='Karimunjawa') bounds.extend(l.getBounds())});
const home=()=>map.fitBounds(bounds,{padding:[16,16]});
const labels=()=>$('map').classList.toggle('nolab',map.getZoom()<10);
map.on('zoomend',labels); home(); setTimeout(()=>{map.invalidateSize();home();labels()},300);
map.on('focus',()=>map.scrollWheelZoom.enable()); map.on('blur',()=>map.scrollWheelZoom.disable());

function ranges(k){return [0,1,2].map(c=>{const v=F.filter(f=>P(f).cls[k]===c).map(f=>P(f)[k]);return {c,min:Math.min(...v),max:Math.max(...v),kec:F.filter(f=>P(f).cls[k]===c).sort((a,b)=>P(a)[k]-P(b)[k]).map(f=>P(f).kec)}})}
const lg=L.control({position:'bottomright'});
lg.onAdd=()=>{lg._d=L.DomUtil.create('div','lg');return lg._d}; lg.addTo(map);
function drawLegend(){
  lg._d.innerHTML=`<b>${IND[cur].t}</b>`+ranges(cur).map(r=>`<div><i style="background:${COL[r.c]}"></i>${KLS[r.c]} (${r.min===r.max?fmt(cur,r.min):fmt(cur,r.min)+' – '+fmt(cur,r.max)})</div>`).join('');
}
function choose(l,p){
  layer.resetStyle(); selected=l; l.setStyle({weight:3,color:'#f0a830',opacity:1}); l.bringToFront();
  const rank=topBy(cur).findIndex(f=>P(f)===p)+1;
  $('sel').innerHTML=`<b>Kec. ${p.kec}</b><br>${IND[cur].kol}: <b>${fmt(cur,p[cur])}</b> ${IND[cur].u}<br>Kelas: <b>${KLS[p.cls[cur]]}</b> · peringkat ${rank} dari ${F.length}<br>Sinkronisasi: ${p.persen}% (${p.sudah} dari ${p.sudah+p.belum} sekolah)`;
}
function focusKec(name){
  if(!name) return;
  $('peta').scrollIntoView({behavior:'smooth'});
  layer.eachLayer(l=>{if(P(l.feature).kec===name) setTimeout(()=>{map.invalidateSize();map.fitBounds(l.getBounds(),{padding:[40,40],maxZoom:12});choose(l,P(l.feature));l.openPopup(l.getBounds().getCenter())},450)});
}
$('heroGo').onclick=()=>focusKec(hs.value); $('kj').onclick=()=>focusKec('Karimunjawa');
$('reset').onclick=()=>{layer.resetStyle();selected=null;map.closePopup();home();$('sel').textContent='Klik sebuah kecamatan pada peta.'};

/* hasil: tabel kelas + grafik */
Chart.defaults.font.family="'Plus Jakarta Sans',sans-serif"; Chart.defaults.color='#5b6b7a';
const meanLine={id:'meanLine',afterDatasetsDraw(c){if(cur!=='rasio')return;const{ctx,chartArea:a,scales:{x}}=c,px=x.getPixelForValue(79500/5750);ctx.save();ctx.setLineDash([5,4]);ctx.strokeStyle='#0f2233';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(px,a.top);ctx.lineTo(px,a.bottom);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#0f2233';ctx.font='600 10px Plus Jakarta Sans,sans-serif';ctx.textAlign='left';ctx.fillText('rata-rata kabupaten 13,8',px+5,a.bottom-6);ctx.restore()}};
const valLabel={id:'valLabel',afterDatasetsDraw(c){const{ctx}=c,m=c.getDatasetMeta(0);ctx.save();ctx.fillStyle='#0f2233';ctx.font='600 11px Plus Jakarta Sans,sans-serif';ctx.textBaseline='middle';
  m.data.forEach((b,i)=>ctx.fillText(fmt(cur,c.data.datasets[0].data[i]),b.x+6,b.y));ctx.restore()}};
let chart;
function drawChart(){
  const s=topBy(cur);
  const data={labels:s.map(f=>P(f).kec),datasets:[{data:s.map(f=>P(f)[cur]),backgroundColor:s.map(f=>BCOL[P(f).cls[cur]]),borderRadius:4}]};
  $('cTitle').textContent=IND[cur].t.replace('Layer ','')+' per kecamatan';
  if(chart){chart.data=data;chart.update();return}
  chart=new Chart($('cBar'),{type:'bar',data,plugins:[valLabel,meanLine],options:{indexAxis:'y',responsive:true,aspectRatio:.9,layout:{padding:{right:36}},plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>fmt(cur,c.raw)+' '+IND[cur].u}}},scales:{x:{grid:{color:'#eef2f6'}},y:{grid:{display:false}}}}});
}
function drawClasses(){
  $('clsT').tBodies[0].innerHTML=ranges(cur).map(r=>`<tr><td><span class="dot"><i style="background:${BCOL[r.c]}"></i>${KLS[r.c]}</span></td><td>${r.min===r.max?fmt(cur,r.min):fmt(cur,r.min)+' – '+fmt(cur,r.max)}</td><td>${r.kec.join(', ')}</td></tr>`).join('');
  $('narr').textContent=IND[cur].narr;
}
/* penyeragaman layer */
function setInd(k){
  cur=k; selected=null; layer.setStyle(sty); drawLegend(); drawClasses(); drawChart();
  document.querySelectorAll('[data-k]').forEach(b=>{if(b.tagName==='BUTTON')b.classList.toggle('on',b.dataset.k===k)});
  $('sel').textContent='Klik sebuah kecamatan pada peta.';
}
['seg','tabs'].forEach(id=>Object.keys(IND).forEach(k=>{const b=document.createElement('button');b.textContent=id==='seg'?IND[k].t:IND[k].tab;b.dataset.k=k;b.onclick=()=>setInd(k);$(id).appendChild(b)}));
setInd('sekolah');

/* tabel */
let sk='kec',sd=1;
function render(){
  const q=$('q').value.toLowerCase();
  const rows=F.map(P).filter(p=>p.kec.toLowerCase().includes(q)).sort((a,b)=>(typeof a[sk]==='string'?a[sk].localeCompare(b[sk]):a[sk]-b[sk])*sd);
  $('tbl').tBodies[0].innerHTML=rows.map(p=>`<tr><td>${p.kec}</td><td>${p.sekolah}</td><td>${nf.format(p.pd)}</td><td>${nf.format(p.gtk)}</td><td>${n1.format(p.rasio)}</td><td>${nf.format(Math.round(p.pps))}</td><td>${n1.format(p.gps)}</td><td><span class="pill">${p.persen}%</span></td></tr>`).join('');
  $('tbl').tFoot.innerHTML=(rows.length===F.length)?'<tr><td>Kabupaten</td><td>571</td><td>79.500</td><td>5.750</td><td>13,8</td><td>139</td><td>10,1</td><td></td></tr>':'';
}
document.querySelectorAll('#tbl th').forEach(th=>th.onclick=()=>{const k=th.dataset.k;sd=sk===k?-sd:1;sk=k;render()});
$('q').oninput=render; render();
$('csv').onclick=()=>{
  const r=F.map(P).sort((a,b)=>a.kec.localeCompare(b.kec)).map(p=>[p.kec,p.sekolah,p.pd,p.gtk,p.rasio,Math.round(p.pps),p.gps.toFixed(1),p.sudah,p.belum,p.persen].join(','));
  r.push('Kabupaten,571,79500,5750,13.8,139,10.1,571,0,100');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([['Kecamatan,Sekolah,Siswa,GTK,Siswa/GTK,Siswa/Sekolah,GTK/Sekolah,Sudah Sinkron,Belum Sinkron,Persen',...r].join('\n')],{type:'text/csv'}));a.download='data-kecamatan-jepara.csv';a.click();
};

/* Tabel 2: kelas tiga layer dan rasio */
(function(){const c=['r','s','t'];
  $('t2').tBodies[0].innerHTML=F.map(P).sort((a,b)=>b.rasio-a.rasio||b.pd/b.gtk-a.pd/a.gtk).map(p=>`<tr><td>${p.kec}</td><td>${n1.format(p.rasio)}</td>`+['sekolah','pd','gtk','rasio'].map(k=>`<td><span class="kls ${c[p.cls[k]]}">${KLS[p.cls[k]]}</span></td>`).join('')+'</tr>').join('');
})();

/* UI */
const links=[...document.querySelectorAll('nav a')], tt=$('totop');
addEventListener('scroll',()=>{tt.classList.toggle('show',scrollY>600);
  let cu='';document.querySelectorAll('main section[id],main .hero').forEach(s=>{if(s.getBoundingClientRect().top<120)cu='#'+s.id});
  links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')===cu))},{passive:true});
links.forEach(a=>a.addEventListener('click',()=>$('nav').classList.remove('open')));