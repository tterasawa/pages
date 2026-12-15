/* Serving only this game's explicit release under its own registration scope. */
const {version,build,integrity}={"version":"1.0.0","build":"0158eed86ba7","integrity":{"src/boss-presentation.css":"a25716d8ace171c7d9ddcd1d66eef50aa6902f48a63fa582dd9624dcd1ef8c84","src/touch.css":"55034ca76dae0a00cf38ec5f9af821c03bd2fa9860c9c23864ee7174df7547a4","style.css":"1ba7f08f8d0973f989a2eb47a2ea5b7b873f900f74f6ccb5dd09524d9cd89ac7","icon.svg":"c6ed5b03081ee532f18ed09ea47aa49c4f73aff382673f9224f88e4d7bbf7bb4","src/vfx/chorus.webp":"61372f620f719d8722d685f3bfe0b6f7b0b8df9de8cf79a2a6742e41f15e6580","src/audio.mjs":"46742c2e7320767e00e739188f71e56c800aea2a5745dfef7a1d8185f7172eaf","src/audio-combat.mjs":"668b9f72eb726dbd492ad23c9a250ee4b2ff093e5e9ece6fff934a3786987f78","src/input.mjs":"3ee2945d2dc5303f941dfbd99f469e6cef58ee57084b3cb246ac70860e7d716d","src/levels.mjs":"b5f9f379564ba6cc28e426485545e75f886d349b5c0b882cf169295ab86d2f25","src/main.mjs":"398641193db7277ed915c358cabf2c864c466283f3cd7bf2f3fb56a1ffbacf30","src/models.mjs":"f4890fda2383be77328ab8eb7820bf6a8a4a016b70fe9acf8fa0d3cca0cfd01c","src/player-locator.mjs":"18d0956befb2a4b130529a6ec147e9cac41daf9448ceb95521136be415bec985","src/render.mjs":"da85026d0788b291450f5a4c2dcae4a456cfe7314c27b0fe71620c1141802e18","src/sim.mjs":"d70801c3b9b39b251205a9f62dc665448edc403ac4ec7c8bf033c3008d6b8ba3","src/touch.mjs":"049d70033eb55680b90741647681d5eed99ca6f5be9d039527e43f2e285e6319","src/vfx-chorus.mjs":"ddb86d45468c247bad946bef685974b1d0c9666cc05f8ae169580806def0fb6a","src/vfx-enemy.mjs":"9572d1575630ac068487bf7b962bfbb290344fea5643738f15a49049e2e27192","src/vfx-player.mjs":"bf702fbebdcf5a67bc2f8a72bf020afdb22c5d912d61aaab8457f4880d77a7dd","src/visual-armor.mjs":"9c4c1ea506d645dbe388c72e5b75508cfcebfebdbaf2c6a70c859da25a4d52a2","src/visual-crypt.mjs":"0175278f8e1d68dc485fa9053c5eb034cfe5fd31375a0690bcead7554d025522","src/visual-effects.mjs":"20214f2edb699333c4b70a60f942d149b522e92850d0925a014564d609601c20","src/visual-forge.mjs":"df721a22410bc7e9049fa74a8bd7b1eb298f71618419bdae171a7197697581ea","src/visual-impact.mjs":"4e3e758bb7a148415c7c15fdc92df08e252c46d90575609b6010c904f895e8b4","src/visual-light.mjs":"829dc34e7e6fafef1f1d9e54b1ae639f40ad115b61b9f55de12b55b2fc0a7a1e","src/visual-pavement.mjs":"666e60610ea44c6b250f725df06bbdf2f665f2e6cb935c8fa4443d9777798ce3","src/visual-roll.mjs":"e619fa19f0638a29cfbfd3bd544b0766fe7bb9dac523c6c324c0bb8b4f0b7336","src/visual-sanctuary.mjs":"b91772bf90284bb70190b4395f1317e1c6468e360672ee46e7bfd7a5a95bd418","src/visual-sword.mjs":"e448a7da4185d29d931dfb8bf586bcac3fb324758f3aacd30d16618ceb2253d9","vendor/three.module.min.js":"e2b5ee6bccd38fd6d8a2428546b83c5f2426d84b152ef82be8055556e3b40eb6","vendor/three.core.min.js":"61ba0df005b05991361d040d8ff670e1aadfd0ce7aeebd1fdb0725957a8957de","vendor/LICENSE.txt":"bfe119ea4fd413f5f7ca3fcd63adb0c4a073ed39daa2fe7d3e6b769e21272601","public/audio/score.mp3":"219fdc1e5b8249571136df0c8e5fd705d267ac0b4ec3565be9694b6ae2c52528","public/audio/boss.mp3":"de966fec50369ac0eb8030a954f1d2587c2eb01726f091489c4cea2f6055b68b","public/audio/keeper.mp3":"6421f6ba61c556aaac0901729b85fdc5b0a2bfb101b97884eb7a849926acdad4","public/audio/pilgrim.mp3":"11efc2ee2ddb5f4d540c82741ee7a5ba612ebb027a741ea1827197bb51a603df","public/audio/voice-finisher.mp3":"68a8d7fd51b696606da5adc85bb7ce99e9d502e9629d5b2fb4c906e55e7ad3be","public/audio/voice-skill.mp3":"0a923533b8ed7415baf4b4850504397fadbee00e60b4ca65cc909a70a380b450","public/audio/manifest.json":"16f6c6c307bc6d3f3f57d734a4aca35b147c64942db12101409d268e72b162cb","public/audio/combat-cast.wav":"4439b710d505b609be90309f920c5f4835376e1ed28b6220bd5674c2bbdaa5ce","public/audio/combat-dodge.wav":"ea0177b6f1886739612fbf44bdedd943ea16f2fb12b9abc2168310b20a9c8012","public/audio/combat-enemy-slam.wav":"abdd2ebd39972906b0968684884274ea561bf78a9daf0af92c8bafae3b34d072","public/audio/combat-enemy-slash.wav":"b115639a00f400f3dc45438dd00c95b909dc802de9bb8c2f73114cd558783ffa","public/audio/combat-hit-heavy.wav":"9214261284715681de7e761a34977affcd48ee08f41c2c7977af0f83ff2379bb","public/audio/combat-hit-light.wav":"7008b285c1c8ab458edaaf0f6f7ad714f5da6d40b5a9220b847f0d45813dc251","public/audio/combat-hurt.wav":"c95fb61336d9664caf7ad1ff3eb945f15c00b1b939634f45cdd7bc68ab8ef1e0","public/audio/combat-impact.wav":"d622578764689b6a009eea545b3ca45698692ba9f469ed23cb679f4fc977820d","public/audio/combat-swing-1.wav":"2cee8cb92a54c5db35efd1081d7b9a7bca028080dc8ac541cca7816322c37020","public/audio/combat-swing-2.wav":"7251074c48f3a1ea52826152a380af4c8378604aed3eb36c9382380fef771043","public/audio/combat-swing-3.wav":"a2536166152ddd6b991b3a527b9002e003d01547e76ebd629ebf0fe2c64dedfe","icon-192.png":"4024de9ee7535852b41f73eee975a3ef670912b8fdc9403c1310f75d31a64ebe","icon-512.png":"7e86076dd4d6dec2ca5f12fe3e9592e4119184dc8ac22b3d3ea0e5e69b37252d","apple-touch-icon.png":"ae333e997ae3b46c1de7cadb18e230ef766a09cbc5554aec345492ad7ec16ee7","app.webmanifest":"1e7e6c58ccb51deb6f857e7e956910dd0ca1c699697357379988c7117f378a03","release.css":"9b3841766750db8a54db683e1e645885ce62f3b3e5c25438378476834bce2e26","release.js":"6c775e385dd73b0ff34c26385ef53e81a0b850dcbbd68e21906d1804661c8475","index.html":"5e8ee8902a95cf1b46d63c428ac759c8beea8c6fbdd530306b4339192cfe7054"}};
const base=self.registration.scope;
const namespace='ashes-of-the-bell:'+encodeURIComponent(base)+':';
const key=namespace+build;
const absolute=path=>new URL(path,base).href;
const page=url=>url===base||url===absolute('index.html');
const paths=new Map(Object.keys(integrity).map(name=>[absolute(name),name]));
function parseRange(value,length){
  const match=/^bytes=(\d*)-(\d*)$/i.exec(value.trim());
  if(!match||!match[1]&&!match[2]||length<=0)return null;
  const start=match[1]?Number(match[1]):Math.max(length-Number(match[2]),0);
  const end=match[1]&&match[2]?Math.min(Number(match[2]),length-1):length-1;
  return start>end||start>=length?null:[start,end];
}

