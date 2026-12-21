import test from 'node:test'
import assert from 'node:assert/strict'
import {exchange,readChallenge,discovery,spotlight,opening} from '../src/rescue.mjs'
import {solve,score} from '../src/game.mjs'
import {preparePacks,categories} from '../src/api.mjs'
const b={weights:[[0,10,9,0,0,0],[10,0,0,8,0,0],[9,0,0,1,0,0],[0,8,1,0,0,0],[0,0,0,0,0,2],[0,0,0,0,2,0]]}
const pairs=[[0,1],[2,3],[4,5]]
test('two different pairs exchange, no accidental mutation',()=>{
 assert.equal(score(b,exchange(pairs,1,2)),19)
 assert.equal(score(b,pairs),13)
 assert.equal(exchange(pairs,0,1),null)
 assert.equal(exchange(pairs,6,1),null)
})
test('share links require a permutation with room to improve',()=>{
 assert.deepEqual(readChallenge(b,'012345'),pairs)
 for(const bad of ['01234','012340','012346','130245','abcdef'])assert.equal(readChallenge(b,bad),null)
 assert.deepEqual(opening(b,pairs),{start:13,goal:19,pairs})
 assert.equal(opening(b,solve(b).optimal),null)
})
test('a featured board has a verifiable one-exchange discovery',()=>{
 assert.equal(discovery(b).gain,6)
 const flat={weights:Array.from({length:6},(_,i)=>Array.from({length:6},(_,j)=>i===j?0:2))}
 assert.deepEqual(spotlight([flat,b]),{index:1,traps:1})
 assert.deepEqual(spotlight([flat]),{index:0,traps:0})
})
test('publication preserves a complete set on service outages only',async()=>{
 const key='grk_test'
 const week='2026-12-20'
 const cache=Object.fromEntries(Object.entries(categories).map(([id,[,slug]])=>[id,{
  slug,version:3,week,boards:[{...b,names:['a','b','c','d','e','f']}]
 }]))
 const empty=async()=>Response.json({runs:[]})
 const ready=async()=>Response.json({runs:[{week_start:week,status:'completed'}]})
 assert.equal((await preparePacks(key,cache,ready)).status,'ok')
 assert.equal((await preparePacks(key,cache,empty)).status,'empty')
 assert.equal((await preparePacks(key,cache,async()=>{throw Error()})).status,'slow')
 assert.equal((await preparePacks(key,cache,async()=>new Response(null,{status:503}))).status,'failed')
 await assert.rejects(preparePacks(key,cache,async()=>new Response(null,{status:401})))
 await assert.rejects(preparePacks(key,{food:cache.food},empty))
 await assert.rejects(preparePacks('',cache,empty))
})
