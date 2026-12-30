const sectorNames=['Residential','Industrial','Commercial','Infrastructure']
const sectorArt=i=>'<img class="sector-art" alt="" src="assets/sectors/'+sectorNames[i].toLowerCase()+'.svg">'
const picker=(()=>{
 const en=document.documentElement.lang==='en'
 const paths={
 house:'M2 11 12 3 22 11M5 9V21H19V9M10 21V14H14V21',
 houses:'M1 11 8 5 15 11M3 10V20H13V10M12 6 16 3 23 9M20 8V18H16',
 factory:'M3 21V10L10 6V11L17 7V3H21V21Z M6 16H9M12 16H15',
 warehouse:'M2 21V8L12 3 22 8V21ZM6 21V11H18V21M6 15H18M6 18H18',
 gear:'M4 18 14 8M14 8Q13 2 20 3L17 6 19 8 22 5Q23 12 16 11L7 21Z',
 farm:'M12 21V12Q1 13 3 4Q12 4 12 12Q12 2 22 3Q22 13 12 12M4 21Q12 16 20 21',
 office:'M4 21V3H15V21M15 10H21V21H2M8 7H11M8 11H11M8 15H11',
 mall:'M4 9V21H20V9M2 9 5 3H19L22 9ZM9 21V14H15V21M8 9 9 3M16 9 15 3',
 shop:'M4 8H20L22 21H2ZM8 11V7A4 4 0 0 1 16 7V11',
 station:'M5 4Q12 1 19 4V17H5ZM5 11H19M9 14H9.1M15 14H15.1M8 17 4 22M16 17 20 22',
 public:'M2 9 12 3 22 9ZM6 12V19M12 12V19M18 12V19M2 21H22',
 cool:'M2 13 12 6 22 13M6 14H17Q22 14 20 10M4 18H14Q19 18 16 22M12 2V3M3 5 5 7',
 leaf:'M4 20 16 9M6 18C1 8 11 5 21 3Q22 23 6 18Z',
 clean:'M3 21V11L12 4 21 11V21ZM7 21V14H16',
 sheet:'M3 17 7 5H22L18 17ZM8 17 12 5M13 17 17 5M3 20H18',
 frame:'M2 18 12 5 22 18ZM12 5V18M7 12 12 18 17 12',
 stud:'M3 3H21V21H3ZM9 3V21M15 3V21M3 12H9M15 12H21',
 matt:'M12 3A9 9 0 1 1 12 21A9 9 0 1 1 12 3M12 3V21M15 8V16M18 11V13',
 wall:'M3 21V4H21V21ZM8 4V21M15 4V21',
 zinc:'M2 7 12 2 22 7 12 12ZM2 12 12 17 22 12M2 17 12 22 22 17',
 colour:'M12 3Q18 10 18 14A6 6 0 0 1 6 14Q6 10 12 3ZM9 14Q9 17 12 17',
 shield:'M12 2 21 6V12Q20 18 12 22Q4 18 3 12V6ZM8 11 11 14 16 9',
 unknown:'M12 3A9 9 0 1 1 12 21A9 9 0 1 1 12 3M9 9A3 3 0 1 1 14 11L12 13V14M12 17H12.1',
 sea:'M2 11Q4 9 7 11T12 11T17 11T22 11M2 16Q4 14 7 16T12 16T17 16T22 16M8 7Q12 0 16 7'
 }
 const uses=['house houses','factory warehouse gear farm','office mall warehouse shop','station public']
 const selectIds=['use','need','kind','env']
 const get=id=>document.getElementById(id)
 const inputs=selectIds.map(get)
 const years=get('years')
 const bar=document.createElement('div')
 bar.className='pick-mode'
 bar.innerHTML='<span>'+(en?'Selection mode':'Cara memilih')+'</span><button type="button" aria-pressed="true">'+(en?'Cards':'Kartu')+'</button><button type="button" aria-pressed="false">Dropdown</button>'
 const start=get('use').closest('label')
 start.before(bar)
 const groups=inputs.map(input=>{
  const label=input.closest('label')
  const group=document.createElement('div')
  group.className='pick-options pick-'+input.id
  group.setAttribute('role','group')
  group.setAttribute('aria-label',label.firstChild.textContent)
  label.after(group)
  return group
 })
 const kind=inputs[2].closest('label'),year=years.closest('label')
 const row=kind.parentNode
 row.classList.add('target-row')
 const wrap=document.createElement('div')
 row.prepend(wrap);wrap.append(kind,groups[2])
 const presets=document.createElement('div')
 presets.className='year-presets'
 year.after(presets)
 const right=document.createElement('div')
 row.append(right);right.append(year,presets)
 for(const value of [5,10,12,20,30]){
  const btn=document.createElement('button')
  btn.textContent=value;btn.type='button'
  btn.setAttribute('aria-label',value+(en?' years':' tahun'))
  btn.onclick=()=>{years.value=value;years.dispatchEvent(new Event('input',{bubbles:true}))}
  presets.append(btn)
 }
 function mode(cards){
  try{sessionStorage.setItem('nsbi-selector-mode',cards?'cards':'dropdown')}catch{}
  start.closest('article').classList.toggle('pick-cards',cards)
  Array.from(bar.children).slice(1).forEach((b,i)=>b.setAttribute('aria-pressed',String(cards===(i===0))))
 }
 bar.children[1].onclick=()=>mode(true);bar.children[2].onclick=()=>mode(false)
 let cards=true
 try{cards=sessionStorage.getItem("nsbi-selector-mode")!=="dropdown"}catch{}
 mode(cards)
 return function sync(s){
  const keys=[uses[s],s?'colour matt zinc frame stud wall':'cool leaf clean sheet frame stud matt wall zinc','shield colour','unknown leaf sea factory']
  inputs.forEach((input,i)=>{
   const group=groups[i]
   if(group.dataset.keys!==keys[i]){
    group.dataset.keys=keys[i]
    group.replaceChildren(...Array.from(input.options,(opt,j)=>{
     const b=document.createElement('button')
     b.type='button'
     b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[keys[i].split(' ')[j]]+'"/></svg>'
     b.append(opt.text)
     b.onclick=()=>{
      if(input.selectedIndex===j)return
      input.selectedIndex=j
      input.dispatchEvent(new Event('input',{bubbles:true}))
      input.dispatchEvent(new Event('change',{bubbles:true}))
     }
     return b
    }))
   }
   Array.from(group.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===input.selectedIndex)))
  })
  Array.from(presets.children).forEach(b=>b.setAttribute('aria-pressed',String(+years.value===+b.textContent)))
  Array.from(get('shortcuts').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===s)))
 }
})()
