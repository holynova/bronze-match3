// Short samples supply material and impact. Tiny synthesized transients handle touch
// feedback immediately, even on the very first interaction before decoding finishes.
import {createReader} from './pronunciation.js'
import {N,vessels} from './game.js'
const clips = ['jade','water','blade','fire','bell','arc']
const materials = {水器:'water',兵器:'blade',食器:'fire'}

export function createSound() {
  let ctx, master, limiter, noise, enabled=false, speaking=true
  const reader=createReader()
  const buffers=new Map()
  const playing=new Set()
  function stop() {
    for(const source of playing) source.stop()
    playing.clear()
    reader.stop()
  }
  const load = clips.map(id=>fetch('/sound/'+id+'.mp3')
    .then(r=>r.ok ? r.arrayBuffer() : null).catch(()=>null))

  function unlock(force=false) {
    if ((!enabled && !speaking && force!==true) || !window.AudioContext) return
    if (!ctx) {
      ctx=new AudioContext({latencyHint:'interactive'})
      master=ctx.createGain()
      master.gain.value=.72
      limiter=ctx.createDynamicsCompressor()
      limiter.threshold.value=-13
      limiter.knee.value=9
      limiter.ratio.value=5
      limiter.attack.value=.003
      limiter.release.value=.14
      const level=ctx.createGain()
      limiter.connect(level).connect(master).connect(ctx.destination)
      reader.attach(ctx,master,level)
      load.forEach(async(p,i)=>{
        const bytes=await p
        if (!bytes) return
        try { buffers.set(clips[i],await ctx.decodeAudioData(bytes)) }
        catch { /* Impact synth remains available if a decoder is unavailable. */ }
      })
    }
    if(ctx.state==='suspended'||ctx.state==='interrupted') ctx.resume().catch(()=>{})
  }
  document.addEventListener('pointerdown',unlock,{capture:true,passive:true})
  document.addEventListener('keydown',unlock,{capture:true})
  function enable(value,narrate){
    enabled=value
    speaking=narrate
    reader.enable(narrate)
    if(!enabled)for(const source of playing)source.stop()
  }
  function pronounce(key){
    unlock(true)
    if(ctx)reader.replay(key)
  }
  function output(source,pan,amount,filter) {
    playing.add(source)
    source.onended=()=>playing.delete(source)
    const env=ctx.createGain()
    env.gain.value=amount
    if(filter) source.connect(filter).connect(env)
    else source.connect(env)
    if(pan && ctx.createStereoPanner) {
      const position=ctx.createStereoPanner()
      position.pan.value=pan
      env.connect(position).connect(limiter)
    } else env.connect(limiter)
    return env.gain
  }
  function hit(start,end,volume,duration,pan=0,delay=0) {
    const osc=ctx.createOscillator(), t=ctx.currentTime+delay
    osc.frequency.setValueAtTime(start,t)
    osc.frequency.exponentialRampToValueAtTime(end,t+duration*.68)
    const gain=output(osc,pan,0)
    gain.linearRampToValueAtTime(volume,t+.004)
    gain.exponentialRampToValueAtTime(.0001,t+duration)
    osc.start(t)
    osc.stop(t+duration+.005)
  }
  function sample(id,volume,rate=1,pan=0,delay=0) {
    const buffer=buffers.get(id)
    if(!buffer) return
    const sound=ctx.createBufferSource()
    sound.buffer=buffer
    sound.playbackRate.value=rate
    output(sound,pan,volume)
    sound.start(ctx.currentTime+delay)
  }
  // Sweep a band of noise with the leading edge of each spell. Keep this
  // independent of the random sequence used to refill the board.
  function rush(kind,pan,echo){
    if(!noise){
      noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.82),ctx.sampleRate)
      const data=noise.getChannelData(0)
      let seed=56324
      for(let i=0;i<data.length;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0
        data[i]=seed/2147483648-1
      }
    }
    const [low,peak,end,tail]=kind==='blade'?[430,3800,410,.73]:
      kind==='water'?[260,2100,730,.71]:[120,1290,110,.55]
    const t=ctx.currentTime, src=ctx.createBufferSource(), filter=ctx.createBiquadFilter()
    src.buffer=noise
    filter.type='bandpass'
    filter.Q.value=.79
    filter.frequency.setValueAtTime(low,t)
    filter.frequency.exponentialRampToValueAtTime(peak,t+.113)
    filter.frequency.exponentialRampToValueAtTime(end,t+tail)
    const env=output(src,pan,0,filter)
    env.setValueAtTime(0,t)
    env.linearRampToValueAtTime(echo?.13:.24,t+.108)
    env.exponentialRampToValueAtTime(.045,t+tail*.65)
    env.exponentialRampToValueAtTime(.0001,t+tail)
    src.start(t,0,tail)
  }
  function cue(type) {
    if(!enabled) return
    unlock()
    if(!ctx) return
    switch(type) {
      case 'tap': hit(980,740,.07,.085); sample('jade',.26,1.6); break
      case 'swap': hit(160,320,.06,.102); break
      case 'invalid': hit(188,75,.13,.16); sample('jade',.24,.62); break
      case 'hint': hit(600,910,.06,.16); sample('jade',.38,1.34); break
      case 'shuffle': sample('water',.42,.92); hit(214,110,.065,.25); break
      case 'bell': hit(143,68,.18,.5); sample('bell',1.14,.88); sample('arc',.32,.77,0,.06); break
      case 'upgrade': sample('blade',.44,.76); sample('bell',.75,1.5,0,.055); hit(550,490,.11,.28); break
      case 'ignite':
        hit(173,42,.24,.54)
        sample('fire',.92,.74)
        sample('bell',.54,1.23,0,.117)
        rush('fire',0,false)
        break
      case 'win': sample('bell',.87,1.17); sample('jade',.55,1.15,-.2,.12); hit(285,413,.11,.36); break
    }
  }
  function clear(frame,depth) {
    if(frame.trigger)reader.match(frame.trigger)
    if(!enabled || !ctx) return
    const {cleared,bonds,rays,bursts}=frame
    const center=[...cleared].reduce((sum,i)=>sum+i%N,0)/cleared.size
    const pan=(center/(N-1)-.5)*1.2
    const pitch=1+Math.min(depth-1,6)*.085
    sample('jade',bonds.length ? .35:.72,pitch,pan)
    hit(650*pitch,420*pitch,.082,.15,pan)
    hit(165,64,bonds.length ? .2:.102,.21,pan)
    if(frame.caught.length){
      sample('jade',.62,frame.pursuit?1.62:1.23,pan,.24)
      sample('fire',.36,1.54,pan,.03)
    }
    if(frame.before.molten) sample('arc',.24,1.58,pan)
    const types=new Set(frame.runs.map(run=>run.type))
    if(types.has('铜鼓')) hit(129,43,.24,.44,pan)
    if([...types].some(key=>key!=='铜鼓' && vessels[key][4]==='乐器')) sample('bell',.32,1.55,pan)
    if([...types].some(key=>key!=='禁' && vessels[key][4]==='酒器')) sample('water',.25,1.38,pan)
    if(bonds.length) {
      for(const b of bonds) {
        const side=(b.at%N/(N-1)-.5)*1.2
        const kind=materials[b.group]
        rush(kind,side,b.echo)
        sample(kind,b.echo ? .53:.86,b.pair ? .94:1.07,side,.073)
        if(kind==='fire') hit(105,38,.19,.37,side,.11)
      }
      if(bonds.length>1 || bonds.some(b=>b.pair)) sample('arc',.45,1.35,-pan,.046)
    } else if(rays.length || bursts.length || cleared.size>=5) {
      sample(bursts.length?'fire':'arc',.68,1.12,pan)
    } else if(depth>1) sample('jade',.45,pitch*1.26,-pan,.058)
  }
  return {enable,cue,clear,stop,pronounce,stopReading:reader.stop}
}
