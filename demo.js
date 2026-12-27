import {chargeMax, firstTarget, heatMax, play, ring} from './game.js'

// Seven legal exchanges on one board. Only the incoming pieces are scripted.
// No saved state or random numbers from the player's game enter the example.
const steps=[
  ['水器 · 消盘，点亮青龙',47,40,'剑剑盘'],
  ['水器 · 再消匜，收火 +40',48,41,'盘豆戈'],
  ['兵器 · 消戈，点亮白虎',45,38,'戈盘戈'],
  ['兵器 · 再消剑，横扫 5 格',25,26,'剑匜戈匜鼎鼎匜'],
  ['食器 · 消豆，点亮朱雀',25,32,'豆匜豆'],
  ['食器 · 再消鼎，下一手 ×1.5',32,31,'鼎戈剑'],
  ['鸣钟 · 消戈，首消 ×3',31,32,'豆剑戈戈剑']
]
export function* demonstration(){
  let game={
    board:[...'盘戈鼎剑匜豆鼎剑匜盘匜豆匜豆豆鼎鼎剑剑戈鼎盘戈盘盘鼎盘匜戈剑剑鼎剑盘匜戈鼎盘鼎戈剑盘剑豆鼎戈豆盘匜'],
    stage:1,exhibit:0,floor:0,score:0,best:0,target:firstTarget,levels:{水器:0,兵器:0,食器:0},
    stars:0,last:{},blaze:[],charge:chargeMax-3,fever:0,echo:null,inscribed:[],
    heat:heatMax-1,molten:0,embers:[6,18,35]
  }
  for(const [label,a,b,refill] of steps){
    const ready=game.charge===chargeMax
    if(ready)game=ring(game)
    let i=0
    const result=play(game,a,b,false,()=>refill[i++])
    yield {label,a,b,ready,game,result}
    game=result.state
  }
}
