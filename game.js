import {exhibits,vessels} from './collection.js'
export {vessels} from './collection.js'
export const N = 7

// These three IDs are also the permanent guardian slots in existing saves.
// Display labels, matching pairs and tile pools come from the active exhibit.
export const families = {
  水器: { name:'聚灵', color:'water' },
  兵器: { name:'破阵', color:'blade' },
  食器: { name:'焚天', color:'feast' },
}
export const familyNames = Object.keys(families)
export const exhibitOf = s=>exhibits[s.exhibit ?? 0]
export const groupFor = (s,slot)=>exhibitOf(s).groups[familyNames.indexOf(slot)]
export const family = (key,s={})=>familyNames[exhibitOf(s).groups.findIndex(g=>g.keys.includes(key))]
export const chargeMax = 5
export const bellHands = 2
export const pairBonus = 40
export const firstTarget = 2400
export const heatMax=5, moltenHands=3, emberCount=3, pursuitMs=4000
export const inscribedCount=(s,show=exhibitOf(s))=>show.keys.filter(key=>s.inscribed.includes(key)).length
export const spareFirePoints=20
const ranks = [
  {level:1, cost:1, fire:1, bonus:0, width:5, blaze:[1.5]},
  {level:2, cost:3, fire:1, bonus:20, width:6, blaze:[2]},
  {level:3, cost:Infinity, fire:2, bonus:20, width:N, blaze:[1.5,1.5]},
]
// Preserve the investment recorded in old saves, capping powers at level 3.
export const rank = level => ranks[Math.min(level,ranks.length-1)]
export const canUpgrade = (state,group) => familyNames.includes(group) &&
  state.stars >= rank(state.levels[group]).cost

const cells = Array.from({ length: N * N }, (_, i) => i)
const rows = Array.from({ length: N }, (_, r) => cells.slice(r*N, (r+1)*N))
const columns = rows.map((_, c) => rows.map(row => row[c]))
const axes = [...rows, ...columns]
const pairs = axes.flatMap(line => line.slice(1).map((b, i) => [line[i], b]))
export const adjacent = (a, b) =>
  Number.isInteger(a) && Number.isInteger(b) && a>=0 && b>=0 && a<N*N && b<N*N &&
  Math.abs(a % N - b % N) + Math.abs(Math.floor(a/N) - Math.floor(b/N)) === 1
const pick = types => types[Math.floor(Math.random() * types.length)]

function matches(board) {
  const runs = []
  for (const line of axes) {
    let start = 0
    for (let end = 1; end <= N; end++) {
      if (end < N && board[line[end]] === board[line[start]]) continue
      if (end-start >= 3) runs.push({ line, hit: line.slice(start, end), type: board[line[start]] })
      start = end
    }
  }
  return runs
}

function swap(board, a, b) {
  const next = board.slice()
  next[a] = board[b]
  next[b] = board[a]
  return next
}

// A legal swap completes at least one three-cell window at a landing cell.
// Cache the other two positions of each window, including both board edges.
const partners=cells.map(()=>[])
for(const line of axes){
  for(let i=2;i<N;i++){
    const a=line[i-2], b=line[i-1], c=line[i]
    partners[a].push(b,c)
    partners[b].push(a,c)
    partners[c].push(a,b)
  }
}
function completes(board,from,to){
  const other=partners[to],key=board[from]
  for(let i=0;i<other.length;i+=2){
    const a=other[i],b=other[i+1]
    // The source square no longer contains this bronze after the swap.
    if(a!==from && b!==from && board[a]===key && board[b]===key)return true
  }
  return false
}
const legal=(board,a,b)=>board[a]!==board[b] && (completes(board,a,b)||completes(board,b,a))
const hasMove=board=>pairs.some(([a,b])=>legal(board,a,b))

// Allocate the swapped board and collect full runs only for legal moves.
function exchange(board,a,b) {
  if(!adjacent(a,b) || !legal(board,a,b))return
  const next=swap(board,a,b)
  return {board:next,runs:matches(next)}
}

