import {N, familyNames, families, groupFor, isPair, hint, options, pairBonus, rank, spareFirePoints} from './game.js'
import {enamelOf} from './collection.js'

export const gods={水器:'青龙',兵器:'白虎',食器:'朱雀'}
const skills={水器:'收火',兵器:'横扫',食器:'加分'}
const shapes={水器:'圆形',兵器:'菱形',食器:'方形'}
export function ability(group,level){
  const p=rank(level)
  if(group==='水器')return `收${p.fire}颗火种`+(p.bonus?` +${p.bonus}分`:'')
  if(group==='兵器')return p.width===N?'横扫整行':`横扫${p.width}格`
  return `${p.blaze.length===1?'下一手':'后两手'}首消×${p.blaze[0]}`
}
function brief(s,f,bond){
  const p=rank(s.levels[f])
  if(f==='兵器')return p.width===N?'清整行':'扫'+p.width+'格'
  if(f==='食器')return (p.blaze.length===1?'下一手':'两手')+'×'+p.blaze[0]
  const fire=bond?.lifted.length??(s.molten?0:p.fire)
  const value=bond?.converted??(p.fire-fire)*spareFirePoints
  return fire?'收'+fire+'火':'折'+value+'分'
}
export const castText=(s,b)=>gods[b.group]+brief(s,b.group,b)
export const effect=(s,f,k)=>brief(s,f)+(isPair(s,f,k)?' +'+pairBonus:'')

function token(group,key,verb=''){
  return `<i class="token ${families[group].color}" data-enamel="${enamelOf[key]}" aria-hidden="true"></i>${verb}${key}`
}
export function nameplate(f){
  return `<span class="plate"><strong>${gods[f]}<span class="skill">${skills[f]}</span></strong><small></small></span><span class="signal"></span>`
}
export function updateGuardian(s,chip,f,casting=false){
  const {label,keys,lesson}=groupFor(s,f)
  const lit=!!(s.fever||s.last[f]||casting)
  const echo=!!s.fever && s.echo===f
  const blaze=f==='食器' && s.blaze?.length
  chip.classList.toggle('lit',lit)
  chip.classList.toggle('casting',casting)
  chip.classList.toggle('echo',echo)
  chip.classList.toggle('boosted',!!blaze)
  const signal=casting?'2/2':echo?'助攻':s.fever?'可出招':lit?'1/2':blaze?`余${s.blaze.length}手`:''
  const flag=chip.querySelector('.signal')
  if(flag.textContent!==signal)flag.textContent=signal
  const skill=chip.querySelector('.skill')
  const labelText=blaze?'×'+s.blaze[0]:skills[f]
  if(skill.textContent!==labelText)skill.textContent=labelText
  if(chip.dataset.exhibit!==String(s.exhibit)){
    chip.dataset.exhibit=s.exhibit
    chip.querySelector('small').innerHTML=`<span class="kind">${label}</span>`+keys.map(key=>`<span class="object">${token(f,key)}</span>`).join('')
  }
  const help=lit?keys.map(k=>'消'+k+'可'+effect(s,f,k)).join('，'):'连续两手消'+keys.join('或')+'出招'
  const title=`${gods[f]} · ${label} · ${ability(f,s.levels[f])}${signal?'，'+signal:''}。${help}。${lesson}点此看走法`
  if(chip.title!==title){
    chip.title=title
    chip.setAttribute('aria-label',title)
  }
}

const explain='<button class="explain" data-guide aria-haspopup="dialog">看例子 ›</button>'
export function nextStep(s){
  const active=Object.keys(s.last)
  if(s.fever)return `<b>鸣钟 ${s.fever} 手</b>首消×${2*(s.blaze?.[0]??1)}，消其他组有${gods[s.echo]}助攻`
  if(!active.length){
    if(s.blaze?.length)return `<b>朱雀 · 首消×${s.blaze[0]}</b>还剩 ${s.blaze.length} 手，试试四连或五连`+explain
    return '连续两手消同形底板，神兽自动出招'+explain
  }
  if(active.length>1)return `<b>${active.map(f=>gods[f]).join('、')}已亮</b>再消任一组就出招`+explain
  const f=active[0], {keys}=groupFor(s,f)
  const moves=keys.map(k=>hint(s,f,false,k))
  if(!moves.some(Boolean))return `<b>${gods[f]}这手消不了</b>点其他神兽看走法`+explain
  const choices=keys.map((k,i)=>{
    const bond=moves[i]?.bonds.find(b=>b.group===f)
    const move=bond?brief(s,f,bond):'暂无三消'
    const bonus=bond?.pair?`<span class="pair-bonus">+${pairBonus}</span>`:''
    return `<button data-next="${k}" aria-label="${bond?'看消'+k+'的走法，'+gods[f]+move+(bonus?'，搭配加'+pairBonus+'分':''):k+'暂时无法三消'}" ${bond?'':'disabled'}><span>${token(f,k,bond?'消':'')}</span><em>${bond?'→':'·'}</em><span>${move}${bonus}</span></button>`
  }).join('')
  return `<div class="next-move"><button class="explain" data-guide aria-label="查看${gods[f]}出招示例" aria-haspopup="dialog">${gods[f]} <i>?</i></button>${choices}</div>`
}

export function example(s,f,art){
  const {keys,lesson}=groupFor(s,f)
  const possible=new Set(options(s.board).flatMap(m=>m.runs.map(r=>r.type)))
  const first=s.last[f]?.[0]??keys.find(k=>possible.has(k))??keys[0]
  const other=keys.find(k=>k!==first)
  const target=(s.last[f]?[other,first]:[first]).find(k=>possible.has(k))
  const both=s.last[f]?.length>1
  const opening=both?`同时消了${first}和${other}`:`消三个${first}`
  const tabs=familyNames.map(g=>`<button data-example="${g}" class="${families[g].color}" aria-pressed="${g===f}">${art(families[g].color)}${gods[g]} · ${skills[g]}</button>`).join('')
  const row=(key,pair)=>`<div class="result">
    <div class="triple">${Array.from({length:3},()=>art(key)).join('')}</div>
    <span>${both?'消':pair?'改消':'再消'}三个${key}</span>
    <strong>${pair?'搭配 +'+pairBonus+' 分':'正常出招'}</strong></div>`
  const p=rank(s.levels[f])
  const tip=f==='水器'?`吸取最近的火种，保留携带它的器物。缺少火种时，每颗折 ${spareFirePoints} 分。`:
    f==='兵器'?'横扫落点所在的一行。靠近边缘时往内扫，重叠的格子只计一次。':
    '出招后再做高分交换。只有第一波消除享受加成，掉落连消照常计分。'
  return `<section class="example ${families[f].color}">
    <div class="examples">${tabs}</div>
    <h3 class="power">${families[f].name} · Lv.${p.level}<b>${ability(f,s.levels[f])}</b></h3>
    <p>${tip}</p>
    <h3><span class="eyes"></span>${opening}，点亮${gods[f]}左眼</h3>
    <h3><span class="eyes full"></span>下一手再消${shapes[f]}底板，双眼亮起出招</h3>
    ${row(first,!!both)}${row(other,true)}
    <p class="relation">${lesson}</p>
    <p>每手至少连起三个同名器物。出招后重新蓄力，换组会点亮另一只神兽。自动连消不算一手。</p>
    <div class="buttons"><button id="resume">回棋盘</button><button class="primary" data-find="${f}" ${target?`data-key="${target}"`:'disabled'}>${target?`看怎么消${target}`:'这组暂无三消'}</button></div>
  </section>`
}
