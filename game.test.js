import test from 'node:test'
import assert from 'node:assert/strict'
import { N, chargeMax, bellHands, pairBonus, firstTarget, rank, family, families, familyNames, hint, options, play, redeal, ring, start, upgrade, validSave } from './game.js'

// Fixed random stream for repeatable drops, isolated to this test process.
let seed = 276
Math.random = ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const move = (s,{a,b})=>play(s,a,b)
const simple = (s,f)=>options(s.board).find(m=>m.runs.length===1 &&
  m.runs[0].hit.length===3 && family(m.runs[0].type)===f)

for (const f of familyNames) {
  test(f+' same name, paired names, charge and upgrades',()=>{
    let s=start()
    while (!simple(s,f)) s=redeal(s)
    const m=simple(s,f)
    const key=m.runs[0].type, other=[...families[f].keys].find(k=>k!==key)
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
  s=redeal(state)
  s=move(s,hint(s,'水器')).state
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
    assert.equal(new Set(frames[0].bonds.map(b=>b.group)).size,frames[0].bonds.length)
    assert.equal(state.charge,s.fever ? 0 : s.charge+Number(frames[0].bonds.length>0))
    assert(state.fever<bellHands)
    assert.deepEqual(new Set(Object.keys(state.last)),new Set(m.runs.map(r=>family(r.type))))
    if (m.cleared) assert.deepEqual(m.cleared,frames[0].cleared)
    let score=s.score
    for (const [j,frame] of frames.entries()) {
      if (j) assert.equal(frame.bonds.length,0)
      const amount=frame.cleared.size*10+frame.bonds.reduce((n,b)=>n+b.points,0)
      score+=amount*(j===0 && s.fever ? 2 : Math.min(j+1,5))
    }
    assert.equal(state.score,score)
    assert.equal(state.stars-s.stars,state.stage-s.stage)
    s=state
  }
  assert(cascades>0 && both>0)
  console.log({cascades,automaticRedeals:swaps,doubleMatches:both,stage:s.stage})
})
