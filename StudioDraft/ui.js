function draftSetup(){
 dialog('ChatGPT에 함께 입력','<p>선택한 참조 이미지와 프롬프트를 ChatGPT 초안에 넣습니다. 이미지 업로드가 끝나면 직접 전송하세요.</p><p>처음 한 번만 Chrome에서 설정하세요.</p><ol style="line-height:1.9"><li>아래 ZIP 파일을 내려받고 압축을 풉니다.</li><li>주소창에 <code>chrome://extensions</code>를 입력하고 개발자 모드를 켭니다.</li><li>‘압축해제된 확장 프로그램을 로드합니다’를 눌러 manifest.json이 있는 폴더를 선택합니다.</li><li>로컬 HTML을 사용한다면 확장 프로그램 세부정보에서 ‘파일 URL에 대한 액세스 허용’을 켭니다.</li><li>스튜디오를 새로고침하고 ‘ChatGPT에 입력’을 누릅니다.</li></ol>'+btn('bridgeZip','Chrome 확장 프로그램 ZIP 다운로드','','primary'))
}
let draftTimer;
function draftDone(message){
 clearTimeout(draftTimer);
 $('studioDraft').disabled=false;
 toast(message||'확장 프로그램을 확인하세요.')
}
document.addEventListener('studioResult',e=>draftDone(e.detail));
async function draft(){
 if(!document.documentElement.dataset.studioBridge)return draftSetup();
 const x={...st},images=[],text=promptFor(x);
 const path=new URL($('chatNew').href).pathname.replace(/\/$/,'');
 if(x.mode&&!path)return toast('먼저 사용할 대화 또는 프로젝트 주소를 설정하세요.');
 $('studioDraft').disabled=true;
 try{
  for(const k of [0,1]){
   if(k?!source(x):!!x.mode)continue;
   const bytes=await png(x,k);
   const src=await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(new Blob([bytes],{type:'image/png'}))
   });
   images.push({src,name:k?poseName(x):masterName(chars[x.ci])})
  }
  draftTimer=setTimeout(()=>draftDone('확장 프로그램과 ChatGPT 탭을 확인하세요.'),65000);
  document.dispatchEvent(new CustomEvent('studioJob',{detail:JSON.stringify({path,text,images})}))
 }catch{draftDone('참조 이미지를 준비하지 못했습니다.')}
}
