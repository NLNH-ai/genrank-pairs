import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clues,createDeck,deal,tally} from '../src/deck.mjs'
test('tie breaker reduces off-target overlap without losing coverage',()=>{
 const rows=['a b c d','a b c d','a b c d'].map(body=>({body,names:['x'],slug:'q'}))
 const r=clues('x','a b c d',[...rows,{names:['y'],body:'a a',slug:'q'}])
 assert.deepEqual([r.combinations,r.other,r.focus.other,r.otherTotal],[4,1,0,1])
 assert.equal(r.focus.hits.filter(Boolean).length,r.covered)
 assert.equal(clues('x','a b c d',rows).focus,null)
})
test('relearn vocabulary per question, omit folds without enough training data',()=>{
 const group=(slug,body)=>({slug,responses:Array(3).fill({names:['명량'],body})})
 const a=group('a','이순신 김한민 최민식')
 const b=group('b','역대 흥행 해전')
 const [card]=createDeck('film',[a,b])
 assert.equal(card.covered,6)
 assert.deepEqual(tally(card),{hit:0,total:6})
 assert.deepEqual(tally(card,'focus'),{hit:0,total:6})
 assert.deepEqual(createDeck('film',[a])[0].folds,[])
})
test('count distinct answers and include a complementary clue',()=>{
 const rows=['a b c','a b c','d','a b','b'].map(body=>({names:['x'],body,slug:'q'}))
 const r=clues('x','a b c d',rows)
 assert.equal(r.base,4)
 assert.equal(r.covered,5)
 assert.deepEqual(r.echoes,[])
 assert.deepEqual(r.terms.map(t=>t.word),['b','a','d'])
 assert.deepEqual(r.sources,['q'])
 assert.equal(clues('x','a b',rows),null)
 assert.equal(clues('z','a b c',rows),null)
})
test('relay clues count answers, not repetitions, and exclude existing words',()=>{
 const rows=['수사 형사 추적 사건 사건','수사 형사 추적','수사 형사 추적'].map(body=>({body,names:['영화'],slug:'q'}))
 assert.deepEqual(clues('영화','수사 형사 추적 사건',rows).echoes,[{word:'사건',count:1}])
})
test('deal without duplicates, missed words first, no raw answers in cards',()=>{
 const deck=createDeck('film',[{slug:'q',responses:Array(5).fill({names:['기생충','명량'],body:'아카데미 봉준호 작품상 이순신 최민식 해전 private'})}])
 assert.equal(deck.length,2)
 assert.ok(!JSON.stringify(deck).includes('private'))
 assert.equal(deal(deck,['명량'],()=>.7)[0].name,'명량')
 assert.deepEqual(deal([],[]),[])
})
