import {consensus} from './consensus.mjs'

// Preserve punctuation and spacing. Only normalize equivalent Unicode and outer spaces.
export function title(raw){
 if(typeof raw!=='string'||/[<>\u0000-\u001f\u007f]/.test(raw))return ''
 const name=raw.trim().normalize('NFC')
 return name.length<=60?name:''
}

export function compareBallots({level,prior,extras},ballots){
 const items=[...level.items,...extras]
 const known=new Set(items.map(i=>i.name))
 const rows=prior.map(({week,masks},i)=>({week,masks:[...masks,...extras.map(t=>t.prior[i])]}))
 for(const name of new Set(ballots.flat())){
   if(known.has(name))continue
   if(!title(name)||name!==title(name))throw Error('입력한 영화 제목을 확인하세요.')
   items.push({name,mask:0,count:0})
   for(const row of rows)row.masks.push(0)
 }
 return consensus(items,ballots,rows)
}

export function saturday(now=Date.now()){
 const wall=new Date(now+9*3600000)
 wall.setUTCHours(19,30,0,0)
 wall.setUTCDate(wall.getUTCDate()+6-wall.getUTCDay())
 if(wall.getTime()<=now+9*3600000)wall.setUTCDate(wall.getUTCDate()+7)
 return wall.toISOString().slice(0,16)
}
