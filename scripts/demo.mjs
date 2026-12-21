import {chromium} from 'playwright'
import sharp from 'sharp'
import {once} from 'node:events'
import {mkdir,writeFile} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {serve} from './serve.mjs'
import {solve} from '../src/game.mjs'

const practice=process.argv.includes('--practice')
const dir=practice?'preview':'dist'
const server=serve(dir,0)
await once(server,'listening')
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
const base='http://127.0.0.1:'+server.address().port
const frames=[]
await mkdir('showcase',{recursive:true})
try {
 const page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'reduce'})
 await page.goto(base)
 await page.evaluate(()=>document.fonts.ready)
 const data=JSON.parse(await page.locator('#data').textContent())
 const {board}=data
 if((data.week==='practice')!==practice)throw Error('영상 데이터가 일치하지 않습니다')
 const order=[0,1,2,3,4,5]
 // Show the comparison even if the first arrangement happens to be optimal.
 const evaluate=()=>solve(board,[order.slice(0,2),order.slice(2,4),order.slice(4,6)])
 while(evaluate().rank===1) order.sort(()=>Math.random()-.5)
 const {mine,best}=evaluate()
 async function frame(label,seconds,focus=null){
   const index=frames.length
   const shot=await page.screenshot({fullPage:true})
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
 await frame('이 여섯 장으로 '+best+'점, 만들 수 있나요?',2.7)
 await frame(practice?'GenRank.com API 연동 전 · 가상 데이터로 플레이합니다':'GenRank.com API로 모은 4주간의 AI 답변이 문제입니다',3.1)
 for(const [k,i] of order.entries()){
   const c=page.locator('.card').nth(i)
   await c.click()
   await frame(['같은 답변에 자주 나온 두 이름을 골라요','두 이름이 함께 나온 답변 한 건에 1점','세 쌍의 점수를 모두 더해요'][Math.floor(k/2)],1.32,c)
 }
 await page.click('#check')
 await frame('내 점수는 '+mine+'점. 짝을 바꾸면 얼마나 오를까요?',3.2,page.locator('#compare'))
 await page.click('#compare')
 await frame('가능한 조합 15개를 전부 비교하면 최고 '+best+'점!',3.8)
 await frame('점수만 담은 도전장을 보내 친구와 같은 판에서 겨뤄요',3.1,page.locator('#share'))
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
