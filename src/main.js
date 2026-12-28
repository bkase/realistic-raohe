import {loadAssets} from './assets.js'
import {device} from './webgl.js'
import {mixer,processorURL} from './worklet.js'

const $=id=>document.getElementById(id)
const view=$('view'), loading=$('loading'), controls=$('controls'), sound=$('sound')
const params=new URLSearchParams(location.search)
const coarse=matchMedia('(pointer:coarse)').matches
const next=()=>new Promise(requestAnimationFrame)
const words=new Uint32Array(22), input=new Float32Array(words.buffer)
const controlsPCM=new Float32Array(16)
const market={frames:0,pose:new Float32Array(6),foot:new Float32Array(3),guardians:new Uint32Array(2),
  slots:new Uint32Array(16),views:{},audio:'off'}

function audio(module) {
  let ctx,gain,muted,send,close,closed=false
  async function connect() {
    if (ctx.audioWorklet) {
      const url=processorURL()
      try {
        await ctx.audioWorklet.addModule(url)
        if (closed) return
        const node=new AudioWorkletNode(ctx,'market',{numberOfInputs:0,outputChannelCount:[2],processorOptions:module})
        close=()=>{
          node.onprocessorerror=node.port.onmessage=null
          node.disconnect()
          node.port.postMessage(null)
          node.port.close()
        }
        node.onprocessorerror=node.port.onmessage=event=>{
          if (closed || market.audio!=='worklet') return
          console.warn('Market worklet stopped, using scheduled audio buffers',event.data??event)
          close()
          send=close=undefined
          buffered().catch(audioError)
        }
        node.connect(gain)
        send=()=>node.port.postMessage(controlsPCM)
        market.audio='worklet'
        return
      } catch (err) {
        // File origins and some WebKit versions cannot clone a module.
        console.warn('Market worklet unavailable, using scheduled audio buffers',err)
      } finally { URL.revokeObjectURL(url) }
    }
    await buffered()
  }
  function audioError(err) {
    console.warn('Market audio unavailable',err)
    market.audio='off'
  }
  async function buffered() {
    market.audio='loading'
    const n=4096, dsp=await mixer(module,ctx.sampleRate,n)
    if (closed) return dsp.close()
    let time=0
    function queue() {
      time=Math.max(ctx.currentTime,time)
      while (time<ctx.currentTime+.18) {
        const buffer=ctx.createBuffer(2,n,ctx.sampleRate)
        dsp.mix(buffer.getChannelData(0),buffer.getChannelData(1))
        const source=ctx.createBufferSource()
        source.buffer=buffer
        source.connect(gain)
        source.start(time)
        time+=buffer.duration
      }
    }
    send=()=>dsp.set(controlsPCM)
    send()
    queue()
    const timer=setInterval(queue,50)
    close=()=>{clearInterval(timer);dsp.close()}
    market.audio='buffer'
  }
  function enable(on) {
    if (!ctx) {
      ctx=new AudioContext()
      gain=ctx.createGain()
      gain.connect(ctx.destination)
      connect().catch(audioError)
    }
    if (ctx.state!=='running') ctx.resume().catch(audioError)
    muted=!on
    controls.dataset.sound=on?'on':'off'
    sound.setAttribute('aria-pressed',String(on))
    gain.gain.setTargetAtTime(+on,ctx.currentTime,.012)
  }
  sound.onclick=()=>enable(muted!==false)
  addEventListener('pagehide',event=>{
    if (!event.persisted && ctx) {closed=true;close?.();ctx.close()}
  })
  return {
    unlock(){if (!ctx || ctx.state!=='running') enable(!muted)},
    update(){controlsPCM[7]=+!!muted;send?.()}
  }
}

