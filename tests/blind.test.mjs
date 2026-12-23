import assert from 'node:assert/strict'
import {test} from 'node:test'
import {title,compareBallots,saturday} from '../src/blind.mjs'
import {loadExtraFilms} from '../scripts/extra-films.mjs'
import pack from '../examples/matinee.json' with {type:'json'}
import rewind from '../examples/rewind.json' with {type:'json'}

const level=pack.levels[0]
const data={level,prior:rewind.prior,extras:await loadExtraFilms(pack.week,level,rewind)}
test('직접 쓴 한 편과 추출 0회 · 이름 일치 · 이전 주 비교',()=>{
 const check=name=>compareBallots(data,[[name],[name]])
 assert.deepEqual(check('엑시트').history.map(w=>w.together),[2,1])
 assert.equal(check('엑시트').together,0)
 assert.equal(check('미나리').together,1)
 assert.equal(check('미나리').joint[0].rank,9)
 assert.equal(check('직접 만든 영화').joint[0].rank,null)
 assert.equal(check('직접 만든 영화').reachable,0)
 assert.equal(check('기적').history.length,2)
 assert.throws(()=>check('<x>'))
 assert.equal(title(' 극한직업 '),'극한직업')
 assert.equal(title('긴'.repeat(61)),'')
 assert.equal(title(null),'')
 assert.equal(title('기적'.normalize('NFD')),'기적')
 assert.equal(title('a\nb'),'')
})
test('기본 상영일은 한국 시각으로 아직 지나지 않은 토요일 저녁',()=>{
 assert.equal(saturday(Date.parse('2026-12-26T10:29Z')),'2026-12-26T19:30')
 assert.equal(saturday(Date.parse('2026-12-26T10:30Z')),'2027-01-02T19:30')
 assert.equal(saturday(Date.parse('2026-12-26T18:00Z')),'2027-01-02T19:30')
 assert.ok(saturday())
})
