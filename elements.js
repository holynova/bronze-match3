// Shared transparent sprite atlases. Select a frame without scaling adjacent
// frames into it. Dust uses a separate texture per quadrant.
const sheets={}
for(const [name,nx,ny] of [['flame',8,6],['foam',6,4],['dust',2,2]]){
  const url='/relic/'+name+'.webp'
  const image=typeof Image==='function'?new Image():null
  if(image)image.src=url
  sheets[name]={url,image,nx,ny}
}
// Only called from the dedicated FX worker. Decoding stays off the UI thread.
export async function loadAtlases(){
  await Promise.all(Object.values(sheets).map(async sheet=>{
    const response=await fetch(sheet.url)
    sheet.image=await createImageBitmap(await response.blob())
  }))
}
export function surface(width,height){
  if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(width,height)
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  return canvas
}
export function stamp(g,name,frame,x,y,w,h,alpha=1){
  const {image,nx,ny}=sheets[name]
  if(!image.width || alpha<=0) return
  const sw=image.width/nx, sh=image.height/ny
  const i=Math.floor(frame)%(nx*ny)
  // Dust is a set of independent silhouettes. Water and flame are sequences.
  const f=name==='dust'?0:frame-Math.floor(frame)
  const a=Math.min(1,alpha)
  g.globalAlpha=a*(1-f)
  g.drawImage(image,(i%nx)*sw+1,Math.floor(i/nx)*sh+1,sw-2,sh-2,x-w/2,y-h/2,w,h)
  if(f){
    const j=(i+1)%(nx*ny)
    g.globalAlpha=a*f
    g.drawImage(image,(j%nx)*sw+1,Math.floor(j/nx)*sh+1,sw-2,sh-2,x-w/2,y-h/2,w,h)
  }
}

// The brazier hides the bottom of its flame. Floating flames need a soft
// base instead, so feather each atlas frame once at the smaller display size.
const plumes=[]
function flameFrame(i){
  if(!plumes[i]){
    const c=surface(96,128)
    const ctx=c.getContext('2d')
    stamp(ctx,'flame',i,48,64,96,128)
    const mask=ctx.createLinearGradient(0,72,0,125)
    mask.addColorStop(0,'#fff')
    mask.addColorStop(1,'#fff0')
    ctx.globalCompositeOperation='destination-in'
    ctx.fillStyle=mask
    ctx.fillRect(0,0,96,128)
    plumes[i]=c.transferToImageBitmap?c.transferToImageBitmap():c
  }
  return plumes[i]
}
export function plume(g,frame,x,y,w,h,alpha){
  if(!sheets.flame.image.width || alpha<=0)return
  const i=Math.floor(frame)%48,f=frame-Math.floor(frame)
  g.globalAlpha=alpha*(1-f)
  g.drawImage(flameFrame(i),x-w/2,y-h/2,w,h)
  if(f){
    g.globalAlpha=alpha*f
    g.drawImage(flameFrame((i+1)%48),x-w/2,y-h/2,w,h)
  }
}

function light(){
  const texture=document.createElement('canvas')
  texture.width=texture.height=144
  const g=texture.getContext('2d'),glow=g.createRadialGradient(72,72,0,72,72,72)
  glow.addColorStop(0,'#fff985')
  glow.addColorStop(.19,'#ff9b2fbb')
  glow.addColorStop(.5,'#ff53103d')
  glow.addColorStop(1,'#ff400000')
  g.fillStyle=glow
  g.fillRect(0,0,144,144)
  return texture
}

