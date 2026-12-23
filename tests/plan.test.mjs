import {test} from 'node:test'
import assert from 'node:assert/strict'
import {decide,invitation} from '../src/plan.mjs'

const cards=[
 {name:'헤어질 결심',total:10},
 {name:'살인의 추억',total:12},
 {name:'기생충',total:16},
 {name:'올드보이',total:11},
 {name:'극한직업',total:11}
]
const reel=Object.freeze([0,4,1])

test('two different vetoes leave exactly the unopposed title, regardless of counts or order',()=>{
 for(const first of reel)for(const second of reel){
   if(first===second)continue
   const index=reel.find(i=>i!==first&&i!==second)
   assert.deepEqual(decide(cards,reel,first,second),{index,reason:'only',remaining:[index]})
 }
})

test('shared veto compares the other two counts, breaking equal counts in reel order',()=>{
 assert.deepEqual(decide(cards,reel,1,1),{index:0,reason:'rare',remaining:[0,4]})
 assert.deepEqual(decide(cards,[4,1,0],1,1),{index:0,reason:'rare',remaining:[4,0]})
 assert.deepEqual(decide(cards,[4,0,3],0,0),{index:4,reason:'tie',remaining:[4,3]})
})

test('reject malformed or repeated titles, cards outside the reel, invalid votes and bad counts',()=>{
 for(const frames of [null,{},[],[0,4],[0,4,0],[0,4,1,3],[0,4,8],[0,4,-1],[0,4,1.2],[0,4,'1'],[0,4,,]]){
   assert.equal(decide(cards,frames,0,4),null)
 }
 for(const vote of [null,undefined,'0',2,NaN])assert.equal(decide(cards,reel,vote,0),null)
 assert.equal(decide(null,reel,0,1),null)
 for(const bad of [null,{},cards[1],{name:'',total:5},{name:'<img>',total:10},
   ...[0,-1,'10',1.2,NaN,Infinity].map(total=>({name:'다른 영화',total}))]){
   assert.equal(decide([bad,...cards.slice(1)],reel,4,1),null)
 }
})

test('chat text can omit the time, or use the exact Korean date and weekday independent of device zone',()=>{
 const movie='우리 둘이 고른 영화 〈극한직업〉, 같이 볼래?'
 assert.equal(invitation('film','극한직업'),movie)
 assert.equal(invitation('play','Blokus',''),'우리 둘이 고른 보드게임 〈Blokus〉, 한 판 할래?')
 assert.equal(invitation('film','극한직업','2026-12-26T19:30'),movie+'\n2026년 12월 26일(토) 19:30 (한국 시간)')
 assert.match(invitation('play','펭귄 얼음 깨기','2028-02-29T00:01'),/2월 29일\(화\) 00:01/)
})

test('fail closed on injected chat lines, invalid times and impossible calendar days',()=>{
 for(const field of [null,0,'no','2026-02-29T18:00','2026-11-31T23:59','2026-01-01T24:00',
   '0000-01-01T00:00','2027-14-01T00:00','2027-01-01T00:00Z','2026-12-26T19:30\nextra']){
   assert.equal(invitation('film','헤어질 결심',field),null)
 }
 for(const title of [null,7,'',' ','영화\n위조','a'.repeat(81),'〈위조〉','<script>','https://invalid.example']){
   assert.equal(invitation('film',title),null)
 }
 assert.equal(invitation('other','기생충'),null)
})
