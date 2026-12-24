document.documentElement.dataset.studioBridge='1';
document.addEventListener('click',e=>{
 if(!e.isTrusted||!e.target.closest('#studioDraft:not(:disabled)'))return;
 const receive=async event=>{
  clearTimeout(timer);
  let message;
  try{message=await chrome.runtime.sendMessage(JSON.parse(event.detail))}
  catch{message='확장 프로그램을 확인하고 스튜디오를 새로고침하세요.'}
  document.dispatchEvent(new CustomEvent('studioResult',{detail:message}));
 };
 const timer=setTimeout(()=>document.removeEventListener('studioJob',receive),20000);
 document.addEventListener('studioJob',receive,{once:true});
},true);