export function options(board) {
  const choices = []
  for (const [a, b] of pairs) {
    const result=exchange(board,a,b)
    if(result) choices.push({a,b,runs:result.runs})
  }
  return choices
}

function drop(board, cleared, types, refill) {
  const next = [], from = []
  for (const col of columns) {
    const rest = col.filter(i => !cleared.has(i))
    const empty = N - rest.length
    col.forEach((i, r) => {
      const prev = rest[r-empty]
      next[i] = prev === undefined ? refill(types) : board[prev]
      from[i] = prev ?? i - N * empty
    })
  }
  return { next, from }
}

// Leave a choice of openings for all three bonds, even after a manual redeal.
function deal(types) {
  for (;;) {
    const board = []
    for (const i of cells) {
      const allowed = [...types].filter(key => !(
        (i % N >= 2 && key === board[i-1] && key === board[i-2]) ||
        (i >= 2*N && key === board[i-N] && key === board[i-2*N])
      ))
      board.push(pick(allowed))
    }
    const playable = new Set(options(board).flatMap(m=>m.runs.map(r=>r.type)))
    if (playable.size===types.length) return board
  }
}

// Fire travels with the object, including during a swap or a falling cascade.
// Choose targets without consuming a single roll from the refill sequence.
const moved=(cells,a,b)=>cells.map(i=>i===a ? b : i===b ? a : i)
function kindle(s) {
  if(s.molten || s.embers.length===emberCount) return s
  const {board}=s
  const embers=s.embers.slice()
  const reachable=new Set()
  for(const {a,b,runs} of options(board)){
    for(const i of moved(runs.flatMap(r=>r.hit),a,b)) reachable.add(i)
  }
  const start=(Math.floor(s.score/5)+s.stage*13+board[0].codePointAt(0))%cells.length
  // One opening target should be within reach. Spread the others across
  // the field and favor pieces that have yet to earn a mark in the guide.
  while(embers.length<emberCount){
    const needsMove=!embers.some(i=>reachable.has(i))
    let best=-Infinity, pick
    for(const i of cells){
      if(embers.includes(i))continue
      const fresh=!s.inscribed.includes(board[i])
      const distance=Math.min(6,...embers.map(j=>Math.abs(i%N-j%N)+Math.abs(Math.floor(i/N)-Math.floor(j/N))))
      const score=(needsMove && reachable.has(i)?100:0)+(fresh?5:0)+
        (embers.some(j=>board[i]===board[j])?0:8)+distance+((i*23+start)%cells.length)/cells.length
      if(score>best){best=score;pick=i}
    }
    embers.push(pick)
  }
  return {...s,embers}
}

export function restore(s){
  const state={...s,exhibit:s.exhibit??0,blaze:s.blaze??[]}
  // A full bell in a previous save used the last matched family as its source.
  if(state.charge===chargeMax && !state.echo)state.echo=currentFamily(state)
  if(s.embers!==undefined)return state
  return kindle({...state,embers:[],heat:0,molten:0,inscribed:[]})
}
export function start(previous) {
  return kindle({
    exhibit:0, board:deal(exhibits[0].keys), score:0, stage:1, floor:0, target:firstTarget, last:{}, charge:0, fever:0, echo:null, blaze:[],
    stars:previous?.stars ?? 0, levels:previous?.levels ?? {水器:0,兵器:0,食器:0},
    best:previous?.best ?? 0, heat:0,molten:0,embers:[],inscribed:previous?.inscribed ?? [],
  })
}
// Only an involuntary deadlock recovery is a continuation of the same board.
const dealBoard = state => kindle({...state, board:deal(exhibitOf(state).keys),embers:[]})
const clearBonds = state => ({...state,last:{},charge:0,fever:0,echo:null,blaze:[]})
export const redeal = state => dealBoard(clearBonds(state))

