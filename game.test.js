import test from 'node:test'
import { existsSync } from 'node:fs'
import cues from './name-cues.json' with {type:'json'}
import { demonstration } from './demo.js'
import { nextStep, example } from './guardians.js'
import { enamelOf, categories, exhibits, vessels } from './collection.js'
import assert from 'node:assert/strict'
import { sweepAt, restore, N, chargeMax, bellHands, pairBonus, firstTarget, rank, family, groupFor, exhibitOf, switchExhibit, familyNames, hint, options, play, redeal, ring, start, upgrade, validSave } from './game.js'

// Fixed random stream for repeatable drops, isolated to this test process.
let seed = 276
Math.random = ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const move = (s,{a,b})=>play(s,a,b)
const simple = (s,f)=>options(s.board).find(m=>m.runs.length===1 &&
  m.runs[0].hit.length===3 && family(m.runs[0].type,s)===f)

for(const f of familyNames){
  test(f+' charges once, spends both eyes on a cast and upgrades by ability',()=>{
    let s=start()
    while(!simple(s,f))s=redeal(s)
    const m=simple(s,f)
    const key=m.runs[0].type, other=groupFor(s,f).keys.find(k=>k!==key)
    const first=move(s,m)
    assert.deepEqual(first.state.last,{[f]:[key]})
    assert.equal(first.bonds.length,0)
    assert.equal(first.state.charge,0)
    const lost=move({...s,last:f==='水器'?{兵器:['剑']}:{水器:['盘']}},m)
    assert.equal(lost.bonds.length,0)
    assert.deepEqual(lost.state.last,{[f]:[key]})
    let upgraded={...s,last:{[f]:[key]},stars:4}
    for(let level=0;level<3;level++){
      const same=move(upgraded,m)
      const mixed=move({...upgraded,last:{[f]:[other]}},m)
      const frame=same.frames[0], bond=frame.bonds[0]
      assert.equal(same.state.charge,1)
      assert.deepEqual(same.state.last,{})
      assert.deepEqual(mixed.state.last,{})
      assert.equal(bond.points,20+(bond.converted??0)+(f==='水器'&&level?20:0))
      assert.equal(mixed.bonds[0].points-bond.points,pairBonus)
      assert.deepEqual(mixed.frames[0].cleared,frame.cleared)
      assert.equal(frame.bursts.length,0)
      if(f==='兵器'){
        assert.deepEqual(frame.rays,[{line:sweepAt(bond.at,5+level),effect:'blade'}])
      }else{
        assert.equal(frame.rays.length,0)
        assert.equal(frame.cleared.size,3)
      }
      if(f==='食器'){
        assert.deepEqual(same.state.blaze,[[1.5],[2],[1.5,1.5]][level])
        assert.equal(frame.multiplier,1)
      }
      if(f==='水器')assert.equal(bond.fire,level===2?2:1)
      if(level<2){
        const before=upgraded, cost=[1,3][level]
        upgraded=upgrade(before,f)
        assert.equal(before.stars-upgraded.stars,cost)
        const poor={...before,stars:cost-1}
        assert.equal(upgrade(poor,f),poor)
      }
    }
    const maxed={...upgraded,stars:100}
    assert.equal(upgrade(maxed,f),maxed)
    assert.equal(rank(60).level,3)
    assert.equal(upgraded.stars,0)
    assert.deepEqual(start(upgraded).levels,upgraded.levels)
  })
}

test('dragon lifts nearest remaining fire without clearing its bronze or collecting twice',()=>{
  let s=start()
  while(!simple(s,'水器'))s=redeal(s)
  const m=simple(s,'水器'), match=m.runs[0].hit
  const at=match.find(i=>i===m.a||i===m.b)
  const origin=at===m.a?m.b:m.a
  const dist=i=>Math.abs(i%N-at%N)+Math.abs(Math.floor(i/N)-Math.floor(at/N))
  const free=Array.from(s.board.keys()).filter(i=>!match.includes(i)&&i!==origin).sort((a,b)=>dist(a)-dist(b)||a-b)
  s={...s,last:{水器:['盘']},embers:[origin,free.at(-1),free[0]]}
  const [first]=move(s,m).frames
  assert.deepEqual(first.caught,[at,free[0]])
  assert.deepEqual(first.bonds[0].lifted,[free[0]])
  assert(first.from.includes(free[0]))
  assert(first.after.inscribed.includes(s.board[free[0]]))
  assert.deepEqual(first.after.embers.map(i=>first.from[i]),[free.at(-1)])
  s={...s,levels:{...s.levels,水器:2}}
  const [max]=move(s,m).frames
  assert.deepEqual(max.caught,[at,free[0],free.at(-1)])
  assert.equal(max.after.heat,3)
  const [hot]=move({...s,molten:2,embers:[]},m).frames
  assert.deepEqual(hot.caught,[])
  assert.equal(hot.bonds[0].converted,40)
})

