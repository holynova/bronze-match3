import {createHearth} from './hearth.js'
import {shareCard} from './share-card.js'
import {createWind} from './elements.js'
import {installGallery} from './gallery.js'
import {createFX} from './fx.js'
import {createSound} from './sound.js'
import {categories, exhibits, enamelOf} from './collection.js'
import {N, vessels, exhibitOf, groupFor, switchExhibit, families, familyNames, family, adjacent, start, hint, play,
  restore, heatMax, moltenHands, inscribedCount, chargeMax, bellHands, pairBonus, firstTarget, currentFamily, ring, upgrade, rank, canUpgrade, validSave, redeal} from './game.js'

const $ = id => document.getElementById(id)
const grid = $('grid'), dialog = document.querySelector('dialog')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const pause = ms => new Promise(resolve => setTimeout(resolve, reduced.matches ? 0 : ms))
const icon = key => `<svg aria-hidden="true"><use href="#i-${key}"/></svg>`
const vesselURL=(key,spin=false)=>`/${spin?'spin':'relic'}/${finish==='gold'?'gold/':''}${vessels[key][3]}`
const art = (key,lazy=false) => `<img ${lazy?'loading="lazy" ':''}alt="" draggable="false" data-v="${key}" src="${vessels[key]?vesselURL(key):'/relic/'+key+'.webp'}">`
const tiles = Array.from({length:N*N}, (_,i) => {
  const tile = document.createElement('button')
  tile.className = 'tile'
  tile.dataset.cell = i
  tile.innerHTML = '<div class="piece"><img alt="" draggable="false" decoding="sync"><span></span></div>'
  grid.append(tile)
  return tile
})
const piece = i => tiles[i].firstElementChild
let busy=false, selected, drag, timer
const hearth=createHearth($('hearth'))
const syncClock=()=>busy || dialog.open || document.hidden ? hearth.pause() : hearth.resume()
document.addEventListener('visibilitychange',syncClock)
dialog.addEventListener('close',syncClock)
const showBusy = value => { busy = value; grid.setAttribute('aria-busy',String(value)); syncClock() }
const fx = createFX($('sparks'),grid,$('bell').querySelector('img'))
const sfx = createSound()
let sound=true, voice=true, effects=true, finish='color'
const animated = () => effects && !reduced.matches
const wind = createWind($('wind'))
const gods = {水器:'青龙',兵器:'白虎',食器:'朱雀'}

function unselect() {
  selected = null
  $('fx').querySelector('.swap-arrow')?.remove()
  for (const el of tiles) el.classList.remove('hinted','selected','preview','alike')
}
function movePiece(i, from, time) {
  if (reduced.matches || from === i) return
  const x = ((from%N+N)%N - i%N) * 100
  const y = (Math.floor(from/N)-Math.floor(i/N))*100
  const keys = [{transform:`translate(${x}%,${y}%)`},{transform:'none'}]
  if(y<0 && time>100){
    const lag=(i%N)*2
    piece(i).animate([keys[0],
      {transform:'translateY(3%) scale(1.04,.95)',offset:.78},
      {transform:'translateY(-1.2%) scale(.99,1.02)',offset:.91},keys[1]],
      {delay:lag,duration:time-lag,easing:'cubic-bezier(.37,.04,.46,1)',fill:'backwards'})
    return
  }
  piece(i).animate(keys, {
    duration:time, easing:'cubic-bezier(.2,.66,.26,1.12)'
  })
}
function flash(cls,frames,ms) {
  const node = document.createElement('div')
  node.className = cls
  $('fx').append(node)
  const anim = node.animate(frames,{duration:reduced.matches?0:ms,easing:'ease-out'})
  anim.onfinish = ()=>node.remove()
  return node
}
function tap(i) {
  if (busy || dialog.open) return
  if (selected != null && adjacent(selected,i)) return attempt(selected,i)
  const deselect = selected === i
  if (selected == null && tiles[i].classList.contains('hinted')) tiles[i].classList.remove('hinted')
  else unselect()
  if (deselect) return say()
  selected = i
  tiles[i].classList.add('selected')
  const key = state.board[i], [pinyin,use] = vessels[key]
  const f=family(key,state)
  state.board.forEach((k,j)=>tiles[j].classList.toggle('alike',j!==i && k===key))
  const tag=state.embers.includes(i)?'带火种':gods[f]+'守护'
  say(`<b>${key} ${pinyin}</b>${vessels[key][4]} · ${use}　${tag}`)
  sfx.cue('tap')
}
grid.addEventListener('pointerdown',e=>{
  const tile = e.target.closest('.tile')
  if (!tile || busy || !e.isPrimary || e.button !== 0) return
  tile.setPointerCapture(e.pointerId)
  drag = {x:e.clientX, y:e.clientY, i:+tile.dataset.cell, pointer:e.pointerId}
})
function dragged(e) {
  if (!drag || drag.pointer !== e.pointerId) return
  const {x,y,i} = drag
  const dx=e.clientX-x, dy=e.clientY-y
  const xCells=Math.abs(dx)/grid.clientWidth*N, yCells=Math.abs(dy)/grid.clientHeight*N
  const reach=Math.max(xCells,yCells)
  if(reach<.32)return
  if(Math.min(xCells,yCells)>reach*.78){
    if(e.type==='pointerup'){drag=null;unselect();say('请横向或纵向交换相邻器物',1200)}
    return
  }
  drag = null
  const to = i + (Math.abs(dx)>Math.abs(dy) ? Math.sign(dx) : Math.sign(dy)*N)
  if (!busy && to>=0 && to<N*N && adjacent(i,to)) attempt(i,to)
}
grid.addEventListener('pointermove',dragged)
grid.addEventListener('pointerup',e=>{
  dragged(e)
  if (drag?.pointer===e.pointerId) {
    const i=drag.i
    drag=null
    tap(i)
  }
})
grid.addEventListener('pointercancel',()=>{drag=null})
grid.addEventListener('click',e=>{
  if (!e.detail && e.target.closest('.tile')) tap(+e.target.closest('.tile').dataset.cell)
})
grid.addEventListener('keydown',e=>{
  const i=+e.target.dataset.cell
  const d={ArrowLeft:-1,ArrowUp:-N,ArrowRight:1,ArrowDown:N}[e.key]
  if (d) {
    e.preventDefault()
    if (tiles[i+d] && adjacent(i,i+d)) tiles[i+d].focus()
  } else if (e.key==='Escape') { unselect(); say() }
})

