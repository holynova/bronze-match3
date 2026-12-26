// Format and atlas packer for Cycles PNGs. No image library needed.
import {execFileSync} from 'node:child_process'
import {mkdirSync,readdirSync,existsSync} from 'node:fs'
const root=process.argv[2] || '../atelier/exhibition'
const art=process.argv[3] || '../atelier/sanctum/art'
const webp=(src,dest,...args)=>execFileSync('cwebp',
  ['-quiet','-q','92','-alpha_q','94',...args.map(String),src,'-o','public/'+dest+'.webp'])
const ff=(args)=>execFileSync('ffmpeg',['-v','error','-nostdin',...args],{maxBuffer:5e6})
function pack(finish){
  const base=root+'/'+finish
  const prefix=finish==='gold'?'gold/':''
  for(const folder of ['relic','spin']) mkdirSync('public/'+folder+'/'+prefix,{recursive:true})
  const names=readdirSync(base+'/render').filter(f=>f.endsWith('.png'))
  for(const name of names){
    const src=base+'/render/'+name, id=name.slice(0,-4)
    if(finish!=='props') for(let k=0;k<20;k++){
      const frame=`${base}/spin/${id}-${String(k).padStart(2,'0')}.png`
      if(!existsSync(frame)) throw Error('Missing turntable frame '+frame)
    }
    const rgba=ff(['-i',src,'-f','rawvideo','-pix_fmt','rgba','-'])
    const n=Math.sqrt(rgba.length/4)
    let l=n,t=n,r=0,b=0
    for(let j=0;j<n*n;j++)if(rgba[4*j+3]>20){
      const x=j%n,y=Math.floor(j/n)
      l=Math.min(l,x);t=Math.min(t,y)
      r=Math.max(r,x);b=Math.max(b,y)
    }
    l=(l-3)&~1;t=(t-3)&~1
    if(l<0||t<0||r+4>=n||b+4>=n)throw Error('Too little clearance in '+name)
    const w=r-l+4,h=b-t+4
    const max=id==='brazier'?620:384
    webp(src,'relic/'+prefix+(id==='medallion'?'jade':id),'-crop',l,t,w,h,'-resize',w>=h?max:0,w>=h?0:max)
    console.log(id,[l,t,w,h])
    if(finish!=='props'){
      const target=`${base}/spin/${id}.png`
      ff(['-y','-i',`${base}/spin/${id}-%02d.png`,'-vf','tile=5x4','-frames:v','1',target])
      webp(target,'spin/'+prefix+id,'-q','89')
    }
  }
}

pack('bronze')
pack('gold')
if(existsSync(root+'/props/render')) pack('props')
if(existsSync(art+'/guardians.png')){
  for(const [i,id] of ['water','blade','feast'].entries()){
    webp(art+'/guardians.png','relic/'+id,'-crop',724*i,0,724,724,'-resize',424,424)
  }
  for(const [file,id] of [['dawn','moon'],['sanctuary','realm'],['frame','frame']]){
    webp(art+'/'+file+'.png','relic/'+id,'-q',file==='frame'?'95':'91')
  }
}
