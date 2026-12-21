import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dailyLetter,koreaDay,recordVote,letter} from '../src/letters.mjs'
const board={weights:Array.from({length:6},()=>Array(6).fill(0)),entities:[{answers:26},{answers:42},{answers:42}]}
board.weights[0][1]=25
board.weights[0][2]=10
board.weights[1][2]=2
test('two corresponding denominators, no extrapolation from missing counts',()=>{
 assert.deepEqual(letter(board,[0,1]).percent,[96,60])
 assert.equal(letter(board,[2,3]),null)
 assert.equal(letter({...board,entities:[]},[0,1]),null)
 assert.equal(letter({...board,entities:[{answers:2},{answers:42}]},[0,1]),null)
 assert.equal(dailyLetter({...board,entities:[]},5),null)
 assert.equal(dailyLetter(board,2).both,25)
 assert.equal(dailyLetter(board,3).both,10)
})
test('Korea date boundary and replay protection on this device',()=>{
 const a=koreaDay(Date.parse('2026-12-21T14:59:59Z'))
 assert.equal(koreaDay(Date.parse('2026-12-21T15:00:00Z')),a+1)
 const start=recordVote(null,a,0,true)
 assert.equal(recordVote(start,a,1,false),start)
 const next=recordVote(start,a+1,1,false)
 assert.deepEqual(next,{day:a+1,choice:1,correct:false,streak:2,played:2,wins:1})
 assert.equal(recordVote(next,a+3,1,true).streak,1)
})