function listen(speaker) {
  let move,look,sx,sy,lx,ly,help=false,timer
  const stick=$('stick')
  function hud() {
    clearTimeout(timer)
    $('hint').textContent=help?
      'WASD or arrows to walk · Drag or Q/E to turn · Wheel to zoom · Shift to hurry · C to crouch · 1–0 views · M sound · F fullscreen':
      coarse?'Slide left to walk · Drag right to look':'WASD to walk · Drag to look · 1–0 views · H for controls'
    controls.classList.remove('quiet')
    if (!help) timer=setTimeout(()=>controls.classList.add('quiet'),5500)
  }
  hud()
  $('help').onclick=()=>{help=!help;hud()}
  $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
  const keys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE','ShiftLeft','KeyC']
  const bit=e=>e.code==='ShiftRight'?1024:keys.includes(e.code)?1<<keys.indexOf(e.code):0
  addEventListener('keydown',e=>{
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.code==='KeyM') return sound.click()
    if (e.code==='KeyH') return $('help').click()
    if (e.code==='KeyF') return $('full').click()
    if (e.code==='Escape') {help=false;controls.classList.add('quiet');return}
    if (/^Digit[0-9]$/.test(e.code)) market.jump((Number(e.code[5])+9)%10)
    else if (!bit(e)) return
    e.preventDefault()
    words[0]|=bit(e)
    speaker.unlock()
  })
  addEventListener('keyup',e=>words[0]&=~bit(e))
  function release(e) {
    if (move===e.pointerId) {
      move=undefined
      words[12]&=~1
      input[4]=input[5]=0
      stick.style.display='none'
    }
    if (look===e.pointerId) {look=undefined;words[12]&=~2}
  }
  addEventListener('blur',()=>{words[0]=0;release({pointerId:move});release({pointerId:look})})
  document.addEventListener('visibilitychange',()=>words[19]=1)
  view.onpointerdown=e=>{
    speaker.unlock()
    view.setPointerCapture(e.pointerId)
    if (e.pointerType==='touch' && e.clientX<innerWidth*.4) {
      move=e.pointerId
      words[12]|=1
      sx=e.clientX;sy=e.clientY
      stick.style.cssText='display:block;left:'+sx+'px;top:'+sy+'px'
      stick.firstElementChild.style.transform=''
    } else {
      look=e.pointerId
      if (e.pointerType==='touch') words[12]|=2
      lx=e.clientX;ly=e.clientY
    }
  }
  view.onpointermove=e=>{
    if (move===e.pointerId) {
      const x=e.clientX-sx,y=e.clientY-sy,k=Math.max(1,Math.hypot(x,y)/44)
      input[4]=x/44;input[5]=y/44
      stick.firstElementChild.style.transform='translate('+x/k+'px,'+y/k+'px)'
    } else if (look===e.pointerId) {
      const i=e.pointerType==='touch'?6:1
      input[i]+=e.clientX-lx;input[i+1]+=e.clientY-ly
      lx=e.clientX;ly=e.clientY
    } else if (!help && e.clientY>innerHeight-90) hud()
  }
  view.onpointerup=e=>{speaker.unlock();release(e)}
  view.onpointercancel=view.onlostpointercapture=release
  view.onwheel=e=>{input[3]+=e.deltaY*(e.deltaMode===1?16:1)}
}

