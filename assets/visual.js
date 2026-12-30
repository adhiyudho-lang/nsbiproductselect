(()=>{
'use strict'
const en=document.documentElement.lang==='en',t=(a,b)=>en?b:a
const surfaces=['wall','roof'],labels={wall:t('Dinding','Wall'),roof:t('Atap','Roof')}
const palettes=[0,1,2,7,6,5]
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const colors=i=>shades[i][0].split('|').map((label,n)=>({label,hex:shades[i][1].split(' ')[n]}))
// Coordinates in the original photographs. The quadrilateral defines material
// axes; the path clips that plane around windows, flashing and other objects.
const scenes=[
 {w:899,h:1600,src:'assets/facade.jpg',wall:[
  [[36,346,448,188,438,621,18,704],'M34 345L447 188 612 437 610 445 493 511 491 534 326 471 322 602 279 590 282 540 63 474 32 698 17 710 46 407 75 378 30 363Z M328 486L430 523 384 555 383 596 328 580Z M328 591L384 607 384 620 328 604Z'],
  [[496,511,607,448,609,686,490,649],'M497 514L607 449 610 683 488 649 491 536 498 537Z'],
  [[623,452,739,377,761,795,625,742],'M624 452L738 378 850 543 869 752 827 743 818 617 674 573 675 698 627 687Z M768 792L849 775 855 817 768 801Z']
 ]},
 {w:1130,h:878,src:'assets/house.jpg',roof:[
  [[200,47,822,252,1056,399,439,319],'M201 48L548 157 544 179 560 186 570 187 565 163 761 226 762 231 798 252 829 260 1053 397 439 319Z M672 213L713 225 765 260 753 265 715 253Z']
 ],wall:[
  [[440,323,1058,401,1052,626,440,851],'M440 324L1057 401 1052 625 440 849Z M682 405L729 410 729 490 682 492Z M810 415L834 417 830 601 806 606Z M917 541L993 531 992 565 917 582Z M590 621L616 619 616 639 590 642Z']
 ]}
]
const initial=()=>({scene:1,wall:{on:true,brand:1,n:3,id:''},roof:{on:true,brand:0,n:0,id:''}})
let state=initial(),items=[],loaded,serial=0
try{const prior=sessionStorage.getItem('visual-state');if(prior)state=JSON.parse(prior);sessionStorage.removeItem('visual-state')}catch{}
window.saveVisual=()=>{try{sessionStorage.setItem('visual-state',JSON.stringify(state))}catch{}}
const root=$('visualizer')
root.innerHTML=`<h2>Visualizer (beta)</h2><div class="v-layout">
<div class="v-view"><div class="v-line" id="v-scenes"></div>
<div class="v-stage" id="v-stage"><canvas hidden id="v-photo" role="img" aria-label="${t('Pratinjau material','Material preview')}"></canvas><div id="v-empty"></div></div>
<div class="v-line v-compare"><span>${t('Sebelum','Before')}</span><input id="v-split" type="range" min="0" max="100" value="100" aria-label="${t('Bandingkan foto asli dan simulasi','Compare original and simulation')}"><span>${t('Sesudah','After')}</span></div>
<div class="v-line"><button id="v-reset">↺ Reset</button><button id="v-save">↓ ${t('Unduh hasil','Download result')}</button></div>
<p>${t('Geser untuk membandingkan. Unduhan berisi hasil simulasi penuh. Warna dan pola hanya ilustrasi. Cocokkan dengan sampel fisik.','Slide to compare. Downloads show the full simulation. Colours and patterns are illustrative. Check physical samples.')}</p>
<p id="v-stamp"></p></div>
<section class="v-controls"><small>${t('Pilih aplikasi','Choose applications')}</small><div id="v-fields"></div><button class="v-jump">${t('Lihat hasil ↑','View result ↑')}</button></section></div>`
const photo=$('v-photo'),ctx=photo.getContext('2d'),split=$('v-split'),save=$('v-save')
const buffer=document.createElement('canvas'),out=buffer.getContext('2d')
root.querySelector('.v-jump').onclick=()=>$('v-stage').scrollIntoView({block:'center'})
function options(values,value){return values.map(([id,label])=>'<option value="'+esc(id)+'" '+(id==value?'selected':'')+'>'+esc(label)+'</option>').join('')}
function products(k){return items.filter(p=>p.categories?.some(c=>k==='roof'?c.startsWith('atap-'):c==='dinding'))}
const product=k=>items.find(p=>p.id===state[k].id)
function status(k){
 const p=product(k),a=state[k],c=colors(a.brand)[a.n]
 if(!p)return ''
 const series=['Cool','Natural','Minimalist'][a.brand]
 const clean=x=>x.toLowerCase().replace(/ cool$/,'').trim()
 const found=series && p.title.includes('Zacs') && p.title.includes(series) && p.colors?.some(x=>clean(x)===clean(c.label))
 return '<p class="v-status"><b class="'+(found?'green':'gold')+'">'+(found?t('Varian tercantum di SSBB','Variant listed on SSBB'):t('Simulasi · Perlu konfirmasi CS','Simulation · Confirm with CS'))+'</b> · <a href="https://bluescopestore.ssbb.co.id/'+p.id+'.html" target="_blank" rel="noopener">SSBB ↗</a></p>'
}
function fields(){
 const scene=scenes[state.scene]
 $('v-scenes').innerHTML=[t('1 · Dinding','1 · Wall'),t('2 · Atap & dinding','2 · Roof & wall')].map((x,i)=>'<button aria-pressed="'+(state.scene===i)+'" data-scene="'+i+'">'+x+'</button>').join('')
 $('v-fields').innerHTML=surfaces.filter(k=>scene[k]).map(k=>{
  const a=state[k],list=products(k)
  if(!list.some(p=>p.id===a.id))a.id=(list.find(p=>p.title.includes(k==='wall'?'Natural SPANDEK':'Cool TRIMDEK'))||list[0])?.id||''
  const label=labels[k]
  return `<div class="v-line"><label class="v-check"><input type="checkbox" data-toggle="${k}" ${a.on?'checked':''}>${label}</label></div>
  <div class="v-settings" ${a.on?'':'hidden'}>
  <label>${t('Profil','Profile')} · SSBB<select data-profile="${k}">${options(list.map(p=>[p.id,p.title]),a.id)}</select></label><p class="v-product">${esc(product(k)?.title||'')}</p>
  <label>${t('Palet material','Material palette')}<select data-brand="${k}">${options(palettes.map(i=>[i,name(i)]),a.brand)}</select></label>
  <small>${t('Warna','Colour')} · ${colors(a.brand)[a.n].label}</small>
  <div class="v-grid">${colors(a.brand).map((c,n)=>'<button data-surface="'+k+'" data-color="'+n+'" aria-pressed="'+(a.n===n)+'"><span style="background:#'+c.hex+'"></span>'+c.label+'</button>').join('')}</div>
  ${status(k)}</div>`
 }).join('')
}
function choose(el){
 const d=el.dataset
 if(d.scene!==undefined){if(+d.scene!==state.scene){state.scene=+d.scene;fields();load()}return}
 if(d.toggle)state[d.toggle].on=el.checked
 else if(d.profile)state[d.profile].id=el.value
 else if(d.brand)Object.assign(state[d.brand],{brand:+el.value,n:0})
 else if(d.surface)state[d.surface].n=+d.color
 else return
 const key=Object.keys(d)[0]
 fields()
 root.querySelector('[data-'+key+'="'+d[key]+'"]'+(d.surface?'[data-color="'+d.color+'"]':''))?.focus({preventScroll:true})
 render()
}
root.addEventListener('click',e=>{const b=e.target.closest('[data-scene],[data-surface]');if(b)choose(b)})
root.addEventListener('change',e=>choose(e.target))
$('v-reset').onclick=()=>{state={...initial(),scene:state.scene};surfaces.forEach(k=>state[k].on=false);fields();render()}
save.onclick=()=>buffer.toBlob(blob=>{
 if(!blob)return
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob);link.download='NSBI-Visualizer-'+(state.scene+1)+'.png';link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
},'image/png')
// Built-in SSBB examples for use when the matching local photograph isn't loaded.
const demo=[
 {w:330,h:677,src:'assets/featured-banner-wall.jpg',wall:[
 [[55,141,330,133,330,342,50,373],'M55 141L330 133 329 342 282 346 270 331 243 350 51 372Z M124 237L249 228 260 235 256 313 135 325 123 322Z'],
 [[0,131,55,141,50,373,0,358],'M0 132L55 141 51 372 35 364 34 318 28 318 30 235 0 227Z']]},
 {w:900,h:486,src:'assets/villa-nusantara.jpg',roof:[
 [[205,119,470,69,416,137,155,172],'M205 119L469 70 414 136 159 171Z'],
 [[611,103,725,161,783,216,706,183],'M613 105L724 161 775 211 706 181Z']],
 wall:[
 [[156,175,420,141,420,277,156,296],'M166 175L416 141 417 254 391 256 391 185 241 201 241 310 215 310 214 261 188 258 208 228 205 197Z'],
 [[421,77,511,77,511,260,421,255],'M422 139L472 73 511 168 512 258 423 251Z'],
 [[529,103,705,102,705,383,529,382],'M529 205L611 104 704 186 700 294 691 307 542 309 541 380 529 380Z M594 152L629 149 629 187 594 191Z'],
 [[705,187,789,221,789,309,705,294],'M707 189L759 212 769 242 752 246 763 275 779 302 706 294Z M724 233L733 235 733 270 724 267Z M742 239L750 241 750 265 742 265Z']]}
]
const original=scenes.slice(),local=[]
scenes.splice(0,2,...demo)
const importBox=document.createElement('details')
importBox.innerHTML='<summary>'+t('Gunakan foto referensi','Use reference photo')+'</summary><p></p><input type="file" accept="image/jpeg,image/png,image/webp" aria-label="'+t('Foto referensi','Reference photo')+'"><button>'+t('Pakai contoh SSBB','Use SSBB example')+'</button>'
$('v-stamp').after(importBox)
const sourceNote=document.createElement('p')
$('v-scenes').after(sourceNote)
importBox.querySelector('button').onclick=()=>{
 const i=state.scene
 if(local[i])URL.revokeObjectURL(local[i])
 local[i]=null;scenes[i]=demo[i];load()
}
importBox.querySelector('input').onchange=async e=>{
 const file=e.target.files[0],i=state.scene
 if(!file)return
 e.target.value=''
 const url=URL.createObjectURL(file),img=new Image()
 img.src=url
 try{
  await img.decode()
  const {w,h}=original[i]
  if(Math.abs(img.width/img.height-w/h)>.012)throw Error()
  if(local[i])URL.revokeObjectURL(local[i])
  local[i]=url;scenes[i]={...original[i],src:url}
  if(i===state.scene)load()
 }catch{
  URL.revokeObjectURL(url)
  importBox.querySelector('p').textContent=t('Pilih foto referensi tanpa potongan.','Choose the uncropped reference photo.')+' '+original[i].w+' × '+original[i].h
 }
}
// Invert a planar perspective projection so ribs converge towards the vanishing point.
function projection([x,y,x1,y1,x2,y2,x3,y3]){
 const a=x1-x2,b=x3-x2,c=y1-y2,d=y3-y2,dx=x-x1+x2-x3,dy=y-y1+y2-y3
 const g=(dx*d-dy*b)/(a*d-b*c),h=(a*dy-c*dx)/(a*d-b*c)
 const A=x1-x+g*x1,B=x3-x+h*x3,C=y1-y+g*y1,D=y3-y+h*y3
 return (X,Y)=>{
  const u=A-g*X,v=B-h*X,r=C-g*Y,s=D-h*Y,m=u*s-v*r
  return [((X-x)*s-(Y-y)*v)/m,((Y-y)*u-(X-x)*r)/m]
 }
}
function texture(p){
 const title=p.title.toLowerCase(),tile=['stone','plain'].includes(p.kind)&&!title.includes('deck')
 const pitch=title.includes('regency')?17:title.includes('klip')?28:title.includes('trim')?20:title.includes('spandek')?13:title.includes('750')?15:title.includes('800')?18:23
 const sand=p.categories.includes('atap-pasiran')||title.includes('stone')
 return (x,y,noise)=>{
  const grain=(noise-.5)*(sand?.19:.027)
  if(tile){
   const w=title.includes('regency')?19:title.includes('zigzag')?15:23
   const row=y/w,fy=row-Math.floor(row),fx=x/(w*1.35)+Math.floor(row)*.5
   const wave=Math.cos(fx*6.283)
   return grain+wave*.095+(fy<.11?-.28:fy>.91?.12:(fy-.5)*.12)
  }
  const f=x/pitch-Math.floor(x/pitch)
  const seam=p.kind==='clip'?.05:.1
  return grain+(f<seam?-.31:f<seam*1.75?.18:f<seam*2.5?-.07:.025*Math.cos(f*18.85))
 }
}
let layers=[]
function masks(scene,img){
 const {width:w,height:h}=photo,sx=w/scene.w,sy=h/scene.h
 const temp=document.createElement('canvas');temp.width=w;temp.height=h
 const c=temp.getContext('2d',{willReadFrequently:true})
 c.drawImage(img,0,0,w,h)
 const raw=c.getImageData(0,0,w,h).data
 c.filter='blur(4px)';c.drawImage(img,0,0,w,h);c.filter='none'
 const smooth=c.getImageData(0,0,w,h).data
 const lum=(data,i)=>data[i]*.25+data[i+1]*.62+data[i+2]*.13
 layers=[]
 for(const k of surfaces)for(const [quad,path] of scene[k]||[]){
  c.clearRect(0,0,w,h);c.save();c.scale(sx,sy);c.fill(new Path2D(path),'evenodd');c.restore()
  const mask=c.getImageData(0,0,w,h).data,uv=projection(quad)
  const W=Math.hypot(quad[2]-quad[0],quad[3]-quad[1]),H=Math.hypot(quad[6]-quad[0],quad[7]-quad[1])
  const pixels=[]
  let avg=0
  for(let i=0;i<w*h;i++){
   const j=i*4
   if(!mask[j+3])continue
   const X=(i%w+.5)/sx,Y=(Math.floor(i/w)+.5)/sy
   const L=lum(raw,j),base=lum(smooth,j)
   if(scene.w===899&&L<base*.65)continue
   const [u,v]=uv(X,Y)
   pixels.push(j,u*W,v*H,base,L-base,mask[j+3]/255,((Math.imul(i,2654435761)>>>8)%1024)/1024)
   avg+=base
  }
  layers.push({k,pixels:new Float32Array(pixels),mean:avg*7/pixels.length,raw})
 }
}
function render(){
 if(!loaded)return
 const {width:w,height:h}=photo
 out.drawImage(loaded,0,0,w,h)
 const frame=out.getImageData(0,0,w,h),data=frame.data
 for(const {k,pixels:p,mean,raw} of layers){
  const a=state[k],item=product(k)
  if(!a.on||!item)continue
  const rgb=colors(a.brand)[a.n].hex.match(/../g).map(x=>parseInt(x,16))
  const pattern=texture(item)
  for(let i=0;i<p.length;i+=7){
   const j=p[i],light=(p[i+3]/mean)**.72*(k==='roof'?1.1:.89)
   const relief=pattern(p[i+1],p[i+2],p[i+6])
   for(let ch=0;ch<3;ch++){
    const tint=(rgb[ch]*(1+relief)+relief*52+9)*light+p[i+4]*.34
    data[j+ch]=raw[j+ch]*(1-p[i+5])+tint*p[i+5]
   }
  }
 }
 out.putImageData(frame,0,0)
 split.value=100;compare()
}
function compare(){
 if(!loaded)return
 const {width:w,height:h}=photo,cut=Math.round(w*(1-split.value/100))
 ctx.drawImage(loaded,0,0,w,h)
 if(cut<w)ctx.drawImage(buffer,cut,0,w-cut,h,cut,0,w-cut,h)
 if(cut>0&&cut<w){ctx.fillStyle='white';ctx.fillRect(cut-1,0,3,h)}
}
split.oninput=compare
async function load(){
 const ticket=++serial,scene=scenes[state.scene],ref=original[state.scene]
 loaded=null;layers=[];photo.hidden=true;split.disabled=save.disabled=true
 sourceNote.textContent=scene===demo[state.scene]?t('Foto contoh SSBB','SSBB sample photo'):t('Foto referensi','Reference photo')
 importBox.querySelector('p').textContent=t('Hanya untuk foto referensi ','Only for reference photo ')+(state.scene+1)+' ('+ref.w+' × '+ref.h+'). '+t('Foto diproses di perangkat Anda.','Processed on your device.')
 const empty=$('v-empty')
 empty.hidden=false;empty.textContent=t('Memuat…','Loading…')
 try{
  const img=new Image();img.src=scene.src;await img.decode()
  if(ticket!==serial)return
  photo.width=buffer.width=scene.w;photo.height=buffer.height=scene.h
  if(scene===demo[0]){photo.width=buffer.width=546;photo.height=buffer.height=1120}
  masks(scene,img);loaded=img;render()
  empty.hidden=true;photo.hidden=false;split.disabled=save.disabled=false
 }catch{if(ticket===serial)empty.textContent=t('Foto tidak dapat dibuka.','Unable to open photo.')}
}
async function init(){
 try{
  const response=await fetch('catalog.json',{cache:'no-store'})
  const catalog=await response.json()
  items=catalog.items.filter(p=>/^[a-z0-9-]+$/.test(p.id))
  if(!products('wall').length||!products('roof').length)throw Error()
  $('v-stamp').textContent='SSBB · '+new Date(catalog.checked).toLocaleString(en?'en-GB':'id-ID',{timeZone:'Asia/Jakarta'})+' WIB'
  fields();load()
 }catch{root.textContent=t('Katalog visual belum tersedia. Muat ulang halaman.','Visual catalogue unavailable. Reload this page.')}
}
init()
})()
