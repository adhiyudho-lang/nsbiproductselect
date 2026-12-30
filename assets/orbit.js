// Reproject the reference photograph and its material composite through the
// same perspective camera. Depth is relative to the closest building corner.
window.nsbiHouse=function({photo,buffer,original,t,refresh}){
 const el=id=>document.getElementById(id)
 const flat=el('v-flat'),model=el('v-model'),home=el('v-home'),degrees=el('v-degrees')
 let active=false,drag,frame,yaw=0,rise=0
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
 function view(on,x=yaw,y=rise){
  active=on
  yaw=clamp(Math.round(x),-10,10)
  rise=clamp(Math.round(y),0,15)
  home.hidden=degrees.hidden=!on
  degrees.textContent='↑ '+rise+'°  '+(yaw<0?'←':yaw>0?'→':'↔')+' '+Math.abs(yaw)+'°'
  model.setAttribute('aria-pressed',String(on))
  flat.setAttribute('aria-pressed',String(!on))
  photo.classList.toggle('rotating',on)
  el('v-tip').textContent=on?t('Geser ke atas hingga 15° atau ke kiri dan kanan hingga 10°. Perspektif diperkirakan dari satu foto.','Drag up to 15° or sideways up to 10° each way. Perspective estimated from one photo.'):t('Pilih 3D untuk menggeser sudut pandang.','Select 3D to adjust the view.')
  if(!frame)frame=requestAnimationFrame(()=>{frame=null;refresh()})
 }
 const resetView=()=>view(true,0,0)
 home.onclick=resetView
 // Some touch browsers suppress the first synthetic click after a drag.
 home.onpointerup=e=>{
  if(e.pointerType==='touch'&&e.isPrimary&&document.elementFromPoint(e.clientX,e.clientY)===home)resetView()
 }
 model.onclick=()=>view(true)
 flat.onclick=()=>view(false)
 photo.onpointerdown=e=>{
  if(!active||!e.isPrimary||e.button!==0)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,rise}
  photo.setPointerCapture(e.pointerId)
 }
 photo.onpointermove=e=>{
  if(!active||drag?.id!==e.pointerId)return
  view(true,drag.yaw+(e.clientX-drag.x)*30/photo.clientWidth,drag.rise+(drag.y-e.clientY)*32/photo.clientHeight)
 }
 photo.onlostpointercapture=()=>{drag=null}
 photo.onkeydown=e=>{
  const dir={ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
  if(dir){e.preventDefault();view(true,yaw+dir[0],rise+dir[1])}
  if(e.key==='Home'&&active){e.preventDefault();home.click()}
  if(e.key==='Escape')view(false)
 }

 // Gable, eaves, ridge and footprint in the 1423 x 1105 reference.
 // The outside ring holds the photograph edges in place as the camera moves.
 const house=[[250,56,1.21],[124,510,1.33],[125,752,1.33],[553,1071,1],
              [1327,789,1.68],[1333,510,1.68],[1047,325,1.89],[554,406,1]]
 const rim=[[250,0],[0,510],[0,1105],[553,1105],[1423,1105],[1423,510],[1423,0]]
 const faces=[[0,1,7],[1,2,7],[2,3,7],[3,4,7],[4,5,7],[5,6,7],[6,0,7]]
 for(let i=1;i<6;i++){
  const j=i+1
  faces.push([i,i+8,j],[j,i+8,j+8])
 }
 // Fill the upper left corner separately.
 rim.push([0,0])
 faces.push([8,9,15],[0,9,1],[0,8,9])
 // Keep both chimney silhouettes aligned with their bases on the ridge.
 rim.push([700,140],[1004,152],[700,0],[1004,0])
 faces.push([0,16,8],[8,16,18],[16,17,18],[18,17,19],[19,17,14],[14,17,6],
            [0,6,16],[16,6,17])
 const points=[...house,...rim]
 function project(weights){
  const a=yaw*Math.PI/180,b=rise*Math.PI/180,f=940,pivot=1.24
  const c=Math.cos(a),s=Math.sin(a),u=Math.cos(b),v=Math.sin(b)
  const coords=house.map(([x,y,z])=>{
   const X=(x-711)*z/f,Y=(y-552)*z/f,Z=z-pivot
   const depth=s*X+c*Z
   const scale=f/(pivot+depth)
   return [711+scale*(c*X-s*Z),552+scale*(u*Y-v*depth)]
  })
  // Ease the framing back just enough to retain the whole roof and foundation.
  const fit=Math.min(1,...coords.map(([x,y])=>Math.min(680/Math.abs(x-711),527/Math.abs(y-552))))
  const out=coords.map(([x,y])=>[711+fit*(x-711),552+fit*(y-552)]).concat(rim)
  for(const i of [16,17]){
   const [x,y]=points[i],k=(x-250)/797
   const weight=k*weights[6]/((1-k)*weights[0]+k*weights[6])
   const X=out[0][0]*(1-weight)+out[6][0]*weight
   const Y=out[0][1]*(1-weight)+out[6][1]*weight
   out[i]=[X,Y+(y-56-k*269)*fit]
   out[i+2]=[X,0]
  }
  out[8]=[out[0][0],0]
  out[9]=[0,out[1][1]]
  out[11]=[out[3][0],1105]
  out[13]=[1423,out[5][1]]
  return out
 }

 // Perspective-correct scanlines keep adjacent faces seamless without a GPU.
 let before,after,output
 function render(g,cut){
  const {width:w,height:h}=photo
  if(!before){
   const tmp=document.createElement('canvas')
   tmp.width=w;tmp.height=h
   const ctx=tmp.getContext('2d')
   ctx.drawImage(original(),0,0,w,h)
   before=ctx.getImageData(0,0,w,h).data
   output=g.createImageData(w,h)
  }
  if(!after)after=buffer.getContext('2d').getImageData(0,0,w,h).data
  const pixels=output.data
  const a=yaw*Math.PI/180
  const weights=house.map(([x,y,z])=>1.24/z+Math.sin(a)*(x-711)/940+Math.cos(a)*(1-1.24/z))
  const dst=project(weights)
  const verts=points.map(([x,y],i)=>{
   const q=1/(weights[i]||1)
   return [dst[i][0]*w/1423,dst[i][1]*h/1105,x*w/1423*q,y*h/1105*q,q]
  })
  function edge(A,B,y){
   const k=(y-A[1])/(B[1]-A[1])
   return [0,2,3,4].map(i=>A[i]+k*(B[i]-A[i]))
  }
  for(const face of faces){
   const [A,B,C]=face.map(i=>verts[i]).sort((u,v)=>u[1]-v[1])
   for(let y=Math.ceil(A[1]-.5);y<C[1]-.5;y++){
    let L=edge(A,C,y+.5),R=y+.5<B[1]?edge(A,B,y+.5):edge(B,C,y+.5)
    if(L[0]>R[0])[L,R]=[R,L]
    const start=Math.ceil(L[0]-.5),end=Math.ceil(R[0]-.5)
    const span=R[0]-L[0],du=(R[1]-L[1])/span,dv=(R[2]-L[2])/span,dq=(R[3]-L[3])/span
    for(let x=start;x<end;x++){
     const k=x+.5-L[0],z=1/(L[3]+dq*k)
     const u=Math.max(0,Math.min(w-1.001,(L[1]+du*k)*z-.5))
     const v=Math.max(0,Math.min(h-1.001,(L[2]+dv*k)*z-.5))
     const i=u|0,j=v|0,s=4*(j*w+i),d=4*(y*w+x),src=x<cut?before:after
     const fx=u-i,fy=v-j,tl=(1-fx)*(1-fy),tr=fx*(1-fy),bl=(1-fx)*fy,br=fx*fy
     for(let n=0;n<3;n++){
      const p=s+n
      pixels[d+n]=src[p]*tl+src[p+4]*tr+src[p+4*w]*bl+src[p+4*w+4]*br
     }
     pixels[d+3]=255
    }
   }
  }
  g.putImageData(output,0,0)
 }
 function draw(g,cut){
  const {width:w,height:h}=photo
  if(yaw||rise)render(g,cut)
  else{
   if(cut)g.drawImage(original(),0,0,w,h)
   if(cut<w)g.drawImage(buffer,cut,0,w-cut,h,cut,0,w-cut,h)
  }
  if(cut>0&&cut<w){g.fillStyle='#fff';g.fillRect(cut-1,0,3,h)}
 }
 view(false)
 return {
  get active(){return active},draw,
  update(){after=null},
  reset(){before=after=output=null;view(false,0,0)},
  exportView(){
   if(!active)return buffer
   const c=document.createElement('canvas');c.width=photo.width;c.height=photo.height
   draw(c.getContext('2d'),0);return c
  }
 }
}
