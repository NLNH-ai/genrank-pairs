const validName=s=>typeof s==='string'&&s.length>0&&s.length<=100&&s.trim()===s&&!/[\x00-\x1f\x7f<>]/.test(s)

export function validLineup(names){
 return Array.isArray(names)&&[2,3].includes(names.length)&&
   new Set(names).size===names.length&&[...names].every(validName)
}

// Keep aggregate counts only. There is no per-person vote history.
export function leaders(names,counts){
 if(!validLineup(names)||!Array.isArray(counts)||counts.length!==names.length||
    ![...counts].every(n=>Number.isSafeInteger(n)&&n>=0))return null
 const total=counts.reduce((sum,n)=>sum+n,0)
 if(total<2||!Number.isSafeInteger(total))return null
 const max=Math.max(...counts)
 return names.filter((_,i)=>counts[i]===max)
}

function safeLink(raw){
 try{
   const url=new URL(raw)
   return url.protocol==='https:'&&!url.username&&!url.password&&url.hash?url.href:''
 }catch{return ''}
}

// Fold at 75 UTF-8 octets, including the space on continuation lines.
function fold(line){
 const encoder=new TextEncoder()
 let result='',size=0
 for(const char of line){
   const bytes=encoder.encode(char).length
   if(size+bytes>75){result+='\r\n ';size=1}
   result+=char
   size+=bytes
 }
 return result
}

const stamp=ms=>new Date(ms).toISOString().slice(0,19).replace(/[-:]/g,'')+'Z'

function calendar(summary,start,now,url){
 // getRandomValues also works on plain HTTP mobile previews.
 const uid=crypto.getRandomValues(new Uint32Array(4)).join('-')
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Jjakkung//Matinee//KO',
   'BEGIN:VEVENT','UID:'+uid+'@jjakkung.invalid','DTSTAMP:'+stamp(now),
   'DTSTART:'+stamp(start),'SUMMARY:'+summary.replace(/[\\,;]/g,'\\$&')]
 if(url)lines.push('URL:'+url)
 return [...lines,'END:VEVENT','END:VCALENDAR'].map(fold).join('\r\n')+'\r\n'
}

export function reminder(week,url,now=Date.now()){
 const link=safeLink(url)
 if(!link||!/^\d{4}-\d\d-\d\d$/.test(week))return null
 const start=Date.parse(week+'T19:30:00+09:00')+3*86400000
 if(!Number.isFinite(start)||start<=now)return null
 return calendar('빈자리 극장 · 우리 가족 영화의 새 추천 확인',start,now,link)
}

export function showtimePlan({theme,name,when='',url},now=Date.now()){
 if(!validName(name)||!['film','play'].includes(theme)||!Number.isFinite(now)||Math.abs(now)>8.64e15)return null
 const link=safeLink(url)
 const title=(theme==='film'?'영화 모임':'보드게임 모임')+' 〈'+name+'〉'
 const lines=[title]
 let ics=null
 if(when!==''){
   if(typeof when!=='string'||!/^[1-9]\d{3}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when))return null
   // Interpret the entered wall time as KST even on a device in another zone.
   const clock=new Date(when+'Z')
   const start=clock.getTime()-9*3600000
   if(!Number.isFinite(start)||clock.toISOString().slice(0,16)!==when||start<=now)return null
   const day='일월화수목금토'[clock.getUTCDay()]
   lines.push(when.slice(0,10)+' ('+day+') '+when.slice(11)+' 한국 시간')
   ics=calendar(title,start,now,link)
 }
 if(link)lines.push('우리가 고른 후보 보기\n'+link)
 return {text:lines.join('\n'),ics}
}
