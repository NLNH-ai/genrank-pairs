import {chromium} from 'playwright'
import sharp from 'sharp'
import {once} from 'node:events'
import {mkdir,writeFile} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {serve} from './serve.mjs'
import {solve,lockPair} from '../src/game.mjs'

const practice=process.argv.includes('--practice')
const dir=practice?'preview':process.argv.includes('--live')?'live':'dist'
const server=serve(dir,0)
await once(server,'listening')
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
const base='http://127.0.0.1:'+server.address().port
const frames=[]
await mkdir('showcase',{recursive:true})
try {
 const page=await browser.newPage({viewport:{width:1200,height:790},reducedMotion:'reduce'})
 await page.goto(base)
 if(!practice&&await page.locator('.stamps a').count()>=3)await page.click('.stamps a[href="food-3.html"]')
 await page.evaluate(()=>document.fonts.ready)
 const data=JSON.parse(await page.locator('#data').textContent())
 const {board}=data
 if((data.week==='practice')!==practice)throw Error('영상 데이터가 일치하지 않습니다')
 const bestPairs=solve(board).optimal
 const orders=bestPairs.flatMap(([a,b],i)=>{
   const [[c,d],[e,f]]=bestPairs.filter((_,j)=>i!==j)
   return [[[a,b],[c,e],[d,f]],[[a,b],[c,f],[d,e]]]
 })
 const locked=lockPair(board)
 const trap=locked.ceiling<solve(board).best
 const example=trap?locked.pairs:orders.filter(p=>solve(board,p).rank>1).sort((x,y)=>solve(board,y).mine-solve(board,x).mine)[0]
 if(!example)throw Error('시연할 교환이 없는 판입니다.')
 const order=example.flat()
 const {mine,best}=solve(board,example)
 async function frame(label,seconds,focus=null){
   const index=frames.length
   const shot=await page.screenshot()
   const {width,height}=await sharp(shot).metadata()
   const scale=Math.min(1280/width,632/height)
   const left=Math.round((1280-width*scale)/2)
   const img=await sharp(shot).resize(Math.round(width*scale),Math.round(height*scale)).png().toBuffer()
   const box=focus?await focus.boundingBox():null
   const x=box?left+(box.x+box.width*.8)*scale:0,y=box?(box.y+box.height*.7)*scale:0
   const overlay=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720">
   ${box?`<circle cx="${x}" cy="${y}" r="17" fill="#ff6546" opacity=".8" stroke="white" stroke-width="4"/>`:''}
   <rect y="632" width="1280" height="88" fill="#14333a"/>
   <g font-family="Malgun Gothic, Noto Sans CJK KR, sans-serif" font-weight="bold" text-anchor="middle">
   <text x="640" y="687" fill="#ffdf55" font-size="31">${label}</text>
   </g></svg>`)
   await sharp({create:{width:1280,height:720,channels:3,background:'#fff8df'}})
    .composite([{input:img,top:0,left},{input:overlay}]).png().toFile('showcase/f'+index+'.png')
   frames.push(seconds)
 }
 await frame(trap?'가장 강한 짝을 고르면 오히려 질까요?':'이 여섯 장으로 '+best+'점, 만들 수 있나요?',2.2)
 await frame(practice?'연습판 · 가상 데이터로 플레이합니다':'GenRank.com API가 집계한 4주간의 AI 답변으로 겨뤄요',2.7)
 for(const [k,i] of order.entries()){
   const c=page.locator('.card').nth(i)
   await c.click()
   await frame(['같은 답변에 자주 나온 두 이름을 골라요','두 이름이 함께 나온 답변 한 건에 1점','세 쌍의 점수를 모두 더해요'][Math.floor(k/2)],1.32,c)
 }
 await page.click('#check')
 await page.locator('#lab').evaluate(node=>node.scrollIntoView({block:'center'}))
 await frame(trap?'가장 센 짝은 '+locked.value+'점. 그런데 이 둘을 고정하면 최대 '+mine+'점!':'내 점수는 '+mine+'점. 세 쌍을 다시 묶으면?',3.2,page.locator('#compare'))
 await page.click('#compare')
 await page.locator('.album').evaluate(node=>node.scrollIntoView({block:'center'}))
 await frame('짝을 바꾸니 '+(best-mine)+'점 상승! 15가지 중 최고 '+best+'점',3.5)
 await page.click('#proof summary')
 await page.locator('#proof').evaluate(node=>node.scrollIntoView({block:'end'}))
 await frame('어떤 두 이름이 얼마나 같이 나왔는지 근거를 확인하세요',3.1)
 await page.click('#duo')
 for(const i of order)await page.locator('.card').nth(i).click()
 await page.click('#check')
 await frame('둘이 대결할 때는 첫 번째 답을 가리고 건네세요',2.7)
 await page.click('#take')
 for(const i of bestPairs.flat())await page.locator('.card').nth(i).click()
 await page.click('#check')
 await page.locator('#players').evaluate(node=>node.scrollIntoView({block:'center'}))
 await frame('휴대폰 한 대로 겨루는 오늘의 짝꿍 대결',2.7,page.locator('#p2'))
 await page.click('.actions a')
 await page.evaluate(()=>document.fonts.ready)
 await frame('짝꿍문구  ·  '+(practice?'연습판 시연  /  가상 데이터':'출처: GenRank.com  /  매주 새 문제에 도전하세요'),2.7)
}finally{
 await browser.close()
 server.close()
}
const rate=44100
const pcm=Buffer.alloc(Math.ceil(frames.reduce((a,b)=>a+b,0)*rate)*2)
let t=0
for(const [index,seconds] of frames.entries()){
 const frequency=[392,494,523,659,523,784,659,880,494,988,784,523][index]
 for(let i=0;i<rate*.4;i++){
   const x=i/rate,env=Math.min(1,x*120)*Math.exp(-12*x)
   const f=2*Math.PI*x*frequency
   pcm.writeInt16LE(Math.round(6800*env*(Math.sin(f)+.2*Math.sin(2*f))),2*(Math.round(t*rate)+i))
 }
 t+=seconds
}
await writeFile('showcase/tones.pcm',pcm)
await writeFile('showcase/frames.txt',frames.map((n,i)=>"file 'f"+i+".png'\nduration "+n).join('\n')+"\nfile 'f"+(frames.length-1)+".png'\n")
const run=spawnSync('ffmpeg',['-loglevel','error','-y','-f','concat','-i','showcase/frames.txt',
 '-f','s16le','-ar',String(rate),'-ac','1','-i','showcase/tones.pcm','-vf','fps=25,format=yuv420p',
 '-c:v','libx264','-crf','16','-c:a','aac','-movflags','+faststart','-shortest',
 practice?'showcase/practice.mp4':'showcase/demo.mp4'],{stdio:'inherit'})
if(run.status!==0)throw Error('ffmpeg 인코딩 실패')
console.log('영상 생성 완료',t,'초')