const saveKey = 'bronze.bonds.v1'
let state, canSave = true
try {
  const saved = JSON.parse(localStorage.getItem(saveKey))
  if (validSave(saved?.game)) {
    state = restore(saved.game)
    if (state.stage===1) state.target = firstTarget
    // A bell already in progress keeps its remaining hands from the earlier version.
  }
  sound = saved?.sound !== false
  effects = saved?.effects !== false
  voice=saved?.voice!==false
  if(['gold','bronze','color'].includes(saved?.finish))finish=saved.finish
} catch { /* Ignore broken or unavailable storage. */ }
state ??= start()
function save(game=state) {
  try {
    localStorage.setItem(saveKey,JSON.stringify({game,sound,voice,effects,finish}))
  } catch { canSave = false }
}

// Use the visible tile identities, including during an unfinished cascade.
// Changing the finish must not replay a hand, change the selection or deal a board.
function applyFinish(){
  grid.dataset.finish=finish
  for(const button of $('finish').children){
    button.setAttribute('aria-pressed',String(button.dataset.finish===finish))
  }
  $('bell').querySelector('img').src=vesselURL('钟')
  for(const tile of tiles){
    if(tile.dataset.type) tile.querySelector('img').src=vesselURL(tile.dataset.type)
  }
}
$('finish').onclick=event=>{
  const next=event.target.closest('button')?.dataset.finish
  if(!next || next===finish) return
  finish=next
  applyFinish()
  save()
  sfx.cue('tap')
}

const fmt = n=>n.toLocaleString('en-US')
const groupLabel = f=>groupFor(state,f).label
const titleFor = f=>families[f].basic+' · 合璧'+families[f].pair
const affordable = s=>familyNames.some(f=>canUpgrade(s,f))
const chips = familyNames.map(f=>{
  const button = document.createElement('button')
  button.className = 'bond '+families[f].color
  button.dataset.group = f
  button.innerHTML = `<span class="idol">${art(families[f].color)}<i></i><i></i></span>
    <span class="plate"><strong>${gods[f]}</strong><span>${f}</span><small></small></span>`
  button.onclick = ()=>suggest(f)
  $('families').append(button)
  return button
})
function paint(s) {
  s.board.forEach((key,i)=>{
    const tile = tiles[i]
    const f=family(key,s)
    const fire=s.embers.includes(i)
    if (tile.dataset.type === key && tile.dataset.exhibit===String(s.exhibit) && tile.dataset.fire===String(fire)) return
    tile.dataset.fire=String(fire)
    tile.dataset.exhibit=s.exhibit
    tile.dataset.type = key
    // Keep the current bitmap in place until its replacement is ready to paint.
    const node=piece(i), img=node.firstElementChild
    node.dataset.enamel=enamelOf[key]
    node.className = 'piece '+families[f].color+(fire?' kindled':'')
    img.dataset.v=key
    if(img.getAttribute('src')!==vesselURL(key)) img.src=vesselURL(key)
    node.lastElementChild.textContent=key
    tile.setAttribute('aria-label',`${Math.floor(i/N)+1}行${i%N+1}列 ${groupFor(s,f).label} ${key}${fire?' 带火种':''}`)
  })
}

