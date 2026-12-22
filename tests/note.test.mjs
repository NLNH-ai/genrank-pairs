import {test} from 'node:test'
import assert from 'node:assert/strict'
import {inspect,stamps,readNote} from '../src/note.mjs'
const card={name:'헤어질 결심',terms:[{word:'박찬욱'}]}
const data={film:{week:'week',cards:[card]}}
test('existing links use basic words, selected mode survives sharing',()=>{
 const link='#set=film&w=week&n=0&hint=박찬욱의영화야'
 const decks={film:{week:'week',cards:[{...card,focus:{terms:[{word:'연출'}]}}]}}
 assert.equal(readNote(link,decks),null)
 assert.equal(readNote(link+'&mode=focus',decks).card.terms[0].word,'연출')
 assert.equal(readNote(link+'&mode=focus',data),null)
})
test('clues reject empty noise, answer, spaced forbidden words and stale links',()=>{
 for(const s of ['','가가가가가가가','박. 찬 욱인데','헤어질결심을 했어','가나다'.repeat(28)])assert.equal(inspect(card,s).ok,false)
 const link='#set=film&w=week&n=0&hint=안개가내리는바다'
 assert.equal(readNote(link,data).text,'안개가내리는바다')
 for(const s of ['#',link.replace('week','old'),link.replace('n=0','n=9'),link+'박찬욱',link.replace('film','__proto__')])assert.equal(readNote(s,data),null)
})
test('streaks cannot be increased by replaying a day',()=>{
 assert.deepEqual(stamps([1,3,5,6,6,7,8,-900],7),{streak:3,week:[true,false,true,false,true,true,true],days:[1,3,5,6,7]})
})
