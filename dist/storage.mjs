import './assets.js'
const status=document.getElementById('cache')
const names=Object.keys(self.voiceAssets)
const storage=async()=>{try{return await caches.open('say-it-en-c2e03f2')}catch{return null}}
function connection(){
  document.getElementById('net').textContent=navigator.onLine?'Online':'Offline'
}
connection()
for(const event of ['online','offline'])window.addEventListener(event,connection)
async function check(){
  try{
    const store=await storage()
    const controller=navigator.serviceWorker.controller
    if(!store||!controller)throw Error()
    const channel=new MessageChannel()
    const shell=await new Promise(resolve=>{
      const timeout=setTimeout(()=>resolve(false),3000)
      channel.port1.onmessage=e=>{clearTimeout(timeout);resolve(e.data)}
      controller.postMessage('check',[channel.port2])
    })
    channel.port1.close()
    if(!shell)throw Error()
    const keys=new Set((await store.keys()).map(r=>r.url))
    status.textContent=names.every(f=>keys.has(new URL(f,location.href).href))?'Offline ready':'Voice not cached'
  }catch{status.textContent='Offline unavailable'}
}
if('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('controllerchange',check)
  navigator.serviceWorker.register('./sw.js?v=13',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(check).catch(()=>status.textContent='Offline unavailable')
}else status.textContent='Offline unavailable'

async function valid(file,buffer){
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))
  return Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')===self.voiceAssets[file]
}
// Exact byte lengths of the pinned compressed pack, VAD and runtime variants.
const sizes={'tinyasr-relaxed.wasm': 881201, 'en0.bin': 9000000, 'en2.bin': 9000000, 'vad.bin': 1936861, 'en3.bin': 6400935, 'en1.bin': 9000000, 'tinyasr.wasm': 885977}
const sum=files=>files.reduce((n,f)=>n+sizes[f],0)
export async function missingBytes(){
  const store=await storage()
  const keys=await store?.keys().catch(()=>[])
  const found=new Set(keys?.map(r=>r.url))
  return sum(names.filter(f=>!found.has(new URL(f,location.href).href)))
}
export async function resources(progress,signal){
  const store=await storage()
  const files={},missing=[]
  let reused=0
  await Promise.all(names.map(async file=>{
    const hit=await store?.match(file,{ignoreVary:true}).catch(()=>null)
    const data=await hit?.arrayBuffer().catch(()=>null)
    if(data&&await valid(file,data)){
      reused+=data.byteLength
      files[file]=data
    }else{
      if(hit)await store.delete(file)
      missing.push(file)
    }
  }))
  signal.throwIfAborted()
  const total=sum(missing)
  let received=0,saveError=store?'':'Storage unavailable'
  if(total)progress(0,total)
  await Promise.all(missing.map(async file=>{
    const response=await fetch(file,{cache:'no-store',signal})
    if(!response.ok)throw Error(file)
    const reader=response.body.getReader()
    const data=new Uint8Array(sizes[file])
    let offset=0
    for(;;){
      const {done,value}=await reader.read()
      if(done)break
      data.set(value,offset)
      offset+=value.length
      received+=value.length
      progress(received,total)
    }
    if(offset!==data.length||!await valid(file,data.buffer))throw Error('Invalid '+file)
    signal.throwIfAborted()
    files[file]=data.buffer
    if(store)await store.put(file,new Response(data)).catch(e=>{saveError=e.name==='QuotaExceededError'?'Storage full':'Unable to save voice'})
  }))
  check()
  return {files:names.map(f=>files[f]),bytes:reused+received,reused,saveError}
}
