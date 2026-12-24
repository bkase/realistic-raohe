// Shared with the scheduled AudioBuffer fallback. All three spans are
// allocated after opening the DSP and remain fixed for the mixer's lifetime.
export function mixer(module,rate,n) {
  const e = new WebAssembly.Instance(module).exports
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
      this.dsp=make(processorOptions,sampleRate,128)
      this.port.onmessage=({data})=>{
        if (data) this.dsp.set(data)
        else { this.dsp.close(); this.dsp=null }
      }
    }
    process(_,outputs) {
      if (!this.dsp) return false
      this.dsp.mix(outputs[0][0],outputs[0][1])
      return true
    }
  }
  registerProcessor('market',Market)
}

export function processorURL() {
  return URL.createObjectURL(new Blob(['(',register.toString(),')(',mixer.toString(),')'],{type:'text/javascript'}))
}