function hud(s) {
  hearth.render(s)
  $('album').textContent=s.inscribed.length?s.inscribed.length+'/60':''
  $('stage').innerHTML = `<span>关卡</span><b>${s.stage}</b>`
  $('tour').textContent=exhibitOf(s).title
  $('stage').title=$('tour').title='选择主题展 · '+exhibitOf(s).title
  $('stage').setAttribute('aria-label','第 '+s.stage+' 关，选择主题展')
  $('score').textContent = fmt(s.score)
  $('score').classList.toggle('long',s.score>=1000000)
  $('target').textContent = fmt(s.target)
  $('target').classList.toggle('long',s.target>=100000)
  $('fill').classList.toggle('started',s.score>s.floor)
  $('fill').style.width = Math.min(100,100*(s.score-s.floor)/(s.target-s.floor))+'%'
  const ready = s.charge===chargeMax
  $('bell').classList.toggle('ready',ready)
  document.querySelector('main').classList.toggle('fever',s.fever>0)
  const echo = s.fever ? s.echo : currentFamily(s)
  $('bellTitle').textContent = s.fever ? families[echo].name+' ×2' : ready ? '敲响编钟' : '鸣钟'
  $('bellHint').textContent = s.fever ? '还剩 '+s.fever+' 手' : ready ? '留住'+families[echo].name : '羁绊 '+s.charge+' / '+chargeMax
  $('charge').innerHTML = Array.from({length:s.fever ? Math.max(bellHands,s.fever) : chargeMax},(_,i)=>i<(s.fever||s.charge)?'<i class="on"></i>':'<i></i>').join('')
  $('balance').textContent = s.stars||''
  $('forge').classList.toggle('available',affordable(s))
  chips.forEach((chip,i)=>{
    const f = familyNames[i]
    const lit = !!(s.fever || s.last[f])
    chip.classList.toggle('lit',lit)
    const casting=s.fever && s.echo===f
    chip.classList.toggle('echo',!!casting)
    const {label,keys,lesson}=groupFor(s,f)
    chip.querySelector('.plate span').textContent=label
    const other=s.last[f]?.length===1 && keys.find(k=>k!==s.last[f][0])
    chip.querySelector('small').textContent=casting?'回响':other?'接'+other:lit?'再消':keys.join('·')
    chip.querySelector('small').classList.toggle('long',!lit && keys.join('').length>2)
    chip.title=gods[f]+' · '+keys.join('、')+'，'+lesson+(lit?'下一手触发':'连续两手触发')+titleFor(f)+'，点此找'+label
    chip.setAttribute('aria-label',label+' '+chip.title)
  })
}

function cue() {
  if (state.fever) return `<b>${groupLabel(state.echo)}回响</b>消${familyNames.filter(f=>f!==state.echo).map(groupLabel).join('或')}，两种技能一起释放`
  if (state.charge===chargeMax) return `<b>点钟留住${groupLabel(currentFamily(state))}</b>${bellHands} 手首消双倍，换类叠加技能`
  if(state.molten)return '<b>熔金 · 每枚 15 分</b>主动消除就能在图鉴留铭'
  const active = Object.keys(state.last)
  if (!active.length) return state.stage===1 && state.exhibit===0 ?
    '同名三消，消带火种的器物，集满五颗开熔金' : exhibitOf(state).groups[0].lesson+' 点神像找搭配'
  if (active.length>1) return active.map(groupLabel).join('、')+'都已点亮，再消其中一类触发羁绊'
  const f=active[0], key=state.last[f][0]
  const other=groupFor(state,f).keys.find(k=>k!==key)
  if (state.last[f].length>1) return `<b>${groupLabel(f)}已点亮</b>再消${key}或${other}均可合璧`
  return `<b>${key} · ${vessels[key][1]}</b>接${key}${families[f].basic}，接${other}${families[f].pair} +${pairBonus}`
}
function say(text='',ms=0) {
  clearTimeout(timer)
  $('message').innerHTML = text || cue()
  if (ms) timer=setTimeout(()=>say(),ms)
}
function announce(text,cls='',score='') {
  $('fx').querySelector('.shout')?.remove()
  const node = flash('shout '+cls,[{opacity:0,transform:'translateY(9px) scale(.86)'},{opacity:1,offset:.16},
    {opacity:1,offset:.68},{opacity:0,transform:'translateY(-19px)'}],680)
  node.textContent = text
  if (score) {
    const gain=document.createElement('b')
    gain.textContent='+'+fmt(score)
    node.append(gain)
  }
  return node
}
// Each cast winds up in the first 100 ms, before the hit lands on the board.
const gesture={
  水器:['translate(-5%,-2%) rotate(-7deg) scale(1.06)','translate(4%,3%) rotate(6deg) scale(1.1)'],
  兵器:['translateY(4%) scale(.94)','translateY(8%) scale(1.17)'],
  食器:['translateY(5%) scale(.96)','translateY(-4%) scale(1.09)']
}
function moveIdol(chip,casting){
  const bust=chip.querySelector('.idol')
  bust.getAnimations().forEach(a=>a.cancel())
  const [draw,strike]=gesture[chip.dataset.group]
  const frames=casting ? [
    {transform:'none'}, {transform:draw,offset:.15},
    {transform:strike,offset:.32,filter:'brightness(1.38)'},
    {transform:'translateY(1%) scale(.98)',offset:.69},{transform:'none'}
  ] : [{transform:'none'},{transform:'translateY(-3%) scale(1.05)'},{transform:'none'}]
  bust.animate(frames,{duration:casting?610:340,delay:casting?0:254,easing:'ease-out'})
}
function pop(frame,depth) {
  const {bonds,cleared,points} = frame
  const duration = animated() && bonds.length ? 252 : depth===1 ? 138 : 112
  if(animated()){
    if(depth===1) for(const chip of chips){
      const casting=bonds.find(b=>b.group===chip.dataset.group)
      const awakening=frame.after.last[chip.dataset.group]
      if(!casting && !awakening) continue
      moveIdol(chip,casting)
    }
    if(bonds.length || depth>1) wind.gust(bonds,depth)
  }
  fx.clear(frame,depth)
  sfx.clear(frame,depth)
  if (!reduced.matches) for (const i of cleared) {
    piece(i).animate(animated() ? [
      {transform:'scale(1)'}, {transform:'scale(1.19)',filter:'brightness(1.9)',offset:.33},
      {transform:'scale(.25)',opacity:0}
    ] : [{opacity:1},{opacity:0}],{duration,fill:'forwards'})
  }
  const names = [...new Set(bonds.map(b=>families[b.group].name))]
  const bondName = names.length===2 && !names.includes('开宴') ? '十字破阵' : names.join(' + ')
  const god = bonds.length===1 ? gods[bonds[0].group] : ''
  const title = (god ? god+' · '+bondName : bondName) || frame.label || (depth>1 ? depth+' 连消' : '')
  const cls = bonds.length ? families[bonds[0].group].color : ''
  if (title) {
    const banner=announce(title+(names.length===1 && bonds.some(b=>b.pair)?'合璧':''),cls,points)
    const upper=[...cleared].filter(i=>i<2*N).length
    const lower=[...cleared].filter(i=>i>=N*(N-2)).length
    if(upper>lower) banner.style.top='74%'
  } else {
    const center = [...cleared][Math.floor(cleared.size/2)]
    const node = flash('gain',[{opacity:1,transform:'translateY(8px)'},{opacity:1,offset:.6},{opacity:0,transform:'translateY(-22px)'}],460)
    node.textContent = '+'+fmt(points)
    Object.assign(node.style,{top:(Math.floor(center/N)+.26)*100/N+'%',left:(center%N)*100/N+'%'})
  }
  return duration
}
async function replay(a,b,frames,wait=pause) {
  sfx.cue('swap')
  paint(frames[0].before)
  movePiece(a,b,92)
  movePiece(b,a,92)
  await wait(92)
  for (const [k,frame] of frames.entries()) {
    const duration=pop(frame,k+1)
    await wait(duration)
    for (const i of frame.cleared) piece(i).getAnimations().forEach(anim=>anim.cancel())
    paint(frame.after)
    hud(frame.after)
    if (animated()) $('score').animate([{transform:'scale(1.13)',color:'white'},{transform:'none'}],210)
    const speed = k===0?161:131
    frame.from.forEach((src,i)=>movePiece(i,src,speed))
    await wait(speed)
  }
}