test('phoenix boosts only the next opening wave and is spent only on valid swaps',()=>{
  seed=8
  const s={...start(),blaze:[1.5,1.5]}
  assert.equal(play(s,0,0),undefined)
  seed=8
  const {state,frames}=play(s,22,21)
  assert.deepEqual(frames.map(f=>f.multiplier),[1.5,2,3])
  assert.deepEqual(state.blaze,[1.5])
  assert.deepEqual(move(state,hint(state)).state.blaze,[])
  const withBell=ring({...s,echo:'食器',charge:chargeMax})
  const next=play(withBell,22,21)
  assert.equal(next.frames[0].multiplier,3)
  assert.deepEqual(next.state.blaze,[1.5])
  assert.deepEqual(redeal(s).blaze,[])
  assert.deepEqual(switchExhibit(s,1).blaze,[])
})

test('a full bell remembers its fifth caster, including on old high-level saves',()=>{
  let s=start()
  while(!simple(s,'兵器'))s=redeal(s)
  const m=simple(s,'兵器')
  const armed={...s,last:{兵器:['剑']},charge:4,levels:{水器:10,兵器:10,食器:10}}
  assert.equal(ring(armed),armed)
  const full=move(armed,m).state
  assert.deepEqual(full.last,{})
  assert(validSave(full))
  assert.equal(full.echo,'兵器')
  assert.equal(ring(move(full,hint(full)).state).echo,'兵器')
  const {blaze,...legacy}={...armed,last:{水器:['盘']},charge:5}
  assert(validSave(legacy))
  assert.deepEqual(restore(legacy).blaze,[])
  s=ring(restore(legacy))
  assert.equal(s.echo,'水器')
  assert.equal(s.fever,2)
  const {state,frames}=move(s,m)
  const frame=frames[0]
  assert.equal(frame.rays.length,1)
  assert.equal(frame.rays[0].line.length,7)
  assert.equal(frame.bonds[1].group,'水器')
  assert.equal(frame.bonds[1].points,frame.bonds[1].converted)
  assert.equal(frame.points,(frame.cleared.size*10+20+frame.bonds[1].converted)*2)
  assert.equal(state.fever,1)
  assert.equal(state.echo,'水器')
  s=move(state,hint(state,'水器')||hint(state)).state
  assert.equal(s.fever,0)
  assert.equal(s.charge,0)
  assert.equal(s.echo,null)
  assert.equal(ring(s),s)
})
test('milestones retain overflow and each pay just one star',()=>{
  const s=start()
  assert.equal(s.target,2400)
  const result=move({...s,score:firstTarget-10},hint(s))
  assert.equal(result.state.stage,2)
  assert.equal(result.state.floor,firstTarget)
  assert.equal(result.state.target,6000)
  assert.equal(result.state.stars,1)
  assert.equal(result.state.score,firstTarget-10+result.frames.reduce((sum,f)=>sum+f.points,0))
  assert(validSave(result.state))
})
test('2,000 swaps without a move cap, double-counted blasts or dead boards',()=>{
  let s=start(), cascades=0, swaps=0, both=0
  for (let i=0; i<2000; i++) {
    if (s.stars) s=upgrade(s,familyNames[i%3])
    if (s.charge===chargeMax) s=ring(s)
    const choices=options(s.board)
    assert(choices.length)
    const m=i%2 ? hint(s) : choices[Math.floor(Math.random()*choices.length)]
    const {state,frames,shuffle}=move(s,m)
    assert(validSave(state))
    if (shuffle) swaps++
    if (Object.keys(state.last).length>1) both++
    if (frames.length>1) cascades++
    const picked=s.board[m.a]
    const matched=m.runs.some(r=>r.type===picked)?picked:s.board[m.b]
    assert.deepEqual(frames.map(f=>f.trigger).filter(Boolean),[matched])
    assert.equal(new Set(frames[0].bonds.map(b=>b.group)).size,frames[0].bonds.length)
    const changed=state.stage!==s.stage
    assert.equal(state.charge,changed || s.fever ? 0 : s.charge+Number(frames[0].bonds.length>0))
    assert(state.fever<bellHands)
    assert.deepEqual(new Set(Object.keys(state.last)),new Set(changed?[]:m.runs.map(r=>family(r.type,s)).filter(f=>!frames[0].bonds.some(b=>b.group===f))))
    if (m.cleared) assert.deepEqual(m.cleared,frames[0].cleared)
    let score=s.score
    for (const [j,frame] of frames.entries()) {
      if (j) assert.equal(frame.bonds.length,0)
      const amount=frame.cleared.size*(s.molten?15:10)+frame.bonds.reduce((n,b)=>n+b.points,0)
      score+=Math.round(amount*(j===0 ? (s.fever?2:1)*(s.blaze[0]??1) : Math.min(j+1,5)))
    }
    assert.equal(state.score,score)
    assert.equal(state.stars-s.stars,state.stage-s.stage)
    s=state
  }
  assert(cascades>0 && both>0)
  console.log({cascades,automaticRedeals:swaps,doubleMatches:both,stage:s.stage})
})


