export function monitor(byId,date,week){
 async function checkMeasurement(){
  const panel=byId('health'),retry=byId('retry')
  const show=message=>{
    panel.hidden=!message
    panel.querySelector('span').textContent=message?message+' · '+date+' 문제로 계속할 수 있어요.':''
  }
  retry.disabled=true
  const controller=new AbortController()
  const slow=setTimeout(()=>show('측정 정보 확인이 늦어져요'),1500)
  const timeout=setTimeout(()=>controller.abort(),6500)
  try{
    const response=await fetch('measurement.txt',{cache:'no-store',signal:controller.signal})
    if(!response.ok)throw Error()
    const info=await response.json()
    const reason={ok:'',empty:'GenRank 새 측정 결과가 없어요',slow:'GenRank 응답이 늦어 이전 판을 열었어요',failed:'GenRank 갱신에 실패했어요'}
    show(!info?.count||!info.week?'측정 정보가 비어 있어요':info.week!==week?'다른 주의 문제예요. 새로고침해 주세요':reason[info.status]??'측정 상태를 알 수 없어요')
  }catch{show('측정 정보를 불러오지 못했어요')}
  finally{clearTimeout(slow);clearTimeout(timeout);retry.disabled=false}
 }
 byId('retry').onclick=checkMeasurement
 if(location.protocol!=='file:')checkMeasurement()
}