// A manual tour is a bijective rename of the board. This keeps every possible
// move, without fabricating a match between objects from different exhibits.
export function switchExhibit(state,index) {
  if(!Number.isInteger(index) || !exhibits[index] || index===state.exhibit) return state
  const from=exhibitOf(state).keys, to=exhibits[index].keys
  const translate=key=>to[from.indexOf(key)]
  return {...clearBonds(state),exhibit:index,board:state.board.map(translate)}
}
export function upgrade(state, group) {
  if (!canUpgrade(state,group)) return state
  const level = state.levels[group]
  return {...state, stars:state.stars-rank(level).cost, levels:{...state.levels,[group]:level+1}}
}
export const currentFamily = state => Object.keys(state.last)[0]
export function ring(state) {
  const echo = state.echo ?? currentFamily(state)
  if (state.charge < chargeMax || state.fever || !echo) return state
  return {...state, charge:0, fever:bellHands, echo}
}

// Each swap can activate both halves of a double match. A cross is still one activation.
export const isPair=(s,group,key)=>!!s.last[group]?.some(t=>t!==key)
function activate(state,runs,landing) {
  const last = {}, bonds = []
  for (const run of runs) {
    const group = family(run.type,state)
    if ((last[group] ??= []).includes(run.type)) continue
    last[group].push(run.type)
    const prev = state.last[group]
    if (!prev && !state.fever) continue
    const pair = isPair(state,group,run.type)
    const at = run.hit.find(i => landing.includes(i))
    // Two matches of one family still fire once. Prefer the mixed pair.
    const existing = bonds.find(b=>b.group===group)
    const points = 20 + (pair ? pairBonus : 0)
    if (!existing) bonds.push({group,at,pair,points})
    else if (pair && !existing.pair) Object.assign(existing,{at,pair,points})
  }
  // The bell copies one skill onto the new match, without a second flat bonus.
  const echo = state.echo
  if (state.fever && echo && !last[echo]) {
    bonds.push({group:echo,at:bonds[0].at,pair:false,points:0,echo:true})
  }
  // A cast consumes its two eyes. Other groups matched in the same swap
  // may still have their first eye, but cascades never light another one.
  for(const b of bonds){
    delete last[b.group]
    const power=rank(state.levels[b.group])
    if(b.group==='兵器')b.width=power.width
    if(b.group==='食器')b.blaze=power.blaze
    if(b.group==='水器'){
      b.fire=power.fire
      if(!b.echo)b.points+=power.bonus
    }
  }
  return {last,bonds}
}

// Shift an area back inside the board at its edges so the full reward always lands.
function band(lines, center, width) {
  const start = Math.max(0,Math.min(N-width,center-Math.floor((width-1)/2)))
  return lines.slice(start,start+width)
}

const squareAt=at=>band(rows,Math.floor(at/N),3).flatMap(r=>band(r,at%N,3))
export const sweepAt=(at,width)=>band(rows[Math.floor(at/N)],at%N,width)

// The dragon draws fire off still-standing bronzes without destroying them.
// Resolve this after all ordinary and tiger clears so no ember is paid twice.
function gather(embers,cleared,bonds) {
  const caught=embers.filter(i=>cleared.has(i))
  const dragon=bonds.find(b=>b.group==='水器')
  if(dragon){
    const at=dragon.at
    const distance=i=>Math.abs(i%N-at%N)+Math.abs(Math.floor(i/N)-Math.floor(at/N))
    dragon.lifted=embers.filter(i=>!cleared.has(i)).sort((i,j)=>distance(i)-distance(j)||i-j).slice(0,dragon.fire)
    caught.push(...dragon.lifted)
    dragon.converted=(dragon.fire-dragon.lifted.length)*spareFirePoints
    dragon.points+=dragon.converted
  }
  return caught
}

