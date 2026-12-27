import {N} from './game.js'
import {createRenderer} from './fx.js'

// Resolve DOM layout once per board size. Only numeric coordinates and the
// game event travel to the renderer. It owns all subsequent frames.
function measure(canvas,grid,bell){
  const bounds=grid.getBoundingClientRect()
  const cellW=bounds.width/N, cellH=bounds.height/N
  const padding=cellW*.92
  const image=bell.getBoundingClientRect()
  const r=image.width ? image : bell.parentElement.getBoundingClientRect()
  const nav=document.getElementById('families').getBoundingClientRect()
  const fire=document.getElementById('hearth').getBoundingClientRect()
  const left=Math.ceil(bounds.left-Math.max(0,Math.min(bounds.left,r.left,nav.left,fire.left)-padding))
  const top=Math.ceil(bounds.top-Math.max(0,Math.min(bounds.top,r.top,nav.top)-padding))
  const right=Math.min(innerWidth-2,Math.max(bounds.right,r.right,nav.right,fire.right)+padding)
  const bottom=Math.min(innerHeight-2,Math.max(bounds.bottom,r.bottom,nav.bottom,fire.bottom)+padding)
  const width=Math.floor(right-bounds.left+left),height=Math.floor(bottom-bounds.top+top)
  const pos=(r,x=.5)=>({x:(r.left+r.width*x-bounds.left)/cellW,y:(r.top+r.height/2-bounds.top)/cellH})
  const idols={}
  for(const chip of document.querySelectorAll('.bond')){
    const bust=chip.querySelector('.idol')
    const rect=bust.getBoundingClientRect()
    const eye=pos(bust.querySelector('i').getBoundingClientRect())
    const {x}=pos(rect)
    idols[chip.dataset.group]={x,y:eye.y,eye:x-eye.x,width:rect.width/cellW,height:rect.height/cellH}
  }
  Object.assign(canvas.style,{left:(grid.offsetLeft-left)+'px',top:(grid.offsetTop-top)+'px',width:width+'px',height:height+'px'})
  const ratio=Math.min(devicePixelRatio||1,1.75,Math.sqrt(1600000/(width*height)))
  return {idols,bell:pos(r),hearth:pos(fire,.43),width,height,left,top,ratio,cellW,cellH}
}

export function createFX(canvas,grid,bell){
  let enabled=false,worker,local,transferred=false,geometry,dirty=true,id=0,failed=false
  let pending=false
  function complete(sequence){
    if(sequence!==id)return
    canvas.hidden=true
    if(pending)connect()
  }
  // Once a context is bound, switching renderers needs a fresh canvas.
  function replaceCanvas(){
    const replacement=canvas.cloneNode(false)
    canvas.replaceWith(replacement)
    canvas=replacement
    canvas.hidden=true
    dirty=true
  }
  function fallback(){
    worker?.terminate()
    worker=null
    failed=true
    pending=false
    if(transferred)replaceCanvas()
    transferred=false
  }
  function connect(){
    // A player can start a move before the atlas download completes. Let the
    // local animation finish, then use the worker for the rest of the game.
    if(!canvas.hidden){pending=true;return}
    pending=false
    try{
      if(local){replaceCanvas();local=null}
      const target=canvas.transferControlToOffscreen()
      transferred=true
      worker.postMessage({canvas:target},[target])
    }catch{fallback()}
  }
  function prepare(){
    if(worker||failed||!canvas.transferControlToOffscreen||!globalThis.Worker)return
    try{
      worker=new Worker(new URL('./fx-worker.js',import.meta.url),{type:'module'})
      worker.onerror=event=>{event.preventDefault();fallback()}
      worker.onmessage=({data})=>{
        if(data.ready===false)return fallback()
        if(!data.ready)return complete(data.id)
        connect()
      }
    }catch{fallback()}
  }
  function send(op,...args){
    if(!enabled||document.hidden)return
    if(!geometry)geometry=measure(canvas,grid,bell)
    canvas.hidden=false
    const message={op,args,id:++id,geometry:dirty?geometry:null}
    dirty=false
    if(transferred)worker.postMessage(message)
    else {
      local??=createRenderer(canvas,complete)
      local(message)
    }
  }
  function stop(){
    if(canvas.hidden)return
    canvas.hidden=true
    const message={id:++id,op:'stop'}
    if(transferred)worker.postMessage(message)
    else local?.(message)
    if(pending)connect()
  }
  function invalidate(){
    stop()
    geometry=enabled?measure(canvas,grid,bell):null
    dirty=true
  }
  const sizes=new ResizeObserver(invalidate)
  sizes.observe(grid)
  sizes.observe(document.body)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  return {
    enable(on){enabled=on;if(on)prepare();else stop()},
    stop,
    clear(frame,depth){
      send('clear',frame,depth)
      const {bonds,rays,bursts,cleared}=frame
      if(enabled && (bonds.length||rays.length||bursts.length||cleared.size>=5)){
        const amplitude=bonds.length>1||bursts.length?2.3:1.2
        grid.parentElement.animate([0,-1,.8,-.38,0].map(n=>({transform:`translate(${n*amplitude}px,${Math.abs(n)*amplitude*.53}px)`})),{duration:188})
      }
    },
    ring:()=>send('ring'),reward:()=>send('reward'),ignite:()=>send('ignite')
  }
}
