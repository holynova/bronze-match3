// Bake the Audio-CMN (Chen Wang, CC BY-SA 4.0) syllables into one speech sprite.
// Run from the project root with the path to the extracted 64k/syllabs directory.
import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {vessels} from '../collection.js'
const root=process.argv[2]
if(!root)throw Error('Expected path to Audio-CMN/64k/syllabs')
const hz=24000
const raw=['-f','s16le','-ar',String(hz),'-ac','1']
const ff=(args,input)=>execFileSync('ffmpeg',['-v','error','-nostdin',...args],{input,maxBuffer:5e6})
function record(pinyin,compound){
  const decomposed=pinyin.normalize('NFD')
  const tone=decomposed.match(/[\u0304\u0301\u030c\u0300]/)[0]
  const key=decomposed.replace(tone,'')+('\u0304\u0301\u030c\u0300'.indexOf(tone)+1)
  const file=join(root,'cmn-'+(key==='ju4'?'jv4':key)+'.mp3')
  const samples=ff(['-i',file,'-af','highpass=f=100,atempo='+(compound?'1.32':'1.16'),...raw,'-'])
  const pcm=new Int16Array(samples.buffer,samples.byteOffset,samples.length/2)
  // Measure 5 ms windows. Keep quiet initial consonants, skip isolated clicks.
  const energy=[]
  let peak=0
  for(let i=0;i+120<=pcm.length;i+=120){
    let sq=0
    for(const v of pcm.subarray(i,i+120)){
      sq+=v*v
      peak=Math.max(peak,Math.abs(v))
    }
    energy.push(Math.sqrt(sq/120))
  }
  const threshold=Math.max(...energy)*.043
  const on=(_,i)=>energy[i]>threshold && energy[i+1]>threshold && energy[i+2]>threshold
  const a=Math.max(0,energy.findIndex(on)-11)*120
  const b=Math.min(energy.length,energy.findLastIndex(on)+16)*120
  if(b-a<2400||peak<250)throw Error('Check '+key)
  const gain=Math.min(27300/peak,8900/Math.max(...energy))
  for(let i=a;i<b;i++)pcm[i]=Math.round(pcm[i]*gain*Math.min(1,(i-a)/120,(b-1-i)/360))
  return samples.subarray(a*2,b*2)
}
const parts=[],cues={}
const silence=ms=>Buffer.alloc(ms*hz/500)
let offset=0
for(const [key,[pinyin]] of Object.entries(vessels)){
  const syllables=pinyin.split(' ')
  const clip=Buffer.concat(syllables.map(s=>record(s,syllables.length>1)))
  const ms=clip.length*500/hz
  cues[key]=[offset,ms]
  console.log(key,pinyin,offset,ms)
  offset+=ms+140
  parts.push(clip,silence(140))
}
ff(['-y',...raw,'-i','-','-codec:a','libmp3lame','-b:a','80k','public/sound/names.mp3'],Buffer.concat(parts))
writeFileSync('name-cues.json',JSON.stringify(cues).replaceAll('],','],\n')+'\n')
