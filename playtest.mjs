import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { gods } from './guardians.js'
import { familyNames, hint, options, restore, validSave, chargeMax, bellHands, firstTarget } from './game.js'

const safari = process.argv.includes('--webkit')
const out = safari ? '.playtest/webkit' : '.playtest'
const server = await preview({preview:{host:'127.0.0.1',port:0,open:false}, logLevel:'error'})
let browser
try {
  await mkdir(out,{recursive:true})
  const url = server.resolvedUrls.local[0].replace(/\/$/,'')
  browser = await (safari ? webkit : chromium).launch(safari || process.argv.includes('--chromium') ? {} : {channel:'chrome'})
  for (const [width,height] of [[1366,768],[390,844]]) {
    const touch = width < 500
    const page = await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
      reducedMotion:touch?'reduce':'no-preference'})
    page.setDefaultTimeout(3700)
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400) errors.push(r.url()+' '+r.status())})
    await page.addInitScript(()=>{
      let seed=8
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    })
    await page.route('https://cloud.umami.is/**',r=>r.fulfill({contentType:'text/javascript',body:''}))
    await page.goto(url)
    const press = s => touch ? page.tap(s) : page.click(s)
    const cell = i => '[data-cell="'+i+'"]'
    const wait = () => page.waitForSelector('#grid[aria-busy="false"]')
    const picture = async label => {
      await page.evaluate(()=>Promise.all([...document.querySelectorAll('dialog[open] img')].map(img=>{
        img.loading='eager'
        return img.decode()
      })))
      await page.waitForFunction(()=>[...document.images].every(img=>
        img.loading==='lazy' || !img.getClientRects().length || (img.complete && img.naturalWidth>0)))
      await page.screenshot({path:out+'/'+width+'-'+label+'.png',fullPage:true})
    }
    const read = sel => page.locator(sel).innerText()
    const saved = () => page.evaluate(()=>JSON.parse(localStorage.getItem('bronze.bonds.v1')).game)
    const verify = async () => {
      await wait()
      const s = await saved()
      assert(validSave(s))
      assert.equal(s.score,Number((await read('#score')).replaceAll(',','')))
      assert.deepEqual(await page.locator('.tile').evaluateAll(els=>els.map(e=>e.dataset.type)),s.board)
      assert(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight && document.documentElement.scrollWidth<=innerWidth))
      return s
    }
    const checkBronze = async labels=>{
      await page.waitForFunction(()=>{
        const images=document.querySelectorAll('.piece img,#bell img')
        return images.length===50 && [...images].every(img=>img.complete && img.naturalWidth &&
          !img.currentSrc.includes('/gold/') && !/hue-rotate|sepia|grayscale/.test(getComputedStyle(img).filter))
      })
      assert.equal(await page.locator('.piece span:visible').count(),labels?49:0)
      assert.equal(await page.getAttribute('#labels','aria-pressed'),String(labels))
    }
    const toggleLabels = async enabled=>{
      await press('#preferences')
      await press('#labels')
      await press('#close')
      await checkBronze(enabled)
    }
    const swap = async(src,dst,drag=false)=>{
      if(drag && !touch) {
        const from=await page.locator(cell(src)).boundingBox()
        const to=await page.locator(cell(dst)).boundingBox()
        await page.mouse.move(from.x+from.width/2,from.y+from.height/2)
        await page.mouse.down()
        await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:3})
        await page.mouse.up()
      } else {
        await press(cell(src))
        await press(cell(dst))
      }
      return verify()
    }
    const suggested = async(selector='#hint')=>{
      await press(selector)
      if (!await page.locator('.hinted').count()) {
        await press('#shuffle')
        await press(selector)
      }
      const pair=await page.locator('.hinted').evaluateAll(list=>list.map(e=>+e.dataset.cell))
      assert.equal(pair.length,2)
      assert.equal(await page.locator('.swap-arrow').count(),1)
      return swap(...pair,true)
    }
    let s=await verify()
    assert.equal(s.target,firstTarget)
    assert.equal(await page.locator('#charge i').count(),chargeMax)
    await checkBronze(false)
    assert.equal(await page.title(),'青铜三消')
    assert.equal(await page.locator('h1 img').getAttribute('alt'),'青铜三消')
    assert.equal(await page.getAttribute('#voice','aria-pressed'),'true')
    await picture('game')
    const arrows=()=>page.locator('.hinted').evaluateAll(list=>list.map(e=>+e.dataset.cell))
    await press('#message [data-guide]')
    assert.match(await read('.example'),/消三个盘，点亮青龙/)
    await picture('guardian')
    await press('[data-example=食器]')
    assert.match(await page.textContent('.power'),/焚天.*下一手首消×1.5/)
    assert.equal(await page.locator('.eyes').count(),2)
    assert.equal(await page.locator('.eyes.full').count(),1)
    assert(await read('.relation'))
    await press('[data-example=兵器]')
    assert.match(await read('.example'),/改消三个剑/)
    assert.match(await read('.example'),/横扫5格/)
    await press('[data-find=兵器]')
    const opening=hint(s,'兵器',false,'戈')
    assert.deepEqual(await arrows(),[opening.a,opening.b])
    assert.match(await read('#message'),/点亮白虎/)
    assert.deepEqual(await verify(),s)
    await press(cell(0))
    await toggleLabels(true)
    assert.equal(await page.locator('.tile.selected').getAttribute('data-cell'),'0')
    assert.deepEqual(await verify(),s)
    await press(cell(0))
    await picture('labels')
    await press('#preferences')
    await press('#audio')
    await press('#help')
    await press('#resume')
    await press('#atlas')
    assert.equal(await page.locator('.atlas img[src^="/relic/"]:not([src*="/gold/"])').count(),6)
    await picture('atlas-v2')
    await press('[data-category="乐器"]')
    await press('[data-object="铜鼓"]')
    await page.waitForSelector('.turn canvas:not([hidden])')
    await press('.locations [data-exhibit="1"]')
    assert.equal(await read('#tour'),'钟鼓齐鸣')
    assert.equal(await page.textContent('.blade .plate .kind'),'乐器')
    assert.deepEqual(await page.locator('.blade .object').allTextContents(),['钟','铜鼓'])
    await press('#stage')
    await picture('themes')
    await press('.shows [data-exhibit="0"]')
    assert.deepEqual(await verify(),s)
    await press('#atlas')
    await press('#close')
    await press('#bell')
    assert.match(await read('#message'),/蓄一格/)
    const moves=options(s.board)
    const bad=s.board.findIndex((_,a)=>a%7!==6 && !moves.some(m=>m.a===a && m.b===a+1))
    // A rejected pair must not animate either piece into its neighbor's cell.
    await page.evaluate(()=>{
      window.badMotions=[]
      const animate=Element.prototype.animate
      Element.prototype.animate=function(frames,options){
        if(this.matches('.piece') && frames.some(f=>f.transform))badMotions.push(frames)
        return animate.call(this,frames,options)
      }
    })
    assert.deepEqual(await swap(bad,bad+1),s)
    if(!touch)assert.deepEqual(await swap(bad,bad+1,true),s)
    assert.deepEqual(await page.evaluate(()=>badMotions),[])
    s=await suggested('[data-group="水器"]')
    assert(s.last.水器 && !s.charge)
    await toggleLabels(false)
    assert.deepEqual(await verify(),s)
    assert.equal(await read('.water .signal'),'1/2')
    const eyes=()=>page.locator('.water .idol i').evaluateAll(nodes=>nodes.map(n=>Number(getComputedStyle(n).opacity)))
    assert.deepEqual(await eyes(),[1,0])
    assert.equal(await page.locator('#message [data-next]').count(),2)
    await picture('next')
    const key= s.last.水器[0]==='盘'?'匜':'盘'
    const suggestedPair=hint(s,'水器',false,key)
    assert(suggestedPair)
    assert.match(await page.textContent('[data-next="'+key+'"]'),/收1火\+40/)
    await press('[data-next="'+key+'"]')
    assert.deepEqual(await arrows(),[suggestedPair.a,suggestedPair.b])
    assert.equal(await page.locator('.preview').count(),suggestedPair.cleared.size)
    assert.equal(await page.locator('.pull').count(),suggestedPair.bonds.find(b=>b.group==='水器').lifted.length)
    await picture('water')
    await press('[data-cancel-hint]')
    assert.equal(await page.locator('.preview,.hinted,.swap-arrow,.pull').count(),0)
    assert.equal(await page.locator('#message [data-next]').count(),2)
    assert.deepEqual(await verify(),s)
    s=await suggested('[data-group="水器"]')
    assert(s.charge>0 && !s.last.水器)
    assert.deepEqual(await eyes(),[0,0])
    await toggleLabels(true)
    assert.deepEqual(await verify(),s)
    const points = [s.score]
    let upgraded=false, rang=false, exhausted=false
    for(let i=0;i<65;i++){
      if (await page.locator('dialog').isVisible()){
        assert(!upgraded && s.stars>=1)
        assert.equal(s.exhibit,1)
        assert.equal(await read('#tour'),'钟鼓齐鸣')
        assert.match(await read('[data-up="水器"] strong'),/青龙 · 聚灵/)
        assert.match(await read('[data-up="水器"] small'),/收1颗火种 → 收1颗火种 \+20分/)
        assert.equal(await page.locator('.avatar img').count(),3)
        await picture('reward')
        await press('[data-up="水器"]')
        s=await verify()
        assert.equal(s.levels.水器,1)
        upgraded=true
      }
      if (i===6 && !touch) await page.emulateMedia({reducedMotion:'reduce'})
      if (s.charge===chargeMax && !rang) {
        await picture('ready')
        await press('#bell')
        s=await verify()
        assert.equal(s.fever,bellHands)
        rang=true
        await picture('fever')
      }
      if (s.stage>=3 && upgraded && exhausted) break
      if (s.charge===chargeMax && exhausted) {
        await press('#bell')
        s=await verify()
      }
      const before=s
      if (s.fever===bellHands && !exhausted) {
        assert(familyNames.includes(s.echo))
        const group=familyNames.find(f=>f!==s.echo && hint(s,f))??s.echo
        const attack='[data-group="'+group+'"]'
        const expected=hint(s,group)
        await press(attack)
        await picture('cross')
        assert.equal(await page.locator('.preview').count(),expected.cleared.size)
        for(const bond of expected.bonds)assert((await read('#message')).includes(gods[bond.group]))
        s=await suggested(attack)
      } else s=await suggested(!rang && hint(s,'水器')?'[data-group="水器"]':'#hint')
      points.push(s.score)
      assert(s.score>before.score)
      if (before.fever) {
        assert.equal(s.fever,before.fever-1)
        assert(s.score-before.score>=100)
        if (s.fever===0) exhausted=true
      }
    }
    assert(upgraded && rang && exhausted && s.stars>=1)
    await page.reload()
    await checkBronze(true)
    assert.deepEqual(await verify(),s)
    await press('#shuffle')
    const newBoard=await verify()
    assert.notDeepEqual(s.board,newBoard.board)
    assert.deepEqual({...s,board:newBoard.board,embers:newBoard.embers,last:{},charge:0,fever:0,echo:null,blaze:[]},newBoard)
    assert.equal(await page.locator('.lit,.echo,#charge .on,#hearth.pursuit').count(),0)
    await press('#preferences')
    await press('#help')
    await press('#newGame')
    await press('#confirmNew')
    const fresh=await verify()
    assert.equal(fresh.score,0)
    assert.deepEqual(fresh.inscribed,s.inscribed)
    assert.equal(fresh.best,s.best)
    assert.deepEqual(fresh.levels,s.levels)
    assert.equal(fresh.stars,s.stars)
    await press('#forge')
    assert(await page.locator('[data-up="水器"]').isDisabled())
    assert.equal(await read('[data-up="水器"] b'),'3')
    await picture('cost')
    await press('[data-up="兵器"]')
    assert.equal((await verify()).levels.兵器,1)
    // Load a pre-balance save. Keep earned ranks and the current board.
    const legacy={...fresh,score:1200,target:1500,levels:{水器:9,兵器:0,食器:0},stars:8}
    for(const field of ['exhibit','heat','embers','molten','inscribed','blaze'])delete legacy[field]
    await page.evaluate(game=>localStorage.setItem('bronze.bonds.v1',JSON.stringify({game,finish:'gold'})),legacy)
    await page.reload()
    await checkBronze(false)
    assert.deepEqual(await verify(),restore({...legacy,target:firstTarget}))
    await press('#forge')
    assert(await page.locator('[data-up="水器"]').isDisabled())
    assert.match(await read('[data-up="水器"] small'),/收2颗火种/)
    assert.deepEqual(errors,[])
    console.log(safari?'WebKit':'Chrome',width,'score',points.join(' → '),'stages',s.stage,'upgrades, shuffle, bell, persistence OK')
    await page.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
