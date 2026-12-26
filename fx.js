import {enamelOf} from './collection.js'
import {stamp,plume} from './elements.js'
import {N,families,vessels} from './game.js'

// All positions use grid coordinates. The rectangular phone board and the square
// desktop board share the same paths. The simulation's random stream is untouched.
const colors={water:'#20caff', blade:'#56ffac', feast:'#ff6531', gold:'#ffb83e',arc:'#98bfff'}
const glints={blue:'#63bcff',jade:'#60ffaf',
  red:'#ff714e',violet:'#d493ff',amber:'#ffbf46',silver:'#d6edff'}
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
  const hearth=document.getElementById('hearth')

  function bellRect() {
    const image=bell.getBoundingClientRect()
    return image.width ? image : bell.parentElement.getBoundingClientRect()
  }
  function layout() {
    bounds=grid.getBoundingClientRect()
    cellW=bounds.width/N
    cellH=bounds.height/N
    ratio=Math.min(devicePixelRatio||1,1.75)
    // The bell can sit to either side of the board. Include the statues
    // and bell in the same effect space while clipping to the viewport.
    const padding=cellW*.92
    const r=bellRect(), nav=document.getElementById('families').getBoundingClientRect()
    const fire=hearth.getBoundingClientRect()
    const left=Math.ceil(bounds.left-Math.max(0,Math.min(bounds.left,r.left,nav.left,fire.left)-padding))
    const top=Math.ceil(bounds.top-Math.max(0,Math.min(bounds.top,r.top,nav.top)-padding))
    const right=Math.min(innerWidth-2,Math.max(bounds.right,r.right,nav.right,fire.right)+padding)
    const bottom=Math.min(innerHeight-2,Math.max(bounds.bottom,r.bottom,nav.bottom,fire.bottom)+padding)
    const width=Math.floor(right-bounds.left+left),height=Math.floor(bottom-bounds.top+top)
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
    if(!raf && canvas.hidden)return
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
  // Tiny chips tumble off the enamel while the heavier bronze drops away.
  // Analytic trajectories stay the same length on both fast and slow devices.
  function flakes({x,y},color,n,delay,power) {
    const chips=Array.from({length:n},(_,i)=>{
      const angle=(i+random())*TAU/n,speed=between(.28,1.22)*power
      return {dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed-.3,
        fall:between(.42,1.16),life:between(.55,1),lag:random()*.1,
        tilt:angle,spin:between(-7,7),size:between(.01,.033),tint:i%4?color:white}
    })
    animate(605,t=>{
      for(const p of chips){
        const u=(t-p.lag)/p.life
        if(u<0 || u>=1)continue
        const reach=1-(1-u)**2.6
        const px=x+p.dx*reach,py=y+p.dy*reach+p.fall*u*u
        const angle=p.tilt+p.spin*u, glint=Math.abs(Math.cos(angle*1.8))
        const alpha=(1-u*u)*(.36+.62*glint)
        const length=p.size*(1-u*.65)
        const dx=length*Math.cos(angle),dy=length*Math.sin(angle)
        g.globalAlpha=alpha
        g.fillStyle=p.tint
        g.beginPath()
        g.moveTo(px-dx,py-dy)
        g.lineTo(px+dy*glint,py-dx*glint)
        g.lineTo(px+dx,py+dy)
        g.lineTo(px-dy*glint,py+dx*glint)
        g.fill()
        if(glint>.86)glow(px,py,length*3.3,p.tint,alpha*(glint-.86)*4)
      }
    },delay)
  }
  function impact(at,color,big,delay,depth,count) {
    const {x,y}=at
    animate(272,t=>{
      const power=1-t, r=out(t)
      glow(x,y,.28+.46*r,color,power*.58)
      glow(x,y,.23+.51*r,white,power**3,.075)
      circle(x,y,.09+r*.47,color,power*.79,.027*power+.006)
      star(x,y,(big ? .24:.19)*power,t*.7,white,power*.84)
    },delay)
    const boost=Math.min(3,depth-1)
    sparks(at,color,big?10:8,big?.82:.59,delay)
    flakes(at,color,Math.min(13+boost*2,Math.ceil(158/count)),delay+32,.78+boost*.09)
  }

  function bolt(a,b,color,delay=0,time=320) {
    // Interpolate between two jagged paths to avoid a strobing full-line flash.
    const segments=Math.max(6,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)*8))
    const points=Array.from({length:segments+1},(_,j)=>{
      const u=j/segments
      const span=Math.sin(u*Math.PI)*.18
      return {cx:a.x+(b.x-a.x)*u,cy:a.y+(b.y-a.y)*u,
        phase:random()*TAU,span,x:0,y:0}
    })
    animate(time,t=>{
      for(const p of points){
        p.x=p.cx+p.span*Math.sin(p.phase+t*19)
        p.y=p.cy+p.span*Math.cos(p.phase*1.7+t*24)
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
    const claw=effect==='blade'
    const color=claw?'#ffbd56':colors[effect]
    const length=line.length-.08
    const angle=vertical?Math.PI/2:0
    const water=effect==='water'
    if(water) torrent(from,line)
    else if(effect==='blade'||effect==='gold') sandstorm(from,to,effect==='gold')
    animate(water?510:410,t=>{
      const tip=length*out(t*1.85),fade=(1-t)**1.4
      g.save()
      g.translate(from.x,from.y)
      g.rotate(angle)
      g.translate(-.46,0)
      glow(tip*.5,0,tip*.6,color,fade*(claw?.24:water?.29:.58),.68)
      if(water) {
        for(let j=0;j<4;j++){
          g.beginPath()
          for(let i=0;i<=48;i++){
            const u=i/48,x=tip*u
            const y=Math.sin(x*3.5+j*1.07-t*13)*(.19+Math.sin(u*Math.PI)*.19)*Math.sin(u*Math.PI)
            g.lineTo(x,y)
          }
          stroke(j%3?'#4dceff':'#edffff',fade*.46,j%3 ? .032:.015)
        }
        for(let j=0;j<4;j++){
          const x=length*((t*1.8+j/4)%1)
          if (x<tip)circle(x,0,.09,'#a7f6ff',fade*.85,.018,.35)
        }
      } else if(!claw) {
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
      if(!claw) {
        stroke(color,.55*fade,.11)
        stroke('#f4ffff',.85*fade,.032)
      }
      glow(tip,0,.5,color,fade)
      star(tip,0,.31,0,white,fade)
      g.restore()
    })
    if(effect==='gold') bolt(from,to,color,28)
    for(const [i,k] of line.entries()){
      sparks(point(k),color,5,.8,15+i*11,water?'spray':effect==='feast'?'fire':'gem')
    }
  }

  // Work in the local coordinates of the statue so the gesture fits small screens.
  function crest(idol,r,kind){
    animate(560,t=>{
      const lift=out(t*1.73), power=Math.sin(Math.PI*t)**.86
      g.save()
      g.translate(idol.x,idol.y)
      g.scale(r.width/cellW,r.height/cellH)
      for(const sign of [-1,1]){
        g.save()
        g.scale(sign,1)
        if(kind==='feast'){
          for(let j=0;j<4;j++){
            g.save()
            g.translate(.32+lift*(.12+j*.04),.24-j*.068)
            g.rotate(.18+j*.27-.21*lift)
            stamp(g,'flame',j*11+31*t,0,-.21*lift,.32,.78*lift,power*.83)
            g.restore()
          }
        }else if(kind==='water'){
          for(let j=0;j<3;j++){
            const x=.31+lift*(.21+.07*j)
            g.beginPath()
            g.moveTo(.18,.24)
            g.bezierCurveTo(x,.29,x+.14,.1-lift*.34,.31,-.3*lift)
            stroke('#249cff',.56*power,.047)
            stroke('#96efff',.91*power,.01)
            const a=.3+j*.6+4.35*t
            glow(.16+x*.73*Math.sin(a),.29*Math.cos(a)-.02,.054,'#71faff',power)
          }
        }else{
          for(let j=0;j<3;j++){
            const phase=clamp(t*1.76-j*.18)
            g.beginPath()
            g.arc(0,.15,.16+.63*out(phase),-.73,.31)
            stroke('#ffca59',.89*Math.sin(phase*Math.PI),.027-.021*phase)
            stamp(g,'dust',j,.31+.41*lift,.072*j-.08,.48,.49,.8*power)
          }
        }
        g.restore()
      }
      g.restore()
    })
  }

  // The first successful hand carries a spark back to the idol. On a bond
  // the direction reverses so the player can see exactly who cast the skill.
  function invoke(group,at,casting) {
    const element=document.querySelector(`[data-group="${group}"] .idol`)
    const r=element.getBoundingClientRect()
    const eye=element.querySelector('i').getBoundingClientRect()
    const idol={x:(r.left+.5*r.width-bounds.left)/cellW,y:(eye.top+.5*eye.height-bounds.top)/cellH}
    const kind=families[group].color
    const color=colors[kind]
    const from=casting?idol:at,to=casting?at:idol
    if(casting)crest(idol,r,kind)
    const flight=casting?175:314
    const trail=(p,k)=>{
      const u=clamp(p), f=Math.sin(u*Math.PI)
      return {x:from.x+(to.x-from.x)*u+f*(.5+k*.24*Math.cos(10*u)),
        y:from.y+(to.y-from.y)*u-f*(.36+k*.16*Math.sin(12*u))}
    }
    animate(flight+175,t=>{
      const v=t*(flight+175)/flight
      for(const k of [-1,0,1]){
        g.beginPath()
        for(let j=0;j<19;j++){
          const p=trail(v-j*.03,k)
          g.lineTo(p.x,p.y)
        }
        stroke(color,(k?.51:.88)*(1-t),k?.024:.065)
      }
      for(let j=0;j<15;j++){
        const p=trail(v-.032*j,0)
        glow(p.x,p.y,.26-j*.013,color,.3*(1-t))
      }
      const head=trail(v,0)
      star(head.x,head.y,.26*(1-t),v*3,white,.83*(1-t))
      if(casting && kind==='feast')stamp(g,'flame',t*20,head.x,head.y-.31,1,1.2,1-t)
    })
    const delay=casting?0:flight
    animate(503,t=>{
      const strength=(1-t)**1.3
      glow(idol.x,idol.y,1.38,color,.22*strength)
      glow(idol.x,idol.y,1.44,color,.69*strength,.054)
      const sep=(r.left+r.width/2-eye.left-eye.width/2)/cellW
      for(const d of [-sep,sep]){
        glow(idol.x+d,idol.y,.23,color,strength)
        star(idol.x+d,idol.y,.119,0,white,strength)
      }
    },delay)
    sparks(idol,color,casting?23:10,.76,delay,kind==='feast'?'fire':'gem')
  }

  function sandstorm(from,to,gilded) {
    const length=Math.hypot(to.x-from.x,to.y-from.y)+.88
    const angle=Math.atan2(to.y-from.y,to.x-from.x)
    const grit=Array.from({length:Math.ceil(length*58)},()=>({
      x:random(),y:between(-.78,.78),wind:between(-.05,.74),
      radius:between(.006,.027),spin:between(0,19),life:between(.48,.98)
    }))
    animate(798,t=>{
      const head=out(2.34*t)
      g.save()
      g.translate(from.x,from.y)
      g.rotate(angle)
      g.translate(-.4,0)
      g.globalCompositeOperation='source-over'
      for(let i=0;i<=length*3;i++){
        const u=i/(length*3)
        if(u>head)break
        const life=clamp((t-u*.15)*1.3)
        const dir=i%2?1:-1
        const y=dir*(.13+life*.58+.17*Math.sin(7*t+13*u))
        stamp(g,'dust',i,length*u+life*.81,y,1.85+life*1.2,1.48+life*1.08,.76*(1-life)**1.35)
      }
      // A rolling front lifts off the line, followed by darker and slower grains.
      for(let i=0;i<5;i++){
        const a=1.257*i+8*t
        stamp(g,'dust',i,head*length+.29*Math.cos(a),Math.sin(a)*.48,1.31,1.88,clamp(1-1.73*t))
      }
      for(const p of grit){
        const u=(t-p.x*.209)/p.life
        if(u>=1||u<0||p.x>head)continue
        const x=p.x*length+p.wind*out(u)*1.37
        const y=p.y*(.31+out(u)*1.46)+u*u*.81
        const r=p.radius*(1-u)
        g.fillStyle=p.spin>12?'#713307':p.spin>6?'#ffc159':'#fff4c1'
        g.globalAlpha=(1-u)*(.7+.27*Math.sin(u*27+p.spin))
        g.fillRect(x,y,r*(2+6*p.wind),r*1.34)
        if(p.radius>.022)glow(x,y,r*5,'#ff9122',.33*(1-u))
      }
      g.globalCompositeOperation='lighter'
      if(!gilded) for(const side of [-1,0,1]){
        const tip=length*head
        const delta=side*.295
        g.beginPath()
        g.moveTo(0,delta-.15)
        g.bezierCurveTo(.2*tip,delta+.38,.78*tip,delta-.51,tip,delta)
        g.bezierCurveTo(.62*tip,delta-.34,.26*tip,delta+.46,0,delta-.15)
        g.globalAlpha=.79*clamp(1-t*1.97)
        g.fillStyle=side?'#ffd781':'#e5ffee'
        g.fill()
      }
      g.restore()
    })
  }

  function torrent(from,line){
    const n=line.length
    const drops=Array.from({length:n*19},()=>({
      y:random()*n,dx:between(-.98,.98),dy:between(-.69,.25),
      life:between(.51,1),r:between(.009,.043)
    }))
    animate(652,t=>{
      const tip=out(2.25*t)*n
      g.save()
      g.translate(from.x,from.y-.5)
      g.beginPath()
      g.rect(-1,-.1,2,tip+.12)
      g.clip()
      for(let j=0;j<n;j++){
        const k=clamp(t*1.49-.23*j/n)
        const wave=Math.sin(j*2.9-t*12)*.21
        g.globalCompositeOperation='source-over'
        stamp(g,'foam',j+25*t,wave*.3,j+.48,1.23,2.05,.87*(1-k)**1.55)
        g.globalCompositeOperation='lighter'
        stamp(g,'foam',13+j+34*t,wave,j+.54,1.15,1.65,.33*(1-k)**1.78)
      }
      g.restore()
      for(const d of drops){
        if(d.y>tip)continue
        const u=(t-.112*d.y/n)/d.life
        if(u<0 || u>1)continue
        const x=from.x+d.dx*(.28+.91*out(u)),y=from.y-.48+d.y+d.dy*u+1.36*u*u
        glow(x,y,d.r*2,'#2ecfff',.63*(1-u))
        circle(x,y,d.r*(1-u),'#76dfff',1-u,.012,d.r*1.22)
        glow(x-.008,y-.011,d.r*.82,'#fbffff',1-u)
      }
    })
  }

  function eruption({x,y},radius){
    const jets=Array.from({length:13},(_,i)=>({
      phase:i*3.85,dir:i*TAU/13,scale:between(.62,1.08),height:between(1.04,1.82)
    }))
    animate(701,t=>{
      const power=clamp(1-t),lift=out(t*2.73),front=radius*lift
      g.save()
      g.translate(x,y)
      g.globalCompositeOperation='source-over'
      for(const j of jets){
        const dx=Math.cos(j.dir),dy=Math.sin(j.dir)
        stamp(g,'dust',j.phase,dx*front*1.19,dy*front*1.02-t*.31,
          radius*(.47+1.22*t),radius*(.71+1.48*t),power**1.67)
      }
      for(const j of jets){
        const dx=Math.cos(j.dir)*j.scale*front,dy=Math.sin(j.dir)*j.scale*front*.74
        const size=radius*(.22+lift*.61)*(.58+power*.59)
        const h=size*j.height*(1.25-.54*t)
        g.save()
        g.translate(dx,dy-t*.43)
        g.rotate(dx*.42)
        plume(g,j.phase+t*29,0,-h*.338,size*1.3,h,clamp(1.4-t*1.65)**1.4)
        g.restore()
      }
      g.globalCompositeOperation='lighter'
      glow(0,0,radius*1.28,'#ff430b',power**2*.63)
      glow(0,0,radius*.87,'#ffb01a',.63*power**4)
      glow(0,0,radius*1.76,'#ffe893',power**5,.091)
      plume(g,32*t,0,-radius*.38,radius*1.2,radius*1.99,.52*power**1.65)
      circle(0,0,front*1.13,'#ffbf66',power**3,.031,front*.91)
      g.restore()
    })
    sparks({x,y},colors.gold,69,radius*1.13,32,'fire')
    sparks({x,y},'#ff5815',45,radius*.94,143,'fire')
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
  // Only the objects actually matched produce these accents, never collateral hits.
  function accent({type,hit}) {
    const category=vessels[type][4]
    const {x,y}=point(hit[Math.floor(hit.length/2)])
    if(category==='乐器'){
      const color=type==='铜鼓'?colors.gold:'#a3ffde'
      for(let n=0;n<3;n++)animate(415,t=>{
        const r=.16+out(t)*1.38
        circle(x,y,r,color,(1-t)**1.5,.032-.021*t)
      },n*61)
    }else if(category==='酒器' && type!=='禁'){
      const drops=Array.from({length:10},()=>[between(-.95,.95),between(.65,1.8)])
      animate(418,t=>{
        const r=.15+out(t)*.9
        circle(x,y,r,colors.gold,1-t,.03,r*.36)
        for(const [dx,dy] of drops){
          const px=x+dx*t,py=y-dy*t+1.85*t*t
          glow(px,py,.095,colors.gold,1-t)
          circle(px,py,.021,white,1-t,.016,.037)
        }
      })
    }
  }
  function flyEmber(i,n){
    const r=hearth.getBoundingClientRect()
    const end={x:(r.left+r.width*.43-bounds.left)/cellW,y:(r.top+r.height*.5-bounds.top)/cellH}
    const p=point(i),side=p.x<N/2?1:-1
    const path=t=>({
      x:p.x+.27+(end.x-p.x-.27)*t+side*Math.sin(Math.PI*t)*(.57+.12*n),
      y:p.y-.24+(end.y-p.y+.24)*t*t-Math.sin(Math.PI*t)*.69
    })
    const delay=n*26
    sparks(p,colors.gold,21,.83,delay,'fire')
    animate(373,t=>{
      for(let k=18;k>=0;k--){
        const q=path(Math.max(0,t-k*.012))
        glow(q.x,q.y,.22-k*.01,k>6?'#ff4709':'#ffb71a',.65-.031*k)
      }
      const q=path(t)
      star(q.x,q.y,.217,-t*3,white,1)
      glow(q.x,q.y,.18,white,1)
    },delay)
    animate(260,t=>glow(end.x,end.y,.4+out(t),colors.gold,1-t,.38),delay+357)
  }

  // The heat runs up both edges, leaving the next move visible in the middle.
  function ignite(){
    if(!begin())return
    // Keep the freshly refilled board readable during the three molten hands.
    for(const side of [0,N]){
      animate(860,t=>{
        const front=N*(1-out(t*1.53))
        const intensity=1-t*t
        glow(side,front,.77,'#ff8f21',intensity,1.88)
        for(let j=0;j<16;j++){
          const y=N-j*.45, u=(t-j*.021)*1.56
          if(u<=0||u>=1)continue
          const sway=.108*Math.sin(j*4.3+11*t)
          const x=side+sway+(side ? .09 : -.09)
          plume(g,u*24+7*j,x,y-.28,.95+sway,1.82+sway*3,Math.sin(Math.PI*u)*.67)
          glow(x,y,.51,'#ff8712',.47*(1-u),.83)
        }
      })
      for(let k=0;k<=N;k++)sparks({x:side,y:N-k},'#ffab38',9,.81,k*47,'fire')
    }
  }

  function clear(frame,depth) {
    if(!begin()) return
    const {bonds,rays,bursts,cleared,before}=frame
    const hits=[...cleared]
    const strong=bonds.length || rays.length || bursts.length || hits.length>=5
    const origin=point(bonds[0]?.at ?? hits[Math.floor(hits.length/2)])
    if(bonds.length){
      for(const b of bonds)invoke(b.group,point(b.at),true)
      start+=103
    }else if(depth===1){
      for(const [group,keys] of Object.entries(frame.after.last)){
        const source=hits.find(i=>keys.includes(before.board[i]))
        if(source!==undefined)invoke(group,point(source),false)
      }
    }
    frame.caught.forEach(flyEmber)
    frame.runs.forEach(accent)
    for(const [i,id] of hits.entries()){
      const p=point(id)
      const color=before.molten?colors.gold:glints[enamelOf[before.board[id]]]
      impact(p,color,strong,Math.min(i*8,60),depth,hits.length)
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
    if (bonds.some(b=>b.pair)) seal(origin,1.74,colors.gold,43)
    if(frame.after.charge>before.charge) collect(origin)
    if(strong) {
      const amplitude=bonds.length>1 || bursts.length ? 2.3 : 1.2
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
  return {clear,ring,reward,ignite,enable,stop}
}
