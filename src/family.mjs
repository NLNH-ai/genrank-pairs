const ids=['family','horror']
const validTitle=s=>typeof s==='string'&&s.length<=150&&s.trim()===s&&!!s&&!/[<>\x00-\x1f]/.test(s)
const validWeek=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
const validCount=n=>Number.isInteger(n)&&n>=1&&n<=6
const storageKey='jjakkung-family-v1'
export function nextWeek(week){
 if(!validWeek(week))return null
 return new Date(Date.parse(week)+604800000).toISOString().slice(0,10)
}

function valid(record){
 return ids.includes(record?.id)&&validWeek(record.week)&&validTitle(record.name)&&
   (validCount(record.count)||record.count===0&&record.names?.length===1)&&typeof record.watched==='boolean'&&Array.isArray(record.names)&&
   (record.names.length===(record.id==='family'?3:2)||record.names.length===1)&&
   record.names.includes(record.name)&&record.names.every(validTitle)&&new Set(record.names).size===record.names.length
}

export function sameChoice(a,b){
 return a.id===b.id&&a.week===b.week&&a.name===b.name
}

// Only a slate and its final choice. Never retain ballots, device IDs or appointment times.
export function collection(storage=()=>window.localStorage){
 function read(){
   try{
     const saved=JSON.parse(storage().getItem(storageKey)??'[]')
     if(Array.isArray(saved))return saved.filter(valid).slice(0,24)
   }catch{}
   return []
 }
 function write(records){
   try{
     if(records.length)storage().setItem(storageKey,JSON.stringify(records.slice(0,24)))
     else storage().removeItem(storageKey)
     return true
   }catch{return false}
 }
 function save({id,week,name,names,count}){
   const records=read()
   const watched=records.some(t=>t.id===id&&t.name===name&&t.watched)
   const record={id,week,name,names,count,watched}
   if(!valid(record))return false
   // A blind vote for the same film must not erase the saved puzzle lineup.
   const old=records.find(t=>sameChoice(t,record))
   if(names.length===1&&old?.names.length>1)record.names=old.names
   return write([record,...records.filter(t=>!sameChoice(t,record))])
 }
 function watch(record){
   const records=read()
   return records.some(t=>sameChoice(t,record))&&write(records.map(t=>sameChoice(t,record)?{...t,watched:!t.watched}:t))
 }
 function remove(record){
   const records=read()
   return records.some(t=>sameChoice(t,record))&&write(records.filter(t=>!sameChoice(t,record)))
 }
 return {read,save,watch,remove}
}

export function validTable(t){
 if(!t||typeof t!=='object'||Array.isArray(t))return false
 const pairs=Object.entries(t)
 return !!pairs.length&&pairs.length<=300&&pairs.every(([n,c])=>validTitle(n)&&validCount(c))
}

// Compare the exact adjacent week, even if a visitor skips a few weeks.
// A missing table is not a zero. Only a verified complete table can establish absence.
export function follow(record,feed,history=[]){
 if(!valid(record))return null
 const target=nextWeek(record.week)
 const weeks=feed?.version===1&&Array.isArray(feed.weeks)?feed.weeks:[]
 const tables=weeks.filter(w=>validWeek(w?.week)&&validTable(w.counts?.[record.id]))
 const pending={target,after:null,latest:null,picks:[]}
 const newer=tables.filter(w=>w.week>=target).sort((a,b)=>a.week.localeCompare(b.week))
 if(!newer.length)return pending
 const {id,name}=record
 const count=t=>Object.hasOwn(t,name)?t[name]:0
 const row=newer.find(w=>w.week===target)
 const last=newer.at(-1),table=last.counts[id]
 const seen=new Set(history.filter(t=>t.watched&&t.id===id).map(t=>t.name))
 seen.add(name)
 const picks=Object.entries(table).filter(([s,n])=>n>=2&&!seen.has(s))
  .sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ko')).slice(0,3)
 return {target,after:row?count(row.counts[id]):null,latest:{week:last.week,count:count(table)},picks}
}