function ignition(){
  fx.ignite()
  wind.gust([],5)
  sfx.cue('ignite')
  announce('熔金 · 每枚 15 分','ignition')
}

function imprintRow(show){
  const n=inscribedCount(state,show)
  return `<div class="chapter"><div>${show.title}　<b>${n===6?'六器齐铭':'留铭 '+n+' / 6'}</b></div>
    <div class="rubbings">${show.keys.map(k=>`<span class="${state.inscribed.includes(k)?'stamped':''}">${art(k)}${k}</span>`).join('')}</div>
  </div>`
}

async function attempt(a,b) {
  if(busy || dialog.open)return
  unselect()
  const result=play(state,a,b,hearth.quick())
  if (!result) {
    // Reject before changing the board, starting animations or pausing the clock.
    for(const i of [a,b])tiles[i].animate([
      {boxShadow:'inset 0 0 0 2px #ff9174'}, {boxShadow:'inset 0 0 0 2px transparent'}
    ],{duration:290})
    sfx.cue('invalid')
    say('这两枚无法连成三枚同名器物',1250)
    return
  }
  showBusy(true)
  $('fx').querySelectorAll('.award,.pass').forEach(el=>el.remove())
  say()
  // Save settled moves before replaying them so refreshing during a cascade loses nothing.
  hearth.reset()
  save(result.state)
  const {frames,bonds} = result
  const previous = state
  state = result.state
  await replay(a,b,frames)
  showBusy(false)
  paint(state)
  hud(state)
  if (result.shuffle) reshuffleEffect()
  if(result.ignited) ignition()
  else if(result.gathered && state.stage===previous.stage) hearth.arm()
  if(result.minted.length){
    const label=result.completed.length?result.completed[0].title+' · 六器齐铭':result.minted.join('、')+' · 留铭'
    const stamp=flash('award',[{opacity:0,transform:'translateY(10px)'},{opacity:1,offset:.14},
      {opacity:1,offset:.76},{opacity:0,transform:'translateY(-9px)'}],result.completed.length?1850:1150)
    stamp.textContent=label
    if(animated())$('album').animate([{transform:'scale(1)'},{transform:'scale(1.36)'},{transform:'none'}],390)
  }
  const gained = state.stage-previous.stage
  const summary = [...new Set(bonds.map(b=>families[b.group].name+(b.pair?'合璧':'')))].join(' + ')
  if (gained) {
    sfx.cue('win')
    fx.reward()
    reshuffleEffect()
    say(`<b>第 ${state.stage} 关 · ${exhibitOf(state).title}</b>获得 ${gained} 星，神像重新蓄力`,3000)
    if(previous.stage===1 && affordable(state)) forge(gained,exhibitOf(previous))
    else if(animated()){
      const medal=flash('pass',[{opacity:0,transform:'scale(.85)'},{opacity:1,transform:'none',offset:.16},
        {opacity:1,offset:.78},{opacity:0,transform:'translateY(-16px)'}],1960)
      medal.innerHTML=`<strong>第 ${previous.stage} 关达标　铜星 +${gained}</strong>`+imprintRow(exhibitOf(previous))
    }
  } else if(result.shuffle) say('<b>无可行交换，已自动重排</b>连击和鸣钟保留',1750)
  else if(result.ignited) say('<b>熔金 · 接下来三手</b>每枚 15 分，主动消除即可留铭',2700)
  else if(result.completed.length) say('<b>'+result.completed.map(e=>e.title).join('、')+' · 六器齐铭</b>图鉴已收录 '+state.inscribed.length+' / 60',2600)
  else if (state.charge===chargeMax || state.fever) say()
  else if(result.gathered){
    const pickup=frames.find(f=>f.caught.length)
    const key=result.minted[0] || pickup.before.board[pickup.caught[0]]
    const pursuit=frames.some(f=>f.pursuit)
    say(`<b>${key} · ${vessels[key][1]}</b>收火 +${result.gathered}${pursuit?'，追火 +1':'，4 秒内再收火多得一颗'}`,1750)
  }
  else if (bonds.length || frames.length>1) {
    const combo = frames.length>1 ? frames.length+' 连消' : ''
    const pair=bonds.find(b=>b.pair)
    const note=pair ? groupFor(state,pair.group).lesson : '羁绊 '+state.charge+'/'+chargeMax
    say(`<b>${summary} ${combo}　+${fmt(state.score-previous.score)}</b>${note}`,pair?2300:1300)
  } else say()
}

