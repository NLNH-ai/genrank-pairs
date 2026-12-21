import test from 'node:test'
import assert from 'node:assert/strict'
import {makeBoards,solve,score,pick,bestExchange,lockPair} from '../src/game.mjs'
import {fetchPacks} from '../src/api.mjs'
import {fixture,examples} from '../scripts/practice.mjs'
const board=examples().food.boards[0]
test('strongest pair may exclude the best matching',()=>{
 const b={weights:[[0,10,9,0,0,0],[10,0,0,8,0,0],[9,0,0,1,0,0],[0,8,1,0,0,0],[0,0,0,0,0,2],[0,0,0,0,2,0]]}
 assert.equal(lockPair(b).ceiling,13)
 assert.equal(solve(b).best,19)
 assert.equal(lockPair(b,[0,2]).ceiling,19)
 assert.throws(()=>lockPair(b,[1,1]))
})
test('one exchange improves two pairs and leaves one intact',()=>{
 const pairs=[[0,1],[2,3],[4,5]]
 const {gain,next}=bestExchange(board,pairs)
 assert.equal(gain,(26+20)-(10+6))
 assert.equal(score(board,next),score(board,pairs)+gain)
 assert.deepEqual(pairs,[[0,1],[2,3],[4,5]])
 assert.equal(bestExchange(board,solve(board).optimal),null)
 assert.throws(()=>bestExchange(board,[]))
})
test('evidence uses both edge directions',()=>{
 const g=fixture('food')
 const week='2026-12-20'
 g.window.to_week=week
 g.edges=g.edges.map(e=>({...e,surfaces:1,questions:1}))
 const b=makeBoards(g,week)[0]
 assert.deepEqual(b.evidence[0][4],{surfaces:1,questions:1})
 assert.deepEqual(b.evidence[0][4],b.evidence[4][0])
 assert.throws(()=>makeBoards({...g,edges:g.edges.concat(g.edges[0])},week))
})
test('all matchings, ties and optimal score',()=>{
 const flat={weights:Array.from({length:6},()=>Array(6).fill(2))}
 assert.equal(solve(flat).ties,15)
 const {best,optimal}=solve(board)
 assert.equal(score(board,optimal),best)
 assert.equal(solve(board,optimal).rank,1)
 assert.throws(()=>score(board,[[0,1],[1,2]]))
 assert.throws(()=>score(board,[[6,3]]))
})
test('remove, cancel, pair',()=>{
 const init={first:null,pairs:[]},one=pick(init,0)
 assert.deepEqual(pick(one,0),init)
 const two=pick(one,1)
 assert.deepEqual(two.pairs,[[0,1]])
 assert.deepEqual(pick(two,1),init)
})
test('boards have six distinct names and retain exact source counts',()=>{
 const g=fixture('food')
 const boards=makeBoards(g,'practice')
 assert.equal(boards.length,5)
 assert.deepEqual(boards,makeBoards(g,'practice'))
 for(const b of boards){
  assert.equal(new Set(b.names).size,6)
  const [a,c]=b.names.map(n=>g.nodes.find(v=>v.name===n).id)
  assert.equal(b.weights[0][1],g.edges.find(e=>e.a===Math.min(a,c)&&e.b===Math.max(a,c)).answers)
 }
 assert.throws(()=>makeBoards(g,'bad'))
 assert.throws(()=>makeBoards({...g,edges:[]},'practice'))
 assert.throws(()=>makeBoards({...g,edges:[{a:0,b:1,answers:-1}]},'practice'))
 assert.throws(()=>makeBoards({...g,edges:g.edges.map(e=>({...e,answers:1}))},'practice'))
})
test('refresh once per completed week and never return secrets',async()=>{
 let calls=0
 const week='2026-12-20'
 const request=async url=>{
   calls++
   const payload=url.includes('/runs')?{runs:[{status:'completed',week_start:week}]}:
   {...fixture('play'),category:{key:url.split('/')[6]},window:{to_week:week,from_week:'2026-11-29'}}
   return Response.json(payload)
 }
 const key='grk_dummy'
 const data=await fetchPacks(key,{},request)
 assert.equal(calls,4)
 assert.equal(JSON.stringify(data).includes(key),false)
 assert.deepEqual(await fetchPacks(key,data,request),data)
 assert.equal(calls,5)
 await assert.rejects(fetchPacks(''))
 for(const req of [()=>{throw Error('private')},()=>new Response('',{status:429}),()=>new Response('x'),()=>Response.json({runs:[]})])
  await assert.rejects(fetchPacks(key,{},req),err=>!err.message.includes('private'))
})
