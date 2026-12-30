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
<p id="v-warning" class="gold" role="status"></p><p id="v-stamp"></p></div>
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
  <label>${t('Profil','Profile')} · SSBB<select data-profile="${k}">${options(list.map(p=>[p.id,p.title]),a.id)}</select></label><div class="v-reference">${references[a.id]?'<a href="assets/profiles/'+references[a.id].file+'" target="_blank" rel="noopener"><img src="assets/profiles/'+references[a.id].file+'" alt="SSBB"></a>':''}<p>${esc(product(k)?.title||'')}<br>${references[a.id]?'<a target="_blank" rel="noopener" href="'+references[a.id].source+'">'+t('Foto profil SSBB ↗','SSBB profile photo ↗')+'</a>':''}</p></div>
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
// Built-in examples for use when the matching local photograph isn't loaded.
const demo=[
 {w:330,h:677,src:'assets/featured-banner-wall.jpg',wall:[
 [[55,141,330,133,330,342,50,373],'M55 141L330 133 329 342 282 346 270 331 243 350 51 372Z M124 237L249 228 260 235 256 313 135 325 123 322Z'],
 [[0,131,55,141,50,373,0,358],'M0 132L55 141 51 372 35 364 34 318 28 318 30 235 0 227Z']]},
 {w:1423,h:1105,src:'assets/reference-house.png',roof:[
 [[249,56,1047,325,1332,508,555,403],'M250 58L690 198 685 223 699 232 718 239 714 206 958 285 959 289 1009 323 1046 332 1047 326 1330 506 556 402Z M846 275L852 268 907 289 961 328 960 334 910 320Z']
 ],wall:[
 [[554,407,1333,510,1327,789,553,1071],'M554 407L1333 510 1327 789 553 1071Z M860 513L919 518 919 619 859 621Z M1021 524L1050 527 1047 759 1017 766Z M1156 684L1252 671 1251 716 1156 735Z M744 785L762 781 773 785 772 800 757 804 744 801Z M1102 723L1122 720 1122 734 1102 738Z M1283 689L1303 686 1303 697 1283 701Z']
 ]}
]
const original=scenes.slice(),local=[]
scenes.splice(0,2,...demo)
const importBox=document.createElement('details')
importBox.innerHTML='<summary>'+t('Gunakan foto referensi','Use reference photo')+'</summary><p></p><input type="file" accept="image/jpeg,image/png,image/webp" aria-label="'+t('Foto referensi','Reference photo')+'"><button>'+t('Pakai gambar bawaan','Use default image')+'</button>'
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
// Rectify the photographed sheet, keeping only its actual surface, excluding
// packaging, logos and background. Store normalized luminance for recolouring.
let references={},job=0,layers=[]
const materials=new Map()
async function extract(ref){
 const img=new Image()
 img.src='assets/profiles/'+ref.file
 await img.decode()
 const c=document.createElement('canvas')
 c.width=c.height=960
 const g=c.getContext('2d',{willReadFrequently:true})
 g.drawImage(img,0,0,960,960)
 const src=g.getImageData(0,0,960,960).data
 const [a,b,d,e,f,h,l,m]=ref.corners
 const w=416,H=192,map=new Float32Array(w*H)
 let total=0,sq=0
 for(let y=0;y<H;y++){
  const v=(y+.5)/H,x0=a+(l-a)*v,x1=d+(f-d)*v,y0=b+(m-b)*v,y1=e+(h-e)*v
  for(let x=0;x<w;x++){
   const u=(x+.5)/w,i=(Math.floor(3*(y0+(y1-y0)*u))*960+Math.floor(3*(x0+(x1-x0)*u)))*4
   const lum=.27*src[i]+.62*src[i+1]+.11*src[i+2]
   map[y*w+x]=lum;total+=lum;sq+=lum*lum
  }
 }
 const mean=total/map.length,sigma=Math.max(2,Math.sqrt(sq/map.length-mean*mean))
 for(let j=0;j<map.length;j++)map[j]=Math.min(.55,Math.max(-.62,(map[j]-mean)*.16/sigma))
 return {map,w,H,width:ref.width,row:ref.row}
}
function material(id){
 const ref=references[id]
 if(!ref)return null
 if(!materials.has(id))materials.set(id,extract(ref).catch(()=>{materials.delete(id);return null}))
 return materials.get(id)
}
function masks(scene,img){
 const {width:w,height:h}=photo,sx=w/scene.w,sy=h/scene.h
 const temp=document.createElement('canvas');temp.width=w;temp.height=h
 const c=temp.getContext('2d',{willReadFrequently:true})
 c.drawImage(img,0,0,w,h)
 const raw=c.getImageData(0,0,w,h).data
 const lum=i=>raw[i]*.25+raw[i+1]*.62+raw[i+2]*.13
 layers=[]
 for(const k of surfaces)for(const [quad,path] of scene[k]||[]){
  c.clearRect(0,0,w,h);c.save();c.scale(sx,sy);c.fill(new Path2D(path),'evenodd');c.restore()
  const mask=c.getImageData(0,0,w,h).data
  // Soft contact shadows inside the cladding at openings and edge flashing.
  c.save();c.globalCompositeOperation='copy';c.filter='blur(7px)'
  c.drawImage(temp,-3,4);c.restore()
  const ao=c.getImageData(0,0,w,h).data,uv=projection(quad)
  // Diffuse illumination is fitted across each plane. No old cladding
  // pixels or high-frequency edges enter the replacement material.
  const room=scene.roof,wide=room?10.8:Math.hypot(quad[2]-quad[0],quad[3]-quad[1])/(scene.w===330?74:98)
  const tall=room?(k==='roof'?4.35:4.5):Math.hypot(quad[6]-quad[0],quad[7]-quad[1])/(scene.w===330?74:98)
  let n=0
  for(let i=3;i<mask.length;i+=4)if(mask[i])n++
  const pixels=new Float32Array(n*6)
  let ptr=0,L=0,U=0,V=0,UU=0,VV=0,UV=0,LU=0,LV=0
  for(let i=0;i<w*h;i++){
   const j=i*4
   if(!mask[j+3])continue
   const X=(i%w+.5)/sx,Y=(Math.floor(i/w)+.5)/sy
   const [u,v]=uv(X,Y),value=lum(j)
   L+=value;U+=u;V+=v;UU+=u*u;VV+=v*v;UV+=u*v;LU+=value*u;LV+=value*v
   const du=Math.hypot(uv(X+1/sx,Y)[0]-u,uv(X,Y+1/sy)[0]-u)
   pixels[ptr++]=j;pixels[ptr++]=u;pixels[ptr++]=v
   pixels[ptr++]=mask[j+3]/255;pixels[ptr++]=du*wide
   let shadow=.68+.32*ao[j+3]/255
   if(room&&k==='roof'){
    const scale=scene.w/1130
    const x=X/scale,y=Y/scale
    shadow*=1-.35*Math.exp(-(((x-544)/22)**2+((y-182)/9)**2))
    shadow*=1-.32*Math.exp(-(((x-782)/47)**2+((y-241-.4*(x-782))/12)**2))
   }
   pixels[ptr++]=shadow
  }
  UU-=U*U/n;VV-=V*V/n;UV-=U*V/n;LU-=L*U/n;LV-=L*V/n
  const det=UU*VV-UV*UV,dx=(LU*VV-LV*UV)/det,dy=(LV*UU-LU*UV)/det
  for(let i=0;i<pixels.length;i+=6){
   const u=pixels[i+1],v=pixels[i+2]
   const gradient=(dx*(u-U/n)+dy*(v-V/n))/Math.max(25,L/n)
   const edge=1-.24*Math.exp(-Math.max(v,0)*80)-.1*Math.exp(-Math.max(1-u,0)*100)
   pixels[i+5]*=Math.max(.5,Math.min(1.38,1+gradient*.83))*edge*(k==='roof'?1.02:.85)
   pixels[i+1]=u*wide;pixels[i+2]=v*tall
  }
  layers.push({k,pixels})
 }
}
function apply(data,layer,mat,a){
 const {map,w,H,width,row}=mat,p=layer.pixels
 const rgb=colors(a.brand)[a.n].hex.match(/../g).map(x=>parseInt(x,16))
 for(let i=0;i<p.length;i+=6){
  const j=p[i],u=p[i+1]/width,v=p[i+2]/(row||1.3)
  const y=row?v-Math.floor(v):Math.abs(v%2-1)
  const off=Math.min(H-1,Math.floor(y*H))*w
  const footprint=p[i+4]/width
  const count=Math.max(3,Math.min(12,Math.ceil(footprint*w/2)))
  let relief=0
  for(let s=0;s<count;s++){
   const x=u+((s+.5)/count-.5)*footprint
   relief+=map[off+Math.floor((x-Math.floor(x))*w)]
  }
  relief/=count
  const alpha=p[i+3],light=p[i+5]
  for(let ch=0;ch<3;ch++){
   const tint=((rgb[ch]*.86+15+ch*2)*(1+relief)+relief*37)*light
   data[j+ch]=data[j+ch]*(1-alpha)+Math.max(3,tint)*alpha
  }
 }
}
async function render(){
 if(!loaded)return
 const token=++job,{width:w,height:h}=photo
 save.disabled=split.disabled=true
 root.setAttribute('aria-busy','true')
 const sheets=await Promise.all(layers.map(({k})=>state[k].on?material(state[k].id):null))
 if(token!==job||!loaded)return
 out.drawImage(loaded,0,0,w,h)
 const frame=out.getImageData(0,0,w,h)
 const missing=[]
 layers.forEach((layer,i)=>{
  const a=state[layer.k]
  if(!a.on)return
  if(sheets[i])apply(frame.data,layer,sheets[i],a)
  else missing.push(labels[layer.k])
 })
 $('v-warning').textContent=missing.length?[...new Set(missing)].join(', ')+t(' · Foto profil belum tersedia. Bidang asli dipertahankan.',' · Profile photo unavailable. Original surface retained.'):''
 out.putImageData(frame,0,0);split.value=100;compare()
 save.disabled=missing.length>0;split.disabled=false
 root.setAttribute('aria-busy','false')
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
 sourceNote.textContent=scene===demo[state.scene]?(state.scene?t('Rekonstruksi AI dari foto referensi','AI reconstruction of reference photo'):t('Foto contoh SSBB','SSBB sample photo')):t('Foto referensi','Reference photo')
 importBox.querySelector('p').textContent=t('Hanya untuk foto referensi ','Only for reference photo ')+(state.scene+1)+' ('+ref.w+' × '+ref.h+'). '+t('Foto diproses di perangkat Anda.','Processed on your device.')
 const empty=$('v-empty')
 empty.hidden=false;empty.textContent=t('Memuat…','Loading…')
 try{
  const img=new Image();img.src=scene.src;await img.decode()
  if(ticket!==serial)return
  photo.width=buffer.width=scene.w;photo.height=buffer.height=scene.h
  if(scene===demo[0]){photo.width=buffer.width=546;photo.height=buffer.height=1120}
  masks(scene,img);loaded=img;await render();if(ticket!==serial)return
  empty.hidden=true;photo.hidden=false
 }catch{if(ticket===serial)empty.textContent=t('Foto tidak dapat dibuka.','Unable to open photo.')}
}
async function init(){
 try{
  const response=await fetch('catalog.json',{cache:'no-store'})
  const catalog=await response.json()
  references=await (await fetch('assets/profiles/map.json')).json()
  items=catalog.items.filter(p=>/^[a-z0-9-]+$/.test(p.id))
  if(!products('wall').length||!products('roof').length)throw Error()
  $('v-stamp').textContent='SSBB · '+new Date(catalog.checked).toLocaleString(en?'en-GB':'id-ID',{timeZone:'Asia/Jakarta'})+' WIB'
  fields();load()
 }catch{root.textContent=t('Katalog visual belum tersedia. Muat ulang halaman.','Visual catalogue unavailable. Reload this page.')}
}
if(root.hidden){
 const watcher=new MutationObserver(()=>{if(!root.hidden){watcher.disconnect();init()}})
 watcher.observe(root,{attributes:true,attributeFilter:['hidden']})
}else init()
})()
