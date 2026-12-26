import {exhibits} from './collection.js'
export {vessels} from './collection.js'
export const N = 7

// These three IDs are also the permanent guardian slots in existing saves.
// Display labels, matching pairs and tile pools come from the active exhibit.
export const families = {
  水器: { name:'奔流', color:'water', basic:'纵向 5 格', pair:'冲刷一列' },
  兵器: { name:'横扫', color:'blade', basic:'横向 5 格', pair:'横扫一行' },
  食器: { name:'开宴', color:'feast', basic:'十字 5 格', pair:'炸开 3×3' },
}
export const familyNames = Object.keys(families)
export const exhibitOf = s=>exhibits[s.exhibit ?? 0]
export const groupFor = (s,slot)=>exhibitOf(s).groups[familyNames.indexOf(slot)]
export const family = (key,s={})=>familyNames[exhibitOf(s).groups.findIndex(g=>g.keys.includes(key))]
export const chargeMax = 5
export const bellHands = 2
export const pairBonus = 40
export const firstTarget = 2400
const ranks = [
  {points:20, cost:1},
  {points:30, cost:2},
  {points:40, cost:3},
  {points:50, cost:4},
  {points:60, cost:Infinity},
]
// Keep legacy high ranks in the save, but apply the same ceiling to their powers.
export const rank = level => ranks[Math.min(level,ranks.length-1)]
export const canUpgrade = (state,group) => familyNames.includes(group) &&
  state.stars >= rank(state.levels[group]).cost

const cells = Array.from({ length: N * N }, (_, i) => i)
const rows = Array.from({ length: N }, (_, r) => cells.slice(r*N, (r+1)*N))
const columns = rows.map((_, c) => rows.map(row => row[c]))
const axes = [...rows, ...columns]
const pairs = axes.flatMap(line => line.slice(1).map((b, i) => [line[i], b]))
export const adjacent = (a, b) =>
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

export function options(board) {
  const choices = []
  for (const [a, b] of pairs) {
    if (board[a] === board[b]) continue
    const runs = matches(swap(board, a, b))
    if (runs.length) choices.push({ a, b, runs })
  }
  return choices
}

