import {test} from 'node:test'
import assert from 'node:assert/strict'
import {inboxList,todaysNote} from '../src/inbox.mjs'

const cards=['명량','올드보이','국제시장'].map(name=>({name,total:4,terms:[{word:'바다'}],echoes:[{word:'최민식',count:2}]}))
test('starter notes require a valid clue and a measured handoff on another card',()=>{
 assert.deepEqual(inboxList([]),[])
 assert.deepEqual(inboxList(cards).map(n=>n.index),[1,0])
 assert.deepEqual(inboxList(cards.map(c=>({...c,echoes:[]}))),[])
 assert.deepEqual(inboxList(cards.map(c=>({...c,terms:[{word:'최민식'}]}))),[])
})
test('the same three choices are available all day and the next note rotates',()=>{
 const deck={cards,inbox:inboxList(cards),week:'week'}
 assert.equal(todaysNote(deck,NaN),null)
 assert.equal(todaysNote({cards},22),null)
 for(const day of [0,1,2]){
   const note=todaysNote(deck,day)
   assert.equal(note.choices[day],note.card.name)
   assert.equal(new Set(note.choices).size,3)
   assert.deepEqual(note,todaysNote(deck,day))
   assert.notEqual(note.text,todaysNote(deck,day+1).text)
 }
})
