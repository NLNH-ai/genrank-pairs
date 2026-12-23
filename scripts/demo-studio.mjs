import {copyFile,mkdir,writeFile} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import sharp from 'sharp'
import {mascot} from './art.mjs'
import {duo} from './duo.mjs'

// The game and the captions are rendered on separate pages. Never paint into the game.
const size={width:1440,height:1080}
const output='showcase/walkthrough'
const studio=mode=>`<!doctype html><html lang="ko"><meta charset="utf-8">
<link rel="stylesheet" href="/type/400.css">
<style>
*{box-sizing:border-box;margin:0}
body{background:#102f32;color:#fffdf3;font:600 34px/1.57 "Malgun Gothic","Noto Sans KR",sans-serif}
main{position:absolute;left:90px;top:0;width:680px;height:1080px}
header,h1{font:400 42px/1.18 "Black Han Sans","Malgun Gothic",sans-serif}
header{position:absolute;top:84px;display:flex;align-items:center;gap:14px}
header svg{width:65px;transform:translateY(-4px)}
section{position:absolute;top:50%;transform:translateY(-50%);width:100%}
h1,p{white-space:pre;letter-spacing:-.035em}
h1{font-size:79px;line-height:1.14;margin:32px 0 25px;color:#fffdf3}
p{color:#e3f4ee}
b{display:inline-block;background:#ffd148;color:#102f32;font-size:27px;line-height:50px;padding:0 24px;
 mask:radial-gradient(circle at left,transparent 8px,black 9px) left/50.5% 100% no-repeat,
 radial-gradient(circle at right,transparent 8px,black 9px) right/50.5% 100% no-repeat}
footer{position:absolute;bottom:80px;left:0;width:92%;color:#b7d8cd;font-size:24px;
 border-top:3px dashed #61817d;padding-top:25px}
figure{display:grid;place-items:center;position:absolute;inset:0 0 0 778px;background:#ffd148}
figure:before{content:"";position:absolute;inset:0 auto 0 -14px;width:28px;
 background:radial-gradient(circle,#102f32 10px,transparent 11px) center/28px 48px}
img{width:460px;height:auto;border-radius:24px;outline:9px solid #102f32;box-shadow:14px 17px 0 #102f3242}
.poster{width:590px;border-radius:0;outline:none;box-shadow:none}
.matinee{background:#182838;color:#fff9e8}
.matinee header{color:#ffd56b;gap:22px}
.matinee header span{color:#fff9e8;border-left:2px solid #6aa99d;padding-left:22px}
.matinee h1{font-size:76px;line-height:1.19;color:#fff9e8}
.matinee p{color:#c2e2d8}
.matinee b{font-weight:700;color:#182838;background:#ffd56b}
.matinee footer{border-color:#6aa99d;color:#c2e2d8}
.matinee figure{background:#bc3b30}
.matinee figure:before{background:radial-gradient(circle,#182838 10px,transparent 11px) center/28px 48px}
.matinee figure:after{content:"";position:absolute;inset:0 22px;
 border-block:20px dotted #ffd56b;pointer-events:none}
.matinee img{outline-color:#182838;box-shadow:11px 15px 0 #18283847;border-radius:14px}
.blind{background:#2b193f;color:#fff7e5}
.blind main{left:76px;width:663px}
.blind header{font-size:39px;color:#ffcf55;gap:16px}
.blind header .duo{width:132px}
.blind header span{color:#fff7e5;border-left:2px solid #a993b9;padding-left:18px}
.blind h1{font-size:73px;line-height:1.17}
.blind p{color:#fff7e5}
.blind b{background:#ffcf55;color:#2b193f;font-weight:700}
.blind footer{color:#75e2c2;border-color:#866d9b;font-size:22px;width:100%}
.blind figure{background:#c02e50}
.blind figure:before{inset:0 18px;width:auto;background:
 repeating-linear-gradient(#fff7e5 0 22px,transparent 22px 46px) left center/16px 100% no-repeat,
 repeating-linear-gradient(#fff7e5 0 22px,transparent 22px 46px) right center/16px 100% no-repeat}
.blind img{outline-color:#2b193f;box-shadow:10px 12px 0 #2b193f66}
.blind aside:not(:empty){display:flex;gap:10px;margin-top:42px}
.blind aside i{width:96px;text-align:center;border-radius:12px;background:#503861;
 color:#fff7e5;font-size:22px;line-height:1.4;padding:9px 0 10px;font-style:normal}
.blind aside strong{display:block;font-size:29px}
.blind aside .split{background:#ffcf55;color:#2b193f}
.blind aside .together{background:#75e2c2;color:#2b193f}
.blind aside .active{outline:4px solid #fff7e5;outline-offset:3px;transform:translateY(-10px)}
</style><body><main>
<header>${mode==='blind'?duo:mascot(2)} 짝꿍문구</header>
<section><b></b><h1></h1><p></p><aside></aside></section><footer></footer>
</main><figure><img></figure></body></html>`

