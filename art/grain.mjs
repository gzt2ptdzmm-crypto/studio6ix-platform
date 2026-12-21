import sharp from 'sharp'
let seed=60
const grain=Buffer.from(Array.from({length:256*256},()=>{seed=(seed*16807)%2147483647;return 80+Math.floor(seed/2147483647*155)}))
await sharp(grain,{raw:{width:256,height:256,channels:1}}).png().toFile('art/grain.png')
