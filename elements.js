// Shared transparent sprite atlases. Select a frame without scaling adjacent
// frames into it. Dust uses a separate texture per quadrant.
const sheets={}
for(const [name,nx,ny] of [['flame',8,6],['foam',6,4],['dust',2,2]]){
  const image=new Image()
  image.src='/relic/'+name+'.webp'
  sheets[name]={image,nx,ny}
}
export function stamp(g,name,frame,x,y,w,h,alpha=1){
  const {image,nx,ny}=sheets[name]
  if(!image.naturalWidth || alpha<=0) return
  const sw=image.naturalWidth/nx, sh=image.naturalHeight/ny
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
    const c=document.createElement('canvas')
    c.width=96;c.height=128
    const ctx=c.getContext('2d')
    stamp(ctx,'flame',i,48,64,96,128)
    const mask=ctx.createLinearGradient(0,72,0,125)
    mask.addColorStop(0,'#fff')
    mask.addColorStop(1,'#fff0')
    ctx.globalCompositeOperation='destination-in'
    ctx.fillStyle=mask
    ctx.fillRect(0,0,96,128)
    plumes[i]=c
  }
  return plumes[i]
}
export function plume(g,frame,x,y,w,h,alpha){
  if(!sheets.flame.image.naturalWidth || alpha<=0)return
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

export function createWind(canvas){
  const ctx=canvas.getContext('2d')
  if(!ctx)return {enable(){},reset(){},gust(){}}
  const sun=light(), lamp=document.querySelector(".brazier")
  const dialog=document.querySelector('dialog'),main=document.querySelector('main')
  // Keep the slow dust bank small. Sparks and brazier flames move independently.
  const haze=document.createElement('canvas'),dust=haze.getContext('2d')
  let hazeTime=-Infinity,gridBounds
  let w,h,fires=[],raf,enabled=false,last=0,seed=7913,kick=0,when=-2400
  const rng=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  const grains=Array.from({length:540},()=>[rng(),rng(),rng(),rng()])
  function layout(){
    const box=canvas.getBoundingClientRect()
    w=box.width;h=box.height
    const scale=Math.min(1.6,devicePixelRatio,1480/Math.max(w,h,1))
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
    ctx.setTransform(scale,0,0,scale,0,0)
    const ratio=Math.min(.6,580/Math.max(w,h,1))
    haze.width=Math.ceil(w*ratio)
    haze.height=Math.ceil(h*ratio)
    dust.setTransform(ratio,0,0,ratio,0,0)
    hazeTime=-Infinity
    gridBounds=document.getElementById('grid').getBoundingClientRect()
    fires=[...document.querySelectorAll('.brazier')].map(img=>img.getBoundingClientRect()).filter(r=>r.width)
    if(!fires.length){
      const nav=document.querySelector('nav').getBoundingClientRect()
      const width=Math.min(nav.height*.285,nav.width*.087)
      fires=[1,2].map(k=>({small:true,width,height:width*1.22,
        left:nav.x+nav.width*(k/3)-width/2,top:nav.top+nav.height*.49}))
    }
  }
  // Bound the render rate and pause entirely behind a modal or a hidden page.
  function tick(now){
    if(!enabled || document.hidden || dialog.open)return
    raf=requestAnimationFrame(tick)
    if(now-last<10.5)return
    last=now
    const t=now*.001
    const molten=main.classList.contains('molten')
    const impulse=(molten ? .77 : 0)+kick*Math.exp(-Math.max(0,now-when)/535)
    const wind=t+.73*Math.sin(.84*t)-impulse*.45
    ctx.clearRect(0,0,w,h)
    ctx.globalCompositeOperation='source-over'
    if(now-hazeTime>=46){
      hazeTime=now
      dust.clearRect(0,0,w,h)
      for(let i=0;i<14;i++){
        const u=(.619*i+wind*(.032+(i%4)*.013)+1)%1
        const x=w*(1.66*u-.33)
        const y=h*(.64+(i%5)*.078+.036*Math.sin(2.7*x/w+3*i-t))
        const opacity=Math.sin(Math.PI*u)*(.21+impulse*.32)
        stamp(dust,'dust',i,x,y,w*(.51+i%3*.19),h*(.13+(i%4)*.083),opacity)
      }
    }
    ctx.globalAlpha=1
    ctx.drawImage(haze,0,0,w,h)
    ctx.globalCompositeOperation='lighter'
    for(const [i,r] of fires.entries()){
      const x=r.left+r.width*.5, y=r.top+r.height*.096, d=r.width
      const energy=1+Math.sin(t*7+i*9)*.05+Math.cos(t*11+i*3)*.07+impulse*.21
      if(r.small && lamp.naturalWidth){
        ctx.globalCompositeOperation='source-over'
        ctx.globalAlpha=1
        ctx.drawImage(lamp,r.left,r.top,d,r.height)
        ctx.globalCompositeOperation='lighter'
      }
      ctx.globalAlpha=molten?1:.66
      ctx.drawImage(sun,x-d*1.36,y-d*1.28,d*2.72,d*2.25)
      ctx.globalCompositeOperation='source-over'
      stamp(ctx,'flame',t*29+i*23,x,y-d*energy*.63,d*1.1,d*energy*1.43)
      ctx.globalCompositeOperation='lighter'
      stamp(ctx,'flame',t*35+i*15+20,x-.096*d,y-.395*d,d*.92,d*.92,.52)
      for(let j=0;j<74;j++){
        const [a,b,c,s]=grains[j+i*74]
        const u=(a+t*(.37+.55*b))%1
        const px=x+d*((c-.5)*.71+u*(.22+.16*Math.sin(t*3+s*30+u*5)))
        const py=y-d*u*(1+1.03*s)
        const size=(.35+b)*d/113
        ctx.globalAlpha=Math.sin(Math.PI*u)**.7
        ctx.fillStyle=s>.6?'#ff7914':'#ffce63'
        ctx.fillRect(px,py,size,size*2.5)
        if(s>.6)ctx.drawImage(sun,px-size*3,py-size*3,size*7,size*7)
      }
    }
    const count=w>900?grains.length:292
    for(let i=0;i<count;i++){
      const [a,b,c,s]=grains[i]
      const x=w*((a+wind*(.015+.089*s)+.05*Math.cos(t*1.4+c*30)+1)%1)
      const y=h*((i%4===0?b:.5+.54*Math.sqrt(b))+.03*Math.sin(.9*x/h+t*.87+c*30))
      if(x>gridBounds.left&&x<gridBounds.right&&y>gridBounds.top&&y<gridBounds.bottom)continue
      const sz=.38+.85*c
      ctx.globalAlpha=(.16+.28*s+.13*Math.sin(3*t+s*50))*(1+impulse*.55)
      ctx.fillStyle='#ffc465'
      ctx.fillRect(x,y,sz*(1+s+impulse*4),sz)
      if(i%7===0)ctx.drawImage(sun,x-sz*5,y-sz*5,sz*11,sz*11)
    }
  }
  function resume(){
    cancelAnimationFrame(raf)
    if(enabled)raf=requestAnimationFrame(tick)
  }
  function enable(value){
    enabled=value
    canvas.hidden=!value
    if(enabled)layout()
    resume()
  }
  new ResizeObserver(layout).observe(canvas)
  document.addEventListener('visibilitychange',resume)
  document.querySelector('dialog').addEventListener('close',resume)
  for(const img of document.querySelectorAll('.brazier')) img.addEventListener('load',layout)
  return {enable,reset(){kick=0},gust(bonds,depth){
    when=performance.now()
    kick=bonds.some(b=>b.group==='兵器')?1.35:Math.min(1,.49+depth*.1)
  }}
}
