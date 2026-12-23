import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {audit,consensus} from '../src/consensus.mjs'

const {items}=JSON.parse(readFileSync('examples/matinee.json','utf8')).levels[0]
const {names,prior}=JSON.parse(readFileSync('examples/rewind.json','utf8'))
const ballots=[['극한직업','담보'],['국제시장','담보']]
const titles=films=>films.map(t=>t.name)

test('a film everyone chose ranks fourth despite appearing in only two answers',()=>{
 assert.deepEqual(titles(items),names)
 const original=structuredClone({items,ballots,prior})
 const report=consensus(items,ballots,prior)
 assert.deepEqual({items,ballots,prior},original)
 const {people,films,top,joint,seats,reachable,together,split,history}=report
 assert.deepEqual([people,reachable,together,split],[2,4,2,2])
 assert.deepEqual(films[0],{name:'담보',mask:48,count:2,votes:2,rank:4})
 assert.deepEqual(titles(joint),['담보'])
 assert.deepEqual(titles(top),['국제시장','극한직업','마당을 나온 암탉'])
 assert.deepEqual(top.map(t=>t.votes),[1,1,0])
 assert.deepEqual(films.map(t=>t.rank),[4,1,1,4,4,1,4,4])
 assert.deepEqual(seats.map(s=>s.kind),['miss','split','miss','split','together','together'])
 assert.deepEqual(seats[1],{kind:'split',names:['극한직업','국제시장'],covered:2,shared:[]})
 assert.deepEqual(seats[5],{kind:'together',names:['극한직업','국제시장','담보'],covered:2,shared:['담보']})
 assert.deepEqual(history,[
   {week:'2026-12-13',reachable:3,together:1,split:2},
   {week:'2026-12-06',reachable:4,together:1,split:3}
 ])
 assert.deepEqual(consensus(items,[...ballots].reverse(),prior),report)
})

test('equal family votes respect alphabetical order, even if AI frequencies differ',()=>{
 const {joint,films,reachable,together,split,history}=consensus(items,[['기적'],['마당을 나온 암탉']])
 assert.deepEqual(titles(films.slice(0,2)),['기적','마당을 나온 암탉'])
 assert.deepEqual([reachable,together,split],[1,0,1])
 assert.deepEqual(joint,[])
 assert.deepEqual(history,[])
})

test('one or six identical ballots can share several titles in one answer, counted once',()=>{
 for(const people of [1,6]){
   const picks=['국제시장','극한직업','담보']
   const result=consensus(items,Array(people).fill(picks),[{week:'2026-12-06',masks:items.map(()=>0)}])
   assert.deepEqual([result.reachable,result.together,result.split],[4,4,0])
   assert.equal(result.joint.length,3)
   assert.equal(result.seats[5].shared.length,3)
   assert.equal(result.seats[5].covered,people)
   assert.deepEqual(result.history,[{week:'2026-12-06',reachable:0,together:0,split:0}])
 }
 const miss=consensus(items,[['국제시장','극한직업'],['담보'],['국제시장']]).seats[1]
 assert.deepEqual(miss,{kind:'miss',names:['극한직업','국제시장'],covered:2,shared:[]})
})

test('write-ins can win without a measured mention, rank or inferred AI top position',()=>{
 const write={name:'직접 쓴 제목',mask:0,count:0}
 const report=consensus([...items,write],[[write.name,'극한직업'],[write.name,'국제시장']],
   [{week:prior[0].week,masks:[...prior[0].masks,1]}])
 assert.deepEqual(report.joint,[{...write,votes:2,rank:null}])
 assert.deepEqual([report.reachable,report.split,report.together],[3,3,0])
 assert.equal(report.history[0].together,1)
 assert.equal(report.top.length,3)
 const solo=consensus([write],[[write.name]])
 assert.deepEqual(solo.top,[])
 assert.equal(solo.reachable,0)
 assert.throws(()=>consensus([{...write,mask:1}],[[write.name]]),/횟수/)
 assert.throws(()=>audit([...items,write]),/좌석/)
})

