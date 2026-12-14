import * as T from 'three'
import { layout } from './layout.js'
import { rainSheets } from './sheets.js'
import { streetFurniture } from './service.js'
import { buildArchitecture } from './architecture.js'
import { buildStalls } from './stalls.js'
import { buildCrowd } from './crowd.js'
import { batch } from './batch.js'
import { lightField, illuminate, addSky, captureMarket, compactMaterials, turbulence } from './light.js'
import { protections, loadPavement, pavement } from './pavement.js'
import { weather } from './weather.js'
import { optics } from './optics.js'
import { shadowCache } from './practicals.js'
import { walking, views } from './walk.js'
import { soundscape } from './audio.js'

const loading=document.getElementById('loading'), progress=loading.querySelector('progress')
const report=msg=>{(window.diagnostics??=[]).push(String(msg));console.log(msg)}
const advance=async value=>{progress.value=value;await new Promise(resolve=>setTimeout(resolve,12))}

async function start() {
  const params=new URLSearchParams(location.search)
  const renderer=new T.WebGLRenderer({canvas:document.getElementById('view'),powerPreference:'high-performance',antialias:false})
  renderer.info.autoReset=false
  const gl=renderer.getContext()
  report(gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER))
  if(!renderer.extensions.has('EXT_color_buffer_float')) throw Error('WebGL 2 with HDR render targets is required')
  renderer.debug.onShaderError=(gl,program,vs,fs)=>{
    const error=gl.getProgramInfoLog(program)+'\n'+gl.getShaderInfoLog(vs)+'\n'+gl.getShaderInfoLog(fs)
    report(error)
    window.badShader={vertex:gl.getShaderSource(vs),fragment:gl.getShaderSource(fs)}
    console.error(error)
  }
  const scene=new T.Scene(),world=new T.Group(),camera=new T.PerspectiveCamera(64,innerWidth/innerHeight,.045,120)
  scene.fog=new T.FogExp2(0x1c2838,.027)
  scene.background=new T.Color(0x1a2235)
  scene.add(world)
  camera.layers.enable(1)
  const blocks=[],lamps=[],roofs=[],shadows=[],heatSources=[],ticks=[]
  const ctx={
    scene,world,lamps,blocks,roofs,shadows,heatSources,time:{value:0},stalls:layout(),
    models:[],people:[],umbrellas:[],turbulence:turbulence(),
    tick:f=>ticks.push(f),block:(x,z,w,d)=>blocks.push({x,z,w,d}),
    light:(x,y,z,color,power,radius=5,fixture=false)=>lamps.push({x,y,z,color,power,radius,fixture}),
    shadow:(x,z,w,d,a=.65)=>shadows.push([x,z,w,d,a]),
    shelter:(x,z,w,d,y)=>roofs.push({x,z,w,d,y}),
    heat:(x,y,z,radius=.25,strength=1,kind='steam')=>heatSources.push({x,y,z,radius,strength,kind})
  }
  const software=params.has('compact')||/swiftshader|llvmpipe/i.test(window.diagnostics[0])
  ctx.compact=software
  const maxSize=software?750:1850
  let scale=1
  function resize(){
    const limit=4096/Math.max(1,innerWidth,innerHeight)
    const override=Number(params.get('scale'))
    const ratio=override>0?Math.min(limit,Math.max(.25,override)):Math.min(devicePixelRatio,1.5,maxSize/Math.max(innerWidth,innerHeight))*scale
    camera.aspect=innerWidth/innerHeight
    camera.updateProjectionMatrix()
    lens.resize(innerWidth,innerHeight,ratio)
  }
  loadPavement(ctx)
  buildCrowd(ctx)
  await Promise.all(['Market','Brush'].map(name=>document.fonts.load('bold 36px '+name)))
  await advance(18)
  buildArchitecture(ctx)
  await advance(34)
  buildStalls(ctx)
  streetFurniture(ctx)
  rainSheets(ctx)
  for(const s of ctx.stalls)ctx.block(s.x,s.z,s.d,s.w-.09)
  await advance(51)
  await Promise.all(ctx.models)
  ctx.grid=lightField(ctx)
  await advance(67)
  const stats=batch(ctx)
  report(JSON.stringify({...stats,lights:lamps.length,heat:heatSources.length,people:ctx.people.length,umbrellas:ctx.umbrellas.length}))
  addSky(ctx)
  protections(ctx)
  if(software)compactMaterials(ctx)
  else {
    ctx.updateShadows=shadowCache(ctx,renderer)
    ctx.updateShadows({position:{x:-2,z:-5.4}})
    illuminate(ctx)
    captureMarket(ctx,renderer)
  }
  const lens=optics(ctx,renderer,camera)
  resize()
  addEventListener('resize',resize)
  const ground=pavement(ctx,lens.mirror.texture)
  const rain=weather(ctx)
  const audio=soundscape(ctx)
  const walk=walking(ctx,camera,audio)
  if(Object.hasOwn(views,params.get('view')))walk.jump(views[params.get('view')])
  await advance(82)
  const time=ctx.time
  let clock=performance.now(),frames=0,avg=0,last=clock
  const debug={ctx,renderer,camera,views,walk,ground,rain,stats,fps:0,frames:0}
  function render(now){
    const elapsed=(now-last)/1000
    const dt=T.MathUtils.clamp(elapsed,.0001,software?.23:.09)
    last=now
    time.value+=dt
    walk.walk(time.value,dt)
    for(const tick of ticks)tick(time.value,dt,camera)
    lens.render(dt,ground,rain)
    debug.frames++
    frames++
    if(now-clock>1400){
      debug.fps=frames*1000/(now-clock)
      if(debug.frames>26 && !software && !params.get('scale')){
        avg=avg?avg*.42+debug.fps*.58:debug.fps
        const updated=avg<31?Math.max(.67,scale-.11):avg>56?Math.min(1,scale+.055):scale
        if(updated!==scale){scale=updated;resize()}
      }
      clock=now;frames=0
    }
    requestAnimationFrame(render)
  }
  render(performance.now())
  if(import.meta.env.DEV) window.market=debug
  progress.value=100;loading.style.opacity=0
  setTimeout(()=>loading.remove(),700)
  walk.hud()
}
start().catch(e=>{
  report(e.stack||e)
  loading.querySelector('span').textContent=e.message
  console.error(e)
})
