import * as T from 'three'

// x, eye height, z, yaw, pitch, field of view
export const views = {
  gate:[-.39,1.56,11.4,-.03,.176,68],
  lane:[-1.95,1.59,-2.3,.031,.03,68],
  buns:[-1.57,1.64,-5.62,-1.41,-.49,58],
  water:[1.8,.29,6.83,.139,.053,66],
  signs:[1.85,1.63,-11,.1,.71,70],
  shelter:[-3.07,1.54,-8.36,-.93,-.08,69],
  temple:[8.78,1.57,11.9,-.46,.29,68],
  alley:[3.52,1.55,-21.5,-1.58,-.02,66],
  noodles:[2.74,1.55,-2.03,-1.53,-.54,59],
  table:[-3.83,1.23,-21.68,.85,-.575,51]
}

export function walking(ctx,camera,audio) {
  const canvas=document.getElementById('view'),buttons=document.getElementById('controls')
  const hint=document.getElementById('hint'),stick=document.getElementById('stick')
  const coarse=matchMedia('(pointer: coarse)').matches
  let yaw=0,pitch=0,eye=1.58,angle=64,phase=0,mute=null
  let moveID,lookID,sx,sy,lx,ly,help=false,timeout,hide=false
  const move=new T.Vector2(),target=new T.Vector2(),speed=new T.Vector2(),keys=new Set()
  const lensAngle=fov=>Math.min(106,fov+Math.max(0,1-camera.aspect)*57)
  function jump([x,y,z,ry,rx,fov=64]){
    speed.set(0,0);camera.position.set(x,y,z)
    eye=y;yaw=ry;pitch=rx;angle=fov
    camera.rotation.set(rx,ry,0,'YXZ')
    camera.fov=lensAngle(fov);camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function hud(){
    buttons.classList.toggle('quiet',hide)
    hint.textContent=coarse?'Slide left to walk · Drag right to look':help?
      'WASD / arrows to walk · Drag to look · C crouch · Shift hurry · 1–9 viewpoints · 0 dining · M audio · F full screen · H help':
      'W A S D  to walk   ·   Drag to look   ·   1 – 9  viewpoints   ·   0  dining'
    clearTimeout(timeout)
    if(!help)timeout=setTimeout(()=>buttons.classList.add('quiet'),5500)
  }
  function listen(on){
    mute=!on
    audio.enable(on)
    buttons.dataset.sound=on?'on':'off'
    document.getElementById('sound').setAttribute('aria-pressed',String(on))
  }
  function start(){
    if(mute===null)listen(true)
    if(!help)buttons.classList.add('quiet')
  }
  function full(){
    if(document.fullscreenElement)document.exitFullscreen()
    else document.documentElement.requestFullscreen?.()?.catch(()=>{})
  }
  document.getElementById('sound').onclick=()=>listen(mute!==false)
  document.getElementById('help').onclick=()=>{hide=false;help=!help;hud()}
  const fullButton=document.getElementById('full')
  if(!document.fullscreenEnabled)fullButton.style.display='none'
  fullButton.onclick=full
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
    const key=e.code
    if(key==='KeyM')return listen(mute!==false)
    if(key==='KeyF')return full()
    if(key==='KeyH'){help=!help;hide=false;return hud()}
    if(key==='Escape'){help=false;hide=true;return hud()}
    if(/^Digit[0-9]$/.test(key)){jump(Object.values(views).at(Number(key.at(-1))-1));start();return}
    if(key.startsWith('Arrow') || ['KeyW','KeyS','KeyA','KeyD','KeyC','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(key)){
      e.preventDefault();keys.add(key);start()
    }
  })
  addEventListener('keyup',e=>keys.delete(e.code))
  const clear=()=>{keys.clear();move.set(0,0);moveID=lookID=undefined;stick.style.display='none'}
  addEventListener('blur',clear)
  canvas.addEventListener('pointerdown',e=>{
    start();canvas.setPointerCapture(e.pointerId)
    if(e.pointerType==='touch'&&e.clientX<innerWidth*.4){
      moveID=e.pointerId;sx=e.clientX;sy=e.clientY
      Object.assign(stick.style,{left:sx+'px',top:sy+'px',display:'block'})
      stick.firstChild.style.transform='none'
    }else{lookID=e.pointerId;lx=e.clientX;ly=e.clientY}
  })
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId===moveID){
      move.set((e.clientX-sx)/44,(e.clientY-sy)/44).clampLength(0,1)
      stick.firstChild.style.transform='translate('+move.x*38+'px,'+move.y*38+'px)'
    }else if(e.pointerId===lookID){
      const scale=2.4/innerHeight
      yaw-=(e.clientX-lx)*scale;pitch-=(e.clientY-ly)*scale
      lx=e.clientX;ly=e.clientY
    }else if(e.clientY>innerHeight-110 && !hide)hud()
  })
  function release(e){
    if(e.pointerId===moveID){moveID=undefined;move.set(0,0);stick.style.display='none'}
    if(e.pointerId===lookID)lookID=undefined
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,release)
  canvas.addEventListener('wheel',e=>{angle=T.MathUtils.clamp(angle+e.deltaY*.03,38,82)},{passive:true})
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  const pressed=(a,b)=>+(keys.has(a)||keys.has(b))
  function walk(time,dt) {
    const p=camera.position
    yaw+=dt*1.47*(pressed('KeyQ')-pressed('KeyE'))
    pitch=T.MathUtils.clamp(pitch,-1.42,1.45)
    target.set(pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp'))
    target.add(move).clampLength(0,1).rotateAround(zero,-yaw)
    target.multiplyScalar(pressed('ShiftLeft','ShiftRight')?2.75:1.5)
    speed.lerp(target,1-Math.exp(-dt*9.25))
    const velocity=speed.length()
    if(velocity>.002){
      p.x+=speed.x*dt;p.z+=speed.y*dt
      for(const b of ctx.blocks){
        const dx=p.x-b.x,dz=p.z-b.z
        const ox=.21+b.w/2-Math.abs(dx), oz=.21+b.d/2-Math.abs(dz)
        if(ox>0&&oz>0) {
          if(ox<oz) p.x+=Math.sign(dx||1)*ox
          else p.z+=Math.sign(dz||1)*oz
        }
      }
      p.x=T.MathUtils.clamp(p.x,p.z>1?-15:-12,p.z>1?20:12)
      p.z=T.MathUtils.clamp(p.z,-65.7,16.84)
      const prev=Math.floor(phase/Math.PI)
      phase+=velocity*dt*4.38
      if(prev!==Math.floor(phase/Math.PI)){
        ctx.footfall(p.x+Math.cos(yaw)*.112*(prev%2?1:-1),p.z-Math.sin(yaw)*.112*(prev%2?1:-1))
        audio.footstep()
      }
      if(target.lengthSq()>0)eye=1.58
    }
    const step=Math.min(1.12,velocity*.71)
    const gy=pressed('KeyC')?.63:eye
    p.y=T.MathUtils.damp(p.y,gy+Math.sin(time*1.81)*.005+Math.sin(phase*2)*step*.031,14,dt)
    camera.rotation.set(pitch+.003*Math.sin(time*1.71)+step*.0035*Math.sin(2*phase-.4),
      yaw+.0027*Math.cos(time*1.48)+step*.007*Math.cos(phase),step*.011*Math.sin(phase)+.0018*Math.sin(time*1.11),'YXZ')
    camera.fov=T.MathUtils.damp(camera.fov,lensAngle(angle),8,dt)
    camera.updateProjectionMatrix()
    ctx.cover=ctx.roofs.find(a=>{
      const x=Math.abs(a.x-p.x),z=Math.abs(a.z-p.z)
      if(!a.parasol)return x<a.w/2&&z<a.d/2
      return Math.max(x,z)+(Math.SQRT2-1)*Math.min(x,z)<a.w/2
    })
    ctx.sheltered=!!ctx.cover
    audio.update(time,camera)
  }
  const zero=new T.Vector2()
  const firstView=new URLSearchParams(location.search).get('view')
  jump(firstView==='lions'?[17.045,1.21,2.4,-.41,-.077,54]:views.gate)
  hud()
  return {walk,jump,hud,look(ry,rx){yaw=ry;pitch=rx}}
}
