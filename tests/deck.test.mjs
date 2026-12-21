import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clues,createDeck,deal} from '../src/deck.mjs'
test('count distinct answers and include a complementary clue',()=>{
 const rows=['a b c','a b c','d','a b','b'].map(body=>({names:['x'],body,slug:'q'}))
 const r=clues('x','a b c d',rows)
 assert.equal(r.base,4)
 assert.equal(r.covered,5)
 assert.deepEqual(r.terms.map(t=>t.word),['b','a','d'])
 assert.deepEqual(r.sources,['q'])
 assert.equal(clues('x','a b',rows),null)
 assert.equal(clues('z','a b c',rows),null)
})
test('deal without duplicates, missed words first, no raw answers in cards',()=>{
 const deck=createDeck('film',[{slug:'q',responses:Array(5).fill({names:['기생충','명량'],body:'아카데미 봉준호 작품상 이순신 최민식 해전 private'})}])
 assert.equal(deck.length,2)
 assert.ok(!JSON.stringify(deck).includes('private'))
 assert.equal(deal(deck,['명량'],()=>.7)[0].name,'명량')
 assert.deepEqual(deal([],[]),[])
})
