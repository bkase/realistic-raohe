// Each column is a quality tier. Uniform objects stay alive across changes,
// including on the shared materials used by several different street blocks.
const settings={
  lodScale:       [1, .86, .74, .64],
  zoneScale:      [1, .9, .82, .75],
  mirrorSkip:     [0, 0, 1, 2],
  mirrorMedium:   [true, false, false, false],
  probeDist:      [.8, 1.05, 1.4, 1.85],
  probeJumpFaces: [2, 2, 1, 1],
  shadowRefresh:  [12, 18, 26, 36],
  rainScale:      [1, .82, .68, .52],
  samples:        [2, 2, 0, 0]
}
const uniforms={
  uQuality:       [0, 1, 2, 3],
  uNearGISamples: [12, 10, 8, 6],
  uHazeSteps:     [10, 9, 8, 6],
  uLensTaps:      [8, 7, 6, 4],
  uSteamSlices:   [3, 3, 2, 2],
  uLocalDist:     [19, 16, 13.5, 11.5],
  uShadowDist:    [13.5, 11, 8.5, 6.5],
  uSSRMaxRough:   [.54, .46, .38, .30],
  uSSRMaxDist:    [6.5, 5.5, 4.5, 3.5],
  uSSRSteps:      [14, 12, 10, 8]
}
// Reduce shading work first. Only reallocate framebuffer attachments if
// load persists. A fixed pixel ratio also freezes quality for profiling.
const tiers= [0, 1, 2, 2, 3, 3]
const scales=[1, 1, 1, .86, .74, .64]

export function frameBudget(params,compact,mobile=false){
  const fast=params.has('performance')
  const minimum=compact?0:mobile?(fast?3:2):fast?2:0
  const perf={
    locked:compact||Number(params.get('scale'))>0,
    maxSize:compact?700:mobile?1180:fast?1440:1850,
    mirrorScale:compact?.35:mobile?.405:.54,
    ms:16.67,p95:16.67,uPassMode:{value:0},record
  }
  let level=minimum
  function apply(index){
    level=index
    const t=tiers[index]
    perf.tier=t
    perf.scale=scales[index]
    for(const key in settings)perf[key]=settings[key][t]
    if(compact)perf.samples=0
    if(mobile)perf.mirrorSkip+=1
    for(const key in uniforms){
      perf[key]??={value:0}
      perf[key].value=uniforms[key][t]
    }
  }
  apply(level)
  const history=new Float32Array(48).fill(16.67),sorted=new Float32Array(history.length)
  let count=0,checkAt=0,changeAt=0,stableSince=0,retryAfter=0,lastUpgrade=-Infinity
  function record(now,ms){
    // Ignore startup, background tabs and the first RAF after a tab resumes.
    if(perf.locked || ms<=0 || ms>250 || document.hidden)return false
    perf.ms+=.12*(Math.min(120,ms)-perf.ms)
    history[count++%history.length]=ms
    if(count<24 || now<checkAt)return false
    checkAt=now+250
    sorted.set(history)
    sorted.sort()
    perf.p95=sorted[45]
    // React to recurring missed refreshes even when most frames are fast.
    const overloaded=perf.ms>20.5 || (perf.ms>17.9 && perf.p95>25) || sorted[42]>23
    if(overloaded){
      stableSince=0
      if(now<changeAt || level>=tiers.length-1)return false
      // If an upgrade was expensive, hold the stable setting for a while.
      if(now-lastUpgrade<3000)retryAfter=now+24000
      apply(level+1)
    }else{
      // RAF on a 60 Hz display never sustains sub-15 ms frames. Allow
      // recovery after a long clean run at the display's refresh rate.
      if(level<=minimum || perf.ms>17.2 || perf.p95>19){
        stableSince=0
        return false
      }
      if(!stableSince)stableSince=now
      if(now<retryAfter || now-stableSince<5000)return false
      lastUpgrade=now
      stableSince=0
      apply(level-1)
    }
    changeAt=now+(level>=3?1650:900)
    return true
  }
  return perf
}

// Opt-in local measurement for the actual phone. RAF intervals include
// browser scheduling and presentation pacing. No GPU readbacks or telemetry.
export function frameMeter(canvas,ctx){
  const label=document.createElement('div')
  label.id='frame-meter'
  label.setAttribute('aria-hidden','true')
  document.body.append(label)
  const history=new Float32Array(120),sorted=new Float32Array(120)
  let index=0,size=0,last=0
  document.addEventListener('visibilitychange',()=>{size=index=last=0})
  return (now,ms)=>{
    if(document.hidden || ms<=0)return
    history[index]=ms
    index=(index+1)%history.length
    size=Math.min(history.length,size+1)
    if(now-last<500 || size<3)return
    last=now
    sorted.set(history)
    const frames=sorted.subarray(0,size).sort()
    let sum=0,slow=0
    for(const t of frames){sum+=t;if(t>25)slow++}
    const p95=frames[Math.floor(.95*size)]
    const mode=ctx.compact?'Compact':ctx.mobile?'Mobile':'Desktop'
    label.textContent=Math.round(size*1000/sum)+' fps  ·  p95 '+p95.toFixed(1)+' ms  ·  '+slow+'/'+size+' over 25 ms\n'+
      mode+'  ·  '+canvas.width+' × '+canvas.height
  }
}
