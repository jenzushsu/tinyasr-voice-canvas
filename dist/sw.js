importScripts('./assets.js')
const shell='say-it-shell-13', voice='say-it-en-c2e03f2'
const url=f=>new URL(f,self.registration.scope).href
const app=['./','theme.js','style.css','app.js','words.mjs','physics.mjs','commands.mjs','voice.mjs','engine.js','capture.js','assets.js','storage.mjs','LICENSE.txt','Silero-LICENSE.txt'].map(url)
const models=Object.keys(self.voiceAssets).map(url)
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(shell)
  await Promise.all(app.map(async path=>{
    const response=await fetch(path,{cache:'no-store',redirect:'error'})
    if(!response.ok)throw Error('Unavailable '+path)
    await cache.put(path,response)
  }))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys()){
    if(name.startsWith('say-it-shell-')&&name!==shell)await caches.delete(name)
  }
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET')return
  let key=req.url
  const target=new URL(key)
  if(req.mode==='navigate'&&[url('./'),url('index.html')].includes(target.origin+target.pathname))key=url('./')
  const name=app.includes(key)?shell:models.includes(key)?voice:null
  if(name)event.respondWith(caches.open(name).then(c=>c.match(key,{ignoreVary:true})).then(r=>r||fetch(req)))
})
self.addEventListener('message',event=>{
  if(event.data!=='check')return
  event.waitUntil((async()=>{
    const cache=await caches.open(shell)
    const keys=new Set((await cache.keys()).map(r=>r.url))
    event.ports[0].postMessage(app.every(f=>keys.has(f)))
  })())
})
