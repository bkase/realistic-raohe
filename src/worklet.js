// Shared with the scheduled AudioBuffer fallback. All three spans are
// allocated after opening the DSP and remain fixed for the mixer's lifetime.
export async function mixer(module,rate,n) {
  const {exports:e} = await WebAssembly.instantiate(module)
  e.__wasm_call_ctors()
  const h = e.rm_audio_open(rate,71461)
  const bytes = 64+n*8
  const ptr = e.blood_alloc(bytes,16)>>>0
  if (!ptr || !h) throw Error('Audio initialization failed')
  const controls = new Float32Array(e.memory.buffer,ptr,16)
  const left = new Float32Array(e.memory.buffer,ptr+64,n)
  const right = new Float32Array(e.memory.buffer,ptr+64+n*4,n)
  return {
    set(data) { controls.set(data) },
    mix(a,b) {
      e.rm_mix(h,ptr,16,left.byteOffset,n,right.byteOffset,n)
      a.set(left)
      b.set(right)
      controls[8]=0
    },
    close() {
      e.rm_audio_close(h)
      e.blood_free(ptr,bytes)
    }
  }
}

function register(make) {
  class Market extends AudioWorkletProcessor {
    constructor({processorOptions}) {
      super()
      this.closed=false
      this.port.onmessage=({data})=>{
        if (!data) { this.closed=true;this.dsp?.close() }
        else if (this.dsp) this.dsp.set(data)
        else this.controls=data
      }
      make(processorOptions,sampleRate,128).then(dsp=>{
        if (this.closed) return dsp.close()
        this.dsp=dsp
        if (this.controls) dsp.set(this.controls)
      }).catch(err=>this.port.postMessage(String(err)))
    }
    process(_,outputs) {
      if (this.closed) return false
      if (!this.dsp) return true
      this.dsp.mix(outputs[0][0],outputs[0][1])
      return true
    }
  }
  registerProcessor('market',Market)
}

export function processorURL() {
  return URL.createObjectURL(new Blob(['(',register.toString(),')(',mixer.toString(),')'],{type:'text/javascript'}))
}
