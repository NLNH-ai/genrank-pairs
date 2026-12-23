import {test} from 'node:test'
import assert from 'node:assert/strict'
import {investigate,guesses} from '../src/detective.mjs'
import {clues} from '../src/deck.mjs'

function sample(other,total=3){
 const response={names:['x'],body:'a b c d',slug:'q'}
 const rows=[...Array(3).fill(response),...Array(other).fill({...response,names:[],body:'a a b'})]
 if(total>3)rows.push({...response,body:'none'})
 return {...clues('x','a b c d',rows),folds:[]}
}
test('three matches in a row count once, even if the name is missing',()=>{
 const {lead,full,noisy}=investigate([sample(4)])
 assert.equal(full,1)
 assert.equal(noisy,1)
 assert.equal(lead.basic.hits,3)
 assert.equal(lead.basic.flagged,7)
 assert.equal(lead.basic.share,3/7)
 assert.equal(lead.focus,null)
})
test('keep the topic denominator separate, omit incomplete coverage and strict ties from the headline',()=>{
 const partial=sample(9,4)
 const items=[partial,sample(3),sample(4)]
 const {full,noisy,lead,cases}=investigate(items)
 assert.deepEqual([full,noisy,lead.index],[2,1,1])
 assert.equal(cases[0].basic.hits,3)
 assert.equal(cases[0].total,4)
 assert.equal(investigate([partial]).lead.index,0)
 assert.deepEqual(investigate([{total:0},{total:1,covered:0}]),{full:0,noisy:0,cases:[],lead:undefined})
})
test('feature largest share gain without erasing the held-out tradeoff',()=>{
 const strong=sample(9)
 strong.focus={terms:[{word:'new'}],hits:[1,1,1],other:1}
 strong.folds=[{regular:3,focus:1,total:3}]
 const {lead}=investigate([sample(4),strong])
 assert.equal(lead.index,1)
 assert.equal(lead.gain,.5)
 assert.deepEqual(lead.basic.held,{hit:3,total:3})
 assert.deepEqual(lead.focus.held,{hit:1,total:3})
 assert.deepEqual(lead.focus.words,['new'])
})
test('offer three feasible counts with exactly one correct choice for real deck sizes',()=>{
 for(let flagged=3;flagged<=48;flagged++)for(let hits=1;hits<=flagged;hits++){
   const options=guesses({hits,flagged})
   assert.equal(options.length,3)
   assert.equal(new Set(options).size,3)
   assert.ok(options.includes(hits))
   assert.ok(options.every(v=>v>0&&v<=flagged))
 }
})