function drop(board, cleared, types) {
  const next = [], from = []
  for (const col of columns) {
    const rest = col.filter(i => !cleared.has(i))
    const empty = N - rest.length
    col.forEach((i, r) => {
      const prev = rest[r-empty]
      next[i] = prev === undefined ? pick(types) : board[prev]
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

export function start(previous) {
  return {
    exhibit:0, board:deal(exhibits[0].keys), score:0, stage:1, floor:0, target:firstTarget, last:{}, charge:0, fever:0, echo:null,
    stars:previous?.stars ?? 0, levels:previous?.levels ?? {水器:0,兵器:0,食器:0},
    best:previous?.best ?? 0,
  }
}
export const redeal = state => ({...state, board:deal(exhibitOf(state).keys)})

// A manual tour is a bijective rename of the board. This keeps every possible
// move and the active half of each pair, and can't mint score or stars.
export function switchExhibit(state,index) {
  if(!Number.isInteger(index) || !exhibits[index] || index===state.exhibit) return state
  const from=exhibitOf(state).keys, to=exhibits[index].keys
  const translate=key=>to[from.indexOf(key)]
  const last=Object.fromEntries(Object.entries(state.last).map(([f,keys])=>[f,keys.map(translate)]))
  return {...state,exhibit:index,board:state.board.map(translate),last}
}
export function upgrade(state, group) {
  if (!canUpgrade(state,group)) return state
  const level = state.levels[group]
  return {...state, stars:state.stars-rank(level).cost, levels:{...state.levels,[group]:level+1}}
}
export const currentFamily = state => Object.keys(state.last)[0]
export function ring(state) {
  const echo = currentFamily(state)
  if (state.charge < chargeMax || state.fever || !echo) return state
  return {...state, charge:0, fever:bellHands, echo}
}

// Each swap can activate both halves of a double match. A cross is still one activation.
function activate(state,runs,landing) {
  const last = {}, bonds = []
  for (const run of runs) {
    const group = family(run.type,state)
    if ((last[group] ??= []).includes(run.type)) continue
    last[group].push(run.type)
    const prev = state.last[group]
    if (!prev && !state.fever) continue
    const pair = !!prev?.some(t=>t!==run.type)
    const at = run.hit.find(i => landing.includes(i))
    // Two matches of one family still fire once. Prefer the mixed pair.
    const existing = bonds.find(b=>b.group===group)
    const points = rank(state.levels[group]).points + (pair ? pairBonus : 0)
    if (!existing) bonds.push({group,at,pair,points})
    else if (pair && !existing.pair) Object.assign(existing,{at,pair,points})
  }
  // The bell copies one area effect onto the new match, without a second flat bonus.
  const echo = state.echo
  if (state.fever && echo && !last[echo]) {
    bonds.push({group:echo,at:bonds[0].at,pair:false,points:0,echo:true})
  }
  return {last,bonds}
}

// Shift an area back inside the board at its edges so the full reward always lands.
function band(lines, center, width) {
  const start = Math.max(0,Math.min(N-width,center-Math.floor((width-1)/2)))
  return lines.slice(start,start+width)
}

function wave(board,runs,bonds) {
  const hit = runs.flatMap(r => r.hit)
  const cleared = new Set(hit), rays = [], bursts = []
  let label = ''
  function sweep(line,effect) {
    if (rays.some(r=>line.every(i=>r.line.includes(i)))) return
    line.forEach(i=>cleared.add(i))
    rays.push({line,effect})
  }
  function burst(at,width) {
    const area = band(rows,Math.floor(at/N),width).flatMap(row => band(row,at%N,width))
    area.forEach(i=>cleared.add(i))
    bursts.push({origin:area[0],width})
  }
  for (const {group,at,pair} of bonds) {
    const effect = families[group].color
    const row = Math.floor(at/N), col = at%N
    if (group==='水器') sweep(pair ? columns[col] : band(columns[col],row,5),effect)
    if (group==='兵器') sweep(pair ? rows[row] : band(rows[row],col,5),effect)
    if (group==='食器') {
      if (pair) burst(at,3)
      else {
        sweep(band(rows[row],col,3),effect)
        sweep(band(columns[col],row,3),effect)
      }
    }
  }
  const cross = hit.find((i,k)=>hit.indexOf(i)!==k)
  if (cross!==undefined) {
    burst(cross,3)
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
  return {cleared,rays,bursts,label}
}

export function hint(state,group) {
  let best, high = -1
  for (const move of options(state.board)) {
    if (group && !move.runs.some(r=>family(r.type,state)===group)) continue
    const {bonds} = activate(state, move.runs, [move.a,move.b])
    const board=swap(state.board,move.a,move.b)
    const {cleared}=wave(board,move.runs,bonds)
    const value = bonds.reduce((n,b)=>n+b.points,0) + cleared.size*10
    if (value>high) { high=value; best={...move,cleared,bonds} }
  }
  return best
}

export function play(state,a,b) {
  if (!state.board[a] || !state.board[b] || !adjacent(a,b)) return
  const board = swap(state.board,a,b)
  let runs = matches(board)
  if (!runs.length) return
  const {last,bonds} = activate(state,runs,[a,b])
  const frames = []
  let current = {...state,board}
  while (runs.length) {
    const first = frames.length===0
    const active = first ? bonds : []
    const effects = wave(current.board,runs,active)
    const {next,from} = drop(current.board,effects.cleared,exhibitOf(state).keys)
    const multiplier = first && state.fever ? 2 : Math.min(5,frames.length+1)
    const points = (effects.cleared.size*10 + active.reduce((n,b)=>n+b.points,0))*multiplier
    const score = current.score+points
    const charge = state.fever ? 0 : Math.min(chargeMax, current.charge + Number(active.length>0))
    const after = {...current,board:next,score,charge,last,best:Math.max(current.best,score)}
    frames.push({runs,before:current,after,from,points,multiplier,bonds:active,...effects})
    current = after
    runs = matches(next)
  }
  // Bank every crossed goal, even during a single large cascade. Never discard excess score.
  const fever = Math.max(0,state.fever-1)
  current = {...current,fever,echo:fever?state.echo:null}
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
    current=redeal(switchExhibit(current,index))
  }
  const shuffle = !gained && !options(current.board).length
  if (shuffle) current = redeal(current)
  return {frames,state:current,shuffle,bonds}
}

export function validSave(s) {
  const count = n=>Number.isSafeInteger(n)&&n>=0
  return s && Array.isArray(s.board) && s.board.length===N*N &&
    (s.exhibit===undefined || (count(s.exhibit) && s.exhibit<exhibits.length)) &&
    s.board.every(k=>exhibitOf(s).keys.includes(k)) &&
    [s.score,s.stage,s.floor,s.target,s.best,s.charge,s.fever,s.stars].every(count) &&
    s.floor<=s.score && s.score<s.target && s.stage>0 && s.charge<=chargeMax && s.fever<=3 &&
    (!s.fever || familyNames.includes(s.echo)) &&
    s.last && (!s.charge || currentFamily(s)) &&
    Object.keys(s.last).every(f=>familyNames.includes(f) && Array.isArray(s.last[f]) && s.last[f].length &&
      s.last[f].every(k=>groupFor(s,f).keys.includes(k))) &&
    familyNames.every(f=>count(s.levels?.[f])) && !matches(s.board).length && options(s.board).length>0
}
