import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dailyPair,mission} from '../src/daily.mjs'
import {koreaDay} from '../src/letters.mjs'

const full=day=>({day,film:true,play:true})
test('both daily cards advance at midnight in Korea, wrapping each deck independently',()=>{
 const before=koreaDay(Date.parse('2026-12-22T23:59:59.999+09:00'))
 const after=koreaDay(Date.parse('2026-12-23T00:00:00+09:00'))
 assert.deepEqual(dailyPair(before),{film:before%11,play:before%10})
 assert.deepEqual(dailyPair(after),{film:(before+1)%11,play:(before+1)%10})
 assert.deepEqual(dailyPair(12,{film:3,play:5}),{film:0,play:2})
 assert.deepEqual(dailyPair(-1,{film:1,play:3}),{film:0,play:2})
 assert.deepEqual(dailyPair(110),dailyPair(0))
})

test('invalid day numbers and empty decks cannot generate a card or a stamp',()=>{
 for(const day of [null,'7',NaN,Infinity,1.5]){
   assert.throws(()=>dailyPair(day),RangeError)
   assert.throws(()=>mission([],day,'film'),RangeError)
 }
 for(const sizes of [null,{}, {film:0,play:4},{film:4,play:1.5}])assert.throws(()=>dailyPair(5,sizes),RangeError)
})

test('two distinct themes complete the pair, replays do not add stamps',()=>{
 const initial=mission(null,10)
 assert.deepEqual(initial.days,[])
 assert.equal(initial.count,0)
 assert.equal(initial.streak,0)
 assert.deepEqual(initial.week,Array.from({length:7},(_,i)=>({day:i+4,film:false,play:false})))
 for(const [first,second] of [['film','play'],['play','film']]){
   const one=mission([],10,first)
   assert.equal(one.count,1)
   assert.equal(one.complete,false)
   assert.equal(one.week[6][first],true)
   assert.equal(one.week[6][second],false)
   assert.deepEqual(mission(one.days,10,first),one)
   const both=mission(one.days,10,second)
   assert.deepEqual(both.days,[full(10)])
   assert.equal(both.count,2)
   assert.equal(both.complete,true)
   assert.equal(both.streak,1)
   assert.deepEqual(mission(both.days,10,first),both)
   assert.equal(one.days[0][second],false)
 }
})

test('a missing or partial day breaks the streak only after midnight',()=>{
 const days=[full(30),full(31)]
 assert.equal(mission(days,32).streak,2)
 const half=mission(days,32,'play')
 assert.equal(half.streak,2)
 assert.equal(mission(half.days,32,'film').streak,3)
 assert.equal(mission(days,33).streak,0)
 assert.equal(mission(half.days,33).streak,0)
 assert.equal(mission([...half.days,full(33)],33).streak,1)
})

test('discard malformed records and unrecognized fields, merge duplicate stamps without mutation',()=>{
 const saved=Object.freeze({day:9,film:true,play:false,hint:'never persist this'})
 const mixed=[null,false,10,{},full('7'),full(8.5),full(11),full(-355),{day:10,film:'yes',play:true},
   {day:10,film:false,play:false},saved,full(8),{day:9,film:false,play:true}]
 const clean=mission(mixed,10,'__proto__')
 assert.deepEqual(clean.days,[full(8),full(9)])
 assert.equal(clean.streak,2)
 assert.equal(clean.count,0)
 assert.deepEqual(mission({day:10},10),mission([],10))
 assert.deepEqual(clean.week.slice(4,6),clean.days)
})

test('history and streak are capped at the last 365 days',()=>{
 const long=mission(Array.from({length:500},(_,i)=>full(i)),499)
 assert.equal(long.days.length,365)
 assert.equal(long.days[0].day,135)
 assert.equal(long.streak,365)
 assert.deepEqual(long.week,long.days.slice(-7))
})