test('all 60 objects have two complete sets of art and appear in playable pairs',()=>{
  const names=Object.keys(vessels)
  assert.equal(names.length,60)
  assert.equal(categories.length,8)
  assert.equal(exhibits.length,12)
  assert.deepEqual(new Set(exhibits.flatMap(e=>e.keys)),new Set(names))
  assert.equal(new Set(names.map(name=>vessels[name][3])).size,names.length)
  for(const name of names){
    const data=vessels[name]
    assert.equal(data.length,6)
    assert(data.every(Boolean))
    for(const finish of ['','gold/']) for(const dir of ['relic','spin']){
      const url=new URL('./public/'+dir+'/'+finish+data[3],import.meta.url)
      assert(existsSync(url),url.pathname)
    }
  }
  for(const exhibit of exhibits){
    assert.equal(exhibit.groups.length,3)
    assert.equal(new Set(exhibit.keys).size,6)
    for(const group of exhibit.groups) assert.equal(group.keys.length,2)
  }
})

test('switching shows keeps the layout and upgrades, but never invents a prior match',()=>{
  const original={...start(),last:{水器:['盘'],兵器:['剑']},charge:chargeMax,
    score:360,best:540,stars:2,levels:{水器:1,兵器:2,食器:3}}
  const positions=board=>options(board).map(({a,b})=>[a,b])
  const moves=positions(original.board)
  let s=original
  for(const index of exhibits.keys()){
    s=switchExhibit(s,index)
    assert(validSave(s))
    assert.deepEqual(positions(s.board),moves)
    const expected=index===0?original:{...original,last:{},charge:0}
    assert.deepEqual(switchExhibit(s,0),expected)
    if(index)assert.deepEqual(switchExhibit(switchExhibit(ring(original),index),0),expected)
  }
  for(const exhibit of [12,-1,0.5,'2']){
    assert.equal(switchExhibit(s,exhibit),s)
    assert(!validSave({...s,exhibit}))
  }
  assert(!validSave({...s,board:original.board}))
  assert(!validSave({...s,last:original.last}))
  const {exhibit,...legacy}=original
  assert(validSave(legacy))
  assert.equal(exhibitOf(legacy),exhibits[0])
})

test('every object can start and complete a bond, and each goal advances the tour',()=>{
  for(const [index,show] of exhibits.entries()){
    const s=redeal(switchExhibit(start(),index))
    const moves=options(s.board)
    for(const [i,group] of show.groups.entries()){
      const slot=familyNames[i]
      assert(hint(s,slot).runs.some(r=>group.keys.includes(r.type)))
      for(const key of group.keys){
        const m=moves.find(m=>m.runs.some(r=>r.type===key))
        assert(m,show.title+' '+key)
        assert.equal(family(key,s),slot)
        const other=group.keys.find(k=>k!==key)
        const result=move({...s,last:{[slot]:[other]}},m)
        const bond=result.bonds.find(b=>b.group===slot)
        assert(bond.pair)
        assert.equal(bond.points,20+(bond.converted??0)+pairBonus)
        assert(validSave(result.state))
      }
    }
    const {frames,state}=move({...s,score:firstTarget-1},hint(s))
    assert(frames.every(frame=>frame.after.board.every(key=>show.keys.includes(key))))
    assert.equal(state.exhibit,(index+1)%exhibits.length)
    assert.equal(state.stars,1)
    assert(validSave(state))
  }
})

