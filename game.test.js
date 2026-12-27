import test from 'node:test'
import { existsSync } from 'node:fs'
import cues from './name-cues.json' with {type:'json'}
import { nextStep, example } from './guardians.js'
import { enamelOf, categories, exhibits, vessels } from './collection.js'
import assert from 'node:assert/strict'
import { guardianArea, restore, N, chargeMax, bellHands, pairBonus, firstTarget, rank, family, groupFor, exhibitOf, switchExhibit, familyNames, hint, options, play, redeal, ring, start, upgrade, validSave } from './game.js'

// Fixed random stream for repeatable drops, isolated to this test process.
let seed = 276
Math.random = ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const move = (s,{a,b})=>play(s,a,b)
const simple = (s,f)=>options(s.board).find(m=>m.runs.length===1 &&
  m.runs[0].hit.length===3 && family(m.runs[0].type,s)===f)

for (const f of familyNames) {
  test(f+' same name, paired names, charge and upgrades',()=>{
    let s=start()
    while (!simple(s,f)) s=redeal(s)
    const m=simple(s,f)
    const key=m.runs[0].type, other=groupFor(s,f).keys.find(k=>k!==key)
    const first=move(s,m)
    assert.deepEqual(first.state.last,{[f]:[key]})
    assert.equal(first.bonds.length,0)
    assert.equal(first.state.charge,0)
    const armed={...s,last:{[f]:[key]}}
    const same=move(armed,m)
    const pair=move({...s,last:{[f]:[other]}},m)
    assert.equal(same.state.charge,1)
    assert.equal(same.bonds[0].points,20)
    assert.equal(pair.bonds[0].points,60)
    assert.equal(pair.bonds[0].points-same.bonds[0].points,pairBonus)
    const lost=move({...s,last:f==='水器'?{兵器:['剑']}:{水器:['盘']}},m)
    assert.equal(lost.bonds.length,0)
    let upgraded={...armed,stars:10}
    for (let level=0;level<=4;level++) {
      const frame=move(upgraded,m).frames[0]
      const mixed=move({...upgraded,last:{[f]:[other]}},m).frames[0]
      assert.equal(frame.bonds[0].points,20+10*level)
      assert.equal(mixed.bonds[0].points,60+10*level)
      assert.deepEqual(frame.cleared,same.frames[0].cleared)
      assert.deepEqual(mixed.cleared,pair.frames[0].cleared)
      const skillCells=new Set(frame.rays.flatMap(r=>r.line))
      assert.equal(skillCells.size,5)
      assert(skillCells.has(frame.bonds[0].at))
      if (f==='食器') {
        assert.equal(mixed.bursts[0].width,3)
        assert.equal(mixed.rays.length,0)
      } else {
        assert.equal(mixed.rays.length,1)
        assert.equal(mixed.rays[0].line.length,N)
        assert.equal(frame.rays[0].line[1]-frame.rays[0].line[0],f==='水器'?N:1)
      }
      if (level<4) {
        const before=upgraded
        upgraded=upgrade(before,f)
        assert.equal(before.stars-upgraded.stars,level+1)
        const poor={...before,stars:level}
        assert.equal(upgrade(poor,f),poor)
      }
    }
    const maxed={...upgraded,stars:100}
    assert.equal(upgrade(maxed,f),maxed)
    assert.equal(rank(60).points,60)
    assert.equal(upgraded.stars,0)
    assert.equal(upgraded.levels[f],4)
    assert.deepEqual(start(upgraded).levels,upgraded.levels)
  })
}
test('a full bell echoes two short strokes, including on high-level saves',()=>{
  let s=start()
  while(!simple(s,'兵器')) s=redeal(s)
  const m=simple(s,'兵器')
  const armed={...s,last:{水器:['盘']},charge:4,levels:{水器:10,兵器:10,食器:10}}
  assert.equal(ring(armed),armed)
  s=ring({...armed,charge:5})
  assert.equal(s.echo,'水器')
  assert.equal(s.fever,2)
  assert.equal(play(s,6,7),undefined)
  assert.equal(play(s,2,2),undefined)
  const {state,frames}=move(s,m)
  const frame=frames[0]
  assert.equal(frame.rays.length,2)
  assert.equal(new Set(frame.rays.flatMap(r=>r.line)).size,9)
  assert(frame.cleared.size<=11)
  assert.equal(frame.points,(frame.cleared.size*10+60)*2)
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
    assert.deepEqual(new Set(Object.keys(state.last)),new Set(changed?[]:m.runs.map(r=>family(r.type,s))))
    if (m.cleared) assert.deepEqual(m.cleared,frames[0].cleared)
    let score=s.score
    for (const [j,frame] of frames.entries()) {
      if (j) assert.equal(frame.bonds.length,0)
      const amount=frame.cleared.size*(s.molten?15:10)+frame.bonds.reduce((n,b)=>n+b.points,0)
      score+=amount*(j===0 && s.fever ? 2 : Math.min(j+1,5))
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
        assert.equal(bond.points,rank(0).points+pairBonus)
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
      const factor=!depth && hot.fever?2:Math.min(5,depth+1)
      const bonus=frame.bonds.reduce((sum,b)=>sum+b.points,0)
      assert.equal(frame.points,(frame.cleared.size*15+bonus)*factor)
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
  for(const bad of [{heat:5},{heat:-1},{molten:4},{embers:[0,0,1]},{embers:[0,1,49]},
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


test('guardian previews use the same footprints at the center and along all edges',()=>{
  for(const group of familyNames)for(const pair of [false,true])for(let at=0;at<N*N;at++) {
    const {lines,square}=guardianArea({group,pair,at})
    const cells=new Set(square||lines.flat())
    assert(cells.has(at))
    assert.equal(cells.size,pair?(group==='食器'?9:N):5)
    for(const i of cells){
      assert(i>=0 && i<N*N)
      if(group==='水器')assert.equal(i%N,at%N)
      if(group==='兵器')assert.equal(Math.floor(i/N),Math.floor(at/N))
    }
    if(group==='食器' && pair){
      assert.equal(new Set([...cells].map(i=>i%N)).size,3)
      assert.equal(new Set([...cells].map(i=>Math.floor(i/N))).size,3)
    }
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
  assert.equal(example(both,'水器',()=>'').match(/清整列/g).length,2)
  assert.equal(nextStep(both).match(/→<\/em>清整列/g).length,2)
  assert.match(nextStep(ring({...s,last:{水器:['盘']},charge:chargeMax})),/鸣钟/)
  let current=s,unavailable=false,double=false
  for(let i=0;i<100 && !(unavailable&&double);i++){
    const choices=options(current.board)
    const both=choices.find(m=>new Set(m.runs.map(r=>family(r.type,current))).size===2)
    if(both){
      const result=move(current,both)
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
