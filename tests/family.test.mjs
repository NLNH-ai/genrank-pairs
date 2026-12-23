import {test} from 'node:test'
import assert from 'node:assert/strict'
import {collection,nextWeek,follow} from '../src/family.mjs'
import {reminder} from '../src/showtime.mjs'

test('비교일 일정에 개인 표나 영화 제목을 넣지 않는다',()=>{
 const url='https://example.org/#familyShelf'
 assert.match(reminder('2026-12-27',url,0),/DTSTART:20261230T103000Z/)
 assert.equal(reminder('2026-12-27',url,Date.parse('2027-01-01')),null)
 assert.equal(reminder('2026-12-27','http://localhost',0),null)
 assert.equal(reminder('2026-13-99',url,0),null)
})

const sample={week:'2026-12-13',id:'family',name:'극한직업',names:['수상한 그녀','극한직업','국제시장'],count:4,watched:false}
const row=(table,week='2026-12-20')=>({week,counts:{family:table}})
const feed=(...weeks)=>({version:1,weeks})
function mock(){
 let raw
 return {getItem:()=>raw,setItem:(k,v)=>{raw=v},removeItem:()=>{raw=null}}
}

test('직접 입력한 한 편이 이번 주에 없었어도 다음 주와 비교한다',()=>{
 const store=mock(),saved=collection(()=>store)
 const pick={...sample,name:'우리 집 영화',names:['우리 집 영화'],count:0}
 assert.equal(saved.save(pick),true)
 assert.equal(follow(saved.read()[0],feed(row({'우리 집 영화':2}))).after,2)
 assert.equal(saved.save({...sample,count:0}),false)
})

test('영화와 조합만 보관하고 중복과 낡은 기록을 정리한다',()=>{
 const store=mock(),lib=collection(()=>store)
 assert.equal(lib.save({...sample,phone:'excluded',votes:[1],when:'excluded'}),true)
 assert.deepEqual(lib.read(),[sample])
 assert.ok(lib.watch(sample))
 assert.ok(lib.save(sample))
 assert.ok(lib.save({...sample,names:[sample.name]}))
 assert.deepEqual(lib.read(),[{...sample,watched:true}])
 assert.ok(!lib.save({...sample,count:7}))
 assert.ok(lib.remove(sample))
 assert.equal(store.getItem(),null)
 assert.ok(!lib.remove(sample))
 assert.ok(!lib.watch(sample))
 for(let n=0;n<25;n++)lib.save({...sample,name:String(n),names:[String(n)]})
 assert.equal(lib.read().length,24)
 assert.equal(lib.read().at(-1).name,'1')
})

test('저장소가 차단되거나 자료가 손상되어도 읽기 및 투표는 계속된다',()=>{
 const lib=collection(()=>{throw Error('disabled')})
 assert.deepEqual(lib.read(),[])
 assert.equal(lib.save(sample),false)
 const store=mock()
 for(const invalid of ['{','{}','[false,null]']){
   store.setItem('',invalid)
   assert.deepEqual(collection(()=>store).read(),[])
 }
 assert.equal(nextWeek('2026-12-27'),'2027-01-03')
 assert.equal(nextWeek('2026-02-31'),null)
 assert.equal(follow({},feed()),null)
 assert.equal(follow({...sample,names:['영화','영화','극한직업']},feed()),null)
})

test('같은 영화 제목을 바로 다음 주와 대조하고 1회, 0회와 미측정을 구별한다',()=>{
 assert.equal(follow(sample,feed(row({'극한직업':1}))).after,1)
 assert.equal(follow(sample,feed(row({'다른 영화':4}))).after,0)
 for(const data of [null,{version:2},feed(),feed(row(null)),feed(row({})),feed(row([])),feed(row({'극한직업':0})),feed(row({'극한직업':7})),feed(row({'극한직업':2},sample.week)),feed(row({'<bad>':3})),feed({week:'2026-12-20',counts:{horror:{기담:2}}})]){
   assert.equal(follow(sample,data).after,null)
 }
})

test('늦게 돌아와도 다음 주 점수와 최신 주 기록을 섞지 않고 본 작품을 뺀다',()=>{
 const latest=row({'극한직업':3,'담보':5,'완득이':3,'기적':3,'봄':1,'가':4},'2026-12-27')
 const out=follow(sample,feed(latest,row({'극한직업':2})),[{id:'family',name:'담보',watched:true}])
 assert.equal(out.after,2)
 assert.deepEqual(out.latest,{week:'2026-12-27',count:3})
 assert.deepEqual(out.picks,[['가',4],['기적',3],['완득이',3]])
 assert.equal(follow(sample,feed(latest)).after,null)
})
