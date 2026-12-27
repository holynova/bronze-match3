import {heatMax,moltenHands,pursuitMs} from './game.js'

// The only real-time rule is the chance to get one extra spark on the
// following move. Its clock runs exclusively while the player can move.
export function createHearth(button){
  const label=button.querySelector('strong'), count=button.querySelector('b')
  const advice=button.querySelector('em'), wick=button.querySelector('.wick')
  const rack=button.querySelector('.sockets')
  const sockets=Array.from({length:heatMax},()=>rack.appendChild(document.createElement('i')))
  let remaining=0, since=null, timeout, drain
  const left=()=>since===null?remaining:Math.max(0,remaining-performance.now()+since)
  function reset(){
    clearTimeout(timeout)
    remaining=0
    since=null
    drain?.cancel()
    button.classList.remove('pursuit')
  }
  function pause(){
    if(since===null)return
    clearTimeout(timeout)
    remaining=left()
    since=null
    if(remaining===0)return reset()
    drain?.pause()
  }
  function resume(){
    if(!remaining || since!==null || document.hidden || document.querySelector('dialog[open]'))return
    since=performance.now()
    timeout=setTimeout(reset,remaining)
    drain?.play()
  }
  function arm(){
    reset()
    remaining=pursuitMs
    button.classList.add('pursuit')
    drain=wick.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:pursuitMs,fill:'both'})
    drain.pause()
    resume()
  }
  function render(s){
    const hot=s.molten>0
    const n=hot?s.molten:Math.min(heatMax,s.heat)
    const title=hot?'熔金':'火种'
    const value=hot?'余 '+n+' 手':n+' / '+heatMax
    if(label.textContent===title && count.textContent===value)return
    label.textContent=title
    for(const [i,el] of sockets.entries()){
      el.hidden=hot && i>=moltenHands
      el.classList.toggle('on',i<n)
    }
    document.querySelector('main').classList.toggle('molten',hot)
    count.textContent=value
    advice.textContent=hot?'每枚 15 分':'找火 ›'
    button.title=hot?'每枚 15 分，主动三消即可留铭。点击找高分走法':
      '消带火种的器物，集满五颗进入熔金。点此找火种'
    button.setAttribute('aria-label',label.textContent+' '+count.textContent+'，'+button.title)
  }
  return {render,pause,resume,reset,arm,quick:()=>left()>0}
}