test('sparks ride the swapping pieces, follow gravity, and are collected only once',()=>{
  let s=start()
  const m=simple(s,'水器') || options(s.board)[0]
  const landing=m.runs[0].hit.find(i=>i===m.a||i===m.b)
  const source=landing===m.a?m.b:m.a
  const untouched=Array.from(s.board.keys()).filter(i=>i!==m.a && i!==m.b && !m.runs.some(r=>r.hit.includes(i)))
  s={...s,embers:[source,untouched[0],untouched[1]]}
  const {frames,state,gathered}=move(s,m)
  assert.equal(frames[0].before.board[landing],s.board[source])
  assert(frames[0].caught.includes(landing))
  assert(state.inscribed.includes(s.board[source]))
  for(const f of frames){
    assert.deepEqual(f.caught,f.before.embers.filter(i=>f.cleared.has(i)))
    assert.deepEqual(f.after.embers.map(i=>f.from[i]),f.before.embers.filter(i=>!f.cleared.has(i)))
  }
  assert.equal(state.heat,gathered)
  assert.equal(state.embers.length,3)
  assert(validSave(state))
})

test('pursuit adds one spark per turn, preserves overflow and stacks with the bell',()=>{
  const s=start()
  const m=hint(s,undefined,true)
  assert(m.fires>0)
  const warm={...s,heat:4}
  const savedSeed=seed
  const normal=move(warm,m)
  seed=savedSeed
  const rushed=play(warm,m.a,m.b,true)
  assert.equal(normal.state.score,rushed.state.score)
  assert.equal(rushed.state.heat,normal.state.heat+1)
  assert.equal(rushed.frames.filter(f=>f.pursuit).length,1)
  assert(rushed.ignited)
  assert.equal(rushed.state.molten,3)
  let hot=ring({...rushed.state,charge:chargeMax})
  assert.equal(hot.fever,2)
  for(let i=3;i>0;i--){
    assert(validSave(hot))
    assert.deepEqual(hot.embers,[])
    assert.equal(hot.molten,i)
    assert.equal(play(hot,0,0,true),undefined)
    const next=move(hot,hint(hot))
    for(const [depth,frame] of next.frames.entries()){
      const factor=!depth?(hot.fever?2:1)*(hot.blaze[0]??1):Math.min(5,depth+1)
      const bonus=frame.bonds.reduce((sum,b)=>sum+b.points,0)
      assert.equal(frame.points,Math.round((frame.cleared.size*15+bonus)*factor))
    }
    assert.equal(next.gathered,0)
    assert.equal(next.state.heat,hot.heat)
    hot=next.state
  }
  assert.equal(hot.molten,0)
  assert.equal(hot.embers.length,3)
  assert(validSave(hot))
})

test('a molten match can finish the set, which stays stamped after a new game',()=>{
  const base=switchExhibit(start(),1)
  const show=exhibitOf(base)
  const s={...base,inscribed:show.keys.filter(k=>k!=='铜鼓'),molten:1,embers:[]}
  const m=options(s.board).find(m=>m.runs.some(r=>r.type==='铜鼓'))
  const r=move(s,m)
  assert.deepEqual(r.minted,['铜鼓'])
  assert.deepEqual(r.completed,[show])
  assert.equal(r.state.inscribed.length,6)
  assert.equal(r.state.stars,0)
  assert.deepEqual(start(r.state).inscribed,r.state.inscribed)
  assert.equal(move({...s,inscribed:r.state.inscribed},m).completed.length,0)
})

test('pre-fire saves migrate in place and corrupt markers are rejected',()=>{
  const fresh=start()
  const {heat,embers,inscribed,molten,...old}=fresh
  assert(validSave(old))
  assert.deepEqual(restore(old),fresh)
  for(const bad of [{blaze:[3]},{blaze:[2,2,2]},{echo:'外来神兽'},{heat:5},{heat:-1},{molten:4},{embers:[0,0,1]},{embers:[0,1,49]},
    {molten:2},{inscribed:['盘','盘']},{inscribed:['外来器']},{inscribed:['toString']}]){
    assert(!validSave({...fresh,...bad}))
  }
})