function suggest(group,seekFire=false) {
  if (busy) return
  unselect()
  const move = hint(state,group,seekFire)
  if (!move) return say('暂时消不了'+groupLabel(group)+'，换盘会重置神像与鸣钟',2400)
  if(seekFire && !move.fires)return say('这手够不到火种，先消一组或换盘',1900)
  const {a,b,runs,cleared,bonds} = move
  $('fx').querySelector('.pass')?.remove()
  $('fx').querySelector('.shout')?.remove()
  const arrow = document.createElement('span')
  arrow.className='swap-arrow'
  arrow.textContent=b-a===1?'↔':'↕'
  arrow.style.left=(a%N+b%N+1)*50/N+'%'
  arrow.style.top=(Math.floor(a/N)+Math.floor(b/N)+1)*50/N+'%'
  $('fx').append(arrow)
  for (const i of cleared) tiles[i].classList.add('preview')
  tiles[a].classList.add('hinted')
  tiles[b].classList.add('hinted')
  const key=(runs.find(r=>group?family(r.type,state)===group:state.last[family(r.type,state)])||runs[0]).type
  const f=family(key,state)
  const consequence = bonds.length ? [...new Set(bonds.map(b=>families[b.group].name))].join(' + ')+' · 消 '+cleared.size+' 枚' : '点亮'+groupLabel(f)
  say(`按箭头交换，消<b>「${key}」</b>${seekFire?'收火 +'+move.fires:consequence}`)
  sfx.cue('hint')
}
function clearBoardFeedback(){
  hearth.reset()
  sfx.stop()
  fx.stop()
  wind.reset()
  for(const chip of chips) chip.querySelector('.idol').getAnimations().forEach(a=>a.cancel())
  $('fx').replaceChildren()
}
function reshuffleEffect() {
  if (animated()) grid.animate([{opacity:.25,transform:'scale(.97)'},{opacity:1,transform:'none'}],250)
}
$('shuffle').onclick=()=>{
  if (busy) return
  unselect()
  drag=null
  clearBoardFeedback()
  sfx.cue('shuffle')
  state=redeal(state)
  save()
  paint(state)
  hud(state)
  reshuffleEffect()
  say('已换盘，神像和鸣钟重置，得分与火种保留',2000)
}
$('hint').onclick=()=>suggest()
$('hearth').onclick=()=>suggest(undefined,!state.molten)
$('bell').onclick=()=>{
  if (busy) return
  if (state.fever) return say()
  if (state.charge<chargeMax) return say(`每手羁绊蓄一格，攒满 ${chargeMax} 格后可敲钟`,2200)
  unselect()
  state=ring(state)
  save()
  hud(state)
  say()
  announce(families[state.echo].name+'回响 · '+bellHands+' 手首消双倍')
  sfx.cue('bell')
  fx.ring()
}

