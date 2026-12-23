const empty='측정 정보가 비어 있어요'
const invalid='측정 정보의 형식을 확인할 수 없어요'

function measurementMessage(body,week){
 if(!body.trim())return empty
 let info
 try{info=JSON.parse(body)}catch{return invalid}
 if(!info?.count||!info.week)return empty
 if(!Number.isSafeInteger(info.count)||info.count<1||typeof info.week!=='string')return invalid
 if(info.week!==week)return '측정 주가 달라요. 이번 판을 마치고 새로고침해 주세요'
 switch(info.status){
  case 'ok':return ''
  case 'empty':return 'GenRank 새 측정 결과가 없어요'
  case 'slow':return 'GenRank 응답이 늦어 이전 판을 열었어요'
  case 'failed':return 'GenRank 자료 갱신에 실패했어요'
  default:return '측정 상태를 알 수 없어요'
 }
}

export function monitor(byId,date,week){
 if(location.protocol==='file:')return
 const panel=byId('health'),retry=byId('retry')
 function show(message){
  panel.hidden=!message
  panel.querySelector('span').textContent=message?message+' · '+date+' 문제로 계속할 수 있어요.':''
 }
 async function checkMeasurement(){
  if(retry.disabled)return
  window.removeEventListener('online',checkMeasurement)
  retry.disabled=true
  const controller=new AbortController()
  const slow=setTimeout(()=>show('측정 정보 확인이 늦어져요'),1500)
  const timeout=setTimeout(()=>controller.abort(),6500)
  try{
   const response=await fetch('measurement.txt',{cache:'no-store',signal:controller.signal})
   if(!response.ok)return show('측정 정보를 불러오지 못했어요 (HTTP '+response.status+')')
   show(measurementMessage(await response.text(),week))
  }catch{
   if(navigator.onLine===false)show('오프라인이에요. 연결되면 다시 확인해요')
   else if(controller.signal.aborted)show('측정 정보 확인 시간이 초과됐어요')
   else show('측정 정보를 불러오지 못했어요')
   window.addEventListener('online',checkMeasurement,{once:true})
  }finally{
   clearTimeout(slow)
   clearTimeout(timeout)
   retry.disabled=false
  }
 }
 retry.onclick=checkMeasurement
 return checkMeasurement()
}
