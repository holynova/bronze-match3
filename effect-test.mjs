import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import cues from './name-cues.json' with {type:'json'}
import { categories,exhibits,enamelOf } from './collection.js'
import { start, play, ring, chargeMax, familyNames, options, vessels, switchExhibit } from './game.js'

const safari=process.argv.includes('--webkit')
const out=safari ? '.playtest/webkit':'.playtest'
const saveKey='bronze.bonds.v1'
const server=await preview({preview:{host:'127.0.0.1',port:0,open:false},logLevel:'error'})
let browser
try {
  await mkdir(out,{recursive:true})
  browser=await (safari?webkit:chromium).launch(safari || process.argv.includes('--chromium') ? {} : {channel:'chrome'})
  const page=await browser.newPage({viewport:{width:539,height:963},hasTouch:true,isMobile:true,reducedMotion:'no-preference'})
  // Local rendering tests should not depend on the analytics CDN on reload.
  const offlineAnalytics=page=>page.route('https://cloud.umami.is/**',route=>
    route.fulfill({contentType:'text/javascript',body:''}))
  await offlineAnalytics(page)
  page.setDefaultTimeout(4200)
  const errors=[], loaded=new Set()
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{
    loaded.add(new URL(r.url()).pathname)
    if (r.status()>=400) errors.push(r.url())
  })
  const url=server.resolvedUrls.local[0].replace(/\/$/,'')
  // Observe the real Web Audio nodes without replacing playback or decoding.
  await page.addInitScript(()=>{
    if(HTMLCanvasElement.prototype.transferControlToOffscreen){
      const transfer=HTMLCanvasElement.prototype.transferControlToOffscreen
      HTMLCanvasElement.prototype.transferControlToOffscreen=function(...args){
        const canvas=transfer.apply(this,args)
        if(this.id==='sparks')window.fxTransferred=true
        return canvas
      }
    }
    window.samples=[]
    window.names=[]
    window.decoded=0
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args) {
      if(this.buffer.duration>30)names.push(args.slice(1).map(t=>Math.round(t*1000)))
      samples.push({seconds:this.buffer.duration,state:this.context.state})
      return start.apply(this,args)
    }
    const decode=AudioContext.prototype.decodeAudioData
    AudioContext.prototype.decodeAudioData=async function(...args) {
      const buffer=await decode.apply(this,args)
      window.decoded++
      return buffer
    }
    let seed=8
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  })
  const photo=name=>page.screenshot({path:out+'/fx-'+name+'.png'})
  await page.goto(url)
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey)
  const tap=i=>page.tap('[data-cell="'+i+'"]')
  const ready=()=>page.waitForSelector('#grid[aria-busy=false]')
  const settled=async()=>{
    await ready()
    await page.locator('#sparks').waitFor({state:'hidden'})
    assert.deepEqual(errors,[])
  }
  const setup=async game=>{
    await page.evaluate(([key,game])=>localStorage.setItem(key,JSON.stringify({game})),[saveKey,game])
    await page.reload()
    await ready()
  }
  const capture=async(name,durations)=>{
    await page.waitForSelector('#sparks:not([hidden])')
    await page.waitForFunction(()=>{
      const c=document.getElementById('sparks')
      // Transferred canvases cannot be bound to a second rendering context.
      const sample=document.createElement('canvas')
      sample.width=sample.height=120
      const ctx=sample.getContext('2d')
      ctx.drawImage(c,0,0,120,120)
      const pixels=ctx.getImageData(0,0,120,120).data
      for(let j=3;j<pixels.length;j+=64) if(pixels[j]>50) return true
      return false
    })
    await page.waitForTimeout(62)
    await photo(name)
    const actual=await page.evaluate(()=>samples.filter(s=>s.state==='running').map(s=>s.seconds))
    for (const seconds of durations) assert(actual.some(t=>Math.abs(t-seconds)<.042),name+' '+seconds+' missing from '+actual)
    await settled()
    console.log(name,'decoded samples played',actual.map(s=>s.toFixed(2)).join(', '))
  }
  const base=(await read()).game
  const roll=()=>{let seed=8;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
  roll()
  assert.deepEqual(start(),base)
  assert.equal(await page.locator('.idol img').count(),3)
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('/spin/'))),false)
  await page.waitForFunction(()=>{
    const c=document.querySelector('#wind canvas')
    if(!c.width||!c.height)return false
    const rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    for(let j=3;j<rgba.length;j+=112) if(rgba[j]>100)return true
    return false
  })
  if(!safari)await page.waitForFunction(()=>window.fxTransferred)
  await photo('portrait')
  for(const [name,a,b,last,samples] of [
    ['jade',24,25,{},[.32]],
    ['water',25,26,{水器:['匜']},[.32,.76,1.01]],
    ['blade',31,32,{兵器:['戈']},[.32,.52,1.01]],
    ['fire',24,25,{食器:['豆']},[.32,.38,1.01]]
  ]) {
    const game={...base,last}
    await setup(game)
    roll()
    const expectedPlay=play(game,a,b)
    assert.deepEqual(await page.locator('.bond.lit').evaluateAll(els=>els.map(el=>el.dataset.group)),Object.keys(last))
    if(name!=='jade')await page.evaluate(()=>{
      window.sawCast=false
      const eyes=new MutationObserver(()=>{
        const chip=document.querySelector('.bond.casting')
        if(chip && chip.querySelector('.signal').textContent==='2/2' &&
          [...chip.querySelectorAll('.idol i')].every(i=>getComputedStyle(i).opacity==='1')){
          window.sawCast=true
          eyes.disconnect()
        }
      })
      eyes.observe(document.getElementById('families'),{subtree:true,attributes:true,attributeFilter:['class']})
    })
    await tap(a)
    await page.waitForFunction(()=>decoded===7)
    await tap(b)
    if(name==='fire'){
      await page.waitForSelector('#sparks:not([hidden])')
      const settledSave=await read()
      assert.equal(settledSave.game.score,expectedPlay.state.score)
      assert.equal(await page.locator('.piece img[src*="/gold/"]').count(),0)
    }
    await capture(name,samples)
    if(name!=='jade')assert.equal(await page.evaluate(()=>window.sawCast),true)
    if(name==='fire'){
      assert.equal(await page.innerText('.feast.boosted .skill'),'×1.5')
      assert.equal(await page.innerText('.feast.boosted .signal'),'余1手')
    }
    const spoken=await page.evaluate(()=>names)
    assert.deepEqual(spoken,[cues[expectedPlay.frames[0].trigger]])
    assert.deepEqual((await read()).game,expectedPlay.state)
  }
  // Both directions match 盘 and 戈, then drop 剑 and 鼎. Inspect actual
  // Web Audio starts, including any names waiting behind the first clip.
  for(const [a,b,name] of [[22,21,'戈'],[21,22,'盘']]){
    await setup(base)
    await tap(a)
    await page.waitForFunction(()=>decoded===7)
    await tap(b)
    await settled()
    assert.deepEqual(await page.evaluate(()=>names),[cues[name]])
  }
  console.log('Double matches and cascades announce only the selected bronze in either direction')
  // Reading the guide pauses the wick. Missing the bonus cannot spend heat.
  await setup(base)
  await page.tap('#hearth')
  for(const i of await page.locator('.hinted').evaluateAll(els=>els.map(el=>+el.dataset.cell)))await tap(i)
  await page.locator('#hearth.pursuit').waitFor()
  const waiting=await read()
  await page.tap('#atlas')
  await page.waitForTimeout(4140)
  assert(await page.locator('#hearth.pursuit').count())
  await page.tap('#close')
  await page.waitForSelector('#hearth:not(.pursuit)',{timeout:5300})
  assert.deepEqual(await read(),waiting)
  // Three deliberate matches exercise gravity, chain pickup and the phase change.
  await setup(base)
  let expected=base
  roll()
  for(let turn=0;turn<3;turn++){
    await page.tap('#hearth')
    const [a,b]=await page.locator('.hinted').evaluateAll(nodes=>nodes.map(n=>+n.dataset.cell))
    expected=play(expected,a,b,turn>0).state
    await tap(a);await tap(b)
    await ready()
    const actual=(await read()).game
    assert.deepEqual(actual,expected)
    assert.equal(await page.locator('.kindled').count(),actual.embers.length)
    if(!turn){
      await page.locator('#hearth.pursuit').waitFor()
      await page.tap('#atlas')
      assert.equal(await page.locator('.impression.stamped').count(),actual.inscribed.length)
      await page.evaluate(()=>Promise.all([...document.querySelectorAll('.atlas img')].map(img=>img.decode())))
      await photo('inscribed')
      await page.tap('#close')
    }
  }
  assert.equal(expected.molten,3)
  assert.equal(await page.innerText('#hearth strong'),'熔金')
  await page.waitForTimeout(170)
  await photo('molten')
  await settled()
  await page.reload()
  await ready()
  assert.deepEqual((await read()).game,expected)
  assert.equal(await page.locator('.sockets i.on').count(),3)
  console.log('Pursuit, inscriptions, ignition and saved molten moves OK')
  const banquet=switchExhibit(base,1)
  for(const [name,a,b,durations] of [['wine',4,11,[.32,.76]],['chime',21,22,[.32,.76,2.69]],['drum',31,32,[.32]]]){
    await setup(banquet)
    await tap(a)
    await page.waitForFunction(()=>decoded===7)
    await tap(b)
    await capture(name,durations)
    roll()
    assert.deepEqual((await read()).game,play(banquet,a,b).state)
  }
  const full={...base,last:{水器:['盘']},charge:chargeMax}
  await setup(full)
  await tap(2)
  await page.waitForFunction(()=>decoded===7)
  await page.tap('#bell')
  await capture('bell',[2.69,1.01])
  assert.deepEqual((await read()).game,ring(full))
  await tap(31);await tap(32)
  await capture('cross',[.76,.52])
  // Redeal in the middle of a real echo. Check the visible HUD and the save.
  const active=(await read()).game
  assert.equal(active.fever,1)
  assert.equal(await page.locator('.bond.lit').count(),3)
  await page.tap('#shuffle')
  const reset=(await read()).game
  assert.deepEqual(reset,{...active,board:reset.board,embers:reset.embers,last:{},charge:0,fever:0,echo:null})
  assert.notDeepEqual(active.board,reset.board)
  assert.equal(await page.locator('.bond.lit,.bond.echo,#charge .on,.fever,#hearth.pursuit').count(),0)
  await page.tap('.water.bond')
  for(const i of await page.locator('.hinted').evaluateAll(nodes=>nodes.map(n=>+n.dataset.cell)))await tap(i)
  await settled()
  assert.equal((await read()).game.charge,0)
  console.log('Manual redeal resets active bell, HUD, and next-match credit')
  await setup(base)
  await page.tap('#preferences')
  await page.tap('#voice')
  await page.tap('#effects');await page.tap('#audio')
  await page.reload()
  await ready()
  for (const id of ['#effects','#audio','#voice']) assert.equal(await page.getAttribute(id,'aria-pressed'),'false')
  await page.evaluate(()=>{
    window.canvasShown=false
    new MutationObserver(()=>window.canvasShown=true).observe(document.getElementById('sparks'),{attributeFilter:['hidden']})
  })
  assert(await page.locator('#wind').isHidden())
  await page.tap('#hint')
  const pair=await page.locator('.hinted').evaluateAll(nodes=>nodes.map(n=>+n.dataset.cell))
  assert.equal(pair.length,2)
  for (const i of pair) await tap(i)
  await settled()
  assert.deepEqual(await page.evaluate(()=>[samples.length,canvasShown]),[0,false])
  await page.tap('#preferences')
  await page.tap('#voice')
  await page.tap('#close')
  await page.tap('#hint')
  for(const i of await page.locator('.hinted').evaluateAll(nodes=>nodes.map(n=>+n.dataset.cell)))await tap(i)
  await settled()
  await page.waitForFunction(()=>names.length>0)
  assert(await page.evaluate(()=>samples.every(s=>s.seconds>30)))
  await page.tap('#preferences')
  await page.tap('#audio');await page.tap('#effects')
  await page.tap('#close')
  assert(await page.locator('#wind').isVisible())
  await page.emulateMedia({reducedMotion:'reduce'})
  await settled()
  await page.waitForSelector('#effects:disabled',{state:'attached'})
  assert(await page.locator('#wind').isHidden())
  const beforeStyle=await read()
  {
    assert.equal(await page.locator('.tile img[src*="/gold/"]').count(),0)
    await page.tap('#atlas')
    const visited=new Set()
    const slider=page.locator('.turn canvas')
    for (const category of categories){
      await page.tap('[data-category="'+category+'"]')
      const objects=await page.locator('.atlas [data-object]').evaluateAll(els=>els.map(e=>e.dataset.object))
      assert.deepEqual(objects,Object.keys(vessels).filter(name=>vessels[name][4]===category))
      await page.evaluate(()=>Promise.all([...document.querySelectorAll('.atlas img')].map(img=>{
        img.loading='eager'
        return img.decode()
      })))
      if(category==='酒器')await photo('collection-bronze')
      for(const key of objects){
        visited.add(key)
        const row=page.locator('[data-object="'+key+'"]')
        await row.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
        await row.tap()
        await slider.waitFor({state:'visible'})
        const file=vessels[key][3]
        assert.equal(await page.getAttribute('.turn img','src'),'/relic/'+file)
        assert(loaded.has('/spin/'+file),file+' turntable not requested')
        const front=await slider.evaluate(c=>c.toDataURL())
        await page.locator('.rotate button').last().tap()
        assert.equal(await slider.getAttribute('aria-valuenow'),'18')
        assert(front!==await slider.evaluate(c=>c.toDataURL()),key+' did not rotate')
        await slider.press('Home')
        await slider.press('ArrowLeft')
        assert.equal(await slider.getAttribute('aria-valuenow'),'342')
        if(key==='敦'){
          await page.evaluate(()=>names.length=0)
          assert(await page.locator('.hear svg use').evaluate(el=>el.getBBox().width>0))
          await page.tap('.hear')
          await page.waitForFunction(()=>names.length>0)
          assert.deepEqual(await page.evaluate(()=>names[0]),cues[key])
        }
        if(key==='鼎'){
          const {x,y,width}=await slider.boundingBox()
          await page.mouse.move(x+width/4,y+width/2)
          await page.mouse.down()
          await page.mouse.move(x+width*.75,y+width/2,{steps:6})
          await page.mouse.up()
          assert.equal(await slider.getAttribute('aria-valuenow'),'162')
          await photo('turn-bronze')
        }
        await page.locator('.specimen .buttons button').tap()
        assert(await page.locator('.atlas').isVisible())
      }
    }
    assert.equal(visited.size,60)
    console.log('Bronze turntables',visited.size)
    await page.tap('#close')
  }
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.waitForSelector('#effects:enabled',{state:'attached'})
  for(const [index, exhibit] of exhibits.entries()){
    await page.tap('#tour')
    await page.tap('.shows [data-exhibit="'+index+'"]')
    const saved=await read()
    assert.deepEqual(saved.game,switchExhibit(beforeStyle.game,index))
    assert.equal(await page.innerText('#tour'),exhibit.title)
    assert.deepEqual(await page.locator('.plate .kind').allTextContents(),exhibit.groups.map(g=>g.label))
    assert.deepEqual(await page.locator('.plate .object').allTextContents(),exhibit.keys)
    assert.deepEqual(await page.locator('.plate .token').evaluateAll(nodes=>nodes.map(el=>el.dataset.enamel)),
      exhibit.keys.map(key=>enamelOf[key]))
    await page.waitForFunction(()=>[...document.querySelectorAll('.tile img')].every(img=>img.complete && img.naturalWidth>0))
    assert.deepEqual(await page.locator('.tile').evaluateAll(nodes=>nodes.map(n=>n.dataset.type)),saved.game.board)
    await page.evaluate(()=>Promise.all(document.getElementById('grid').getAnimations().map(anim=>anim.finished)))
    const colors=await page.locator('.piece').evaluateAll(p=>new Set(p.map(t=>getComputedStyle(t,'::before').backgroundImage)).size)
    assert.equal(colors,6)
    const inlays=await page.locator('.piece').evaluateAll(nodes=>nodes.map(el=>({
      enamel:el.dataset.enamel,
      shape:getComputedStyle(el,'::before').borderRadius,
      finish:getComputedStyle(el.querySelector('img')).filter,src:el.querySelector('img').getAttribute('src')
    })))
    const outlines=exhibit.groups.map(({keys})=>new Set(
      inlays.filter((_,i)=>keys.includes(saved.game.board[i])).map(item=>item.shape)))
    assert(outlines.every(shapes=>shapes.size===1))
    assert.equal(new Set(outlines.map(shapes=>[...shapes][0])).size,3)
    for(const [i,item] of inlays.entries()){
      assert.equal(item.enamel,enamelOf[saved.game.board[i]])
      assert.equal(item.src,'/relic/'+vessels[saved.game.board[i]][3])
      assert.doesNotMatch(item.finish,/hue-rotate|sepia|grayscale/)
    }
    await photo('show-'+(index+1))
    await page.tap('#message [data-guide]')
    const playable=new Set(options(saved.game.board).flatMap(m=>m.runs.map(r=>r.type)))
    for(const [i,{keys}] of exhibit.groups.entries()){
      await page.locator('[data-example]').nth(i).tap()
      const triples=await page.locator('.triple').evaluateAll(els=>
        els.map(row=>[...row.querySelectorAll('img')].map(img=>img.dataset.v)))
      const last=saved.game.last[familyNames[i]]?.[0]
      const first=last??keys.find(k=>playable.has(k))??keys[0]
      const other=keys.find(k=>k!==first)
      assert.deepEqual(triples,[[first,first,first],[other,other,other]])
      const target=last&&playable.has(other)?other:first
      assert.equal(await page.getAttribute('[data-find]','data-key'),playable.has(target)?target:null)
    }
    await page.tap('#resume')
    assert.deepEqual(await read(),saved)
  }
  const beforeDemo=await read()
  await page.goto(url+'/?guardian=1')
  await page.waitForSelector('dialog[open] .example')
  await page.tap('#resume')
  assert.deepEqual(await read(),beforeDemo)
  console.log('All 12 exhibitions, 36 guardian examples, and local tutorial link OK')
  await page.goto(url+'/?demo=fx')
  await photo('demo')
  await page.tap('#showDemo')
  for(const scene of ['消盘','再消匜','消戈，点亮','再消剑','消豆','再消鼎','鸣钟']) {
    await page.locator('#scene').filter({hasText:scene}).waitFor()
    if(scene==='再消匜')assert.equal(await page.innerText('.water .signal'),'1/2')
    if(scene==='再消剑')assert.equal(await page.innerText('.blade .signal'),'1/2')
    if(scene==='再消鼎')assert.equal(await page.innerText('.feast .signal'),'1/2')
    await page.waitForSelector('#sparks:not([hidden])')
    assert.deepEqual(await read(),beforeDemo)
  }
  // The last scene includes a separate bell animation, a swap and a two-idol cast.
  await page.locator('#scene').waitFor({state:'detached',timeout:7800})
  await settled()
  assert.deepEqual(await read(),beforeDemo)
  assert.deepEqual(await page.locator('.tile').evaluateAll(nodes=>nodes.map(n=>n.dataset.type)),beforeDemo.game.board)
  await page.tap('#preferences')
  await page.tap('#help')
  await page.tap('#showDemo')
  await page.waitForSelector('#sparks:not([hidden])')
  await page.tap('#skip')
  await settled()
  assert.deepEqual(await read(),beforeDemo)
  assert.equal(await page.locator('.hinted').count(),0)
  await page.waitForFunction(()=>[...document.querySelectorAll('.piece img')].every(img=>
    img.complete && img.naturalWidth && img.dataset.v===img.closest('.tile').dataset.type))
  console.log('Demonstration complete, skip and saved game OK')
  await page.goto(url)
  await setup({...beforeDemo.game,stage:76,score:1900000,floor:1890000,target:1976000})
  for (const [width,height] of [[320,568],[375,667],[480,320],[568,320],[390,844],[412,915],[768,1024],[844,390],[667,375],[1024,768],[1000,800],[1280,800],[1366,768],[1536,960]]) {
    await page.setViewportSize({width,height})
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    const issues=await page.evaluate(()=>{
      const rect=s=>document.querySelector(s).getBoundingClientRect()
      const problems=[]
      if(document.documentElement.scrollHeight>innerHeight||document.documentElement.scrollWidth>innerWidth) problems.push('overflow')
      const overlap=(a,b)=>Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1 &&
        Math.min(a.right,b.right)>Math.max(a.left,b.left)+1
      for(const s of ['h1','#preferences','#theater','.ledger','.hud','#bell','.idol','.plate','#grid','#hearth','#message','footer']){
        const r=rect(s)
        if(r.width && (r.top< -1 || r.left< -1 || r.right>innerWidth+1 || r.bottom>innerHeight+1)) problems.push(s+' clipped')
      }
      for(const a of ['h1','#preferences','#theater']) for(const b of ['.ledger','#bell','.hud','.idol']){
        if(overlap(rect(a),rect(b))) problems.push(a+' overlaps '+b)
      }
      for(const [a,b] of [['#hearth','#grid'],['#hearth','#message'],['#hearth','footer'],['#tour','.stats span'],['.stats span','#bell'],['#score','#bell'],['#tour','#bell'],['.plate','#grid'],['#preferences','h1'],['#theater','h1'],['#preferences','#theater']]){
        if(overlap(rect(a),rect(b))) problems.push(a+' overlaps '+b)
      }
      for (const selector of ['#theater','#preferences','#tour','#bell','#atlas','#hearth','.tile','.bond']) {
        const el=document.querySelector(selector)
        const {x,y,width,height}=rect(selector)
        if(!el.contains(document.elementFromPoint(x+width/2,y+height/2)))problems.push(selector+' unreachable')
      }
      return problems
    })
    console.log(width,height,issues)
    await photo(width)
    assert.deepEqual(issues,[])
  }
  assert.deepEqual(errors,[])
  console.log('Audio, canvas, toggles, motion preferences, collection and responsive layout OK')
  await page.close()

  // A device without transferable canvas support should still draw the effects
  // and be able to cancel them without affecting the saved board.
  const fallback=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  await offlineAnalytics(fallback)
  fallback.setDefaultTimeout(4600)
  fallback.on('pageerror',e=>errors.push(e.message))
  await fallback.addInitScript(()=>{
    HTMLCanvasElement.prototype.transferControlToOffscreen=undefined
    window.OffscreenCanvas=undefined
  })
  await fallback.goto(url)
  const progress=()=>fallback.evaluate(key=>JSON.parse(localStorage.getItem(key)).game,saveKey)
  const original=await progress()
  await fallback.tap('#theater')
  await fallback.waitForSelector('#sparks:not([hidden])')
  await fallback.waitForFunction(()=>{
    const c=document.querySelector('#sparks')
    const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    for(let j=3;j<pixels.length;j+=128)if(pixels[j]>50)return true
    return false
  })
  await fallback.tap('#skip')
  await fallback.waitForSelector('#grid[aria-busy=false]')
  assert.deepEqual(await progress(),original)
  await fallback.tap('#preferences')
  await fallback.tap('#effects')
  await fallback.waitForSelector('#sparks[hidden]',{state:'attached'})
  assert.deepEqual(errors,[])
  console.log('Local renderer and demo cancellation OK')
} finally {
  await browser?.close()
  await server.close()
}
