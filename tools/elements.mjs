// Bake periodic, advected noise into transparent textures. Gameplay only samples
// the resulting frames, including on devices without hardware-accelerated WebGL.
import {execFileSync} from 'node:child_process'
import {writeFileSync, mkdirSync} from 'node:fs'
const cache=process.argv[2] || '../atelier/sanctum/bake'
mkdirSync(cache,{recursive:true})
let seed=83754
const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
const lut=Float32Array.from({length:65536},()=>rng()*2-1)
const val=(i,j,k)=>lut[(i+j*331+k*6131)&65535]
const mix=(a,b,t)=>a+(b-a)*t
const sat=x=>Math.max(0,Math.min(1,x))
const ease=x=>x*x*(3-2*x)
function noise(x,y,z,period=2048){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
  const u=ease(x-i),v=ease(y-j),w=ease(z-k)
  const a=j&(period-1),b=(j+1)&(period-1)
  return mix(
    mix(mix(val(i,a,k),val(i+1,a,k),u),mix(val(i,b,k),val(i+1,b,k),u),v),
    mix(mix(val(i,a,k+1),val(i+1,a,k+1),u),mix(val(i,b,k+1),val(i+1,b,k+1),u),v),w)
}
function fbm(x,y,z,period,octaves){
  let s=0,a=.67
  for(let i=0;i<octaves;i++){
    s+=a*noise(x,y,z,period)
    a*=.53
    x=x*2+1.82
    y=y*2+7.21
    z=z*1.88-6.31
    period*=2
  }
  return s
}
function pack(name,w,h,cols,rows,draw,quality){
  const pixels=new Uint8ClampedArray(w*h*cols*rows*4)
  for(let i=0;i<rows*cols;i++){
    for(let j=0;j<h;j++){
      let offset=((Math.floor(i/cols)*h+j)*w*cols+(i%cols)*w)*4
      for(let x=0;x<w;x++){
        const [r,g,b,a]=draw((x+.5)/w,(j+.5)/h,i/(cols*rows))
        pixels[offset++]=r;pixels[offset++]=g;pixels[offset++]=b;pixels[offset++]=255*a
      }
    }
  }
  const src=cache+'/'+name
  writeFileSync(src+'.raw',pixels)
  execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w*cols+'x'+h*rows,
    '-i',src+'.raw','-frames:v','1',src+'.png'])
  execFileSync('cwebp',['-quiet','-q',quality,'-alpha_q',85,src+'.png','-o','public/relic/'+name+'.webp'])
}
pack('flame',160,208,8,6,(u,v,t)=>{
  const z=3.3+.45*Math.cos(t*2*Math.PI)
  const y=1-v
  const x=(u-.5)*2+Math.sin(t*2*Math.PI)*y*.11
  const twist=fbm(x*2.8,3*v+4*t,z,4,4)
  const curl=fbm(x*3.5+twist*1.08,3.7*v+t*8,z+8,8,5)
  const eddy=fbm(5*x+1.49*curl,v*5+8*t+twist,z,8,5)
  const spread=x+(.13+.49*y)*twist+.17*curl
  const w=Math.abs(spread)
  const heat=1.02-1.51*y-w*1.03+.42*eddy+.38*curl+.23*twist
  const body=heat+.19*(.35-Math.abs(eddy))
  const bound=sat((1-Math.abs(x)) * 6)*sat((y-.031)*31-x*x*1.8)*sat(v*11)
  const alpha=(.87*sat(body*5+.09)+.13*sat(body*2+.75))*bound
  return [246+body*150,42+body*360,1+Math.pow(sat(body*1.29),2.9)*209,alpha]
},90)
pack('dust',288,244,2,2,(u,v,t)=>{
  let x=(u-.5)*2,y=(v-.5)*2,z=271*t+9
  const q=fbm(x*3,y*3,z,32,4)
  const p=fbm(3*x+q*1.62,3.3*y+.24*q,z-33,32,7)
  const fine=fbm(x*23,y*26,z,64,4)
  const r=Math.hypot(x,y)
  const density=sat(.61+.53*p+.39*q+.22*fine+.18*(rng()-.5))*sat(1-r*r)**2
  const light=38*p+27*q+17*fine+24*(rng()-.5)
  return [226+light,153+light,72+light,density]
},89)
pack('foam',144,224,6,4,(u,v,t)=>{
  const x=u*2-1,z=1.9+.52*Math.sin(t*2*Math.PI)
  const x1=x+.25*fbm(x*3,v*3-t*4,z,4,4)
  const n=fbm(x1*5,3*v-4*t,z,4,5)
  const wave=Math.abs(fbm(x1*7+n*1.3,3*v-4*t+.52*n,z+7,4,5))
  const foam=sat(1-6.2*wave)**2+.4*sat(1-3*wave)
  const alpha=sat((1-Math.abs(x))*4)*sat(.78-Math.abs(x1)+foam*.62+n*.5)*sat(v*9)*sat((1-v)*7)
  return [19+168*foam,128+122*foam+n*93,242+59*foam,alpha]
},90)
