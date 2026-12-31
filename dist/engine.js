// English streaming adapter for dkaraush/tinyasr. See LICENSE.txt.
let api, model, session, samples
const read = ptr => {
  const mem = new Uint8Array(api.memory.buffer)
  return new TextDecoder().decode(mem.subarray(ptr, mem.indexOf(0,ptr)))
}
function withBytes(bytes, fn) {
  const n=bytes.byteLength, p=api.tinyasr_alloc(n)
  try {
    new Uint8Array(api.memory.buffer,p,n).set(new Uint8Array(bytes.buffer,bytes.byteOffset,n))
    return fn(p,n)
  } finally { api.tinyasr_dealloc(p,n) }
}
function checked(make) {
  return withBytes(new Uint8Array(512), (err,n)=>{
    const ptr=make(err,n)
    if (!ptr) throw Error(read(err)||'TinyASR initialization failed')
    return ptr
  })
}
// Bound repeated full-context work to one command. Keep the clock in samples
// across sessions so identical commands at different times remain distinct.
const RATE=16000, QUIET=RATE*.20, PREROLL=RATE*.25
let pending=[],active=false,pause=0,offset=0,ambient=0
function events(ptr) {
  for (const event of JSON.parse(read(ptr))) {
    if (event.type!=='commit'&&event.type!=='partial')continue
    const words=event.type==='partial'?[...event.open,...event.tail]:event.words
    if(words.length)postMessage({type:event.type,words:words.map(w=>({text:w.text,start:w.start+offset/RATE,end:w.end+offset/RATE})),text:words.map(w=>w.text).join(' ').trim(),end:words.at(-1).end+offset/RATE,samples})
  }
}
function finish(){
  if(session){
    events(api.tinyasr_session_finish(session))
    api.tinyasr_session_free(session)
    session=0
  }
  pause=0
  pending=[]
}
function push(pcm){
  samples+=pcm.length
  let sum=0
  for(const v of pcm)sum+=v*v
  // Estimate background only while idle. Never raise the gate during speech.
  const rms=Math.sqrt(sum/pcm.length)
  const loud=rms>Math.max(.0015,Math.min(.008,ambient*2.5))
  if(!session){
    pending.push(pcm)
    if(pending.length*pcm.length>PREROLL)pending.shift()
    if(!loud){
      ambient+=.08*(rms-ambient)
      return
    }
    // Remove long leading silence within a capture block in 10 ms steps.
    // Keep enough onset context for faint consonants and the VAD.
    const frame=RATE*.01
    let trim=0
    while(trim+frame<pcm.length){
      let power=0
      for(let i=trim;i<trim+frame;i++)power+=pcm[i]*pcm[i]
      if(power>=frame*.0015**2)break
      trim+=frame
    }
    pending[0]=pending[0].subarray(Math.max(0,trim-frame*2))
    offset=samples-pending.reduce((s,p)=>s+p.length,0)
    session=withBytes(new Uint8Array([101,110,0]),lang=>checked((err,n)=>api.tinyasr_session_new(model,lang,api.tinyasr_clock(),1,1,err,n)))
  }else pending.push(pcm)
  for (const block of pending)withBytes(block,p=>events(api.tinyasr_session_push(session,p,block.length)))
  pending=[]
  pause=loud?0:pause+pcm.length
  // Finalize through TinyASR, never execute a partial transcript.
  if(pause>=QUIET)finish()
}
self.onmessage=({data:m})=>{
  try {
    if(m.type==='init'){
      api=new WebAssembly.Instance(new WebAssembly.Module(m.wasm),{env:{now:()=>performance.now()/1000}}).exports
      model=withBytes(m.pack,(a,b)=>withBytes(m.vad,(c,d)=>checked((e,n)=>api.tinyasr_load(a,b,c,d,e,n))))
      postMessage({type:'ready'})
    } else if(m.type==='start'){
      samples=ambient=0
      active=true
    } else if(m.type==='audio' && active){
      push(m.pcm)
    } else if(m.type==='stop' && active){
      finish()
      active=false
      postMessage({type:'stopped'})
    }
  } catch(error){postMessage({type:'error',message:error.message})}
}
