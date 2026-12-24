const delayStudio=ms=>new Promise(r=>setTimeout(r,ms));
async function fillDraft(path,text,images){
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const valid=()=>location.origin==='https://chatgpt.com'&&location.pathname.replace(/\/$/,'')===path;
 const editor=()=>[...document.querySelectorAll('#prompt-textarea,[contenteditable=true].ProseMirror,textarea[name="prompt-textarea"]')].find(e=>e.getClientRects().length&&(e.isContentEditable||e.tagName==='TEXTAREA'&&!e.disabled));
 const read=e=>(e.isContentEditable?e.innerText:e.value).replace(/\s+/g,' ').trim();
 const notice=message=>{
  const bar=document.createElement('div');
  bar.style.cssText='position:fixed;top:52px;left:50%;transform:translateX(-50%);background:#42256d;color:white;padding:14px 18px;max-width:90vw;border-radius:14px;z-index:2147483647;font:14px/1.55 sans-serif;cursor:pointer';
  bar.textContent=message+'   ×';bar.setAttribute('role','status');bar.onclick=()=>bar.remove();document.body.append(bar);setTimeout(()=>bar.remove(),15000);return message;
 };
 let el;
 for(let n=0;n<100;n++){if(valid()&&(el=editor()))break;await wait(250)}
 if(!valid()||!el)return notice('주소와 로그인 상태를 확인한 후 스튜디오에서 다시 시도하세요.');
 await wait(850);
 el=editor();
 if(!valid()||!el||read(el)||document.querySelector('[data-testid*="remove-file"],[data-testid*="remove-attachment"]'))return notice('기존 초안 또는 화면 변경으로 입력을 중단했습니다. 작성 중인 내용을 확인하세요.');
 const dt=new DataTransfer();
 for(const {src,name} of images){
  const bytes=Uint8Array.from(atob(src.split(',')[1]),v=>v.charCodeAt(0));
  dt.items.add(new File([bytes],name,{type:'image/png'}));
 }
 el.focus();
 if(el.isContentEditable){
  const data=new DataTransfer();data.setData('text/plain',text);
  el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));
  await wait(180);
  if(!read(el)&&valid()&&el===editor()&&document.activeElement===el)document.execCommand('insertText',false,text);
 }else{
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(el,text);
  el.dispatchEvent(new Event('input',{bubbles:true}));
 }
 await wait(320);
 if(!valid()||!editor()||read(editor())!==text.replace(/\s+/g,' ').trim())return notice('프롬프트 입력을 확인할 수 없습니다. 스튜디오의 복사와 PNG 저장을 이용하세요.');
 if(images.length){
  const input=[...document.querySelectorAll('input[type=file]')].filter(i=>!i.disabled&&!i.webkitdirectory&&(!i.accept||/image|\.png/i.test(i.accept))&&(images.length===1||i.multiple)).sort((a,b)=>Number(b.multiple)-Number(a.multiple))[0];
  if(input){input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}))}
  else editor().dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));
 }
 return notice(images.length?'프롬프트 입력 완료 · 이미지 '+images.length+'장 첨부를 요청했습니다. 미리보기와 업로드 완료를 확인한 뒤 전송하세요.':'프롬프트 입력 완료 · 참조할 대화 또는 프로젝트를 확인한 뒤 전송하세요.');
}


chrome.runtime.onMessage.addListener((job,sender,reply)=>{
 const url=new URL(sender.url);
 if(sender.frameId!==0||!(url.protocol==='file:'||url.origin==='https://habaroro.github.io'&&url.pathname.startsWith('/character/'))||! /\/ICanDo_Studio[^/]*\.html$/.test(url.pathname))return;
 if(typeof job.path!=='string'||! /^(?:\/g\/[\w-]+(?:\/project|\/c\/[\w-]+)?|\/c\/[\w-]+)?$/.test(job.path)
    ||!job.text||typeof job.text!=='string'||!Array.isArray(job.images)||job.images.length>2
    ||job.images.some(i=>!i.src?.startsWith('data:image/png;base64,')||!i.name?.endsWith('.png'))){
  reply('대화 또는 프로젝트 주소와 이미지 형식을 확인하세요.');return;
 }
 sendJob(job).then(reply,e=>reply(e.message));return true
});
async function sendJob({path,text,images}){
  const url='https://chatgpt.com'+(path||'/');
  const tab=await chrome.tabs.create({url});
  for(let n=0;n<120;n++){
   await delayStudio(250);
   const t=await chrome.tabs.get(tab.id);
   if(t.status!=='complete'||!t.url?.startsWith('https://chatgpt.com/'))continue;
   const [response]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:fillDraft,args:[path,text,images]});
   return response?.result||'ChatGPT 화면에서 입력 결과를 확인해 주세요.';
  }
  throw Error('ChatGPT 로그인 또는 페이지 로딩을 확인하세요. 자동 전송되지 않았습니다.');
}