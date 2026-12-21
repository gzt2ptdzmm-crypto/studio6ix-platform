import sharp from 'sharp'
import {readFile,writeFile} from 'node:fs/promises'
const svg=await readFile('public/mark.svg','utf8')
for(const [variant,color] of Object.entries({Gold:'#E3C183',Black:'#10100F',White:'#FFFFFF'})){
 const path='brand/Studio-6IX-'+variant
 const mark=svg.replaceAll('#E3C183',color)
 await writeFile(path+'.svg',mark)
 await sharp(Buffer.from(mark),{density:400}).resize(3200).png().toFile(path+'.png')
}
const icon='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 340" fill="#E3C183" fill-rule="evenodd"><rect width="340" height="340" rx="50" fill="#090908"/><g transform="translate(-302 -6)">'+svg.match(/<path id="razor-x"[^>]+>/)[0]+'</g></svg>'
await writeFile('app/icon.svg',icon)
await writeFile('brand/Razor-X.svg',icon)
await sharp(Buffer.from(icon)).resize(1024).png().toFile('brand/Razor-X.png')
const lock=await sharp(Buffer.from(svg),{density:200}).resize(940).png().toBuffer()
await sharp({create:{width:1600,height:1000,channels:3,background:'#0b0b0a'}}).composite([{input:lock}]).png().toFile('brand/Studio-6IX.png')
