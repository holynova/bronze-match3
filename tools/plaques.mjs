// Rebuild the six enamel inlays with node tools/plaques.mjs.
// A piece's patinated metal is a separate, unfiltered image over this backing.
import {writeFileSync} from 'node:fs'

const plaques={
  blue:   ['M50 2A48 48 0 1 1 50 98A48 48 0 1 1 50 2Z', '#9cd8ff','#367ed0','#184983','#0b254e'],
  jade:   ['M18 4H82Q96 4 96 18V82Q96 96 82 96H18Q4 96 4 82V18Q4 4 18 4Z', '#9deac2','#21a77c','#08664e','#023a34'],
  red:    ['M50 2Q68 8 90 9Q96 9 96 16L93 54Q92 79 54 97Q50 99 46 97Q8 79 7 54L4 16Q4 9 10 9Q32 8 50 2Z', '#ffc1a0','#e26440','#9d3222','#561711'],
  violet: ['M43 4Q50 -1 57 4L96 43Q101 50 96 57L57 96Q50 101 43 96L4 57Q-1 50 4 43Z', '#e7b8ff','#9f5ed2','#653593','#351a60'],
  amber:  ['M30 5H70Q75 5 78 10L97 45Q100 50 97 55L78 90Q75 95 70 95H30Q25 95 22 90L3 55Q0 50 3 45L22 10Q25 5 30 5Z', '#ffe7a3','#efa824','#ab650e','#693208'],
  silver: ['M50 2Q62 2 68 11Q84 9 90 22Q94 28 91 35Q107 50 91 65Q94 72 90 78Q84 91 68 89Q62 98 50 98Q38 98 32 89Q16 91 10 78Q6 72 9 65Q-7 50 9 35Q6 28 10 22Q16 9 32 11Q38 2 50 2Z', '#f6eddb','#b4b8bf','#717589','#353b50']
}
for(const [key,[path,light,top,mid,shade]] of Object.entries(plaques)){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">
  <defs>
    <path id="plate" d="${path}"/>
    <linearGradient id="edge" x1=".25" y1="0" x2=".68" y2="1">
      <stop stop-color="${light}"/><stop offset=".3" stop-color="${top}"/>
      <stop offset=".72" stop-color="${shade}"/><stop offset="1" stop-color="${mid}"/>
    </linearGradient>
    <radialGradient id="inlay" cx=".4" cy=".18" r=".86">
      <stop stop-color="${top}"/><stop offset=".68" stop-color="${mid}"/><stop offset="1" stop-color="${shade}"/>
    </radialGradient>
    <linearGradient id="gleam" x1=".32" y1="0" x2=".5" y2="1">
      <stop stop-color="white" stop-opacity=".55"/><stop offset=".43" stop-color="white" stop-opacity="0"/>
      <stop offset="1" stop-color="${light}" stop-opacity=".35"/>
    </linearGradient>
  </defs>
  <use href="#plate" fill="url(#edge)" stroke="${shade}" stroke-width="1.4"/>
  <use href="#plate" fill="url(#inlay)" stroke="url(#gleam)" stroke-width="1.6" transform="translate(2.5 2.5) scale(.95)"/>
</svg>\n`
  writeFileSync(new URL('../public/relic/plaque-'+key+'.svg',import.meta.url),svg)
}
