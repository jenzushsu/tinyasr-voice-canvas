const fs=require('fs'),vm=require('vm'),z=require('zlib'),cp=require('child_process')
const file=f=>fs.readFileSync('dist/'+f)
let Capture, results=[], block, last
const env={self:{},performance,TextDecoder,postMessage:m=>{
 if(m.type==='error')throw Error(m.message)
 if(m.type==='partial'){last=m.text;return}
 if(m.type==='commit')results.push(m.text)
 console.log(m.type,m.text??'',m.end??'',m.samples==null?'':m.samples/16000)
},AudioWorkletProcessor:class{constructor(){this.port={postMessage:pcm=>pcm&&send({type:'audio',pcm})}}},sampleRate:48000,registerProcessor:(_,c)=>Capture=c}
const send=data=>env.self.onmessage({data})
for(const f of ['capture.js','engine.js'])vm.runInNewContext(file(f).toString(),env)
send({type:'init',wasm:file('tinyasr.wasm'),pack:z.gunzipSync(Buffer.concat([0,1,2,3].map(i=>file('en'+i+'.bin')))),vad:z.gunzipSync(file('vad.bin'))})
const phrases=process.argv.slice(2)
const mic=new Capture()
send({type:'start'})
for(const phrase of phrases){
 const buf=cp.execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','flite=text='+phrase+':voice=slt','-af','apad=pad_dur=1.6','-ar','48000','-f','f32le','-'])
 const a=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)
 for(let i=0;i<a.length;i+=128)mic.process([[a.subarray(i,i+128)]])
}
mic.port.onmessage()
send({type:'stop'})
console.log(results)