function wave(board,runs,bonds,embers) {
  const hit = runs.flatMap(r => r.hit)
  const cleared = new Set(hit), rays = [], bursts = []
  let label = ''
  function sweep(line,effect) {
    if (rays.some(r=>line.every(i=>r.line.includes(i)))) return
    line.forEach(i=>cleared.add(i))
    rays.push({line,effect})
  }
  function burst(area,width) {
    area.forEach(i=>cleared.add(i))
    bursts.push({origin:area[0],width})
  }
  for (const b of bonds) {
    if(b.group==='兵器')sweep(sweepAt(b.at,b.width),'blade')
  }
  const cross = hit.find((i,k)=>hit.indexOf(i)!==k)
  if (cross!==undefined) {
    burst(squareAt(cross),3)
    label = '交叉爆破'
  }
  for (const {line,type,hit} of runs) {
    if (hit.length>=5) {
      cells.filter(i=>board[i]===type).forEach(i=>cleared.add(i))
      label = '五连 · 全消'+type
    } else if (hit.length===4) {
      sweep(line,'gold')
      label ||= '四连清线'
    }
  }
  return {cleared,rays,bursts,label,caught:gather(embers,cleared,bonds)}
}

function baseScore(state,cleared,bonds) {
  return cleared.size*(state.molten?15:10)+bonds.reduce((n,b)=>n+b.points,0)
}

const firstMultiplier=s=>(s.fever?2:1)*(s.blaze?.[0]??1)
function nextBlaze(state,bonds) {
  const remaining=(state.blaze??[]).slice(1)
  // Bell-assisted consecutive casts refresh the effect, never multiply it by itself.
  const fresh=bonds.find(b=>b.blaze)?.blaze
  return fresh?fresh.map((x,i)=>Math.max(x,remaining[i]??1)):remaining
}

export function hint(state,group,seekFire=false,onlyKey) {
  let best, high = -1
  for (const move of options(state.board)) {
    if (onlyKey && !move.runs.some(r=>r.type===onlyKey))continue
    if (group && !move.runs.some(r=>family(r.type,state)===group)) continue
    const {bonds} = activate(state, move.runs, [move.a,move.b])
    const board=swap(state.board,move.a,move.b)
    const {cleared,caught}=wave(board,move.runs,bonds,moved(state.embers??[],move.a,move.b))
    const value=Math.round(baseScore(state,cleared,bonds)*firstMultiplier(state))
    const fires=caught.length
    if (!best || (seekFire && fires!==best.fires ? fires>best.fires : value>high)) {
      high=value
      best={...move,cleared,bonds,fires,points:value}
    }
  }
  return best
}