// Each tap expands over an actual control's coordinates, just before the cut.
function tap(x,y,step){
 const r=10+step*5
 return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1080">
 <g transform="translate(${x} ${y})" opacity="${1-step*.105}">
 <circle r="${r}" stroke="#182838" stroke-width="9" fill="#bc3b30" fill-opacity=".33"/>
 <circle r="${r}" stroke="#fff9e8" stroke-width="5" fill="none"/>
 <circle r="8" fill="#bc3b30" stroke="#fff9e8" stroke-width="3"/></g></svg>`)
}

export async function createStudio(browser,base,week,mode='letters'){
 const sheet=await browser.newPage({viewport:size})
 await sheet.goto(base)
 await sheet.setContent(studio(mode))
 if(mode!=='letters')await sheet.evaluate(mode=>{
   document.body.className=mode
   const name=document.createElement('span')
   name.textContent=mode==='blind'?'한 편만 같이':'빈자리 극장'
   document.querySelector('header').append(name)
 },mode)
 const times=[],images=[]
 await mkdir(output,{recursive:true})

 async function capture(input,scene,title,caption,seconds,{name,point,poster=false,measured=week,reel}={}){
   if(name){
     await writeFile(output+'/'+name+'.png',input)
     images.push(name+'.png')
   }
   const source=(mode==='blind'?'시연용 투표  ·  ':'')+'GenRank.com API  ·  '+measured+' 시작 주 실측'
   const box=await sheet.evaluate(async({scene,title,caption,source,url,poster,reel})=>{
     const el=sel=>document.querySelector(sel)
     el('b').textContent=scene
     el('h1').textContent=title
     el('p').textContent=caption
     el('footer').textContent=source
     const strip=el('aside')
     strip.replaceChildren()
     if(reel)reel.kinds.forEach((kind,i)=>{
       const cell=document.createElement('i')
       cell.className=kind+(reel.active===i+1?' active':'')
       const label=document.createElement('strong')
       label.textContent={together:'같이',split:'각자',miss:'없음'}[kind]
       cell.append((i+1)+'번',label)
       strip.append(cell)
     })
     const img=el('img')
     img.classList.toggle('poster',poster)
     img.src=url
     await img.decode()
     await document.fonts.ready
     const stage=el('section').getBoundingClientRect()
     if(el('section').scrollWidth>stage.width||stage.height>635)throw Error('자막 크기 초과 '+title)
     const screen=img.getBoundingClientRect()
     if(screen.top<0||screen.bottom>innerHeight||screen.right>innerWidth)throw Error('화면 크기 초과 '+title)
     return screen.toJSON()
   },{scene,title,caption,source,reel,url:'data:image/png;base64,'+input.toString('base64'),poster})
   // Keep the concat input consistently RGBA. Switching RGB/RGBA resets ffmpeg's
   // fps filter and silently discards the held frames before each tap.
   const frame=await sharp(await sheet.screenshot()).ensureAlpha().png({compressionLevel:1}).toBuffer()
   await writeFile(output+'/f'+times.length+'.png',frame)
   const ticks=Math.round(seconds*25)
   times.push(ticks-(point?7:0))
   if(point){
     const x=box.x+point.x*box.width/390,y=box.y+point.y*box.height/844
     for(let i=0;i<7;i++){
       await sharp(frame).composite([{input:tap(x,y,i)}]).png({compressionLevel:1}).toFile(output+'/f'+times.length+'.png')
       times.push(1)
     }
   }
 }
 return {capture,times,images}
}

export async function encode({times,images},publish,practice=false){
 const duration=times.reduce((a,b)=>a+b,0)
 const frames=times.map((n,i)=>"file 'f"+i+".png'\nduration "+n/25).join('\n')
 const manifest=(practice?'showcase':output)+'/frames.txt'
 const movie=practice?'showcase/practice.mp4':'showcase/demo.mp4'
 await writeFile(manifest,frames+"\nfile 'f"+(times.length-1)+".png'\n")
 const run=spawnSync('ffmpeg',['-loglevel','error','-y','-f','concat','-i',manifest,
   '-an','-vf','fps=25,format=yuv420p','-frames:v',String(duration),
   '-c:v','libx264','-preset','fast','-crf','16','-movflags','+faststart',movie],{stdio:'inherit'})
 if(run.status!==0)throw Error('ffmpeg 인코딩 실패')
 const probe=spawnSync('ffprobe',['-v','error','-show_entries','stream=codec_name,nb_frames,start_time','-of','json',movie],{encoding:'utf8'})
 if(probe.status!==0)throw Error('ffprobe 영상 검증 실패')
 const {streams}=JSON.parse(probe.stdout)
 if(streams.length!==1||streams[0].codec_name!=='h264'||Number(streams[0].start_time)!==0||Number(streams[0].nb_frames)!==duration)
   throw Error('영상 길이나 인코딩이 맞지 않아 공개본을 교체하지 않았습니다.')
 if(publish&&!practice){
   for(const file of images)await copyFile(output+'/'+file,'media/'+file)
   await copyFile('showcase/demo.mp4','media/demo.mp4')
 }
 console.log('영상 생성 완료',duration/25,'초',images.join(' '))
}