test('every possible pair of two-film ballots is verified against the six answer sets each week',()=>{
 const pairs=names.flatMap((a,i)=>names.slice(i+1).map(b=>[a,b]))
 const weeks=[items.map(t=>t.mask),...prior.map(w=>w.masks)]
 const rows=weeks.map(masks=>Array.from({length:6},(_,i)=>new Set(names.filter((_,j)=>masks[j]&(1<<i)))))
 let disjoint=0
 const falseMatches=weeks.map(()=>0)
 assert.equal(pairs.length,28)
 for(const a of pairs)for(const b of pairs){
   const common=a.filter(t=>b.includes(t))
   const report=consensus(items,[a,b],prior)
   if(!common.length)disjoint++
   for(const [i,result] of [report,...report.history].entries()){
     const reachable=rows[i].filter(row=>a.some(t=>row.has(t))&&b.some(t=>row.has(t))).length
     const together=rows[i].filter(row=>common.some(t=>row.has(t))).length
     assert.deepEqual([result.reachable,result.together,result.split],[reachable,together,reachable-together])
     if(!common.length&&result.split)falseMatches[i]++
   }
 }
 // Ordered possibilities, not sampled households or predicted probabilities.
 assert.equal(disjoint,420)
 assert.deepEqual(falseMatches,[420,406,372])
 const result=audit(items,prior)
 assert.equal(result.pairs,disjoint/2)
 assert.equal(result.hit,falseMatches[0]/2)
 assert.deepEqual(result.prior,prior.map(({week},i)=>({week,hit:falseMatches[i+1]/2})))
 assert.deepEqual(result.without,[210,210,209,209,210,190])
})

test('audit counts three partitions per quartet, even with identical masks and missing weeks',()=>{
 for(let n=4;n<=12;n++){
   const choices=Array.from({length:n},(_,i)=>({name:'영화'+i,count:1,mask:4}))
   const pairs=n*(n-1)*(n-2)*(n-3)/8
   assert.deepEqual(audit(choices),{pairs,hit:pairs,prior:[],without:[pairs,pairs,0,pairs,pairs,pairs]})
 }
 const separate=Array.from({length:4},(_,i)=>({name:'영화'+i,count:1,mask:1<<i}))
 assert.deepEqual(audit(separate),{pairs:3,hit:0,prior:[],without:[0,0,0,0,0,0]})
 for(const list of [null,items.slice(0,3),Array(13)])assert.throws(()=>audit(list),/4~12/)
 assert.throws(()=>audit(items,[{week:prior[0].week,masks:[]}]),/좌석/)
})

test('unknown, duplicate, missing or excessive choices are never counted',()=>{
 for(const picks of [null,[],Array(7).fill(['담보']),Array(1),[[]],[null],[['담보','담보']],[names.slice(0,4)]])
   assert.throws(()=>consensus(items,picks),/명|사람/)
 for(const choice of [Array(1),['무효'],[null],['toString']])assert.throws(()=>consensus(items,[choice]),/목록/)
})

test('invalid measurements and misaligned or duplicate weeks cannot silently change results',()=>{
 const first=items[0]
 for(const list of [null,[],Array(1),[first,first],[{...first,name:' '}],[{...first,name:'<x>'}]])
   assert.throws(()=>consensus(list,ballots),/영화/)
 for(const mask of [-1,0,64,3.5,'4'])assert.throws(()=>consensus([{...first,mask}],ballots),/좌석/)
 assert.throws(()=>consensus([{...first,count:1}],ballots),/횟수/)
 const row=prior[0]
 for(const weeks of [null,Array(1),[row,row],[{...row,week:'2026-02-30'}]])
   assert.throws(()=>consensus(items,ballots,weeks),/비교/)
 for(const masks of [null,[],Array(items.length),...[-1,64,'3',1.5].map(m=>items.map(()=>m))])
   assert.throws(()=>consensus(items,ballots,[{...row,masks}]),/좌석/)
})