export function play(state,a,b,quick=false,refill=pick) {
  const move=exchange(state.board,a,b)
  if(!move)return
  const {board}=move
  let {runs}=move
  // The piece the player picked up lands at b. Prefer its match when both
  // pieces make a line, regardless of the order in which we scan the board.
  const trigger=(runs.find(run=>run.hit.includes(b))??runs[0]).type
  const {last,bonds} = activate(state,runs,[a,b])
  const frames = []
  if(state.embers===undefined || !state.blaze)state=restore(state)
  let current = {...state,board,embers:moved(state.embers,a,b)}
  const blaze=nextBlaze(state,bonds)
  let gathered=0
  while (runs.length) {
    const first = frames.length===0
    const active = first ? bonds : []
    const effects = wave(current.board,runs,active,current.embers)
    const {next,from} = drop(current.board,effects.cleared,exhibitOf(state).keys,refill)
    const multiplier = first ? firstMultiplier(state) : Math.min(5,frames.length+1)
    const {caught}=effects
    const embers=current.embers.filter(i=>!caught.includes(i)).map(i=>from.indexOf(i))
    const pursuit=!!(quick && !gathered && caught.length)
    gathered+=caught.length
    const heat=current.heat+caught.length+Number(pursuit)
    // Molten hands inscribe deliberate matches only. Area effects cannot
    // complete an entire exhibition by themselves.
    const marks=state.molten && first ? runs.map(r=>r.type) : caught.map(i=>current.board[i])
    const inscribed=[...new Set([...current.inscribed,...marks])]
    const points = Math.round(baseScore(state,effects.cleared,active)*multiplier)
    const score = current.score+points
    const charge = state.fever ? 0 : Math.min(chargeMax, current.charge + Number(active.length>0))
    // Remember exactly which cast filled the bell, even after a later swap.
    const echo=charge===chargeMax && !current.echo ? active[0]?.group??currentFamily(state) : current.echo
    const after = {...current,board:next,score,charge,last,embers,heat,inscribed,echo,blaze,best:Math.max(current.best,score)}
    frames.push({runs,trigger:first?trigger:null,pursuit,before:current,after,from,points,multiplier,bonds:active,...effects})
    current = after
    runs = matches(next)
  }
  // Bank every crossed goal, even during a single large cascade. Never discard excess score.
  const fever = Math.max(0,state.fever-1)
  const ignited=current.heat>=heatMax
  const molten=ignited?moltenHands:Math.max(0,state.molten-1)
  current = {...current,fever,echo:fever||current.charge===chargeMax?current.echo:null,molten,
    heat:current.heat%heatMax,embers:molten?[]:current.embers}
  while (current.score >= current.target) {
    current.floor = current.target
    current.target += 3000+current.stage*600
    current.stars++
    current.stage++
  }
  const gained=current.stage-state.stage
  if (gained) {
    // Finish every cascade in its original set before dealing the next show.
    const index=((state.exhibit ?? 0)+gained)%exhibits.length
    current=dealBoard(switchExhibit(current,index))
  }
  const shuffle = !gained && !hasMove(current.board)
  if (shuffle) current = dealBoard(current)
  current=kindle(current)
  const minted=current.inscribed.slice(state.inscribed.length)
  const completed=exhibits.filter(e=>inscribedCount(state,e)<6 && inscribedCount(current,e)===6)
  return {frames,state:current,shuffle,bonds,ignited,gathered,minted,completed}
}

export function validSave(s) {
  const count = n=>Number.isSafeInteger(n)&&n>=0
  const fire=()=>s.embers===undefined ? [s.heat,s.molten,s.inscribed].every(v=>v===undefined) :
    count(s.heat) && s.heat<heatMax && count(s.molten) && s.molten<=moltenHands &&
    Array.isArray(s.embers) && s.embers.length===(s.molten?0:emberCount) &&
    new Set(s.embers).size===s.embers.length && s.embers.every(i=>count(i) && i<N*N) &&
    Array.isArray(s.inscribed) && new Set(s.inscribed).size===s.inscribed.length &&
    s.inscribed.every(k=>typeof k==='string' && Object.hasOwn(vessels,k))
  return s && fire() && Array.isArray(s.board) && s.board.length===N*N &&
    (s.exhibit===undefined || (count(s.exhibit) && s.exhibit<exhibits.length)) &&
    s.board.every(k=>exhibitOf(s).keys.includes(k)) &&
    [s.score,s.stage,s.floor,s.target,s.best,s.charge,s.fever,s.stars].every(count) &&
    s.floor<=s.score && s.score<s.target && s.stage>0 && s.charge<=chargeMax && s.fever<=3 &&
    (!s.fever || familyNames.includes(s.echo)) &&
    (s.echo==null || familyNames.includes(s.echo)) &&
    (s.blaze===undefined || (Array.isArray(s.blaze) && s.blaze.length<=2 && s.blaze.every(n=>n===1.5||n===2))) &&
    s.last && (s.charge!==chargeMax || s.echo || currentFamily(s)) &&
    Object.keys(s.last).every(f=>familyNames.includes(f) && Array.isArray(s.last[f]) && s.last[f].length &&
      s.last[f].every(k=>groupFor(s,f).keys.includes(k))) &&
    familyNames.every(f=>count(s.levels?.[f])) && !matches(s.board).length && hasMove(s.board)
}