// Cache the dust field and sparks at layout time. The compositor handles
// their drift and plays the original 48 fire frames without a JS frame loop.
export function createWind(layer){
  const field=layer.querySelector('.drift')
  const lamps=[...document.querySelectorAll('.brazier')]
  const dialog=document.querySelector('dialog')
  const sun=light()
  const fires=lamps.map((lamp,i)=>{
    const node=document.createElement('div')
    node.className='torch'
    node.innerHTML=`<img class="cup" src="${lamp.getAttribute('src')}" alt="">
      <div class="flame"><div><img src="/relic/flame.webp" alt=""></div></div>
      <canvas></canvas><canvas></canvas>`
    layer.append(node)
    // Two small offset layers lift embers at different speeds.
    for(const [j,canvas] of node.querySelectorAll('canvas').entries()){
      canvas.width=canvas.height=256
      const ctx=canvas.getContext('2d')
      let seed=7913+103*i+42*j
      const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
      for(let k=0;k<54;k++){
        const u=random(),x=128+(random()-.5)*(80+u*61),y=250-u*228
        const size=.6+random()*1.35
        ctx.globalAlpha=1-u*.48
        ctx.fillStyle=k%3?'#ff7a14':'#ffda72'
        ctx.fillRect(x,y,size,size*2.5)
        if(k%2)ctx.drawImage(sun,x-size*4,y-size*4,size*9,size*9)
      }
    }
    return node
  })
  function layout(){
    if(layer.hidden)return
    const {width:w,height:h}=field.getBoundingClientRect()
    if(!w||!h)return
    const nav=document.getElementById('families').getBoundingClientRect()
    const rects=lamps.map(img=>img.getBoundingClientRect())
    for(const [i,node] of fires.entries()){
      const r=rects[i]
      const d=r.width || Math.min(nav.height*.285,nav.width*.087)
      const x=r.width?r.left:nav.x+nav.width*(i+1)/3-d/2
      const y=r.width?r.top:nav.top+nav.height*.49
      node.classList.toggle('small',!r.width)
      Object.assign(node.style,{left:x+'px',top:y+'px',width:d+'px'})
    }
    const ratio=Math.min(devicePixelRatio,1.4,1600/Math.max(w,h))
    field.width=Math.round(w*ratio)
    field.height=Math.round(h*ratio)
    const g=field.getContext('2d')
    g.setTransform(ratio,0,0,ratio,0,0)
    let seed=7913
    const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
    for(let i=0;i<14;i++){
      stamp(g,'dust',i,w*random(),h*(.6+random()*.39),w*(.51+i%3*.19),h*(.13+(i%4)*.083),.19)
    }
    g.fillStyle='#ffca76'
    for(let i=0;i<(w>1000?660:360);i++){
      const x=w*random(),y=h*(i%4===0?random():.5+.5*Math.sqrt(random()))
      const sz=.5+random()*.87
      g.globalAlpha=.19+random()*.47
      g.fillRect(x,y,sz*(1+random()),sz)
      if(i%6===0)g.drawImage(sun,x-sz*5,y-sz*5,sz*11,sz*11)
    }
  }
  const sync=()=>layer.classList.toggle('paused',document.hidden||dialog.open)
  const observer=new ResizeObserver(layout)
  observer.observe(layer)
  observer.observe(document.getElementById('families'))
  sheets.dust.image.addEventListener('load',layout)
  for(const img of lamps)img.addEventListener('load',layout)
  document.addEventListener('visibilitychange',sync)
  new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']})
  // A gust lifts embers from the two braziers. Keep the large dust field
  // still so only the small flame frames need compositing between moves.
  const sparks=fires.flatMap(node=>[...node.querySelectorAll('canvas')])
  let gusts=[]
  function reset(){
    for(const animation of gusts)animation.cancel()
    gusts=[]
  }
  return {
    enable(on){
      layer.hidden=!on
      if(!on)reset()
      sync()
    },
    reset,
    gust(bonds,depth){
      if(layer.hidden)return
      const lift=bonds.some(b=>b.group==='兵器')?42:Math.min(38,18+depth*4)
      reset()
      gusts=sparks.map((canvas,i)=>canvas.animate([
        {transform:'translate(-5%,12%)',opacity:0},
        {opacity:.98,offset:.18},
        {opacity:.77,offset:.52},
        {transform:`translate(8%,-${lift}%)`,opacity:0}
      ],{duration:930+(i%2)*320,delay:i*42,easing:'ease-out'}))
    }
  }
}
