const warranty = (()=>{
 const en=document.documentElement.lang==='en'
 const text=(id,english)=>en?english:id
 const labels=[text('Perforasi korosi','Corrosion perforation'),text('Warna','Colour')]
 const unit=n=>en?(n===1?'year':'years'):'tahun'
 const host=document.getElementById('guarantees')
 const entries=labels.map((label,key)=>{
  const card=document.createElement('div')
  card.className='w-card'
  const id=key?'colourYears':'years'
  const icon=key?'<path d="M12 2C9 6 4 11 4 15a8 8 0 0 0 16 0C20 11 15 6 12 2Z"/><path d="M8 15a4 4 0 0 0 4 4"/>':'<path d="M12 2 21 6V12Q20 18 12 22Q4 18 3 12V6Z M8 11 11 14 16 9"/>'
  card.innerHTML=`<label class="w-check"><input type="checkbox" id="${key?'colourOn':'corrosionOn'}" ${key?'':'checked'}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${icon}</svg>${label}</label>
  <div class="w-body"><label for="${id}">${text('Target (tahun)','Target (years)')}</label>
  <div class="w-input"><input id="${id}" type="number" inputmode="numeric" min="1" max="99" step="1" required value="${key?5:10}" aria-label="${label} · ${text('Target tahun','Target years')}"><div class="year-presets"></div></div></div>`
  host.append(card)
  const [check,field]=card.querySelectorAll('input')
  const presets=card.querySelector('.year-presets')
  for(const n of key?[3,5,10,12]:[5,10,20,30]){
   const b=document.createElement('button')
   b.type='button';b.textContent=n
   b.setAttribute('aria-label',label+' · '+n+' '+unit(n))
   b.onclick=()=>{field.value=n;field.dispatchEvent(new Event('input',{bubbles:true}))}
   presets.append(b)
  }
  return {key,label,card,check,field,presets}
 })
 function read(){
  const selected=[]
  for(const {key,check,field,card,presets} of entries){
   field.disabled=!check.checked
   card.classList.toggle('enabled',check.checked)
   card.querySelector('.w-body').hidden=!check.checked
   for(const b of presets.children)b.setAttribute('aria-pressed',String(+b.textContent===field.valueAsNumber))
   if(check.checked)selected.push({key,years:field.valueAsNumber})
  }
  return selected
 }
 function decide(base,warehouse,targets){
  const [corrosion,colour]=[0,1].map(k=>targets.find(t=>t.key===k)?.years)
  if([4,5,7,8].includes(base))return base
  // Preserve the initial material when only one of two requirements fails.
  if(targets.length===2){
   const initial=warehouse&&base===6?7:base===6&&corrosion===10?2:base
   if(targets.some(({key,years})=>years<=data[initial][key+2]))return initial
   return base===3?3:6
  }
  if(warehouse&&base===6&&(!corrosion||corrosion<=10)&&(!colour||colour<=5))return 7
  if(corrosion>10||colour>data[base][3])return 6
  if(corrosion===10&&base===6)return 2
  return base
 }
 function evaluate(i,targets){
  const checks=targets.map(({key,years})=>{
   const max=data[i][key+2]
   return {key,label:labels[key],years,max,pass:max>=years}
  })
  const failed=checks.filter(c=>!c.pass)
  const partial=failed.length&&failed.length<checks.length
  const status=!checks.length?text('Tanpa target garansi','No warranty target'):partial?text('1 dari 2 syarat terpenuhi','1 of 2 requirements met'):failed.length?text('Target belum terpenuhi','Target not met'):text('Dalam batas brosur','Within brochure limits')
  const detail=checks.map(c=>`<div class="w-result"><div><b>${c.label}</b><span class="${c.pass?'green':'gold'}">${c.pass?text('✓ Terpenuhi','✓ Met'):text('Belum terpenuhi','Not met')}</span></div><p>Target ${c.years} ${unit(c.years)} · ${c.max?text('Maks. ','Max. ')+c.max+' '+unit(c.max):text('Tidak ada garansi ini','No coverage')}</p></div>`).join('')
  const reply=checks.map(c=>{
   const demand=c.years+' '+unit(c.years)
   if(!c.max)return text('Garansi '+c.label.toLowerCase()+' tidak tersedia untuk produk ini.','This product has no '+c.label.toLowerCase()+' warranty.')
   const cap=c.max+' '+unit(c.max)
   return text('Garansi '+c.label.toLowerCase()+' hingga '+cap+(c.pass?' memenuhi':' belum memenuhi')+' target '+demand+'.','The '+c.label.toLowerCase()+' warranty of up to '+cap+(c.pass?' meets':' falls short of')+' the '+demand+' target.')
  }).join(' ')
  return {status,detail,reply,bad:failed.length>0,partial,failed}
 }
 return {read,decide,evaluate}
})()
