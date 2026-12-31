// Resample from the hardware clock to 16 kHz. Flush the last incomplete
// 40 ms frame before telling the worker to finalize.
class ReaderMic extends AudioWorkletProcessor {
  constructor(){
    super();
    this.sum=0; this.count=0; this.phase=0;
    this.frame=new Float32Array(640);
    this.index=0;
    this.port.onmessage=()=>{
      this.ended=true;
      if(this.index)this.port.postMessage(this.frame.slice(0,this.index));
      this.port.postMessage('end');
    };
  }
  process(inputs){
    if(this.ended)return false;
    const block=inputs[0]?.[0];
    if(!block)return true;
    for(let i=0;i<block.length;i++){
      this.sum+=block[i]; this.count++;
      this.phase+=16000;
      if(this.phase>=sampleRate){
        this.phase-=sampleRate;
        this.frame[this.index++]=this.sum/this.count;
        this.sum=this.count=0;
        if(this.index===640){
          this.port.postMessage(this.frame,[this.frame.buffer]);
          this.frame=new Float32Array(640); this.index=0;
        }
      }
    }
    return true;
  }
}
registerProcessor('reader-mic',ReaderMic);
