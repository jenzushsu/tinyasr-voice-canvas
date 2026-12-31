class Capture extends AudioWorkletProcessor {
  constructor(){
    super()
    this.phase=this.sum=this.n=this.used=0
    this.block=new Float32Array(800)
    this.port.onmessage=()=>{this.flush();this.done=true;this.port.postMessage(null)}
  }
  flush(){
    if(this.used)this.port.postMessage(this.block.slice(0,this.used))
    this.used=0
  }
  process(inputs){
    if(this.done)return false
    for(const v of inputs[0]?.[0]||[]){
      this.sum+=v
      this.n++
      this.phase+=16000
      if(this.phase>=sampleRate){
        this.phase-=sampleRate
        this.block[this.used++]=this.sum/this.n
        this.sum=this.n=0
        if(this.used===800)this.flush()
      }
    }
    return true
  }
}
registerProcessor('capture',Capture)
