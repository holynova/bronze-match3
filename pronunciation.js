import cues from './name-cues.json' with {type:'json'}

// The guide can replay a name explicitly even when automatic reading is off.
// Serialize speech separately from the impact samples. Never delay a swap.
export function createReader(){
  let enabled=true, context, output, effects, buffer, loading, current
  const pending=[]
  const spoken=new Set()
  function attach(ctx,master,level){
    context=ctx
    output=master
    effects=level
    if(enabled)prepare()
  }
  function prepare(){
    if(!context || loading)return
    loading=fetch('/sound/names.mp3').then(r=>{
      if(!r.ok)throw Error('Name audio unavailable')
      return r.arrayBuffer()
    }).then(data=>context.decodeAudioData(data)).then(decoded=>{
      buffer=decoded
      next()
    }).catch(()=>{loading=null;pending.length=0})
  }
  function duck(value){
    if(!effects)return
    effects.gain.setTargetAtTime(value,context.currentTime,.025)
  }
  function next(){
    if(current || !pending.length || !buffer || document.hidden)return
    const key=pending.shift()
    const [from,length]=cues[key]
    const source=context.createBufferSource()
    source.buffer=buffer
    source.connect(output)
    source.onended=()=>{
      if(source!==current)return
      current=null
      if(!pending.length)duck(1)
      next()
    }
    current=source
    duck(.44)
    source.start(context.currentTime+.026,from/1000,length/1000)
  }
  function stop(){
    pending.length=0
    spoken.clear()
    if(current){current.stop();current=null}
    duck(1)
  }
  function enable(on){
    if(enabled===on)return
    enabled=on
    if(!enabled)stop()
    else prepare()
  }
  function match(runs,depth){
    if(!enabled || !context || document.hidden)return
    if(depth===1){
      // Finish the syllable already heard. Discard stale cascade announcements.
      pending.length=0
      spoken.clear()
    }
    for(const {type} of runs){
      if(spoken.has(type))continue
      spoken.add(type)
      pending.push(type)
    }
    prepare()
    next()
  }
  function replay(key){
    stop()
    pending.push(key)
    prepare()
    next()
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  return {attach,enable,stop,match,replay}
}
