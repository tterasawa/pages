// This text belongs to the HTML actually executing, not to a remote version endpoint.
const shell=document.querySelector('#shell');
const button=document.querySelector('#release-check');
const status=document.querySelector('#release-status');
const build=button.dataset.build;
const show=(text,action='更新を確認')=>{status.textContent=text;button.textContent=action;button.disabled=false;};
const info=async(worker,message)=>new Promise((resolve,reject)=>{
  const {port1,port2}=new MessageChannel();
  const timeout=setTimeout(()=>{port1.close();reject(Error('No reply'));},4500);
  port1.onmessage=e=>{clearTimeout(timeout);port1.close();resolve(e.data);};
  worker.postMessage(message,[port2]);
});
const service=navigator.serviceWorker;
let applying=false;
function unfreeze(){
  applying=false;
  document.querySelector('#title').inert=false;
}
function retrySave(){
  show('オフライン保存に失敗','保存を再試行');
  button.onclick=()=>{
    if(shell.dataset.scene!=='title'||button.disabled)return;
    button.disabled=true;
    boot().catch(retrySave);
  };
}
async function boot(){
  if(!isSecureContext||!service){show('オンライン専用');button.hidden=true;return;}
  const reg=await service.register('./sw.js',{scope:'./',updateViaCache:'none'});
  const listeners=new AbortController(),options={signal:listeners.signal};
  function ready(){
    if(reg.waiting&&service.controller){show('更新の準備完了','新版を開く');return;}
    if(reg.installing){show('オフライン保存中');button.disabled=true;return;}
    if(!reg.active)return;
    info(reg.active,'version').then(v=>{
      if(reg.installing||reg.waiting)return;
      if(v.build!==build)show('更新の準備完了','新版を開く');
      else show(navigator.onLine?'オフライン対応':'オフライン');
    }).catch(()=>show('版の確認に失敗'));
  }
  function installing(){
    const worker=reg.installing;
    if(!worker)return;
    show('オフライン保存中');button.disabled=true;
    worker.addEventListener('statechange',()=>{
      if(worker.state==='redundant'){
        if(!reg.active){listeners.abort();retrySave();}
        else show('保存できませんでした');
        return;
      }
      if(worker.state==='installed'||worker.state==='activated')setTimeout(ready,0);
    },options);
  }
  reg.addEventListener('updatefound',installing,options);
  service.addEventListener('controllerchange',()=>{
    if(applying&&shell.dataset.scene==='title')location.reload();
    else{unfreeze();ready();}
  },options);
  addEventListener('online',ready,options);addEventListener('offline',ready,options);
  if(reg.installing)installing();else ready();
  button.onclick=async()=>{
    if(shell.dataset.scene!=='title'||button.disabled)return;
    button.disabled=true;
    try{
      if(reg.waiting){
        applying=true;
        document.querySelector('#title').inert=true;
        const {busy}=await info(reg.waiting,'apply-from-title');
        if(busy){unfreeze();show('別のゲーム画面を閉じてください','新版を開く');return;}
        setTimeout(()=>{if(applying){unfreeze();show('再度開いてください','新版を開く');}},6500);
      }else if(reg.active&&(await info(reg.active,'version')).build!==build){
        if(shell.dataset.scene==='title')location.reload();else ready();
      }else if(!navigator.onLine)show('オフライン');
      else{
        await reg.update();
        if(!reg.installing&&!reg.waiting)show('更新なし');
        else ready();
      }
    }catch{unfreeze();show('更新を確認できません');}
  };
}
boot().catch(retrySave);