async function start() {
  const gl=view.getContext('webgl2',{alpha:false,depth:false,antialias:false,powerPreference:'high-performance'})
  if (!gl) throw Error('WebGL 2 is required')
  const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
  const mobile=params.has('mobile') || /iPhone|iPad|iPod|Android/.test(navigator.userAgent) ||
    (navigator.maxTouchPoints>1 && navigator.platform==='MacIntel') || (coarse && Math.min(screen.width,screen.height)<600)
  const compact=params.has('compact') || /swiftshader|llvmpipe/i.test(gpu)
  const progress=loading.querySelector('progress')
  const small=mobile||compact
  const assets=await loadAssets()
  const {module}=assets
  const {exports:e}=await WebAssembly.instantiate(module)
  e.__wasm_call_ctors()
  if (e.rm_version()!==2) throw Error('Engine ABI mismatch')
  const h=e.rm_open(+mobile+2*params.has('performance')+4*compact,71461)
  const gpuHost=device(gl,e.memory,assets.photos,params.has('debug'),e.rm_gather.bind(null,h))
  assets.photos=null
  const MiB=1024*1024
  let ptr,out,capacity,inputBytes,u,f,buffer,slab
  function allocate(size,bytes) {
    inputBytes=size
    capacity=bytes
    ptr=e.blood_alloc(inputBytes,16)>>>0
    out=e.blood_alloc(capacity,16)>>>0
    if (!ptr || !out || !h) throw Error('Insufficient memory')
    // Reallocation can reuse the same memory.buffer at different offsets.
    buffer=null
  }
  function free() {
    e.blood_free(ptr,inputBytes)
    e.blood_free(out,capacity)
  }
  allocate(Math.max(assets.data[1].length,assets.data[2].length),(small?3:20)*MiB)
  function packet(status) {
    if (buffer!==e.memory.buffer) {
      buffer=e.memory.buffer
      slab=new Uint32Array(buffer,ptr,words.length)
      u=new Uint32Array(buffer,out,capacity/4)
      f=new Float32Array(buffer,out,capacity/4)
    }
    if (status>=4 || u[0]!==0x52414f48) throw Error('Engine packet '+u[2]+' failed ('+status+', '+u[15]+')')
    return u[10]/4
  }
  new Float32Array(e.memory.buffer,ptr,1)[0]=Number(params.get('scale'))
  let status=0
  while (status!==3) {
    if (status===2) {
      const id=u[14], a=assets.data[id]
      new Uint8Array(e.memory.buffer,ptr,a.length).set(a)
      status=e.rm_asset(h,id,ptr,a.length,out,capacity/4)
      assets.data[id]=null
    } else status=e.rm_build(h,ptr,1,out,capacity/4)
    const p=packet(status)
    gpuHost.run(out,capacity)
    await gpuHost.ready()
    if (p) progress.value=14+82*u[p]/u[p+1]
    if (status!==2) await next()
  }
  assets.data=null
  free()
  allocate(4096,(small?1:4)*MiB)
  const query=kind=>packet(e.rm_query(h,kind,out,capacity/4))
  const p=query(1)
  const stats=gpuHost.stats
  Object.assign(stats,{stalls:u[p],menus:u[p+1].toString(2).replaceAll('0','').length,lights:u[p+2],
    fixtures:u[p+3],bounce:!!u[p+4],batches:u[p+5],count:u[p+6],shadowSize:u[p+7],jobs:u[p+8],
    fans:u[p+9],heat:u[p+10],probe:!!u[p+11]})
  const v=query(2), decoder=new TextDecoder()
  for(let i=v;i<v+88;i+=8) {
    const name=decoder.decode(new Uint8Array(buffer,out+u[i],u[i+1]))
    const pose=Array.from(f.subarray(i+2,i+8))
    if (name==='lions') market.lions=pose
    else market.views[name]=pose
  }
  Object.assign(market,{gl,gpu,mobile,compact,stats,
    jump(pose) {
      words[12]&=3
      if (typeof pose==='number') {words[12]|=4;words[8]=pose}
      else {words[12]|=8;input.set(pose,13)}
    }
  })
  if (import.meta.env.DEV) {
    window.market=market
    market.inspect=gpuHost.inspect
    market.wasmBytes=()=>e.memory.buffer.byteLength
    market.replay=(ms,n)=>{input[20]=ms;words[21]=n}
  }
  const selected=params.get('view')
  const index=[...Object.keys(market.views),'lions'].indexOf(selected)
  if (index>=0) market.jump(index)
  const meter=params.has('stats') && document.body.appendChild(document.createElement('div'))
  if (meter) meter.id='frame-meter'
  const speaker=audio(module)
  listen(speaker)
  let animation,resizeTimer
  // Let CSS fit the last committed drawing buffer while browser toolbars
  // animate. Commit the new size and pixel ratio together once they settle.
  function resize() {
    words[9]=innerWidth
    words[10]=innerHeight
    input[11]=devicePixelRatio
  }
  function scheduleResize() {
    clearTimeout(resizeTimer)
    resizeTimer=setTimeout(resize,mobile||coarse||navigator.maxTouchPoints?130:55)
  }
  resize()
  addEventListener('resize',scheduleResize)
  addEventListener('pagehide',event=>{
    if (!event.persisted) {
      removeEventListener('resize',scheduleResize)
      clearTimeout(resizeTimer)
      cancelAnimationFrame(animation)
      e.rm_close(h)
      free()
    }
  })
  function frame(now) {
    slab.set(words)
    const i=packet(e.rm_tick(h,now,ptr,words.length,out,capacity/4))
    words[12]&=3
    words[19]=0
    input[1]=input[2]=input[3]=input[6]=input[7]=0
    if (view.width!==u[i]) view.width=u[i]
    if (view.height!==u[i+1]) view.height=u[i+1]
    gpuHost.run(out,capacity)
    for(let j=0;j<6;j++) market.pose[j]=f[i+2+j]
    market.sheltered=!!u[i+8];market.parasol=!!u[i+9];market.steps=u[i+10]
    market.history=!!u[i+11];market.probeReady=!!u[i+12];market.fade=f[i+13]
    market.tier=u[i+14];market.scale=f[i+15];market.samples=u[i+16]
    market.fps=u[i+17];market.p95=f[i+18];market.frames=u[i+20]+1;market.time=f[i+21]
    for(let j=0;j<2;j++) market.guardians[j]=u[i+22+j]
    for(let j=0;j<16;j++) market.slots[j]=u[i+24+j]
    for(let j=0;j<3;j++) market.foot[j]=f[i+40+j]
    market.probeX=f[i+43];market.probeZ=f[i+44]
    const pcm=u[12]/4
    for(let j=0;j<16;j++) controlsPCM[j]=f[pcm+j]
    speaker.update()
    if (meter && (market.frames%8===1)) meter.textContent=market.fps+' fps  '+market.p95.toFixed(1)+' ms p95\n'+
      view.width+' × '+view.height+'  '+stats.draws+' draws'
    if (market.frames===2) {
      progress.value=100
      loading.style.opacity=0
      setTimeout(()=>loading.remove(),490)
    }
    animation=requestAnimationFrame(frame)
  }
  animation=requestAnimationFrame(frame)
}

start().catch(err=>{
  loading.querySelector('span').textContent=err.message
  console.error(err)
})
