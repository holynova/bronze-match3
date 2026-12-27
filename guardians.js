import {N, familyNames, families, groupFor, guardianArea, isPair, hint, options, pairBonus} from './game.js'
import {enamelOf} from './collection.js'

export const gods={水器:'青龙',兵器:'白虎',食器:'朱雀'}
const skills={水器:'竖消',兵器:'横消',食器:'爆破'}
const shapes={水器:'圆形',兵器:'菱形',食器:'方形'}
const ranges={水器:['竖消5格','清整列'],兵器:['横消5格','清整行'],食器:['十字5格','炸开3×3']}
export const rangeFor=(group,pair)=>ranges[group][Number(pair)]
export const effect=(s,group,key)=>rangeFor(group,isPair(s,group,key))

// Use the enamel of this object and the outline of this exhibit's guardian.
function token(group,key,verb=''){
  return `<i class="token ${families[group].color}" data-enamel="${enamelOf[key]}" aria-hidden="true"></i>${verb}${key}`
}
function diagram(group,pair,mini=false){
  const size=mini?3:N
  const {lines,square}=guardianArea({group,at:Math.floor(N*N/2),pair})
  const hit=new Set(square||lines.flat())
  const offset=(N-size)/2
  let cells=''
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const lit=hit.has((y+offset)*N+x+offset)
    cells+=`<rect x="${x*5}" y="${y*5}" width="4" height="4" rx=".8" opacity="${lit?1:.19}"/>`
  }
  return `<svg class="pattern" aria-hidden="true" viewBox="0 0 ${size*5-1} ${size*5-1}">${cells}</svg>`
}
export function nameplate(group){
  return `<span class="plate"><strong>${gods[group]} ${diagram(group,false,true)}${skills[group]}</strong><small></small></span><span class="signal"></span>`
}
export function updateGuardian(s,chip,f){
  const {label,keys,lesson}=groupFor(s,f)
  const lit=!!(s.fever||s.last[f])
  const echo=!!s.fever && s.echo===f
  chip.classList.toggle('lit',lit)
  chip.classList.toggle('echo',echo)
  const signal=echo?'助攻':s.fever?'可出招':lit?'已点亮':''
  const flag=chip.querySelector('.signal')
  if(flag.textContent!==signal)flag.textContent=signal
  if(chip.dataset.exhibit!==String(s.exhibit)){
    chip.dataset.exhibit=s.exhibit
    chip.querySelector('small').innerHTML=`<span class="kind">${label}</span>`+keys.map(key=>`<span class="object">${token(f,key)}</span>`).join('')
  }
  const help=lit?keys.map(k=>'消'+k+'可'+effect(s,f,k)).join('，'):'消'+keys.join('或')+'点亮，下一手再消本组就出招'
  const title=`${gods[f]} · ${label} · ${skills[f]}${signal?'，'+signal:''}。${help}。${lesson}点此看走法`
  if(chip.title!==title){
    chip.title=title
    chip.setAttribute('aria-label',title)
  }
}

const explain='<button class="explain" data-guide aria-haspopup="dialog">看例子 ›</button>'
export function nextStep(s){
  const active=Object.keys(s.last)
  if(s.fever)return `<b>鸣钟还剩 ${s.fever} 手</b>每手都出招，消其他组有${gods[s.echo]}助攻`
  if(!active.length)return '三消点亮神兽，下一手消同组就出招'+explain
  if(active.length>1)return `<b>${active.map(f=>gods[f]).join('、')}已亮</b>下一手消任一亮起的组就出招`+explain
  const f=active[0], {keys}=groupFor(s,f)
  // A single swap can match both names. Show the stronger cast in that case,
  // just as it will happen when following the suggested arrow.
  const moves=keys.map(k=>hint(s,f,false,k))
  if(!moves.some(Boolean))return `<b>${gods[f]}这手消不了</b>点其他神兽看走法`+explain
  const choices=keys.map((k,i)=>{
    const enabled=!!moves[i]
    const move=enabled?rangeFor(f,moves[i].bonds.find(b=>b.group===f).pair):'暂无三消'
    return `<button data-next="${k}" aria-label="${enabled?'看消'+k+'的走法，'+gods[f]+move:k+'暂时无法三消'}" ${enabled?'':'disabled'}>${token(f,k,enabled?'消':'')}<em>${enabled?'→':'·'}</em>${move}</button>`
  }).join('')
  return `<div class="next-move"><button class="explain" data-guide aria-label="查看${gods[f]}出招示例" aria-haspopup="dialog">下一手 <i>?</i></button>${choices}</div>`
}

// Teach with the actual names in this exhibition. Start from the last bronze
// when possible, so opening the guide after a match explains that exact case.
export function example(s,f,art){
  const {keys}=groupFor(s,f)
  const possible=new Set(options(s.board).flatMap(m=>m.runs.map(r=>r.type)))
  const first=s.last[f]?.[0]??keys.find(k=>possible.has(k))??keys[0]
  const other=keys.find(k=>k!==first)
  const target=(s.last[f]?[other,first]:[first]).find(k=>possible.has(k))
  const both=s.last[f]?.length>1
  const opening=both?`同时消了${first}和${other}，点亮${gods[f]}`:`消三个${first}，点亮${gods[f]}`
  const tabs=familyNames.map(g=>`<button data-example="${g}" class="${families[g].color}" aria-pressed="${g===f}">${art(families[g].color)}${gods[g]} · ${skills[g]}</button>`).join('')
  const row=(key,pair)=>`<div class="result">${diagram(f,pair)}
    <div><div class="triple">${Array.from({length:3},()=>art(key)).join('')}</div>
    ${both?'消':pair?'改消':'再消'}三个${key}</div>
    <strong>${rangeFor(f,pair)}${pair?`<small>额外 +${pairBonus} 分</small>`:''}</strong></div>`
  return `<section class="example ${families[f].color}">
    <div class="examples">${tabs}</div>
    <p><b>${shapes[f]}底板</b>的${keys.join('和')}都归${gods[f]}。三消时要连起至少三个同名器物。</p>
    <h3>第一手　${opening}</h3>
    <h3>下一手　选一种消法，${gods[f]}自动出招</h3>
    ${row(first,!!both)}${row(other,true)}
    <p>继续消这组，每手都能出招。换组会点亮另一只神兽。自动连消和无效交换不算一手。</p>
    <div class="buttons"><button id="resume">回棋盘</button><button class="primary" data-find="${f}" ${target?`data-key="${target}"`:'disabled'}>${target?`看怎么消${target}`:'这组暂无三消'}</button></div>
  </section>`
}
