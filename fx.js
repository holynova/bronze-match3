import {N} from './game.js'

// All positions use grid coordinates. The rectangular phone board and the square
// desktop board share the same paths. The simulation's random stream is untouched.
const colors={water:'#20caff', blade:'#56ffac', feast:'#ff6531', gold:'#ffb83e',arc:'#98bfff'}
const gem={盘:colors.water, 匜:'#ce84ff', 戈:colors.blade, 剑:'#ffdb52', 豆:'#ff70bd', 鼎:colors.feast}
const TAU=Math.PI*2
let seed=Date.now()>>>0
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const between=(a,b)=>a+(b-a)*random()
const point=i=>({x:i%N+.5,y:Math.floor(i/N)+.5})
const clamp=t=>Math.max(0,Math.min(1,t))
const out=t=>1-(1-clamp(t))**3
const transparent='#00000000'
const white='#fff6d4'

export function createFX(canvas,grid,bell) {
  const g=canvas.getContext('2d')
  const board=grid.parentElement
  let active=true, animations=[], raf=0, start=0
  let bounds,cellW,cellH,ratio

  function bellRect() {
    const image=bell.getBoundingClientRect()
    return image.width ? image : bell.parentElement.getBoundingClientRect()
  }
  function layout() {
    bounds=grid.getBoundingClientRect()
    cellW=bounds.width/N
    cellH=bounds.height/N
    ratio=Math.min(devicePixelRatio||1,1.75)
    // Also include the bell and a small bleed for flying sparks.
    const padding=Math.ceil(cellW*.8)
    const r=bellRect()
    const left=Math.ceil(padding+Math.max(0,bounds.left-r.left))
    const top=Math.ceil(padding+Math.max(0,bounds.top-r.top))
    const bottom=Math.min(padding,Math.max(0,innerHeight-bounds.bottom-5))
    const width=Math.ceil(bounds.width+left+padding), height=Math.ceil(bounds.height+top+bottom)
    Object.assign(canvas.style,{left:(grid.offsetLeft-left)+'px',top:(grid.offsetTop-top)+'px',width:width+'px',height:height+'px'})
    const w=Math.round(width*ratio),h=Math.round(height*ratio)
    if(canvas.width!==w || canvas.height!==h) {canvas.width=w;canvas.height=h}
    g.setTransform(cellW*ratio,0,0,cellH*ratio,left*ratio,top*ratio)
  }
  function target() {
    const r=bellRect()
    return {x:(r.left+r.width/2-bounds.x)/cellW,y:(r.top+r.height/2-bounds.y)/cellH}
  }
  function wipe(){
    g.save()
    g.resetTransform()
    g.clearRect(0,0,canvas.width,canvas.height)
    g.restore()
  }
  function stop(){
    cancelAnimationFrame(raf)
    raf=0
    animations=[]
    wipe()
    canvas.hidden=true
  }
  function enable(on) {active=on;if(!on)stop()}
  window.addEventListener('resize',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  function draw(time) {
    wipe()
    g.globalCompositeOperation='lighter'
    animations=animations.filter(({begin,ms,paint})=>{
      const t=(time-begin)/ms
      if(t>=1) return false
      if(t>=0) paint(t)
      return true
    })
    if(animations.length) raf=requestAnimationFrame(draw)
    else {raf=0;canvas.hidden=true}
  }
  function begin() {
    if(!active || document.hidden) return false
    canvas.hidden=false
    if(!raf) {
      layout()
      raf=requestAnimationFrame(draw)
    }
    start=performance.now()
    return true
  }
  function animate(ms,paint,delay=0) {
    animations.push({begin:start+delay,ms,paint})
  }
  // Reuse tiny radial textures rather than building a gradient per particle per tick.
  const halos=new Map()
  function glow(x,y,r,color,opacity,ry=r) {
    let stamp=halos.get(color)
    if(!stamp) {
      stamp=document.createElement('canvas')
      stamp.width=stamp.height=96
      const c=stamp.getContext('2d')
      const gradient=c.createRadialGradient(48,48,0,48,48,48)
      gradient.addColorStop(0,color)
      gradient.addColorStop(.36,color+'99')
      gradient.addColorStop(1,transparent)
      c.fillStyle=gradient
      c.fillRect(0,0,96,96)
      halos.set(color,stamp)
    }
    g.globalAlpha=clamp(opacity)
    g.drawImage(stamp,x-r,y-ry,r*2,ry*2)
  }
  function stroke(color,alpha,width) {
    g.globalAlpha=clamp(alpha)
    g.strokeStyle=color
    g.lineWidth=width
    g.lineCap='round'
    g.lineJoin='round'
    g.stroke()
  }
  function circle(x,y,r,color,alpha,width,ry=r) {
    g.beginPath()
    g.ellipse(x,y,r,ry,0,0,TAU)
    stroke(color,alpha,width)
  }
  function star(x,y,size,rotation,color,alpha) {
    g.save()
    g.translate(x,y)
    g.rotate(rotation)
    g.beginPath()
    for(let i=0;i<8;i++) {
      const r=i%2 ? .19:1
      g.lineTo(Math.cos(i*TAU/8)*r*size,Math.sin(i*TAU/8)*r*size*1.3)
    }
    g.closePath()
    g.globalAlpha=clamp(alpha)
    g.fillStyle=color
    g.fill()
    g.restore()
  }

  function sparks({x,y},color,count,force,delay=0,kind='gem') {
    const particles=Array.from({length:count},(_,i)=>{
      const a=between(0,TAU)
      const speed=between(.45,1.6)*force
      return {vx:Math.cos(a)*speed, vy:Math.sin(a)*speed-(kind==='fire' ? .85:.25),
        gravity:kind==='fire'?-.18:between(.46,1.24),life:between(.64,1),radius:between(.023,.06),
        spin:between(-6,6), color:i%3?color:white,shape:i%4}
    })
    animate(495,t=>{
      for(const p of particles) {
        const u=t/p.life
        if(u>=1) continue
        const travel=1-(1-u)**2
        const px=x+p.vx*travel, py=y+p.vy*travel+p.gravity*u*u
        const a=(1-u)**.78, r=p.radius*(1-.6*u)
        glow(px,py,r*3.4,p.color,.42*a)
        if(kind==='spray' && p.shape) {
          circle(px,py,r,p.color,a,.015)
          glow(px-.01,py-.01,r,white,a)
        } else if(p.shape===0) star(px,py,r*2.2,p.spin*u,p.color,a)
        else {
          g.beginPath()
          g.moveTo(px,py)
          g.lineTo(px-p.vx*.1*a,py-(p.vy*a-p.gravity*u)*.1)
          stroke(p.color,a,r*.78)
        }
      }
    },delay)
  }
  function impact(at,color,big,delay) {
    const {x,y}=at
    animate(272,t=>{
      const power=1-t, r=out(t)
      glow(x,y,.28+.48*r,color,power*.79)
      glow(x,y,.23+.51*r,white,power**3,.075)
      circle(x,y,.09+r*.47,color,power*.95,.036*power+.006)
      star(x,y,(big ? .54:.34)*power,t*.7,white,power)
    },delay)
    sparks(at,color,big?10:6,big ? .94:.63,delay)
  }

  function bolt(a,b,color,delay=0,time=320) {
    // Broken paths renew at a lower cadence for a distinct electric crackle.
    const segments=Math.max(6,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)*8))
    let index=-1,points
    animate(time,t=>{
      const step=Math.floor(t*7)
      if(step!==index) {
        index=step
        points=Array.from({length:segments+1},(_,j)=>{
          const u=j/segments
          const scatter=Math.sin(u*Math.PI)*.2
          return {x:a.x+(b.x-a.x)*u+between(-scatter,scatter),y:a.y+(b.y-a.y)*u+between(-scatter,scatter)}
        })
      }
      g.beginPath()
      for (const p of points) g.lineTo(p.x,p.y)
      stroke(color,(1-t)*.22,.17)
      stroke(color,1-t,.05)
      stroke('#edfcff',1-t,.021)
      for(let j=4;j<segments-1;j+=8) {
        const p=points[j],dir=(j%16===4?1:-1)
        g.beginPath()
        g.moveTo(p.x,p.y)
        g.lineTo(p.x-.13,p.y+dir*.17)
        g.lineTo(p.x+.02,p.y+dir*.17)
        g.lineTo(p.x-.16,p.y+dir*.47)
        stroke(color,(1-t)*.83,.014)
      }
    },delay)
  }
  function stream({line,effect}) {
    const from=point(line[0]),to=point(line.at(-1))
    const vertical=from.x===to.x
    const color=colors[effect]
    const length=line.length-.08
    const angle=vertical?Math.PI/2:0
    const water=effect==='water'
    animate(water?430:350,t=>{
      const tip=length*out(t*1.85),fade=(1-t)**1.4
      g.save()
      g.translate(from.x,from.y)
      g.rotate(angle)
      g.translate(-.46,0)
      glow(tip*.5,0,tip*.6,color,fade*.76,.68)
      if(water) {
        for(let j=0;j<6;j++){
          g.beginPath()
          for(let i=0;i<=48;i++){
            const u=i/48,x=tip*u
            const y=Math.sin(x*3.5+j*1.07-t*13)*(.19+Math.sin(u*Math.PI)*.19)*Math.sin(u*Math.PI)
            g.lineTo(x,y)
          }
          stroke(j%3?'#4dceff':'#edffff',fade*(j%3 ? .59:.77),j%3 ? .088:.029)
        }
        for(let j=0;j<4;j++){
          const x=length*((t*1.8+j/4)%1)
          if (x<tip)circle(x,0,.09,'#a7f6ff',fade*.85,.018,.35)
        }
      } else {
        // A blade has a solid tapered light edge, with a second crescent trailing it.
        for (const side of [-1,1]) {
          g.beginPath()
          g.moveTo(0,0)
          g.quadraticCurveTo(tip*.56,side*(.47+t*.28),tip,0)
          g.quadraticCurveTo(tip*.45,side*.11,0,0)
          g.globalAlpha=fade*.88
          g.fillStyle=color
          g.fill()
        }
      }
      g.beginPath()
      g.moveTo(0,0);g.lineTo(tip,0)
      stroke(color,.68*fade,.14)
      stroke('#f4ffff',fade,.047)
      glow(tip,0,.5,color,fade)
      star(tip,0,.31,0,white,fade)
      g.restore()
    })
    if(effect==='blade' || effect==='gold') bolt(from,to,color,28)
    for(const [i,k] of line.entries()){
      sparks(point(k),color,5,.8,15+i*11,water?'spray':effect==='feast'?'fire':'gem')
    }
  }

  function eruption(p,radius) {
    const {x,y}=p
    const tongues=Array.from({length:18},(_,i)=>({dir:i*TAU/18,length:between(.57,1.12)}))
    animate(435,t=>{
      const r=(.1+.9*out(t))*radius,alpha=(1-t)**1.42
      glow(x,y,r*1.34,colors.feast,alpha*.9)
      circle(x,y,r,'#ff8735',alpha,.075)
      circle(x,y,r*.9,colors.gold,alpha,.019)
      g.save()
      g.translate(x,y)
      for(const {dir,length} of tongues){
        g.save()
        g.rotate(dir+t*.7)
        g.beginPath()
        g.moveTo(r*.13,0)
        g.quadraticCurveTo(r*.64,-r*.32,r*length,r*.17)
        g.quadraticCurveTo(r*.47,-r*.1,r*.13,0)
        g.globalAlpha=.85*alpha
        g.fillStyle=colors.feast
        g.fill()
        g.restore()
      }
      g.restore()
    })
    sparks(p,colors.gold,34,radius*1.07,22,'fire')
  }

  function collect(p) {
    const end=target()
    const arc=between(-1.2,1.2)
    const xy=t=>({x:p.x+(end.x-p.x)*t+Math.sin(t*Math.PI)*arc,
      y:p.y+(end.y-p.y)*t*t-Math.sin(t*Math.PI)*1.18})
    animate(438,t=>{
      const head=xy(t)
      for(let i=0;i<17;i++){
        const v=xy(Math.max(0,t-i*.012))
        glow(v.x,v.y,.14-i*.006,colors.gold,.53-i*.026)
      }
      glow(head.x,head.y,.38,colors.gold,.7)
      star(head.x,head.y,.17,t*3,white,1)
    },24)
    animate(218,t=>glow(end.x,end.y,1.05,colors.gold,(1-t)*.95),448)
  }

  function seal(at,radius,color,delay=0) {
    const {x,y}=at
    animate(660,t=>{
      const k=out(t)
      const r=radius*(.05+.95*k),alpha=(1-t)**1.6
      glow(x,y,r,color,.21*alpha)
      for(const f of [1,.97,.76,.73])circle(x,y,r*f,color,.9*alpha,.027)
      g.save()
      g.translate(x,y)
      g.rotate(t*.53)
      g.scale(r,r)
      g.beginPath()
      for(let i=0;i<24;i++) {
        g.rotate(TAU/24)
        g.moveTo(.94,-.09)
        g.lineTo(.94,.084);g.lineTo(.79,.084);g.lineTo(.79,-.058)
        g.lineTo(.885,-.058);g.lineTo(.885,.024);g.lineTo(.847,.024)
      }
      stroke(color,alpha,.014)
      g.restore()
      glow(x,y,r*.94,color,alpha*.65,.08)
    },delay)
  }
  function clear(frame,depth) {
    if(!begin()) return
    const {bonds,rays,bursts,cleared,before}=frame
    const hits=[...cleared]
    const strong=bonds.length || rays.length || bursts.length || hits.length>=5
    const origin=point(bonds[0]?.at ?? hits[Math.floor(hits.length/2)])
    for(const [i,id] of hits.entries()){
      const p=point(id)
      impact(p,gem[before.board[id]],strong,Math.min(i*9,64))
    }
    rays.forEach(stream)
    for (const {origin:id,width} of bursts) {
      eruption(point(id+(N+1)*Math.floor(width/2)),width*.5)
    }
    if(!bursts.length && bonds.some(b=>b.group==='食器')) {
      eruption(point(bonds.find(b=>b.group==='食器').at),.98)
    }
    if(frame.label.startsWith('五连') || depth>=3 || bonds.length>1){
      for(let j=1;j<Math.min(9,hits.length);j++) {
        bolt(point(hits[j-1]),point(hits[j]),colors.arc,j*8,245)
      }
    }
    if (bonds.some(b=>b.pair)) seal(origin,1.74,colors.gold)
    if(frame.after.charge>before.charge) collect(origin)
    if(strong) {
      const amplitude=bonds.length>1 || bursts.length ? 3.8 : 1.9
      board.animate([0,-1,.8,-.38,0].map(n=>({transform:'translate('+n*amplitude+'px,'+(Math.abs(n)*amplitude*.53)+'px)'})),{duration:188})
    }
  }
  function ring() {
    if(!begin())return
    const p=target(),center={x:N/2,y:N/2}
    seal(p,2.35,colors.gold)
    bolt(p,center,colors.gold,36,278)
    seal(center,3.39,colors.gold,86)
    sparks(center,colors.gold,68,2.75,90)
  }
  function reward(){
    if(!begin())return
    const p={x:N/2,y:N/2}
    seal(p,3.16,colors.gold)
    sparks(p,colors.gold,66,2.8)
    sparks(p,colors.blade,28,2.1,68)
  }
  return {clear,ring,reward,enable,stop}
}