test('hints rank real first-wave scores, with a separate priority for reachable fire',()=>{
  for(const [index,show] of exhibits.entries()){
    const s={...switchExhibit(start(),index),last:{水器:[show.groups[0].keys[0]]}}
    for(const state of [s,{...s,molten:2,embers:[]}]){
      const captures=options(state.board).map(m=>move(state,m).frames[0])
      const maxFire=Math.max(...captures.map(f=>f.caught.length))
      for(const chase of [false,true]){
        const hit=move(state,hint(state,undefined,chase)).frames[0]
        const pool=chase?captures.filter(f=>f.caught.length===maxFire):captures
        if(chase)assert.equal(hit.caught.length,maxFire)
        assert.equal(hit.points,Math.max(...pool.map(f=>f.points)))
      }
    }
  }
})


test('invalid moves never change the board, fire, streak or bell',()=>{
  const s=ring({...start(),charge:5,last:{水器:['盘']},heat:3})
  const snapshot=structuredClone(s)
  const moves=options(s.board)
  const randomBefore=seed
  for(let a=0;a<49;a++)for(let b=a;b<49;b++){
    if(!moves.some(m=>m.a===a && m.b===b))assert.equal(play(s,a,b,true),undefined)
  }
  for(const invalid of ['1',-1,49,0.5,undefined])assert.equal(play(s,0,invalid),undefined)
  assert.equal(seed,randomBefore)
  assert.deepEqual(s,snapshot)
})

test('a fresh board has no active guardian, bell or free bonus',()=>{
  const armed={...start(),last:{兵器:['剑']},charge:5,heat:3,inscribed:['盘'],stars:3,score:450}
  for(const s of [armed,ring(armed),{...armed,molten:2,embers:[]}]){
    const reset=redeal(s)
    assert.deepEqual(reset,{...s,board:reset.board,embers:reset.embers,last:{},charge:0,fever:0,echo:null})
    assert(validSave(reset))
    assert.equal(move(reset,hint(reset,'兵器')).bonds.length,0)
    const passed=move({...s,score:firstTarget-1},hint(s)).state
    assert.equal(passed.stage,2)
    assert.deepEqual(passed.last,{})
    assert.deepEqual([passed.charge,passed.fever,passed.echo],[0,0,null])
  }
})

test('every name has a speech cue and a distinct stable color per exhibition',()=>{
  assert.deepEqual(Object.keys(enamelOf).sort(),Object.keys(vessels).sort())
  assert.deepEqual(Object.keys(cues).sort(),Object.keys(vessels).sort())
  for(const show of exhibits)assert.equal(new Set(show.keys.map(k=>enamelOf[k])).size,6)
  assert(existsSync(new URL('./public/sound/names.mp3',import.meta.url)))
  let end=0
  for(const [start,duration] of Object.values(cues)){
    assert(start>=end && duration>=200 && duration<=1500)
    end=start+duration
  }
})

test('landing checks agree with a full scan for all 84 swaps on 240 boards',()=>{
  const lines=[]
  for(const step of [1,N])for(let i=0;i<N;i++){
    lines.push(Array.from({length:N},(_,j)=>step===1?i*N+j:i+j*N))
  }
  const pairs=lines.flatMap(line=>line.slice(1).map((b,i)=>[line[i],b]))
  // Scan the entire board after swapping to catch edge wraps, false triples
  // through the vacated cell, long runs and simultaneous matches on both axes.
  function scan(board){
    const moves=[]
    for(const [a,b] of pairs){
      if(board[a]===board[b])continue
      const next=board.slice()
      next[a]=board[b]
      next[b]=board[a]
      const runs=[]
      for(const line of lines){
        for(let i=0;i<N;){
          const type=next[line[i]]
          let j=i+1
          while(j<N && next[line[j]]===type)j++
          if(j-i>=3)runs.push({line,hit:line.slice(i,j),type})
          i=j
        }
      }
      if(runs.some(r=>r.hit.includes(a)||r.hit.includes(b)))moves.push({a,b,runs})
    }
    return moves
  }
  for(let i=0;i<240;i++){
    const keys=exhibits[i%exhibits.length].keys
    const board=i%2===0?start().board:Array.from({length:N*N},()=>keys[Math.floor(Math.random()*keys.length)])
    assert.deepEqual(options(board),scan(board))
  }
})