async function digest(bytes){
  const result=await crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(result)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
async function install(){
  const cache=await caches.open(key);
  const queue=Object.entries(integrity);
  // Bound memory and open requests. No incomplete batch ever becomes active.
  let failed;
  await Promise.all(Array.from({length:4},async()=>{
    while(!failed&&queue.length){
      const [file,hash]=queue.shift();
      try{
        const url=absolute(file);
        const response=await fetch(url,{cache:'reload',redirect:'error',credentials:'same-origin'});
        if(response.status!==200||await digest(await response.clone().arrayBuffer())!==hash)
          throw Error('Incomplete release: '+file);
        await cache.put(url,response);
      }catch(error){failed=error;}
    }
  }));
  if(failed){await caches.delete(key);throw failed;}
}
self.addEventListener('install',event=>event.waitUntil(install()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith(namespace)&&k!==key)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message',event=>{
  if(event.data==='version')event.ports[0]?.postMessage({version,build});
  if(event.data!=='apply-from-title')return;
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const busy=windows.some(c=>c.id!==event.source?.id&&c.url.startsWith(base));
    event.ports[0]?.postMessage({busy});
    if(!busy)await self.skipWaiting();
  })());
});
async function offline(request,path){
  const cached=await (await caches.open(key)).match(absolute(path));
  if(!cached)return fetch(request);
  const range=request.headers.get('range');
  if(!range||!/\.(mp3|wav)$/.test(path))return cached;
  const data=await cached.arrayBuffer(),size=data.byteLength;
  const limits=parseRange(range,size);
  if(!limits)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  const [start,end]=limits;
  return new Response(data.slice(start,end+1),{status:206,headers:{
    'Content-Type':cached.headers.get('content-type')||'application/octet-stream',
    'Accept-Ranges':'bytes','Content-Length':String(end-start+1),
    'Content-Range':'bytes '+start+'-'+end+'/'+size
  }});
}
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);url.search='';url.hash='';
  if(!url.href.startsWith(base))return;
  const path=page(url.href)?'index.html':paths.get(url.href);
  if(path)event.respondWith(offline(event.request,path));
});
