// Orthographic orbit, metres. X follows the ridge; Y crosses the gable; Z is up.
// Canvas projects each planar face independently, including on devices without WebGL.
window.nsbiHouse=function({photo,buffer,split,t,state,apply,refresh}){
 const el=id=>document.getElementById(id)
 const angle=el('v-angle'),flat=el('v-flat'),model=el('v-model'),degrees=el('v-degrees')
 let active=false,drag,frame,cache={},sheets={},sheetViews={},dirty=true
 const W=10.8,D=6.6,H=4.5,R=7.34
 function redraw(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=null;refresh()})
 }
 function view(on,value=+angle.value){
  dirty=true
  active=on
  angle.value=Math.round(value)
  degrees.textContent=angle.value+'°'
  model.setAttribute('aria-pressed',String(on))
  flat.setAttribute('aria-pressed',String(!on))
  el('v-tip').textContent=on?t('Model perkiraan • Geser vertikal untuk mengubah sudut.','Approximate model • Drag vertically to change the angle.'):t('Geser rumah ke atas atau bawah untuk memutar tampilan 3D.','Drag the house up or down to rotate the 3D view.')
  redraw()
 }
 angle.oninput=()=>view(true)
 model.onclick=()=>view(true)
 flat.onclick=()=>view(false)
 photo.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  drag={id:e.pointerId,start:e.clientY,a:+angle.value}
  photo.setPointerCapture(e.pointerId)
 }
 photo.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const dy=drag.start-e.clientY
  if(Math.abs(dy)>2||active)view(true,drag.a+dy*95/photo.clientHeight)
 }
 photo.onlostpointercapture=()=>{drag=null}
 photo.onkeydown=e=>{
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();view(true,+angle.value+(e.key==='ArrowUp'?4:-4))}
  if(e.key==='Escape')view(false)
 }
 function make(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c
 }
 // Build the same material map in world space instead of sampling a flattened
 // screenshot. The cutouts and the other roof slope get their own geometry.
 function surface(k,before){
  const mat=before?null:sheets[k],a=state()[k]
  const key=mat?[k,a.id,a.brand,a.n].join('-'):k
  if(cache[key])return cache[key]
  const w=1296,h=k==='roof'?522:540,c=make(w,h),g=c.getContext('2d')
  if(mat){
   const img=g.createImageData(w,h),stride=32,pixels=new Float32Array(w*stride*6)
   img.data.fill(255)
   for(let y=0;y<h;y+=stride){
    const count=Math.min(stride,h-y)*w
    for(let i=0;i<count;i++){
     const j=i*6,x=i%w,v=y+Math.floor(i/w)
     pixels[j]=(y*w+i)*4;pixels[j+1]=x/120;pixels[j+2]=v/120
     pixels[j+3]=1;pixels[j+4]=1/120;pixels[j+5]=(k==='wall'?.88:1.04)*(1-.14*v/h)
    }
    apply(img.data,{pixels:pixels.subarray(0,count*6)},mat,a)
   }
   g.putImageData(img,0,0)
  }else{
   const tw=k==='roof'?59:86,th=k==='roof'?23:34
   for(let y=0;y<h;y+=th)for(let x=-(y/th%2)*tw*.5;x<w;x+=tw){
    const shade=(k==='roof'?113:57)+Math.round(7*Math.sin(x*11+y*29))
    g.fillStyle='rgb('+shade+','+(shade+6)+','+(shade+16)+')';g.fillRect(x,y,tw,th)
    g.strokeStyle='#152031ab';g.lineWidth=1.6;g.strokeRect(x,y,tw,th)
    g.fillStyle='#ffffff20';g.fillRect(x+1,y+2,tw-2,1)
   }
  }
  const shade=g.createLinearGradient(0,0,0,h)
  shade.addColorStop(0,'#09101e72');shade.addColorStop(.055,'#09101e00')
  shade.addColorStop(.85,'#08111e08');shade.addColorStop(1,'#08111e33')
  g.fillStyle=shade;g.fillRect(0,0,w,h)
  if(Object.keys(cache).length>8)cache={}
  return cache[key]=c
 }
 function paint(g,original){
  const w=g.canvas.width,h=g.canvas.height
  const theta=angle.value*Math.PI/180,az=.58,sa=Math.sin(az),ca=Math.cos(az),se=Math.sin(theta),ce=Math.cos(theta)
  const sky=g.createLinearGradient(0,0,0,h)
  sky.addColorStop(0,'#89a5bd');sky.addColorStop(.52,'#ecf1f3');sky.addColorStop(1,'#b0bfca')
  g.fillStyle=sky;g.fillRect(0,0,w,h)
  const span=W*sa+D*ca,top=(W*sa+D*.5*ca)*se+R*ce
  const height=Math.max(top,span*se+H*ce)
  const scale=Math.min(.79*w/(W*ca+D*sa),.75*h/height)
  const project=([x,y,z])=>[w*.514+scale*((x-W/2)*ca-(y-D/2)*sa),h*.485+scale*(height/2-(x*sa+y*ca)*se-z*ce)]
  function face(color,...points){
   g.beginPath()
   points.map(project).forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
   g.closePath();g.fillStyle=color;g.fill()
  }
  function texture(img,a,b,c){
   const [x,y]=project(a),[r,s]=project(b),[u,v]=project(c)
   g.save();g.transform(r-x,s-y,u-x,v-y,x,y)
   g.drawImage(img,0,0,1,1);g.restore()
  }
  function box(x,y,z,l,d,b,front,side,top){
   face(front,[x,y,z],[x,y+d,z],[x,y+d,z+b],[x,y,z+b])
   face(side,[x,y,z],[x+l,y,z],[x+l,y,z+b],[x,y,z+b])
   face(top,[x,y,z+b],[x+l,y,z+b],[x+l,y+d,z+b],[x,y+d,z+b])
  }
  const dark='#17232e',steel='#8594a1',edge='#d9e2e9',wood='#95592e'
  const floor=-.11
  g.save();g.shadowColor='#13273975';g.shadowBlur=scale*.34;g.shadowOffsetY=scale*.12
  box(-1.4,-.75,floor,W+2.15,D+1.45,.1,'#667785','#758695','#a1b1a6')
  g.restore()
  for(let i=0;i<7;i++)for(let j=0;j<2;j++)box(-1.36+j*.68,i*.94,-.015,.66,.922,.02,steel,steel,i%2?'#c5c6bf':'#c1c3bc')
  for(let i=0;i<16;i++)box(.06+i*.67,-.64,-.012,.58,.58,.025,steel,steel,'#d7d7d2')
  g.save();g.shadowColor='#08121de6';g.shadowBlur=scale*.3
  face('#36444b',[0,0,0],[W,0,0],[W,D,0],[0,D,0]);g.restore()
  const roof=surface('roof',original),wall=surface('wall',original)
  // Both pitches share the ridge. The far face becomes visible above its tangent.
  if(se*ca>(R-H)/(D/2)*ce){
   texture(roof,[0,D/2,R],[W,D/2,R],[0,D,H])
   face('#08162242',[0,D/2,R],[W,D/2,R],[W,D,H],[0,D,H])
  }
  texture(wall,[0,0,H],[W,0,H],[0,0,0])
  function windowBay(x,z,l,b){
   box(x,-.03,z,l,.03,b,steel,dark,edge)
   box(x+.047,-.044,z+.05,l-.094,.014,b-.1,wood,'#8b6242','#e8c094')
   face('#233e45',[x+.085,-.045,z+.1],[x+l-.085,-.045,z+.1],[x+l-.085,-.045,z+b-.08],[x+.085,-.045,z+b-.08])
   face('#7da0b681',[x+.085,-.045,z+.52*b],[x+l-.085,-.045,z+.32*b],[x+l-.085,-.045,z+b-.08],[x+.085,-.045,z+b-.08])
   box(x-.02,-.12,z,l+.04,.12,.046,steel,steel,edge)
  }
  windowBay(2.36,2.94,.78,1.03);windowBay(4.48,1.1,.5,2.87);windowBay(7.44,1.62,1.94,.61)
  for(const x of [1.29,5.95,9.92])box(x,-.15,1.86,.16,.15,.15,'#354250',dark,'#788896')
  texture(roof,[0,D/2,R],[W,D/2,R],[0,0,H])
  box(0,-.032,H-.055,W,.047,.07,dark,'#465465',steel)
  box(0,D/2-.04,R-.045,W,.09,.08,steel,steel,edge)
  // Recessed wood and glass gable facade with an upper floor balcony.
  function front(y,z,l,b,col,x=0){
   face(col,[x,y,z],[x,y+l,z],[x,y+l,z+b],[x,y,z+b])
  }
  face(dark,[0,0,0],[0,D,0],[0,D,H],[0,D/2,R],[0,0,H])
  for(let i=0;i<66;i++){
   const y=i*.1,rise=Math.min(y,D-y-.1)*(R-H)*2/D
   front(y,0,.096,H+rise-.12,['#865032','#b07750','#93603d','#996346'][i%4])
  }
  for(const [y,len] of [[.38,1.34],[2.05,1.28],[3.42,1.36],[4.84,1.32]]){
   for(const z of [.06,2.63]){
    const b=z<1?2.45:1.96+Math.min(y,D-y-len)*.71
    front(y,z,len,b,dark)
    front(y+.055,z+.065,len-.11,b-.125,'#2a444c')
    face('#a0c7d554',[0,y+.055,z+b-.06],[0,y+len-.055,z+b-.06],[0,y+len-.055,z+.28*b],[0,y+.055,z+.61*b])
    front(y+len/2,z,.038,b,dark)
   }
  }
  box(-.58,1.9,2.43,.61,4.43,.17,'#667582',dark,'#bfcbd3')
  front(1.9,2.6,4.43,.78,'#b3dce360',-.58)
  box(-.59,1.9,3.38,.035,4.43,.035,dark,dark,edge)
  for(let i=0;i<=4;i++)front(1.9+1.1*i,2.6,.023,.78,steel,-.59)
  front(0,0,.17,H,steel);front(D-.17,0,.17,H,steel)
  face(steel,[0,0,H],[0,D/2,R],[0,D,H],[0,D-.17,H-.13],[0,D/2,R-.33],[0,.17,H-.13])
  const roofZ=y=>H+y*(R-H)/(D*.5)
  function skylight(x,y,l,d,c,offset){
   const point=(u,v)=>[u,v,roofZ(v)+offset]
   face(c,point(x,y),point(x+l,y),point(x+l,y+d),point(x,y+d))
  }
  skylight(5.7,1.6,1.06,1.03,dark,.03);skylight(5.77,1.67,.92,.89,'#9eb9cd',.04)
  skylight(5.79,2.25,.89,.29,'#dbe7ef',.05)
  box(8.01,2.47,roofZ(2.47),.68,.64,1.43,'#777e85','#a7abad','#c1c8cd')
  box(7.96,2.42,roofZ(2.47)+1.43,.78,.74,.065,dark,dark,steel)
  box(3.83,2.55,roofZ(2.55),.22,.22,.82,dark,'#485566',steel)
  box(3.8,2.52,roofZ(2.55)+.82,.28,.28,.05,dark,dark,steel)
 }
 function draw(g,cut){
  if(dirty){sheetViews={};dirty=false}
  const {width:w,height:h}=g.canvas
  function layer(before){
   if(!sheetViews[before]){
    const c=make(w,h);paint(c.getContext('2d'),before);sheetViews[before]=c
   }
   return sheetViews[before]
  }
  if(cut>0)g.drawImage(layer(true),0,0)
  if(cut<w)g.drawImage(layer(false),cut,0,w-cut,h,cut,0,w-cut,h)
  if(cut>0&&cut<w){g.fillStyle='#fff';g.fillRect(cut-1,0,3,h)}
 }
 return {
  get active(){return active},draw,
  reset(){dirty=true;view(false,22)},
  clear(){dirty=true;sheetViews={}},
  update(next){sheets=next;dirty=true},
  exportView(){
   if(!active)return buffer
   const c=make(photo.width,photo.height);draw(c.getContext('2d'),0);return c
  }
 }
}
