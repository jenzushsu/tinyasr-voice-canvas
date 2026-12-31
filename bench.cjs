// Stream a 48 kHz mono WAV through the same capture, recognition and command parser as the app.
// Run with "node bench.cjs /path/to/fixture.wav [baseline-revision]". Requires ffmpeg with flite.
const fs=require('node:fs'),vm=require('node:vm'),z=require('node:zlib'),cp=require('node:child_process')
const file=f=>fs.readFileSync('dist/'+f)
const baseline=process.argv[3]
const source=f=>baseline?cp.execFileSync('git',['show',baseline+':dist/'+f]):file(f)
const ffmpeg=(...args)=>cp.execFileSync('ffmpeg',['-loglevel','error',...args,'-ar','48000','-ac','1','-f','f32le','-'],{maxBuffer:1e7})
const recording=ffmpeg('-i',process.argv[2])
const repeated=ffmpeg('-f','lavfi','-i','flite=text=move it right:voice=slt','-af','apad=pad_dur=1.6')
const buf=process.env.REPEAT?Buffer.concat([recording,repeated,repeated]):recording
const audio=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)
const ends=[]
let last=-1
for(let i=0;i<audio.length;i++){
 if(Math.abs(audio[i])>10**(-42/20)){
   if(last>=0&&i-last>48000*.28)ends.push(last/48)
   last=i
 }
}
ends.push(last/48)
const packets=[]
let covered=0,Capture,start,parse,spoken,decodeMs=0,total=0
const env={self:{},performance,TextDecoder,WebAssembly,postMessage:m=>{
 if(m.type==='error')throw Error(m.message)
 if(m.type!=='commit')return
 const actions=spoken(m.text).map(parse).filter(Boolean)
 const wall=performance.now()-start
 const finalEnds=ends.filter(end=>end>covered&&end<=total)
 covered=total
 console.log(JSON.stringify({text:m.text,wall:Math.round(wall),audio:total,delay:finalEnds.map(t=>Math.round(wall-t)),actions}))
},AudioWorkletProcessor:class{constructor(){this.port={postMessage:pcm=>pcm&&packets.push(pcm)}}},sampleRate:48000,registerProcessor:(_,c)=>Capture=c}
const send=data=>env.self.onmessage({data})
for(const f of ['assets.js','capture.js','engine.js'])vm.runInNewContext(source(f).toString(),env)
const wasm=Object.keys(env.self.voiceAssets)[0]
send({type:'init',wasm:file(wasm),pack:z.gunzipSync(Buffer.concat([0,1,2,3].map(i=>file('en'+i+'.bin')))),vad:z.gunzipSync(file('vad.bin'))})
const mic=new Capture()
for(let i=0;i<audio.length;i+=128)mic.process([[audio.subarray(i,i+128)]])
mic.port.onmessage()
async function run(){
 ;({parse,spoken}=await import('data:text/javascript;base64,'+source('commands.mjs').toString('base64')))
 console.log({wasm,ends})
 send({type:'start'})
 start=performance.now()
 for(const pcm of packets){
   total+=pcm.length/16
   const wait=start+total-performance.now()
   if(wait>0)await new Promise(resolve=>setTimeout(resolve,wait))
   const t=performance.now()
   send({type:'audio',pcm})
   decodeMs+=performance.now()-t
 }
 const t=performance.now()
 send({type:'stop'})
 console.log({decodeMs:Math.round(decodeMs+performance.now()-t)})
}
run()