test('tiger sweeps keep their full length at both edges without crossing rows',()=>{
  for(const width of [5,6,7])for(let at=0;at<N*N;at++) {
    const cells=sweepAt(at,width)
    assert(cells.includes(at))
    assert.equal(new Set(cells).size,width)
    for(const i of cells)assert.equal(Math.floor(i/N),Math.floor(at/N))
  }
})

test('each named suggestion matches the requested bronze and predicts the actual cast in every exhibit',()=>{
  for(const [index,show] of exhibits.entries()){
    const s=switchExhibit(start(),index)
    for(const key of show.keys){
      const group=family(key,s)
      for(const prev of groupFor(s,group).keys){
        const ready={...s,last:{[group]:[prev]}}
        const before=seed
        const m=hint(ready,group,false,key)
        assert(m.runs.some(r=>r.type===key))
        assert(nextStep(ready).includes('data-next="'+key+'"'))
        assert(example(ready,group,()=>'').includes('消三个'+prev+'，点亮'))
        assert.equal(seed,before)
        const [first]=move(ready,m).frames
        assert.deepEqual(first.cleared,m.cleared)
        assert.deepEqual(first.bonds,m.bonds)
        if(prev!==key)assert(first.bonds.find(b=>b.group===group).pair)
      }
    }
  }
})

test('one exchange can light two guardians and hints handle unavailable moves',()=>{
  const s=start()
  assert.match(nextStep({...s,last:{水器:['盘'],食器:['鼎']}}),/青龙、朱雀已亮/)
  const both={...s,last:{水器:['盘','匜']}}
  assert.equal(example(both,'水器',()=>'').match(/搭配 \+40 分/g).length,2)
  assert.equal(nextStep(both).match(/class="pair-bonus"/g).length,2)
  assert.match(nextStep(ring({...s,last:{水器:['盘']},charge:chargeMax})),/鸣钟/)
  let current=s,unavailable=false,double=false
  for(let i=0;i<100 && !(unavailable&&double);i++){
    const choices=options(current.board)
    const both=choices.find(m=>new Set(m.runs.map(r=>family(r.type,current))).size===2)
    if(both){
      const result=move({...current,last:{},fever:0,echo:null,charge:0},both)
      assert.equal(Object.keys(result.frames[0].after.last).length,2)
      double=true
    }
    for(const group of familyNames){
      const [a,b]=groupFor(current,group).keys
      if(hint(current,group,false,a) || !hint(current,group,false,b))continue
      const ready={...current,last:{[group]:[b]}}
      const prompt=nextStep(ready)
      assert(prompt.includes('data-next="'+a+'" aria-label="'+a+'暂时无法三消" disabled'))
      assert(example(ready,group,()=>'').includes('data-key="'+b+'"'))
      unavailable=true
    }
    current=move(current,choices[0]).state
  }
  assert(unavailable&&double)
})


test('one named trigger per swap, even for two simultaneous matches and a cascade',()=>{
  seed=8
  const s=start()
  for(const [a,b,name] of [[22,21,'戈'],[21,22,'盘']]){
    seed=8
    const {frames}=play(s,a,b)
    assert.deepEqual(frames.map(f=>f.runs.map(r=>r.type)),[['盘','戈'],['剑'],['鼎']])
    assert.deepEqual(frames.map(f=>f.trigger),[name,null,null])
  }
  // Moving the pan out of the way lets the other piece complete a line.
  assert.equal(s.board[24],'盘')
  assert.equal(play(s,24,25).frames[0].trigger,'鼎')
})

test('the guided example plays all seven moves on one board without changing the next refill',()=>{
  const before=seed
  const steps=[...demonstration()]
  assert.equal(seed,before)
  assert.deepEqual(steps.map(t=>t.result.frames[0].trigger),[...'盘匜戈剑豆鼎戈'])
  for(const [i,{game,result}] of steps.entries()){
    assert(validSave(game) && validSave(result.state))
    assert.equal(result.frames.length,1)
    if(i)assert.deepEqual(game.board,steps[i-1].result.state.board)
    if(i<6)assert.equal(result.bonds.length,i%2)
    if(i%2)assert(result.bonds[0].pair)
  }
  assert(steps[1].result.ignited)
  assert.equal(steps[3].result.frames[0].rays[0].line.length,5)
  assert.equal(steps[5].result.state.echo,'食器')
  assert.equal(steps[6].result.frames[0].multiplier,3)
  assert.deepEqual(steps[6].result.bonds.map(b=>b.group),['兵器','食器'])
})
