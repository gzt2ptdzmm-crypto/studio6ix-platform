import sharp from 'sharp'
import {readFile,writeFile} from 'node:fs/promises'
const svg=await readFile('public/mark.svg','utf8')
for(const [variant,color] of Object.entries({Gold:'#E3C183',Black:'#25211D',White:'#FFFFFF'})){
 const path='brand/Studio-6IX-'+variant
 const mark=svg.replaceAll('#E3C183',color)
 await writeFile(path+'.svg',mark)
 await sharp(Buffer.from(mark),{density:400}).resize(3200).png().toFile(path+'.png')
}
const icon=await readFile('app/icon.svg','utf8')
await writeFile('brand/CN-Tower.svg',icon)
await sharp(Buffer.from(icon)).resize(1024).png().toFile('brand/CN-Tower.png')
const lock=await sharp(Buffer.from(svg),{density:200}).resize(940).png().toBuffer()
await sharp({create:{width:1600,height:1000,channels:3,background:'#0b0b0a'}}).composite([{input:lock}]).png().toFile('brand/Studio-6IX.png')
