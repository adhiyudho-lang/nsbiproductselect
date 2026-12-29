(()=>{
'use strict'
const en=document.documentElement.lang==='en'
const t=(id,eng)=>en?eng:id
const number=(x,d=2)=>x.toLocaleString(en?'en-GB':'id-ID',{maximumFractionDigits:d})
const money=x=>'Rp'+x.toLocaleString('id-ID')
const escapeText=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const root='https://bluescopestore.ssbb.co.id/'
const kinds={stone:t('Atap pasiran','Stone-coated'),plain:t('Metal tanpa pasir','Metal without stone chips'),span:'Spandek / Trimdek',clip:'Klip-Lok',deck:'Deck',frame:t('Rangka baja ringan','Steel framing'),batten:t('Reng','Batten')}
const unit=p=>p.unit==='lembar'?t('lembar','sheet'):p.unit==='batang'?t('batang','length'):'?'
const reason={type:t('tipe profil','profile type'),unit:t('satuan','unit'),price:t('harga atau stok','price or stock'),size:t('dimensi efektif','effective dimensions'),BMT:'BMT',AZ:'AZ'}
const sections=['frame','batten']
const isBar=p=>sections.includes(p.kind)
const visible=(p,heavy)=>isBar(p)||['span',...(heavy?['clip']:['stone','plain']),'deck'].includes(p.kind)
const minimum=(p,heavy)=>(!p.az||p.az>=100)&&(isBar(p)||!p.bmt||p.bmt>=(heavy?.30:.20))
const ready=p=>!p.issues.length
const roofLabel=t('Penutup atap','Roofing')
const source=p=>'<a target="_blank" rel="noopener noreferrer" href="'+root+p.id+'.html">'+escapeText(p.title)+' ↗</a>'

const button=(v,label)=>'<option value="'+escapeText(v)+'">'+escapeText(label)+'</option>'
const spec=p=>[p.bmt?number(p.bmt)+' mm BMT':'',p.az?'AZ'+p.az:'',p.length?number(p.length/1000)+' m':'',p.width&&p.effective?t('Efektif ','Coverage ')+p.width+' × '+p.effective+' mm':'',p.pitch?t('Reng ','Batten ')+number(p.pitch)+' cm':''].filter(Boolean).join(' · ')
const glyph=k=>{
 const line=k==='frame'?'M41 6H13V38H41V30M41 6V14':k==='batten'?'M2 35H12L18 10H36L42 35H52':'M1 32H8L14 14H20L26 32H32L38 14H44L50 32H54'
 return '<svg class="steel" viewBox="0 0 56 44" fill="none" stroke-linejoin="round"><path d="'+line+'" transform="translate(1 3)" stroke="#32678a" stroke-width="5"/><path d="'+line+'" stroke="currentColor" stroke-width="3"/></svg>'
}
let catalog=[],stamp='',filter='',saved={}
try{saved=JSON.parse(sessionStorage.getItem('estimate-v1')||'{}');sessionStorage.removeItem('estimate-v1');filter=saved.filter||''}catch{}
const checkBlock=list=>list.length?'<details class="verify"><summary>'+t('Perlu verifikasi CS','CS verification needed')+' ('+list.length+')</summary><p>'+t('Tidak dihitung. Konfirmasikan data berikut dengan SSBB.','Excluded from estimates. Confirm these details with SSBB.')+'</p>'+list.map(p=>'<div>'+source(p)+'<p>'+spec(p)+'</p><span class="gold">'+p.issues.map(k=>reason[k]).join(' · ')+'</span></div>').join('')+'</details>':''
function productCard(p){
 return '<div class="sku">'+glyph(p.kind)+'<div><small>'+kinds[p.kind]+'</small>'+source(p)+'<p>'+spec(p)+'</p><b class="green">'+money(p.price)+' / '+unit(p)+'</b></div></div>'
}
function drawProfiles(){
 const {s,base,i,e,bad,y,k}=window.profileContext
 const heavy=s===1||s===3,frame=base===4
 const target=$('profiles')
 target.innerHTML='<small>06 · '+t('Profil yang direkomendasikan','Recommended profiles')+'</small>'
 if(base===7||[3,8].includes(base)){
  target.innerHTML+='<p>'+t('Untuk interior atau metalik tanpa cat, konfirmasikan profil dengan Technical Marketing.','For interiors or unpainted finishes, confirm the profile with Technical Marketing.')+'</p>';return
 }
 const all=catalog.filter(p=>visible(p,heavy)&&minimum(p,heavy)&&isBar(p)===frame)
 const choices=frame?sections:heavy?['span','clip']:['stone','plain','span']
 const contextKey=[s,base,i].join('/')
 if(!choices.includes(filter)||drawProfiles.key&&drawProfiles.key!==contextKey)filter=!frame&&!heavy&&[1,2].includes(i)?'plain':choices[0]
 drawProfiles.key=contextKey
 const group=all.filter(p=>p.kind===filter)
 const full=group.filter(ready)
 const family=['Cool','Natural','Minimalist','Bare','Truss','COLORBOND','COLORBOND','KIRANA','ZINCALUME'][i]
 const matches=p=>p.title.toLowerCase().includes(family.toLowerCase())&&!bad&&(!y||p.warranty[k]>=y)
 full.sort((a,b)=>Number(matches(b))-Number(matches(a))||a.price-b.price)
 const types=choices.map(key=>'<button type="button" data-kind="'+key+'" aria-pressed="'+(filter===key)+'" class="'+(key===filter?'on':'')+'">'+kinds[key]+'</button>').join('')
 target.innerHTML+='<p>'+(frame?'≥ AZ100':(heavy?'≥ 0.30':'≥ 0.20')+' mm BMT · ≥ AZ100')+'</p><div class="types">'+types+'</div>'
 const direct=full.filter(matches),other=full.filter(p=>!matches(p))
 if(e>1||bad)target.innerHTML+='<p class="gold">'+t('Validasi teknis diperlukan sebelum menawarkan profil.','Technical review is required before offering a profile.')+'</p>'
 if(!full.length)target.innerHTML+='<p>'+t('Belum ada profil dengan data lengkap untuk pilihan ini.','No fully verified listing for this selection.')+'</p>'
 if(direct.length)target.innerHTML+=direct.map(productCard).join('')
 if(other.length)target.innerHTML+='<p class="gold">'+t('Alternatif profil saja. Konfirmasikan varian dan garansi sebelum mengganti material.','Profile alternatives only. Verify variant and warranty before switching materials.')+'</p>'+other.map(productCard).join('')
 target.innerHTML+=checkBlock(group.filter(p=>!ready(p)))+stamp
 target.querySelectorAll('button').forEach(b=>b.onclick=()=>{filter=b.dataset.kind;window.drawProfiles()})
}
const channelRate=4
const shapeLabels={gable:t('Pelana','Gable'),hip:t('Limas','Hip'),single:t('Satu sisi','Mono-pitch')}
const shapeNotes={
 gable:t('Dua bidang miring bertemu pada satu bubungan.','Two slopes meet along one ridge.'),
 hip:t('Empat bidang miring turun ke empat sisi bangunan.','Four slopes run down to all four sides.'),
 single:t('Satu bidang miring mengalirkan air ke satu sisi.','One continuous slope drains to one side.')
}
function house(type){
 const shapes={
  gable:'<path fill="#dbedfc" d="M14 49L42 14L70 49Z"/><path fill="#378abf" d="M12 49L40 13L91 5L62 40Z"/><path fill="#31c4ea" d="M40 13L91 5L123 37L70 49Z"/><path stroke="#e0fbff" d="M10 50L40 13L70 50M40 13L91 5M49 14L77 46M60 11L89 43M72 9L102 41M82 7L113 39"/>',
  hip:'<path fill="#319cd6" d="M10 48L41 11L92 38L68 50Z"/><path fill="#36d2e5" d="M10 48L41 11L68 50Z"/><path fill="#2284af" d="M41 11L79 5L123 36L68 50Z"/><path fill="#63ddec" d="M79 5L111 24L123 36Z"/><path fill="none" stroke="#d8f8ff" d="M10 48L41 11L79 5L123 36L68 50L41 11M53 10L83 46M66 7L98 42"/>',
  single:'<path fill="#d9eafa" d="M14 50V17L70 47V53Z"/><path fill="#28bbda" d="M8 16L63 5L123 36L69 50Z"/><path fill="none" stroke="#d4f8ff" d="M8 16L63 5L123 36L69 50ZM19 14L81 47M31 12L92 44M43 9L104 41M54 7L115 38"/>'
 }
 return '<svg viewBox="0 0 132 90" aria-hidden="true"><ellipse cx="66" cy="74" rx="63" ry="10" fill="#183755"/><path fill="#a3bed5" d="M67 46L118 33V65L67 78Z"/><path fill="#d9eafa" d="M14 45L67 46V78L14 75Z"/><path fill="#234865" d="M23 55H38V66H23ZM46 55H58V77L46 76ZM75 53L88 50V62L75 65ZM97 48L110 45V57L97 60Z"/><path fill="#ffcf78" d="M25 57H31V64H25ZM77 54L86 52V60L77 62Z"/><g stroke-width="2" stroke-linejoin="round">'+shapes[type]+'</g></svg>'
}
function roofShapes(){
 return '<div class="roofShapes"><small>'+t('Bentuk atap','Roof shape')+'</small><div class="shapeChoices">'+Object.entries(shapeLabels).map(([id,label])=>'<button type="button" data-shape="'+id+'">'+house(id)+label+'</button>').join('')+'</div><p id="shapeNote"></p><select hidden id="shape">'+Object.entries(shapeLabels).map(([id,label])=>button(id,label)).join('')+'</select></div>'
}
function snapshot(p){
 const label=t('Perbesar foto ','Enlarge photo ')+p.title
 return '<button type="button" class="snapshot" data-photo="'+p.id+'" aria-label="'+escapeText(label)+'"><img loading="lazy" src="photos/'+p.id+'.png" alt="'+escapeText(p.title)+'"><span aria-hidden="true">＋</span></button>'
}
function material(key,label,opts){
 const optional=key!=='roofItem'
 return '<div class="material"><div class="matHead"><label for="'+key+'">'+label+'</label>'+
 (optional?'<label class="include"><input type="checkbox" id="'+key+'On" checked>'+t('Hitung','Include')+'</label>':'')+
 '</div><div class="matControl" id="'+key+'Wrap"><div id="'+key+'Photo"></div><select id="'+key+'">'+opts+'</select></div></div>'
}
function prepareControls(){
 const dlg=document.createElement('dialog')
 dlg.id='productZoom'
 dlg.innerHTML='<div class="row"><small>SSBB</small><button type="button">'+t('Tutup ×','Close ×')+'</button></div><img><h3></h3>'
 document.body.append(dlg)
 dlg.querySelector('button').onclick=()=>dlg.close()
 $('estimate').addEventListener('click',event=>{
  const btn=event.target.closest('[data-photo]')
  if(!btn)return
  const p=catalog.find(x=>x.id===btn.dataset.photo)
  const img=dlg.querySelector('img')
  img.src=btn.querySelector('img').src;img.alt=p.title
  dlg.querySelector('h3').textContent=p.title
  dlg.showModal()
 })
 for(const btn of document.querySelectorAll('[data-shape]'))btn.onclick=()=>{
  $('shape').value=btn.dataset.shape
  $('shape').dispatchEvent(new Event('input'))
 }
 for(const id of ['frameItemOn','battenItemOn']){
  $(id).checked=saved[id]!==false
  $(id).onchange=calculate
 }
}
function updateControls(){
 for(const btn of document.querySelectorAll('[data-shape]'))btn.setAttribute('aria-pressed',btn.dataset.shape===$('shape').value)
 $('shapeNote').textContent=shapeNotes[$('shape').value]
 for(const id of ['roofItem','frameItem','battenItem']){
  const enabled=id==='roofItem'||$(id+'On').checked
  $(id+'Wrap').hidden=!enabled
  $(id).disabled=!enabled
  const p=selected(id),preview=$(id+'Photo')
  if(p&&enabled&&preview.firstChild?.dataset.photo!==p.id)preview.innerHTML=snapshot(p)
 }
 $('pitchGroup').hidden=$('spacing').disabled=!$('battenItemOn').checked
}
const fields=['len','wid','shape','angle','eaves','waste','roofItem','frameItem','battenItem','spacing']
const val=id=>Number($(id).value)
function input(id,label,value,min,max){return '<label>'+label+'<input id="'+id+'" type="number" inputmode="decimal" step="any" min="'+min+'" max="'+max+'" required value="'+value+'"></label>'}
function choose(id,label,options){return '<label>'+label+'<select id="'+id+'">'+options+'</select></label>'}
function selected(id){return catalog.find(p=>p.id===$(id).value)}
function init(){
 const products=catalog.filter(p=>visible(p,false)&&minimum(p,false))
 const opts=kind=>products.filter(p=>ready(p)&&(kind?p.kind===kind:!isBar(p))).sort((a,b)=>a.price-b.price).map(p=>button(p.id,p.title)).join('')
 const fieldsHTML=roofShapes()+input('len',t('Panjang (m)','Length (m)'),10,1,100)+input('wid',t('Lebar (m)','Width (m)'),7,1,100)+
 input('angle',t('Sudut (°)','Slope (°)'),30,1,70)+input('eaves',t('Overstek (m)','Overhang (m)'),0.5,0,3)+input('waste',t('Cadangan (%)','Allowance (%)'),10,0,50)
 $('estimate').innerHTML='<h2>Estimasi Calculator</h2><div class="grid"><article><small>'+t('Rumah tinggal · Anggaran material','Residential · Materials budget')+'</small><p>'+t('Isi ukuran denah bangunan. Overstek diukur mendatar pada setiap sisi.','Enter building footprint dimensions and horizontal overhang on each side.')+'</p><div class="dims">'+fieldsHTML+'</div><button class="jumpto" type="button"></button>'+
 material('roofItem',roofLabel,opts())+material('frameItem',kinds.frame,opts('frame'))+material('battenItem',kinds.batten,opts('batten'))+
 '<div id="pitchGroup">'+input('spacing',t('Jarak reng (cm)','Batten pitch (cm)'),'',1,200)+'<p id="pitchHint"></p></div><p class="gold">'+t('Estimasi anggaran awal. Minta teknisi memeriksa bentang, beban, sambungan dan jarak tumpuan sebelum membeli.','For budgeting only. Ask an engineer to verify spans, loads, connections and support spacing before purchase.')+'</p>'+checkBlock(products.filter(p=>!ready(p)))+'</article><article id="bill" aria-live="polite"></article></div>'
 prepareControls()
 $('estimate').querySelector('.jumpto').onclick=()=>$('bill').scrollIntoView({block:'start'})
 for(const key of fields)if(saved[key]!=null&&(!key.endsWith('Item')||catalog.some(p=>p.id===saved[key]&&ready(p))))$(key).value=saved[key]
 function pitch(changed){
  const roof=selected('roofItem')
  $('spacing').readOnly=!!roof?.pitch
  if(roof?.pitch||changed)$('spacing').value=roof?.pitch||''
  $('pitchHint').textContent=roof?.pitch?t('Jarak reng mengikuti spesifikasi atap SSBB.','Batten pitch follows the SSBB roof specification.'):t('Masukkan jarak reng dari spesifikasi teknis yang disetujui.','Enter batten pitch from the approved specification.')
 }
 pitch(saved.roofItem!==$('roofItem').value)
 for(const el of document.querySelectorAll('#estimate select:not([hidden])')){
  const wrap=document.createElement('span'),txt=document.createElement('span')
  wrap.className='pick';txt.setAttribute('aria-hidden','true')
  el.before(wrap);wrap.append(el,txt)
  const refresh=()=>txt.textContent=el.selectedOptions[0]?.textContent||'—'
  el.addEventListener('input',refresh);refresh()
 }
 for(const key of fields)$(key).oninput=()=>{if(key==='roofItem')pitch(true);calculate()}
 calculate()
}
window.saveEstimate=()=>{
 if(!$('len'))return
 try{sessionStorage.setItem('estimate-v1',JSON.stringify({filter,frameItemOn:$('frameItemOn').checked,battenItemOn:$('battenItemOn').checked,...Object.fromEntries(fields.map(k=>[k,$(k).value]))}))}catch{}
}
function calculate(){
 updateControls()
 const hasFrame=$('frameItemOn').checked,hasBatten=$('battenItemOn').checked
 const bill=$('bill'),roof=selected('roofItem'),truss=selected('frameItem'),batten=selected('battenItem')
 const jump=$('estimate').querySelector('.jumpto')
 jump.textContent=t('Lengkapi data untuk melihat total','Complete inputs for total')
 const invalid=fields.find(key=>!$(key).validity.valid)
 if(invalid||!roof||(hasBatten&&!batten)||(hasFrame&&!truss)){
 bill.innerHTML='<h3>'+t('Lengkapi data','Complete the inputs')+'</h3><p>'+ (invalid==='spacing'?t('Minta teknisi menentukan jarak reng untuk profil ini atau nonaktifkan reng.','Ask an engineer for this profile’s batten pitch or exclude battens.'):invalid?$(invalid).parentElement.firstChild.textContent+' · '+$(invalid).min+' – '+$(invalid).max:t('Periksa ketersediaan produk.','Check product availability.'))+'</p>'+stamp;return
 }
 const l=val('len')+2*val('eaves'),w=val('wid')+2*val('eaves'),cos=Math.cos(val('angle')*Math.PI/180)
 const area=l*w/cos,reserve=1+val('waste')/100,shape=$('shape').value
 const planes=shape==='single'?1:2,run=w/planes/cos,cover=roof.width*roof.effective/1e6
 const up=x=>Math.ceil(x-1e-9)
 const sheets=shape==='hip'?area/cover:planes*up(l*1000/roof.width)*up(run*1000/roof.effective)
 const battens=!hasBatten?0:shape==='hip'?area*100/val('spacing')+2*(l+w):planes*l*(1+up(run*100/val('spacing')))
 const rows=[[roof,up(sheets*reserve)]]
 if(hasFrame)rows.push([truss,up(area*channelRate*reserve*1000/truss.length)])
 if(hasBatten)rows.push([batten,up(battens*reserve*1000/batten.length)])
 const costs=rows.map(([p,n])=>n*p.price),sum=costs.reduce((a,b)=>a+b),pct=costs.map(x=>100*x/sum)
 jump.textContent=t('Lihat estimasi · ','View estimate · ')+money(sum)+' ↓'
 const colors=rows.map(([p])=>({frame:'#5988ff',batten:'#ffbb5a'})[p.kind]||'#12dced')
 const weights=rows.map(([p,n])=>p.weight&&n*p.weight)
 const breakdown=rows.map(([p,n],i)=>'<div class="sku" style="--tone:'+colors[i]+'">'+snapshot(p)+'<div><small>'+(i?kinds[p.kind]:roofLabel)+' · '+number(pct[i],1)+'%</small>'+source(p)+'<p>'+spec(p)+'</p><p>'+number(n)+' '+unit(p)+(en&&n!==1?'s':'')+' × '+money(p.price)+(weights[i]?' · ≈ '+number(weights[i])+' kg':'')+'</p><strong>'+money(costs[i])+'</strong></div></div>').join('')
 bill.innerHTML='<small>'+t('Estimasi biaya material','Estimated material cost')+'</small><h2 class="green">'+money(sum)+'</h2><div class="area">'+t('Luas atap','Roof area')+' <b>'+number(area)+' m²</b> · '+t('Dengan cadangan','With allowance')+' <b>'+number(area*reserve)+' m²</b></div>'+(!hasFrame||!hasBatten?'<p class="gold">'+t('Tidak termasuk','Excluded')+' · '+[!hasFrame&&kinds.frame,!hasBatten&&kinds.batten].filter(Boolean).join(', ')+'</p>':'')+'<div class="mix">'+pct.map((v,j)=>'<span style="width:'+v+'%;background:'+colors[j]+'"></span>').join('')+'</div>'+breakdown+
 (weights.every(Boolean)?'<p>'+t('Perkiraan berat total','Estimated total weight')+' ≈ '+number(weights.reduce((a,b)=>a+b))+' kg</p>':'')+stamp+
 '<p>'+t('Harga satuan publik SSBB. Tidak termasuk diskon bertingkat, pengiriman, pemasangan, aksesori atau pajak tambahan. Konfirmasi harga dan stok sebelum transaksi.','Public SSBB unit prices. Excludes volume discounts, delivery, installation, accessories and additional taxes. Confirm price and stock before ordering.')+'</p>'+
 '<details><summary>'+t('Dasar perhitungan','How this is calculated')+'</summary><p>'+t('Denah termasuk overstek','Footprint with overhang')+' '+number(l)+' × '+number(w)+' m ÷ cos('+val('angle')+'°). '+t('Semua bidang memakai sudut sama.','All planes have equal pitch.')+'</p><p>'+
 (shape==='hip'?t('Limas dihitung berdasarkan luas dibagi luas efektif lembar. Potongan diagonal perlu dicek.','Hip roof sheets use area divided by sheet coverage. Check diagonal cuts.'):t('Panjang sejajar tepi atap. Jumlah bidang × kolom × baris, dibulatkan per arah.','Length runs along the eaves. Planes × columns × rows, rounded up on each axis.')+' '+planes+' × '+up(l*1000/roof.width)+' × '+up(run*1000/roof.effective)+'.')+
 (hasBatten?' '+(shape==='hip'?t('Panjang reng memakai luas dibagi jarak, ditambah keliling tepi.','Batten length uses area divided by spacing plus eave perimeter.'):t('Satu baris reng tambahan per bidang.','One extra batten row per plane.')):'')+
 '</p><p>'+number(cover,4)+' m²/'+unit(roof)+(hasFrame?' · '+t('Kanal C','C-channel')+' ('+channelRate+' m/m²) '+number(area*channelRate)+' m':'')+(hasBatten?' · '+kinds.batten+' '+number(battens)+' m':'')+'. '+t('Tambahkan cadangan pada tiap material, bagi dengan panjang jual untuk batang lalu bulatkan ke atas. Estimasi awal, bukan desain struktur.','Add allowance to each material, divide linear quantities by stock length and round up. For budgeting only, not structural design.')+'</p></details>'
}
async function start(){
 const loading=t('Memuat katalog SSBB…','Loading SSBB catalogue…')
 $('estimate').textContent=$('profiles').textContent=loading
 try{
 const response=await fetch('catalog.json',{cache:'no-store'})
 if(!response.ok)throw Error(response.status)
 const data=await response.json()
 catalog=data.items.filter(p=>/^[a-z0-9-]+$/.test(p.id))
 const time=new Date(data.checked),stale=Date.now()-time.getTime()>7200000
 stamp='<div class="stamp">'+t('Data SSBB diambil ','SSBB retrieved ')+time.toLocaleString(en?'en-GB':'id-ID',{timeZone:'Asia/Jakarta',dateStyle:'medium',timeStyle:'short'})+' WIB · '+t('Jadwal tiap jam','Scheduled hourly')+(stale?'<p class="gold">'+t('Data lebih dari 2 jam. Periksa ulang harga.','Over 2 hours old. Recheck prices.')+'</p>':'')+(data.missing?' · '+data.missing+t(' halaman gagal dimuat',' unavailable pages'):'')+'</div>'
 function profilePanel(){
  const open=$('profiles').querySelector('details')?.open
  drawProfiles()
  const details=document.createElement('details')
  details.open=open??matchMedia('(min-width:700px)').matches
  const summary=document.createElement('summary')
  summary.textContent=$('profiles').firstElementChild.textContent
  $('profiles').firstElementChild.remove()
  details.append(summary,...$('profiles').childNodes)
  $('profiles').append(details)
 }
 window.drawProfiles=profilePanel;profilePanel();init()
 }catch(error){console.error(error);$('estimate').innerHTML=$('profiles').innerHTML='<p>'+t('Katalog belum tersedia. Muat ulang atau periksa SSBB.','Catalogue unavailable. Reload or check SSBB.')+'</p><a href="'+root+'">SSBB ↗</a>'}
}
start()
})()
