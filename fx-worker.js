import {loadAtlases} from './elements.js'
import {createRenderer} from './fx.js'

let play
self.onmessage=({data})=>{
  if(data.canvas)play=createRenderer(data.canvas,id=>postMessage({id}))
  else play(data)
}
// Test support before taking ownership of the visible canvas.
if(typeof requestAnimationFrame==='function' && new OffscreenCanvas(1,1).getContext('2d')){
  loadAtlases().then(()=>postMessage({ready:true}),()=>postMessage({ready:false}))
}else postMessage({ready:false})
