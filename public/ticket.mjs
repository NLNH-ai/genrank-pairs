const cream='#fff6df',ink='#202923',green='#005644',yellow='#ffce3c',red='#c43220'
const display='"Black Han Sans","Malgun Gothic",sans-serif'

function print(ctx,text,x,y,size,color,width,align='left',face=display){
 ctx.fillStyle=color
 ctx.textAlign=align
 ctx.font=size+'px '+face
 const measured=ctx.measureText(text).width
 if(measured>width)ctx.font=Math.max(28,Math.floor(size*width/measured))+'px '+face
 ctx.fillText(text,x,y,width)
}

function box(ctx,x,y,w,h,radius,color){
 ctx.beginPath()
 ctx.roundRect(x,y,w,h,radius)
 ctx.fillStyle=color
 ctx.fill()
}

function sticker(ctx,index){
 ctx.save()
 ctx.rotate([-.19,.18,-.13][index])
 ctx.strokeStyle=ink
 ctx.lineWidth=5
 ctx.lineJoin=ctx.lineCap='round'
 function path(shape,fill){
  const p=new Path2D(shape)
  if(fill){ctx.fillStyle=fill;ctx.fill(p)}
  ctx.stroke(p)
 }
 if(index===0){
  path('M-61 -7L-61 -22L-6 -58Q0 -62 6 -58L61 -22V-7Z',red)
  path('M-44 8V-48H44V8Z',cream)
  path('M-24 -34H22M-24 -21H8')
  path('M-61 -21L0 8L61 -21V52H-61Z',yellow)
  path('M-61 52L-33 28M61 52L33 28')
  ctx.translate(0,24)
 }else if(index===1){
  path('M-31 -46Q-31 -63 -16 -63H16Q31 -63 31 -46V-32H-31Z',red)
  path('M-31 -36H31V33L0 72L-31 33Z',yellow)
  path('M-31 33L-16 27L0 33L16 27L31 33L0 72Z',cream)
  path('M-10 60H10L0 72Z',ink)
  path('M-34 -39H34V-24H-34Z',cream)
  ctx.translate(0,1)
 }else{
  path('M-10 -53Q0 -76 10 -53L26 -26L55 -21Q75 -19 60 -2L36 20L42 48Q46 67 27 57L0 43L-27 57Q-46 67 -42 48L-36 20L-60 -2Q-75 -19 -55 -21L-26 -26Z',yellow)
  ctx.strokeStyle=cream
  path('M-13 -25L0 -48')
  ctx.strokeStyle=ink
  ctx.translate(0,6)
 }
 path('M-12 -4V1M12 -4V1M-6 7Q0 15 6 7')
 ctx.strokeStyle=red
 path('M-21 5H-18M18 5H21')
 ctx.restore()
}

function strip(ctx,titles){
 box(ctx,99,302,702,666,14,ink)
 for(let i=0;i<21;i++){
  for(const x of [114,764])box(ctx,x,317+i*31,22,16,3,cream)
 }
 titles.forEach((title,i)=>{
  const y=322+i*215
  box(ctx,153,y,594,196,10,cream)
  ctx.save()
  ctx.translate(248,y+96)
  sticker(ctx,i)
  ctx.restore()
  print(ctx,'0'+(i+1),349,y+63,34,red,60)
  box(ctx,414,y+46,302,3,0,green)
  print(ctx,title,346,y+142,69,green,374)
 })
}

function punchedStub(ctx,depth,week){
 for(let x=98;x<810;x+=32)box(ctx,x,1009,18,4,2,ink)
 for(const x of [58,842]){
  ctx.beginPath()
  ctx.arc(x,1011,31,0,Math.PI*2)
  ctx.fillStyle=green
  ctx.fill()
 }
 print(ctx,'금지어 쪽지 릴레이',103,1113,54,green,465)
 const small='Arial,"Malgun Gothic",sans-serif'
 print(ctx,'nlnh-ai.github.io/genrank-pairs/',105,1162,31,ink,467,'left',small)
 print(ctx,'출처  GenRank.com   ·   '+week+' 시작 주',105,1239,27,ink,486,'left',small)
 ctx.save()
 ctx.translate(695,1153)
 ctx.rotate(-.14)
 ctx.strokeStyle=red
 for(const radius of [108,96]){
  ctx.beginPath()
  ctx.arc(0,0,radius,0,Math.PI*2)
  ctx.lineWidth=radius===108?7:3
  ctx.stroke()
 }
 print(ctx,'릴레이',0,-35,29,red,110,'center')
 print(ctx,String(depth),0,34,75,red,130,'center')
 print(ctx,'번째 쪽지',0,66,24,red,119,'center')
 ctx.restore()
}

export async function downloadTicket(titles,depth,week,theme){
 const film=theme==='film'
 const headline=film?'우리가 이은 세 편':'우리가 이은 세 판'
 const label=film?'한국 영화':'보드게임'
 // Black Han Sans is split into unicode ranges. Load the glyphs for this ticket.
 const glyphs=['짝꿍문구 금지어 쪽지 릴레이 번째 쪽지 0123456789',headline,label,...titles].join('')
 await document.fonts.load('72px "Black Han Sans"',glyphs).catch(()=>{})
 const canvas=document.createElement('canvas')
 canvas.width=900
 canvas.height=1350
 const ctx=canvas.getContext('2d')
 box(ctx,0,0,900,1350,0,green)
 for(let x=12;x<900;x+=25){
  for(let y=10;y<1350;y+=25)box(ctx,x,y,4,4,2,'#fff6df45')
 }
 box(ctx,65,63,784,1246,26,ink)
 box(ctx,58,52,784,1246,26,cream)
 box(ctx,99,94,702,68,34,yellow)
 print(ctx,'짝꿍문구',134,142,36,green,150)
 print(ctx,label,766,142,36,green,160,'right')
 for(let i=0;i<3;i++){
  const x=410+i*40,y=128
  ctx.fillStyle=red
  ctx.fill(new Path2D(`M${x} ${y-19}l5 14 14 5 -14 5 -5 14 -5 -14 -14 -5 14 -5Z`))
 }
 print(ctx,headline,450,263,91,ink,709,'center')
 strip(ctx,titles)
 punchedStub(ctx,depth,week)
 const a=document.createElement('a')
 a.href=canvas.toDataURL('image/png')
 a.download='짝꿍문구-'+label+'-릴레이-'+depth+'.png'
 a.click()
}