function show(title,body) {
  if (busy) return
  unselect()
  say()
  drag=null
  $('sheet').innerHTML = `<h2 id="title">${title}</h2>${body}`
  if (!dialog.open) dialog.showModal()
  syncClock()
  $('sheet').scrollTop=0
}
function forge(earned=0,cleared) {
  const choices = familyNames.map(f=>{
    const level=state.levels[f]
    const {points,cost}=rank(level)
    const maxed=!Number.isFinite(cost)
    const reward=maxed ? '羁绊 +'+points+' 分' : `羁绊 +${points} → +${rank(level+1).points} 分`
    return `<button class="entry upgrade ${families[f].color}" data-up="${f}" ${canUpgrade(state,f)?'':'disabled'}>
      <span class="duo">${groupFor(state,f).keys.map(key=>art(key)).join('')}</span>
      <span><strong>${gods[f]} · ${groupLabel(f)}</strong> <em>Lv.${level+1}</em>
      <small>${reward}</small></span>
      <b>${maxed?'已满':art('star')+cost}</b></button>`
  }).join('')
  const cheapest=Math.min(...familyNames.map(f=>rank(state.levels[f]).cost))
  const guide=!Number.isFinite(cheapest) ? '所有羁绊已满级' : affordable(state) ?
    '点选一项立即强化' : '还差 '+(cheapest-state.stars)+' 星可强化'
  show(earned?'达标！获得 '+earned+' 颗铜星':'羁绊强化',`
    ${cleared?imprintRow(cleared):""}<p class="intro">可用 <b>${state.stars} 颗铜星</b>　${guide}</p>
    <p class="notice">${earned?'下一展 · ':''}${exhibitOf(state).title} · 强化跟随神像，换展后依然生效</p>
    ${choices}
    <p class="notice">${canSave?'强化永久提高羁绊加分，消除范围由搭配决定。':'浏览器未允许存档，强化仅本次有效。'}</p>
    <div class="buttons"><button id="resume">${affordable(state)?'先攒着，继续玩':'继续玩'}</button></div>`)
}
$('sheet').onclick=e=>{
  const button=e.target.closest('button')
  if (!button) return
  const f = button.dataset.up
  if (canUpgrade(state,f)) {
    state=upgrade(state,f)
    save()
    hud(state)
    dialog.close()
    sfx.cue('upgrade')
    fx.reward()
    announce(families[f].name+'强化！',families[f].color)
    say(`<b>${gods[f]} Lv.${state.levels[f]+1}</b>羁绊加分提升至 +${rank(state.levels[f]).points}`,2000)
  }
  if (button.hasAttribute('data-exhibit')) visit(Number(button.dataset.exhibit))
  if (button.hasAttribute('data-category')) atlas(button.dataset.category)
  if (button.id==='allShows') tour()
  if (button.id==='resume') dialog.close()
  if (button.id==='showDemo') demo()
  if (button.id==='newGame') show('重新开局？',`
    <p>本局 ${fmt(state.score)} 分。重开会清空本局得分、火种、羁绊和鸣钟进度。保留图鉴铭印、最高分、铜星和强化。</p>
    <div class="buttons"><button id="resume">继续玩</button><button class="primary" id="confirmNew">重新开局</button></div>`)
  if (button.id==='confirmNew') {
    clearBoardFeedback()
    state=start(state)
    dialog.close()
    save()
    paint(state)
    hud(state)
    say()
  }
}
$('close').onclick=()=>dialog.close()
dialog.onclick=e=>{
  if (e.target!==dialog) return
  const box=dialog.getBoundingClientRect()
  if (e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom) dialog.close()
}
function toggleButton(id,on,enabledIcon,mutedIcon,label) {
  const button=$(id)
  button.innerHTML=icon(on?enabledIcon:mutedIcon)
  button.title=(on?'关闭':'开启')+label
  button.setAttribute('aria-label',button.title)
  button.setAttribute('aria-pressed',String(on))
}
function settings() {
  sfx.enable(sound,voice)
  fx.enable(animated())
  if(!animated()) for(const chip of chips) chip.querySelector('.idol').getAnimations().forEach(a=>a.cancel())
  wind.enable(animated())
  document.body.classList.toggle('calm',!animated())
  toggleButton('voice',voice,'voice','silent','器名朗读')
  toggleButton('audio',sound,'sound','muted','音效')
  toggleButton('effects',animated(),'effects','quiet','特效')
  $('effects').disabled=reduced.matches
  if (reduced.matches) {
    $('effects').title='系统已开启减少动态效果'
    $('effects').setAttribute('aria-label',$('effects').title)
  }
}
reduced.addEventListener('change',settings)
$('audio').onclick=()=>{
  sound=!sound
  settings()
  save()
  sfx.cue('hint')
}
$('voice').onclick=()=>{
  voice=!voice
  settings()
  save()
  if(!busy)say(voice?'已开启器名朗读':'已关闭器名朗读',1350)
}
$('effects').onclick=()=>{
  effects=!effects
  settings()
  save()
  if (effects) fx.reward()
}
$('forge').onclick=()=>forge()
$('theater').onclick=()=>{if(!busy) demo()}
installGallery($('sheet'),dialog,()=>sfx.cue('tap'),vesselURL,sfx.pronounce)
$('share').onclick=()=>{if (!busy) shareCard(show,vesselURL)}
function visit(index) {
  const next=switchExhibit(state,index)
  dialog.close()
  if(next===state) return
  clearBoardFeedback()
  state=next
  save()
  paint(state)
  hud(state)
  reshuffleEffect()
  sfx.cue('shuffle')
  say(`<b>${exhibitOf(state).title}</b>${exhibitOf(state).groups[0].lesson}`,2800)
}

