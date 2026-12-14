import { Vector3 } from 'three'
import { asset } from './assets.js'

// Web Audio is created on first input. All effects, including the impact
// textures, are synthesized here. The spoken lines are local mono clips.
export function soundscape(ctx){
  let ac,master,enabled=false,last=-1,bed,canvasRain,traffic,umbrellaRain
  const clips=[],loops=[],dir=new Vector3()
  const cues={call:.4,chat:.7,dish:2,drip:0,bike:6}
  const r=Math.random,pick=a=>a[Math.floor(r()*a.length)]
  const rand=(a,b)=>a+(b-a)*r()
  const fade=(param,to,seconds=.22)=>param.setTargetAtTime(to,ac.currentTime,seconds)
  function channel(volume,out=master){
    const g=ac.createGain()
    g.gain.value=volume; g.connect(out); return g
  }
  function spatial(x,y,z){
    const pos=ac.createPanner()
    pos.panningModel='equalpower'
    pos.distanceModel='inverse'
    pos.refDistance=1.15
    pos.rolloffFactor=1.13
    pos.positionX.value=x;pos.positionY.value=y;pos.positionZ.value=z
    pos.connect(master)
    return pos
  }
  function filter(type,frequency,q,out){
    const f=ac.createBiquadFilter()
    f.type=type;f.frequency.value=frequency;f.Q.value=q
    f.connect(out)
    return f
  }
  let noise,griddle,boil,roof
  function buffer(seconds,channels,fill){
    const buf=ac.createBuffer(channels,Math.floor(seconds*ac.sampleRate),ac.sampleRate)
    for(let i=0;i<channels;i++)fill(buf.getChannelData(i),ac.sampleRate)
    return buf
  }
  function texture(hits,decay,tone,base,channels=1){
    return buffer(5.51,channels,(data,rate)=>{
      for(let i=0;i<data.length;i++)data[i]=base*(2*r()-1)
      for(let i=0;i<hits*5.51;i++){
        const off=Math.floor(r()*data.length)
        const freq=tone*rand(.58,1.84)/rate
        const amp=rand(.08,.97)**2, dur=decay*rand(.6,1.7)*rate
        for(let j=0;j<dur;j++){
          const a=j/dur
          const noise=(r()-.5)*1.28
          const strike=Math.sin(freq*j*6.28*(1.+a*.5))
          data[(j+off)%data.length]+=amp*(noise*.64+strike*.47)*(1-a)**4
        }
      }
    })
  }
  function source(buffer,volume,out,loop=true,rate=1,at=0){
    const g=channel(volume,out),src=ac.createBufferSource()
    src.buffer=buffer;src.loop=loop;src.playbackRate.value=rate
    src.connect(g)
    src.start(ac.currentTime+at,loop?r()*buffer.duration:0)
    return {src,g}
  }
  function strike(volume,duration,frequency,end,where=master,delay=0,type='sine'){
    const osc=ac.createOscillator(),g=channel(0,where),now=ac.currentTime+delay
    osc.type=type
    osc.frequency.setValueAtTime(frequency,now);osc.frequency.exponentialRampToValueAtTime(end,now+duration)
    g.gain.setValueAtTime(.00001,now)
    g.gain.linearRampToValueAtTime(volume,now+.003)
    g.gain.exponentialRampToValueAtTime(.00001,now+duration)
    osc.connect(g);osc.start(now);osc.stop(now+duration+.03)
  }
  function splash(where,frequency,volume,delay,duration){
    const b=filter('bandpass',frequency,.64,where),g=channel(0,b),now=ac.currentTime+delay
    const src=ac.createBufferSource()
    src.buffer=noise;src.connect(g)
    g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(volume,now+.012)
    g.gain.exponentialRampToValueAtTime(.0001,now+duration)
    src.start(now,r()*2,duration)
  }
  function init(){
    ac=new AudioContext()
    const limiter=ac.createDynamicsCompressor()
    limiter.threshold.value=-10;limiter.ratio.value=6;limiter.connect(ac.destination)
    master=channel(0,limiter)
    noise=buffer(4.7,2,data=>{for(let i=0;i<data.length;i++)data[i]=r()*2-1})
    griddle=texture(422,.031,3700,.22)
    boil=texture(86,.086,370,.039)
    roof=texture(552,.073,1220,.014,2)
    const air=filter('lowpass',5400,.22,master)
    bed=source(noise,.115,air)
    source(noise,.19,filter('lowpass',610,.31,master),true,.8)
    canvasRain=source(roof,.08,filter('bandpass',1040,.4,master))
    umbrellaRain=source(roof,.035,filter('lowpass',3200,.4,master),true,1.25)
    traffic=source(noise,.13,filter('lowpass',148,.8,master),true,.74)
    for(const s of ctx.stalls){
      const where=spatial(s.x-s.side*.67,1.22,s.z)
      const g=channel(0,where),oil=[1,2,3,4,7,8].includes(s.type)
      if(s.type<9)source(oil?griddle:boil,oil?.31:.45,filter('lowpass',oil?7300:1600,.42,g),true,rand(.82,1.22))
      if(s.index%3===1){
        source(noise,.16,filter('bandpass',191,2,g),true,rand(.65,.91))
        const fan=ac.createOscillator();fan.frequency.value=rand(84,118);fan.connect(channel(.016,g));fan.start()
      }
      loops.push({...s,g})
    }
    for(let i=0;i<29;i++)fetch(asset('voices/'+i+'.mp3')).then(x=>x.arrayBuffer())
      .then(bytes=>ac.decodeAudioData(bytes)).then(clip=>clips[i]=clip)
      .catch(e=>console.warn('Unavailable voice',i,e.message))
    const start=ac.currentTime
    for(const key of Object.keys(cues))cues[key]+=start
  }
  function enable(on){
    if(!ac&&!on)return
    if(!ac)init()
    enabled=on
    if(on)ac.resume()
    fade(master.gain,on?.77:0,.092)
  }
  document.addEventListener('visibilitychange',()=>{
    if(!ac)return
    if(document.hidden)ac.suspend()
    else if(enabled)ac.resume()
  })
  function talk(id,x,z,level,cutoff,wait=0){
    const clip=clips[id]
    if(!clip)return
    const pos=spatial(x,1.55,z)
    const tone=filter('lowpass',cutoff,.52,pos)
    source(clip,level,tone,false,rand(.936,1.076),wait)
  }
  function update(time,camera) {
    if(!ac||!enabled||ac.currentTime-last<.044)return
    const now=last=ac.currentTime,p=camera.position,L=ac.listener
    camera.getWorldDirection(dir)
    if(L.positionX) {
      for(const [axis,n] of [['X','x'],['Y','y'],['Z','z']]){
        fade(L['position'+axis],p[n],.022)
        fade(L['forward'+axis],dir[n],.022)
      }
    }else{
      L.setPosition(p.x,p.y,p.z)
      L.setOrientation(dir.x,dir.y,dir.z,0,1,0)
    }
    const shelter=ctx.roofs.find(a=>Math.abs(a.x-p.x)<a.w/2 && Math.abs(a.z-p.z)<a.d/2)
    fade(bed.g.gain,shelter?.046:.104)
    fade(canvasRain.g.gain,shelter?(shelter.y>4?.073:.25):.063)
    fade(umbrellaRain.g.gain,shelter?.035:.126)
    fade(traffic.g.gain,.055+.31*Math.exp(-Math.abs(11-p.z)/10))
    const nearby=[]
    for(const s of loops){
      const d=Math.hypot(s.x-p.x,s.z-p.z)
      if(d<9)nearby.push(s)
      const level=Math.min(1,Math.max(0,(7-d)/3))
      if(s.level!==level){fade(s.g.gain,level);s.level=level}
    }
    if(now>cues.call && nearby.length){
      const s=pick(nearby)
      talk(r()<.29?24+Math.floor(5*r()):s.type,s.x,s.z,1.07,4500)
      cues.call=now+rand(4.9,9.1)
    }
    if(now>cues.chat){
      const peds=ctx.people.filter(a=>Math.hypot(a.x-p.x,a.z-p.z)<9)
      if(peds.length){
        const a=pick(peds),n=13+Math.floor(11*r())
        talk(n,a.x,a.z,.46,1730)
        talk(13+(n-12)%11,a.x+.4,a.z-.7,.38,1600,rand(.89,2.03))
        for(let i=0;i<3;i++){
          const b=pick(peds)
          talk(13+Math.floor(11*r()),b.x,b.z,.19,840,r()*.97)
        }
      }
      cues.chat=now+rand(1.06,2.43)
    }
    if(now>cues.dish&&nearby.length){
      const s=pick(nearby),pos=spatial(s.x,1,s.z)
      for(let j=0;j<3;j++)for(const f of [1571,2984,4728])strike(.033,.26,f,f*.991,pos,.083*j)
      splash(pos,3730,.22,0,.188)
      cues.dish=now+rand(1.4,4.5)
    }
    if(now>cues.drip){
      const pos=spatial(p.x+rand(-3,3),.12,p.z+rand(-2,2))
      const f=rand(340,1080)
      strike(.027,.085,f,f*2.6,pos)
      splash(pos,4300,.072,.02,.09)
      cues.drip=now+rand(.06,.48)
    }
    if(now>cues.bike){
      const pos=spatial(-18,1,11.7)
      pos.positionX.linearRampToValueAtTime(21,now+5.5)
      const g=channel(.001,filter('lowpass',680,.39,pos))
      g.gain.linearRampToValueAtTime(.22,now+2.6);g.gain.exponentialRampToValueAtTime(.001,now+5.5)
      const motor=ac.createOscillator()
      motor.type='sawtooth';motor.frequency.value=68;motor.connect(g)
      motor.frequency.linearRampToValueAtTime(110,now+1.7);motor.frequency.linearRampToValueAtTime(87,now+2.7)
      motor.start();motor.stop(now+5.5);splash(pos,320,.66,1.65,3.1)
      cues.bike=now+rand(12,19)
    }
  }
  function footstep(){
    if(!enabled)return
    const wet=ctx.sheltered?.52:1
    strike(.069,.18,105,53)
    splash(master,350,.31,.0,.26)
    splash(master,2800,.159*wet,.036,.245)
    for(let i=0;i<4;i++)strike(.014*wet,.057,rand(650,1240),1830,master,rand(.05,.154))
  }
  return {enable,update,footstep}
}
