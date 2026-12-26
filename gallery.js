import {exhibits,vessels} from './collection.js'

// Keep each turntable unloaded until the player asks to examine that object.
export function installGallery(sheet,dialog,tap,vesselURL,pronounce){
  sheet.addEventListener('click',event=>{
    const entry=event.target.closest('[data-object]')
    if(!entry) return
    tap()
    const list=entry.closest('.atlas'), title=sheet.querySelector('h2')
    const index=sheet.scrollTop, name=entry.dataset.object
    const [pinyin,use,info,,category,kind]=vessels[name]
    const places=exhibits.map(({keys,title},i)=>keys.includes(name) ?
      `<button data-exhibit="${i}">${title} ›</button>` : '').join('')
    list.hidden=true
    title.textContent=name+' · '+pinyin
    const view=document.createElement('section')
    view.className='specimen'
    view.innerHTML=`<div class="turn">
        <img src="${vesselURL(name)}" alt="${name}">
        <canvas width="320" height="320" aria-label="旋转查看${name}" role="slider"
          aria-valuemin="0" aria-valuemax="342" aria-valuenow="0" tabindex="0" hidden></canvas>
      </div>
      <div class="rotate">
        <button class="round" disabled aria-label="向左转">‹</button>
        <small>正在载入各面…</small>
        <button class="round" disabled aria-label="向右转">›</button>
      </div>
      <button class="hear" aria-label="听${name}的读音"><svg aria-hidden="true"><use href="#i-sound"/></svg>${name} · ${pinyin}</button>
      <p><b>${category} · ${kind} · ${use}</b><br>${info}</p>
      <div class="locations"><span>去展中玩</span>${places}</div>
      <div class="buttons"><button>返回图鉴</button></div>`
    view.querySelector('.hear').onclick=()=>pronounce(name)
    sheet.append(view)
    sheet.scrollTop=0
    const canvas=view.querySelector('canvas'), context=canvas.getContext('2d')
    const label=view.querySelector('small'),[prev,next]=view.querySelectorAll('.rotate button')
    const back=view.querySelector('.buttons button')
    const strip=new Image()
    let angle=0,grip
    function render(i){
      angle=(i%20+20)%20
      context.clearRect(0,0,320,320)
      context.drawImage(strip,(angle%5)*320,Math.floor(angle/5)*320,320,320,0,0,320,320)
      label.textContent=angle?'旋转 '+(angle*18)+'°':'左右拖动赏器'
      canvas.setAttribute('aria-valuenow',angle*18)
      canvas.setAttribute('aria-valuetext',angle*18+' 度')
    }
    strip.onload=()=>{
      if(!view.isConnected || !dialog.open)return
      view.querySelector('img').hidden=true
      canvas.hidden=next.disabled=prev.disabled=false
      render(0)
    }
    strip.onerror=()=>{label.textContent='暂时只能查看正面'}
    strip.src=vesselURL(name,true)
    prev.onclick=()=>render(angle-1)
    next.onclick=()=>render(angle+1)
    canvas.onkeydown=e=>{
      if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
        e.preventDefault()
        render(e.key==='Home'?0:e.key==='End'?19:angle+(e.key==='ArrowRight'?1:-1))
      }
    }
    canvas.onpointerdown=e=>{
      if(!e.isPrimary)return
      canvas.setPointerCapture(e.pointerId)
      grip={x:e.clientX,start:angle,id:e.pointerId}
    }
    canvas.onpointermove=e=>{
      if(grip?.id===e.pointerId){
        render(grip.start+Math.round((e.clientX-grip.x)*20/canvas.clientWidth))
      }
    }
    canvas.onlostpointercapture=()=>{grip=null}
    back.onclick=()=>{
      tap()
      view.remove()
      title.textContent='器物图鉴'
      list.hidden=false
      sheet.scrollTop=index
      entry.focus({preventScroll:true})
    }
    back.focus({preventScroll:true})
  })
}