function tour(){
  const cards=exhibits.map(({title,groups},index)=>{
    const marks=inscribedCount(state,exhibits[index])
    const pairs=groups.map(({label,keys})=>`<span>${keys.map(key=>art(key,true)).join('')}<small>${label} · ${keys.join('、')}</small></span>`).join('')
    return `<button class="exhibit" data-exhibit="${index}" aria-pressed="${index===state.exhibit}">
      <strong><i>${String(index+1).padStart(2,'0')}</i>${title}${marks?'<small class="inscriptions">'+(marks===6?'六器齐铭':marks+'/6 铭')+'</small>':''}<em>${index===state.exhibit?'本展':'进入 ›'}</em></strong>
      <span class="trios">${pairs}</span></button>`
  }).join('')
  show('选择主题展',`<p class="notice">达标进入下一展。换展保留得分和布局，重置神像与鸣钟。</p>
    <section class="shows">${cards}</section>`)
}
$('stage').onclick=$('tour').onclick=tour

function atlas(category='本展'){
  const here=exhibitOf(state)
  const entry=key=>{
    const [pinyin,use,info,,section,kind]=vessels[key]
    if(category==='本展'){
      const stamped=state.inscribed.includes(key)
      return `<button class="impression ${stamped?'stamped':''}" data-object="${key}">
        ${art(key)}<span><strong>${key}</strong>${pinyin}<small>${use}</small></span>
        <b class="imprint" aria-label="${stamped?'已留铭':'未留铭'}">铭</b></button>`
    }
    return `<button class="entry" data-object="${key}">${art(key,true)}
      <span><strong>${key} ${pinyin}</strong>${use}${state.inscribed.includes(key)?'<b class="imprint">铭</b>':''}<small>${section} · ${kind}　${info}</small></span><i aria-hidden="true">›</i></button>`
  }
  const filters=['本展',...categories].map(c=>
    `<button data-category="${c}" aria-pressed="${c===category}">${c}</button>`).join('')
  const objects=Object.keys(vessels).filter(key=>vessels[key][4]===category)
  const list=category==='本展' ? here.groups.map(({label,keys,lesson},i)=>{
    const f=familyNames[i]
    return `<h3 class="${families[f].color}">${icon(families[f].color)}${gods[f]} · ${label}　${titleFor(f)}</h3>
      <p class="lesson">${lesson}</p><div class="paircase">${keys.map(entry).join('')}</div>`
  }).join('') : objects.map(entry).join('')
  show('器物图鉴',`<section class="atlas">
    <div class="filters">${filters}</div>
    <div class="catalog-count">${category==='本展'?here.title+' · '+inscribedCount(state)+'/6 铭':category+' · '+objects.length+' 种'}　留铭 ${state.inscribed.length}/60<button id="allShows">选择主题展 ›</button></div>
    <p class="etch-rule">消除带火种的器物即可留铭。熔金时，主动三消也能留铭。</p>
    ${list}</section>`)
  if(category!=='本展') $('sheet').querySelector('[aria-pressed=true]').focus({preventScroll:true})
}
$('atlas').onclick=()=>atlas()
$('help').onclick=()=>show('怎么玩',`
  <p><b>无限冲分</b>　拖动或点选相邻两格，横竖凑齐三个同名器物。每枚 10 分，四连清线，五连清同名，交叉炸开一圈。掉落连消从 2 倍逐级升至 5 倍。</p>
  <p><b>收火熔金</b>　消掉带火种的器物，神像波及和掉落连消都算。点火种条可找消法。收火后，棋盘落稳起 4 秒内下一手再收火，额外得一颗。超时只失去这次加成。</p>
  <p><b>器物留铭</b>　收火会为该器物盖上铭印。攒齐 ${heatMax} 颗火种，随后 ${moltenHands} 手每枚 15 分，主动匹配的器物都会留铭。点图鉴看进度，六种齐全可点亮该展的「六器齐铭」。</p>
  <p><b>十二主题展</b>　从酒器、乐器到车马器，共 60 种。达标换展，第十二展后循环。点关卡牌可直接换展，积分进度不变。图鉴可按用途查找，点器物能转动查看、前往对应展。</p>
  <p><b>守护神</b>　每展六种器物，两种一组。青龙冲列，白虎扫行，朱雀爆破。第一手点亮神像，连续两手主动消同类，第二手起每手触发技能。首展中，盘接盘纵消 5 格，盘接匜则合璧，冲掉整列并多得 ${pairBonus} 分。掉落和无效交换不打断羁绊。</p>
  <p><b>鸣钟</b>　触发羁绊的每一手蓄一格，满 ${chargeMax} 格可敲钟。随后 ${bellHands} 手自动触发技能，首轮消除得分翻倍。换类可叠加钟记住的基础技能。</p>
  <p><b>配色与读音</b>　「多色」用六种颜色区分本展器物。可切换青铜、吉金。点顶部「文」开关控制消除时的器名朗读，在图鉴详情里点拼音可重听。</p>
  <p><b>换盘</b>　手动换盘、换展或进入下一关，神像连击、鸣钟和追火机会重置。已攒火种、熔金余手、强化和得分保留。若无路可走，系统自动重排，保留连击。</p>
  <p><b>强化</b>　每达标一次得一颗铜星。升级只增加羁绊得分，消除范围看搭配。点神像可找对应消法。</p>
  <p class="notice">器名录音选自 <a href="https://github.com/hugolpz/audio-cmn/" target="_blank" rel="noopener noreferrer">Audio-CMN</a>（2015），Chen Wang、Hugo Pierre Lopez。剪辑、调速和拼接后的录音沿用 <a href="/sound/credits.txt" target="_blank" rel="noopener">CC BY-SA 4.0</a>。</p>
  <button id="showDemo" data-umami-event="demo_play" class="watch">${icon('effects')} 播放特效演示</button>
  <p>最高分 <b>${fmt(state.best)}</b>　${canSave?'自动保存在本浏览器':'暂时无法存档'}</p>
  <div class="buttons"><button id="newGame">重新开局</button><button class="primary" id="resume">继续玩</button></div>`)

