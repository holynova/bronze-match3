import qrUrl from './assets/qr.png'
import {vessels} from './game.js'

const url=document.querySelector('link[rel=canonical]').href
const title='路普循环 · 青铜三消'
const text='先消盘，再消匜，看看水流会冲过哪一列。'
const track=name=>window.umami?.track(name,{scope:'site'})
const $=id=>document.getElementById(id)

async function load(path) {
  const img=new Image()
  img.src=path
  await img.decode()
  return img
}

async function renderCard(vesselURL) {
  const pieces=['盘','匜']
  const [scene,logo,qr,...sprites]=await Promise.all([
    load('/relic/moon.webp'),load('/relic/title.webp'),load(qrUrl),
    ...pieces.map(key=>load(vesselURL(key)))
  ])
  await document.fonts.ready
  const canvas=document.createElement('canvas')
  canvas.width=900
  canvas.height=1260
  const ctx=canvas.getContext('2d')
  ctx.drawImage(scene,0,0,900,1599)
  const shade=ctx.createLinearGradient(0,195,0,1004)
  for(const [stop,alpha] of [[0,0],[.3,.36],[.54,.12],[.73,.56],[1,.64]]){
    shade.addColorStop(stop,'rgba(8,23,24,'+alpha+')')
  }
  ctx.fillStyle=shade
  ctx.fillRect(0,195,900,1065)
  ctx.strokeStyle='#efc57f'
  ctx.lineWidth=3
  ctx.strokeRect(22,22,856,1216)
  ctx.shadowColor='#00111e'
  ctx.shadowBlur=15
  ctx.drawImage(logo,218,242,464,155)
  ctx.textAlign='center'
  function label(value,x,y,size,color='#ffe7ad',font='"Songti SC",serif') {
    ctx.fillStyle=color
    ctx.font='bold '+size+'px '+font
    ctx.fillText(value,x,y)
  }
  label('青 铜 三 消',450,460,44)
  for (const [i,img] of sprites.entries()) {
    const x=i===0?265:635
    const h=246*img.height/img.width
    ctx.drawImage(img,x-123,623-h/2,246,h)
    const [pinyin,use]=vessels[pieces[i]]
    label(pieces[i]+' '+pinyin,x,792,50)
    label(use,x,850,36,'#b1edee')
  }
  label('＋',450,640,52)
  label('先消盘，再消匜，水流冲过一整列',450,951,42,'#fff5d9')
  ctx.shadowBlur=0
  ctx.fillStyle='#061e2eef'
  ctx.fillRect(42,1004,816,211)
  ctx.imageSmoothingEnabled=false
  ctx.drawImage(qr,650,1017,185,185)
  label('扫码试玩  ·  不限步数',349,1092,39)
  label(url,349,1161,29,'#fff','sans-serif')
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
    if (blob) resolve(new File([blob],'bronze-match3.png',{type:blob.type}))
    else reject(new Error('PNG export failed'))
  },'image/png'))
}

export async function shareCard(show,vesselURL) {
  track('share_card_open')
  show('分享游戏',`<div id="shareCard"></div>
    <p id="shareStatus" class="notice" aria-live="polite">正在绘制分享图…</p>
    <input id="shareUrl" aria-label="游戏网址" readonly>
    <div class="buttons sharing">
      <button id="copyLink">复制链接</button>
      <button id="downloadCard" class="primary" disabled>下载图片</button>
      <button id="nativeShare" hidden>系统分享</button>
    </div>`)
  const status=$('shareStatus'), input=$('shareUrl'), container=$('shareCard')
  const dialog=container.closest('dialog')
  input.value=url
  input.onclick=()=>input.select()
  $('copyLink').onclick=async()=>{
    try {
      await navigator.clipboard.writeText(url)
      status.textContent='已复制游戏链接'
      track('share_link_copy')
    } catch {
      input.focus()
      input.select()
      status.textContent='请手动复制下方链接'
    }
  }
  try {
    const file=await renderCard(vesselURL)
    if(!dialog.open || !container.isConnected)return
    const src=URL.createObjectURL(file)
    dialog.addEventListener('close',()=>setTimeout(()=>URL.revokeObjectURL(src),30000),{once:true})
    const img=new Image()
    img.src=src
    img.alt='路普循环 · 盘与匜的水器合璧和试玩二维码'
    container.append(img)
    status.textContent='分享图已生成，可保存图片或复制链接'
    $('downloadCard').disabled=false
    $('downloadCard').onclick=()=>{
      const link=document.createElement('a')
      link.href=src
      link.download=file.name
      container.append(link)
      link.click()
      link.remove()
      status.textContent='已请求下载分享图'
      track('share_card_download')
    }
    const data={title,text,url,files:[file]}
    if(navigator.share && navigator.canShare?.(data)) {
      $('nativeShare').hidden=false
      $('nativeShare').onclick=async()=>{
        try {
          await navigator.share(data)
          status.textContent='已完成分享'
          track('share_card_native')
        } catch(e) {
          status.textContent=e.name==='AbortError'?'已取消分享':'可以下载图片或复制链接'
        }
      }
    }
  } catch { status.textContent='图片暂时无法生成，仍可复制链接' }
}
