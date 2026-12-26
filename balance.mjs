import { chargeMax, familyNames, hint, options, play, ring, start, upgrade } from './game.js'

const games=100, hands=60
const median = values => values.sort((a,b)=>a-b)[Math.floor(values.length/2)]
for(const strategy of ['hint','mixed','random','quick','hunt']) {
  const first=[], second=[], ranks=[], scores=[], ignitions=[], collected=[]
  let large=0, bigTurn=0, bonds=0, bells=0
  for (let trial=0; trial<games; trial++) {
    let seed=trial+1
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    let state=start(),quick=false,lit=0
    for (let hand=1; hand<=hands; hand++) {
      if(state.charge===chargeMax) {state=ring(state);bells++}
      const random=strategy==='random'||(strategy==='mixed' && hand%2===0)
      const choices=random?options(state.board):null
      const m=random?choices[Math.floor(Math.random()*choices.length)]:hint(state,undefined,strategy==='hunt')
      const r=play(state,m.a,m.b,quick)
      if(r.ignited)lit++
      quick=(strategy==='quick'||strategy==='hunt') && !!r.gathered && !r.ignited
      if(r.state.stage>1 && state.stage===1) first.push(hand)
      if(r.state.stage>2 && state.stage<=2) second.push(hand)
      if(r.bonds.length) bonds++
      if(r.frames[0].cleared.size>=21) large++
      if(r.frames.reduce((n,f)=>n+f.cleared.size,0)>=21) bigTurn++
      state=r.state
      for (const f of familyNames) state=upgrade(state,f)
    }
    ranks.push(Object.values(state.levels).reduce((a,b)=>a+b,0))
    scores.push(state.score)
    ignitions.push(lit)
    collected.push(state.inscribed.length)
  }
  console.log({strategy,games,hands,firstStar:median(first),secondStar:median(second),
    reachedSecond:second.length,medianUpgrades:median(ranks),medianScore:median(scores),
    medianIgnitions:median(ignitions),medianInscribed:median(collected),
    direct21:large,turn21:bigTurn,bonds,bells})
}