// Each clip isolates the opening hit of a legal swap. It uses the normal renderer
// without advancing, banking or replacing the player's current game.
async function demo() {
  if (busy) return
  dialog.close()
  showBusy(true)
  unselect()
  clearTimeout(timer)
  const controls=document.querySelectorAll('.hud,nav,#grid,#hearth,footer,#help,.release')
  controls.forEach(el=>el.inert=true)
  $('message').innerHTML='<b id="scene"></b><button id="skip">结束演示</button>'
  const skip=$('skip')
  skip.focus({preventScroll:true})
  const escape=e=>{if(e.key==='Escape')skip.click()}
  document.addEventListener('keydown',escape)
  const stop=Symbol()
  const wait=ms=>new Promise((resolve,reject)=>{
    const id=setTimeout(resolve,ms)
    skip.onclick=()=>{clearTimeout(id);reject(stop)}
  })
  const board=[...'盘戈鼎剑匜豆鼎剑匜盘匜豆匜豆豆鼎鼎剑剑戈鼎盘戈盘盘鼎盘匜戈剑剑鼎剑盘匜戈鼎盘鼎戈剑盘剑豆鼎戈豆盘匜']
  const scenes=[
    ['水器 · 匜接盘',25,{水器:['匜']}],
    ['兵器 · 戈接剑',31,{兵器:['戈']}],
    ['食器 · 豆接鼎',24,{食器:['豆']}],
    ['鸣钟 · 奔流叠横扫',31,{水器:['盘']},true]
  ]
  try {
    for (const [step,[label,a,last,echo]] of scenes.entries()) {
      let clip={...state,exhibit:0,board,last,heat:step?0:4,molten:step?4-step:0,embers:step?[]:[6,18,35],charge:echo?chargeMax:0,fever:0,echo:null}
      paint(clip)
      hud(clip)
      $('scene').textContent=label
      if (echo) {
        await wait(220)
        clip=ring(clip)
        hud(clip)
        sfx.cue('bell')
        fx.ring()
        announce('奔流回响')
        await wait(650)
      }
      tiles[a].classList.add('hinted')
      tiles[a+1].classList.add('hinted')
      await wait(510)
      unselect()
      const result=play(clip,a,a+1)
      await replay(a,a+1,result.frames.slice(0,1),wait)
      if(result.ignited){
        paint(result.state)
        hud(result.state)
        ignition()
        await wait(470)
      }
      await wait(echo?1010:670)
    }
  } catch (error) {
    if (error!==stop) throw error
    sfx.stop()
  } finally {
    document.removeEventListener('keydown',escape)
    controls.forEach(el=>el.inert=false)
    unselect()
    fx.stop()
    sfx.stopReading()
    wind.reset()
    for (const chip of chips) chip.querySelector(".idol").getAnimations().forEach(a=>a.cancel())
    $('frame').getAnimations({subtree:true}).forEach(anim=>anim.cancel())
    $('fx').replaceChildren()
    paint(state)
    hud(state)
    showBusy(false)
    say()
  }
}

showBusy(false)
applyFinish()
settings()
paint(state)
hud(state)
say()
save()

const query=new URLSearchParams(location.search)
if (query.get('demo')==='fx') {
  show('声光演示',`${art('jade')}<p class="intro">收火熔金 · 三神出招 · 鸣钟合击</p>
    <p class="notice">约 9 秒，沿用当前音效与动效设置。演示不计分，结束后回到原棋局。</p>
    <div class="buttons"><button id="resume">直接玩</button><button class="primary" id="showDemo" data-umami-event="demo_play">播放演示</button></div>`)
} else if (query.get('tour')==='1') tour()
