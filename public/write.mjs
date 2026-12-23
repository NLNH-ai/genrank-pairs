import {inspect,variant} from '../src/note.mjs'
import {categories} from '../src/api.mjs'
import {chooseReply,readRelay,relayCard} from '../src/relay.mjs'
import {diary} from './album.mjs'
import {previousFrames,samples,previewRoute} from '../src/reel.mjs'
const $=id=>document.getElementById(id)
const {cards,theme,active,week}=JSON.parse($('deck').textContent)
const params=new URLSearchParams(location.hash.slice(1))
const relayHash=q=>q.has('ban')||q.has('depth')||q.has('frames')?q.toString():''
window.addEventListener('hashchange',()=>{
 const next=new URLSearchParams(location.hash.slice(1))
 if(relayHash(params)!==relayHash(next))location.reload()
})
const incoming=readRelay(params,cards[active])
const valid=incoming&&(!incoming.word||params.get('w')===week)
export const relay=valid?incoming:{word:'',depth:1}
const focus=()=>$('focus')?.getAttribute('aria-pressed')==='true'
const current=()=>relayCard(variant(cards[active],focus()),relay.word)
const frames=previousFrames(params,cards,active,relay.depth)
function showEdits(){
 const choices=relay.depth===99?[]:samples(current(),cards,active)
 const panel=$('edits')
 const draft=$('hint').value
 panel.hidden=!choices.length||Boolean(draft.trim()&&!choices.some(c=>c.text===draft))
 const lead=document.createElement('span')
 lead.textContent=choices.length?choices[0].text.slice(0,-choices[0].word.length):''
 panel.replaceChildren(lead)
 for(const {word,text} of choices){
   const button=document.createElement('button')
   button.type='button'
   button.textContent=word
   button.onclick=()=>{
     $('hint').value=text
     $('hint').oninput()
     $('write').querySelector('.start').scrollIntoView({block:'nearest'})
   }
   button.dataset.sample=text
   button.setAttribute('aria-pressed',draft===text)
   panel.append(button)
 }
}
function showRoute(text){
 const next=relay.depth<99&&inspect(current(),text).ok&&chooseReply(cards,active,text)
 $('quickPick').hidden=true
 $('quickPick').removeAttribute('href')
 $('route').hidden=!next
 if(!next)return
 const dest=cards[next.index]
 const match=dest.echoes.find(e=>e.word===next.word)
 $('cut').textContent=next.word+' 금지'
 $('target').textContent='다음 쪽지  →  '+dest.name
 $('proof').replaceChildren()
 if(match){
   if(theme==='film'&&relay.depth===1&&!focus()&&samples(current(),cards,active).some(s=>s.text===text)&&previewRoute(cards,active,next.word)){
     $('quickPick').href='note.html#'+new URLSearchParams({pick:active,word:next.word,w:week})
     $('quickPick').hidden=false
   }
   const source=document.createElement('a')
   source.href='https://www.genrank.com/ko-kr/c/'+categories[theme][1]
   source.target='_blank'
   source.rel='noopener noreferrer'
   source.textContent='GenRank.com · '+week+' 주 · 관련 답변 '+match.count+'/'+dest.total+'개 ↗'
   $('proof').append(source)
 }else $('proof').textContent='다른 카드와 겹친 연관어가 없어 힌트에서 골랐어요.'
}
let link=''
if(!valid){
 $('pitchLine').textContent='유효한 답장 링크가 아니어서 일반 쪽지로 열었어요.'
 $('pitchLine').className='expired'
}
if(relay.word){
 $('carry').hidden=false
 $('extraWord').textContent=relay.word
 const card=cards[active]
 const match=card.echoes.find(t=>t.word===relay.word)
 if(match)$('echo').textContent=' · AI 답변 '+match.count+'/'+card.total+'개'
 $('headline').firstChild.textContent='릴레이 '+relay.depth+'번째,'
 $('headline').querySelector('em').textContent='네 단어 금지!'
 $('pitchLine').textContent='친구의 힌트에서 받은 말도 피해서 답장하세요.'
 $('hint').placeholder='답장 힌트 6자 이상'
 for(const a of document.querySelectorAll('a[href="#lab"]')){
   a.onclick=e=>{e.preventDefault();$('lab').scrollIntoView()}
 }
}
$('write').onsubmit=e=>{
 e.preventDefault()
 const line=$('hint').value.trim()
 const {hits,ok}=inspect(current(),line)
 $('sealActions').hidden=!ok
 if(!ok){
   $('notice').textContent=hits.length?'이 말은 바꿔 볼까요? '+hits.join(' · '):'서로 다른 글자를 써서 6자 이상으로 설명해 주세요.'
   $('notice').scrollIntoView({block:'nearest'})
   return
 }
 diary(true)
 $('quickPick').hidden=true
 const next=relay.depth<99&&chooseReply(cards,active,line)
 $('notice').textContent='봉인 완료! 옆에 있다면 폰을 건네세요.'
 const url=new URL('note.html',location.href)
 const q=new URLSearchParams({w:week,set:theme,n:active,hint:line})
 if(focus())q.set('mode','focus')
 if(relay.word){
   q.set('ban',relay.word)
   q.set('depth',relay.depth)
   if(frames.length)q.set('frames',frames.join(','))
 }
 url.hash=q.toString()
 link=url.href
 $('hint').blur()
 $('passPhone').focus({preventScroll:true})
 $('sealActions').scrollIntoView({block:'nearest'})
}
$('nextStep').onclick=()=>$('todayButton').click()
$('hint').oninput=()=>{
 $('manual').hidden=$('sealActions').hidden=$('nextStep').hidden=true
 const line=$('hint').value
 showRoute(line.trim())
 const choices=[...$('edits').querySelectorAll('button')]
 // Never overwrite a player's own draft with a preset.
 const custom=line.trim()&&!choices.some(b=>b.dataset.sample===line)
 $('edits').hidden=!choices.length||Boolean(custom)
 for(const b of choices)b.setAttribute('aria-pressed',line===b.dataset.sample)
 const {hits}=inspect(current(),line)
 $('counter').textContent=line.length+' / 80'
 $('notice').textContent=hits.length?'바꿀 말 · '+hits.join(' · '):''
 $('carry').classList.toggle('caught',hits.includes(relay.word))
 ;[...$('words').children].forEach(el=>el.classList.toggle('caught',hits.includes(el.textContent)))
}
showEdits()
for(const button of document.querySelectorAll('.modes button'))button.addEventListener('click',()=>queueMicrotask(showEdits))
$('previewHint').onclick=()=>location.assign(link)
$('passPhone').onclick=()=>{
 const folded=new URL(link)
 folded.hash+='&fold=1'
 // The ordinary share URL still opens directly. Don't leave the answer on Back.
 location.replace(folded.href)
}
if(navigator.share){
 const share=document.createElement('button')
 share.type='button'
 share.id='shareHint'
 share.textContent='다른 앱으로 보내기'
 share.onclick=async()=>{
   try{await navigator.share({title:'짝꿍문구',text:'한 줄만 보고 맞힐 수 있어?',url:link})}
   catch(error){if(error.name!=='AbortError')$('notice').textContent='공유가 열리지 않아요. 링크를 복사해 주세요.'}
 }
 $('sealActions').append(share)
}
$('copyHint').onclick=async()=>{
 if(location.protocol==='file:'){$('notice').textContent='공개 사이트에서 링크를 만들어 주세요.';return}
 try{
   await navigator.clipboard.writeText(link)
   $('notice').textContent='복사했어요. 친구에게 붙여넣어 보내세요.'
 }catch{
   $('manual').hidden=false
   $('manual').value=link
   $('manual').select()
   $('notice').textContent='선택한 주소를 복사해 주세요.'
 }
}
