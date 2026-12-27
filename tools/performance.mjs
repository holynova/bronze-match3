// pnpm run build, then node tools/performance.mjs [dist] [iterations] [phone|desktop|both] [frames|processes]
// Compare production builds with identical inputs on the same computer, without parallel tests.
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const [, , outDir='dist', repeat='1', mode='both']=process.argv
assert(Number.isInteger(+repeat) && +repeat>0 && ['phone','desktop','both'].includes(mode))
assert(!process.argv[5] || ['processes','frames'].includes(process.argv[5]))
const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:0,open:false},logLevel:'error'})
let browser
try{
  browser=await chromium.launch()
  // Includes background work such as OffscreenCanvas and raster threads.
  // CPU time of the GPU process is separate from actual GPU execution time.
  const processSession=process.argv[5]==='processes'?await browser.newBrowserCDPSession():null
  async function processes(){
    if(!processSession)return null
    const {processInfo}=await processSession.send('SystemInfo.getProcessInfo')
    return processInfo
  }
  for(const [device,width,height,dpr] of [['phone',390,844,2],['desktop',1366,768,1]]){
    if(mode!=='both'&&device!==mode) continue
    for(let run=0;run<Number(repeat);run++){
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,isMobile:device==='phone',hasTouch:true})
      page.setDefaultTimeout(6000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.addInitScript(()=>{
        let seed=8
        Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
      })
      const cdp=await page.context().newCDPSession(page)
      await cdp.send('Performance.enable',{timeDomain:'threadTicks'})
      const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(({name,value})=>[name,value]))
      await page.goto(server.resolvedUrls.local[0])
      await page.waitForFunction(()=>[...document.images].every(img=>img.complete&&img.naturalWidth))
      const version=await page.locator('.release span').innerText()
      // Enable warm audio caches through a real gesture and restore the selection.
      await page.tap('[data-cell="1"]')
      await page.tap('[data-cell="1"]')
      await page.waitForTimeout(850)
      const measure=async(phase,action)=>{
        const processStart=await processes()
        const start=await metrics()
        const samples=await action()
        const end=await metrics()
        const ms=name=>+((end[name]-start[name])*1000).toFixed(2)
        const result={device,version,run,phase,ms:ms('Timestamp'),cpu:ms('TaskDuration'),script:ms('ScriptDuration'),
          style:ms('RecalcStyleDuration'),layout:ms('LayoutDuration')}
        if(processStart){
          const processEnd=await processes()
          const changes=processStart.map(p=>{
            const end=processEnd.find(e=>e.id===p.id)
            assert(end,'Process exited during CPU sampling')
            return {...p,delta:end.cpuTime-p.cpuTime}
          })
          assert.equal(processStart.length,processEnd.length,'Process started during CPU sampling')
          const cpuTime=list=>+(1000*list.reduce((sum,p)=>sum+p.delta,0)).toFixed(2)
          result.totalCpu=cpuTime(changes)
          result.rendererCpu=cpuTime(changes.filter(p=>p.type==='renderer'))
          result.gpuProcessCpu=cpuTime(changes.filter(p=>p.type==='GPU'))
        }
        if(samples){
          samples.sort((a,b)=>a-b)
          assert(samples.length)
          const q=v=>+samples[Math.floor(samples.length*v)].toFixed(2)
          Object.assign(result,{frames:samples.length,p50:q(.5),p95:q(.95),over50:samples.filter(x=>x>50).length})
        }
        console.log(JSON.stringify(result))
      }
      await measure('idle',()=>page.waitForTimeout(2500))
      for(const phase of ['match','demo']){
        await measure(phase,()=>page.evaluate(async ({phase,frames})=>{
          const button=q=>document.querySelector(q)
          const grid=button('#grid'), sparks=button('#sparks')
          if(phase==='match'){
            button('[data-cell="24"]').click()
            button('[data-cell="25"]').click()
          }else button('#theater').click()
          if(grid.getAttribute('aria-busy')!=='true')throw Error(phase+' did not start')
          // Timing every frame wakes the main thread even during compositor-only
          // animations. Measure frame pacing separately from CPU cost.
          if(!frames){
            await new Promise(resolve=>{
              const observer=new MutationObserver(()=>{
                if(grid.getAttribute('aria-busy')==='true'||!sparks.hidden)return
                observer.disconnect()
                resolve()
              })
              observer.observe(grid,{attributeFilter:['aria-busy']})
              observer.observe(sparks,{attributeFilter:['hidden']})
            })
            return
          }
          const intervals=[]
          let last
          while(grid.getAttribute('aria-busy')==='true'||!sparks.hidden){
            const now=await new Promise(requestAnimationFrame)
            if(last&&!sparks.hidden)intervals.push(now-last)
            last=now
          }
          return intervals
        }, {phase,frames:process.argv[5]==='frames'}))
      }
      assert.deepEqual(errors,[])
      await page.close()
    }
  }
}finally{
  await browser?.close()
  await server.close()
}
