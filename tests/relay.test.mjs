import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chooseReply,readRelay,relayCard} from '../src/relay.mjs'
import {inspect} from '../src/note.mjs'

const a={name:'헤어질 결심',terms:[{word:'박찬욱'}]}
const b={name:'살인의 추억',terms:[{word:'형사'}],focus:{terms:[{word:'연쇄'}]}}
const c={name:'국제시장',terms:[{word:'아버지'}]}
const parse=query=>readRelay(new URLSearchParams(query),b)
test('prefer a measured term on another card by rate, then deck order',()=>{
 const withHits=(card,count,total)=>({...card,echoes:[{word:'안개',count}],total})
 const line='바닷가의 안개 속에서 만난 사람'
 assert.deepEqual(chooseReply([a,withHits(b,4,10),withHits(c,3,6)],0,line),{index:2,word:'안개'})
 assert.deepEqual(chooseReply([a,withHits(b,5,10),withHits(c,3,6)],0,line),{index:1,word:'안개'})
})

test('choose the fragment first, skip conflicts and wrap without replaying the same card',()=>{
 const text='바닷가의 안개 속에서 형사가 찾는 여자'
 const reply={index:1,word:'바닷가'}
 assert.deepEqual(chooseReply([a,b,c],0,text),reply)
 assert.deepEqual(chooseReply([a,b,c],0,text.normalize('NFD')),reply)
 assert.deepEqual(chooseReply([a,b,c],0,'형사가 안개 속에서 찾는 여자'),{index:2,word:'형사'})
 assert.deepEqual(chooseReply([a,b,c],0,'연쇄 사건의 범인'),{index:2,word:'연쇄'})
 assert.deepEqual(chooseReply([a,b,c],2,'안개 속에 숨은 사람'),{index:0,word:'안개'})
 assert.deepEqual(chooseReply([a,b],0,'형사가 바닷가에서'),reply)
 assert.deepEqual(chooseReply([a,b],0,'가가가가 해바라기씨앗'),{index:1,word:'해바라기'})
})

test('no eligible word or different card ends a relay safely',()=>{
 for(const args of [[[],0,'안개'],[[a],0,'안개'],[[a,{...a}],0,'안개'],[[a,b],0,'형사'],[[a,b],0,'a b 123'],[[a,b],0,'가가가'],[[a,b],-1,'안개'],[[a,b],0,null],[[a,b],0,'글자'.repeat(41)]]){
   assert.equal(chooseReply(...args),null)
 }
})

test('plain links default to turn one, only one complete canonical pair is allowed',()=>{
 assert.deepEqual(parse('w=week&set=film&hint=abc'),{word:'',depth:1})
 for(const depth of [2,9,10,99])assert.deepEqual(parse('ban=안개&depth='+depth),{word:'안개',depth})
 for(const depth of ['','0','1','02','-1','2.0','2e1','2 ','100','2%0A'])assert.equal(parse('ban=안개&depth='+depth),null)
 for(const query of ['ban=안개','depth=2','ban=안개&ban=안개&depth=2','ban=안개&depth=2&depth=3'])assert.equal(parse(query),null)
})

test('reject title and either word set in both directions, including normalized spelling',()=>{
 for(const word of ['','강','강강','강강강강','기차역에서','안개!','안 개','A강','살인의','의추억','형사','형사님','연쇄'])assert.equal(parse('ban='+word+'&depth=2'),null)
 const card={name:'산과 바다',terms:[{word:'안.개'.normalize('NFD')}]}
 for(const word of ['과바','안개','안개꽃'])assert.equal(relayCard(card,word),card)
})

test('append only a new word, leaving the original data and hit counts unchanged',()=>{
 const result=relayCard(b,'안개')
 assert.deepEqual(result.terms,[{word:'형사'},{word:'안개'}])
 assert.deepEqual(b.terms,[{word:'형사'}])
 assert.equal(relayCard(result,'안개'),result)
 assert.deepEqual(inspect(result,'희뿌연 안. 개가 내린 아침').hits,['안개'])
})
