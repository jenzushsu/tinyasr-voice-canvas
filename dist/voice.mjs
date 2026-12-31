import {resources,missingBytes} from './storage.mjs'
const $=id=>document.getElementById(id)
async function inflate(parts){
  const stream=new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
export function wireVoice(apply,preview){
  const button=$('mic'),hint=$('hint'),heard=$('heard')
  let loadingAt,worker,ctx,stream,node,phase='idle',timer,start,seen,epoch=0
  const panel=$('setup'), bar=$('progress'), stage=$('stage'), amount=$('amount')
  const mb=n=>(n/1e6).toFixed(1)+' MB'
  let controller,sessionWarning
  function step(title,detail=''){
    if(stage.textContent!==title)stage.textContent=title
    amount.textContent=detail
    bar.removeAttribute('value')
    bar.removeAttribute('aria-valuetext')
  }
  function idleHint(){
    const id=epoch
    missingBytes().then(n=>{
      if(id!==epoch||phase!=='idle')return
      hint.textContent=n?'English · '+mb(n)+' to download · Audio stays on device':'English saved on device · No download needed'
    }).catch(()=>{})
  }
  idleHint()
  $('cancel').onclick=()=>{
    reset('Setup cancelled.')
    idleHint()
    button.focus()
  }
  function release(){
    stream?.getTracks().forEach(t=>t.stop())
    stream=null
    node?.disconnect()
    node=null
    ctx?.close().catch(()=>{})
    ctx=null
  }
  function reset(reason){
    epoch++
    controller?.abort()
    controller=null
    panel.hidden=true
    clearTimeout(timer)
    release()
    worker?.terminate()
    worker=null
    $('miclabel').textContent=phase==='loading'&&!reason.includes('cancelled')?'Retry setup':'Enable voice'
    phase='idle'
    button.disabled=false
    button.setAttribute('aria-pressed','false')
    hint.textContent=reason
  }
  function handle({data:m}){
    if(m.type==='error')return reset('Recognition failed. Enable voice to retry.')
    if(m.type==='ready')$('startup').textContent=Math.round(performance.now()-loadingAt)+' ms'
    if(m.type==='ready'||m.type==='stopped'){
      clearTimeout(timer)
      release()
      phase='ready'
      button.disabled=false
      $('miclabel').textContent='Start listening'
      button.setAttribute('aria-pressed','false')
      controller=null
      panel.hidden=true
      hint.textContent=sessionWarning||(m.type==='ready'?'Voice ready · Tap Start listening to use your microphone.':'English ready · Audio stays on this device')
    }
    if(m.type==='partial'){heard.textContent=m.text;preview(m.words)}
    if(m.type==='commit'){
      $('state').textContent=''
      const key=m.end+'|'+m.text
      if(seen.has(key))return
      seen.add(key)
      heard.textContent=m.text
      if(apply(m.text,m.words)&&Number.isFinite(m.end)){
        const lag=performance.now()-start-1000*m.end
        $('lag').textContent=lag>=0?Math.round(lag)+' ms':'—'
      }
    }
  }
  async function load(){
    phase='loading'
    button.disabled=true
    $('miclabel').textContent='Setting up…'
    panel.hidden=false
    step('Checking saved files…')
    hint.textContent='Your microphone stays off during setup.'
    controller=new AbortController()
    const id=++epoch
    loadingAt=performance.now()
    timer=setTimeout(()=>reset('Loading timed out. Retry with a connection.'),120000)
    const {files,bytes,reused,saveError}=await resources((n,total)=>{
      if(id!==epoch)return
      if(n===total){step('Verifying files…',mb(total));return}
      const percent=Math.floor(n/total*100)
      if(stage.textContent!=='Downloading voice files')stage.textContent='Downloading voice files'
      amount.textContent=(n/1e6).toFixed(1)+' / '+mb(total)+' · '+percent+'%'
      bar.max=total
      bar.value=n
      bar.setAttribute('aria-valuetext',percent+'% downloaded')
    },controller.signal)
    if(id!==epoch)return
    sessionWarning=saveError?saveError+' · Voice ready for this session only.':''
    step('Unpacking English…',bytes===reused?'From device':mb(bytes))
    $('size').textContent=mb(files.slice(2).reduce((n,b)=>n+b.byteLength,0))
    $('bytes').textContent=mb(bytes)
    $('reuse').textContent=mb(reused)
    if(id!==epoch)return
    const [wasm,v,...chunks]=files
    const pack=await inflate(chunks),vad=await inflate([v])
    if(id!==epoch)return
    step('Starting TinyASR…','On device')
    worker=new Worker('./engine.js')
    worker.onerror=()=>reset('Voice engine unavailable. Retry in a current browser.')
    worker.onmessage=handle
    worker.postMessage({type:'init',wasm,pack,vad},[wasm,pack.buffer,vad.buffer])
  }
  async function listen(){
    phase='starting'
    button.disabled=true
    hint.textContent='Allow microphone access to speak.'
    const id=epoch
    ctx=new AudioContext()
    await ctx.resume()
    await ctx.audioWorklet.addModule('./capture.js')
    const input=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1}})
    if(id!==epoch)return input.getTracks().forEach(t=>t.stop())
    stream=input
    stream.getAudioTracks()[0].onended=()=>reset('Microphone disconnected. Reconnect to try again.')
    node=new AudioWorkletNode(ctx,'capture')
    seen=new Set()
    worker.postMessage({type:'start'})
    node.port.onmessage=({data:pcm})=>{
      if(!pcm){worker.postMessage({type:'stop'});release();return}
      worker.postMessage({type:'audio',pcm},[pcm.buffer])
    }
    start=performance.now()
    ctx.createMediaStreamSource(stream).connect(node).connect(ctx.destination)
    phase='live'
    button.disabled=false
    $('miclabel').textContent='Stop listening'
    button.setAttribute('aria-pressed','true')
    heard.textContent='Listening…'
    $('lag').textContent='—'
    hint.textContent='Pause briefly between commands.'
  }
  button.onclick=async()=>{
    const attempt=phase==='idle'?epoch+1:epoch
    try{
      if(phase==='idle')await load()
      else if(phase==='ready')await listen()
      else if(phase==='live'){
        phase='stopping'
        button.disabled=true
        hint.textContent='Finishing…'
        timer=setTimeout(()=>reset('Session ended. Enable voice to restart.'),10000)
        node.port.postMessage('stop')
      }
    }catch(e){
      if(attempt!==epoch)return
      reset(e.name==='NotAllowedError'?'Allow microphone access in browser settings and retry.':phase==='loading'?'Could not load TinyASR. Check your connection and retry.':'Check your microphone and retry in a current browser.')
    }
  }
  window.addEventListener('pagehide',()=>reset('Enable voice to resume.'))
}
