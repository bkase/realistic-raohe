// Image quality and performance acceptance for the WebGL renderer.
//
//   flock /tmp/t3-gb10-gpu.lock node tools/visual-audit.mjs [view ...] [--out=dir]
//
// Visits fixed cameras at 1680 x 1050, saves a PNG and report.json per run,
// and exits with 1 if a check fails. Statistics of the published captures of
// the same cameras are printed beside the new ones for comparison.
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

// Cameras the engine does not list among its own views.
const poses = {
  dining:[-2.22,1.59,-20.83,1.02,-.115,69],
  plate:[-4.122,1.11,-21.804,.84,-.62,40],
  beef:[3.958,1.135,-44.79,-2.189,-.534,50],
  guardians:[15.67,1.47,5.11,.004,.005,55],
  lion:[17.045,1.21,2.4,-.41,-.077,54]
}
const all = ['gate','lane','buns','water','dining','plate','beef','guardians','lion','temple']
// The four silk lanterns under the gate: centre and radius, as fractions of
// the frame's width, height and height.
const lanterns = {gate:[[.428,.45,.026],[.477,.45,.026],[.528,.45,.026],[.576,.45,.026]]}
const size = {width:1680,height:1050}
const limits = {
  stops:5,          // luminance range between the 1st and 99.5th percentile
  contrast:.09,     // standard deviation of display luma
  clipped:.03,      // share of pure white pixels
  crushed:.25,      // share of pure black pixels
  // Lit silk should read as red. Bleached to salmon it measures .76 and 80%;
  // the published capture measures .96 and 13%.
  lanternSat:.88,   // median HSV saturation
  salmon:.35,       // share of it paler than .80
  aoMean:[.55,.995], aoBlack:.02
}

const flag = process.argv.find(a=>a.startsWith('--out='))
const out = flag ? flag.slice(6) : '/tmp/raohe-audit'
const names = process.argv.slice(2).filter(a=>!a.startsWith('--'))
for (const name of names) if (!all.includes(name)) throw new Error('Unknown view '+name+'. Choose from '+all.join(', '))

function browserPath() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH
  const file = chromium.executablePath()
  if (existsSync(file)) return file
  // Also allow neighbouring browser revisions already installed by Playwright.
  const cache = dirname(dirname(dirname(file)))
  const tail = file.slice(cache.length+1).split('/').slice(1).join('/')
  return existsSync(cache) ? readdirSync(cache).filter(p=>/^chromium-\d+$/.test(p)).sort().reverse()
    .map(p=>join(cache,p,tail)).find(existsSync) : undefined
}

// Runs in the page before the app. Work queued on afterFrame happens in the
// same task as the engine's draw calls, while the drawing buffer is intact.
function instrument() {
  const raf = requestAnimationFrame.bind(window)
  window.requestAnimationFrame = run => raf(t=>{run(t);window.afterFrame?.()})

  const lin = v => v<=.04045 ? v/12.92 : ((v+.055)/1.055)**2.4
  const round = (v,n=3) => +v.toFixed(n)
  const at = (sorted,p) => sorted[Math.min(sorted.length-1,Math.floor(p*sorted.length))]

  // Tone and colour statistics of one finished frame.
  function measure(ctx,lamps=[]) {
    const {width:w,height:h} = ctx.canvas
    const d = ctx.getImageData(0,0,w,h).data, histogram = new Uint32Array(256)
    const tile = 30, across = Math.ceil(w/tile), lit = new Uint8Array(across*Math.ceil(h/tile))
    let white=0,black=0,sum=0,sum2=0
    for (let i=0,p=0;i<d.length;i+=4,p++) {
      const y = .2126*d[i]+.7152*d[i+1]+.0722*d[i+2], top = Math.max(d[i],d[i+1],d[i+2])
      histogram[Math.round(y)]++
      sum+=y;sum2+=y*y
      if (Math.min(d[i],d[i+1],d[i+2])>=254) white++
      if (top<=2) black++
      else lit[(p%w/tile|0)+(p/w/tile|0)*across]=1
    }
    const n = w*h, mean = sum/n
    const percentile = p => {let k=0,left=p*n;while(k<255 && (left-=histogram[k])>0)k++;return k/255}
    const low = percentile(.01), high = percentile(.995)
    const silk = []
    for (const [u,v,r] of lamps) for (let y=Math.ceil((v-r)*h);y<(v+r)*h;y++) for (let x=Math.ceil(u*w-r*h);x<u*w+r*h;x++) {
      if (Math.hypot(x-u*w,y-v*h)>r*h) continue
      const i=(y*w+x)*4, max=Math.max(d[i],d[i+1],d[i+2]), min=Math.min(d[i],d[i+1],d[i+2])
      // Skip the painted characters and the dark ribs.
      if (d[i]===max && max>140) silk.push((max-min)/max)
    }
    silk.sort((a,b)=>a-b)
    return {
      mean:round(mean/255), p1:round(low), p50:round(percentile(.5)), p995:round(high),
      stops:round(Math.log2((lin(high)+.0005)/(lin(low)+.0005)),1),
      contrast:round(Math.sqrt(Math.max(0,sum2/n-mean*mean))/255),
      clipped:round(white/n,4), crushed:round(black/n,4),
      // Non-finite pixels spread through temporal filters as solid black blocks.
      deadTiles:lit.reduce((k,v)=>k+!v,0),
      ...(silk.length>50 ? {lanternSat:round(at(silk,.5)), salmon:round(silk.filter(s=>s<.8).length/silk.length)} : {})
    }
  }

  // Point-sample whatever the engine left on a texture unit into 256 x 256
  // floats. The host caches its program, VAO and pipeline state: restore them.
  let probe
  function sample(gl,unit) {
    const active = gl.getParameter(gl.ACTIVE_TEXTURE)
    gl.activeTexture(gl.TEXTURE0+unit)
    if (!gl.getParameter(gl.TEXTURE_BINDING_2D)) {gl.activeTexture(active);return null}
    const old = {program:gl.getParameter(gl.CURRENT_PROGRAM),vao:gl.getParameter(gl.VERTEX_ARRAY_BINDING),
      fbo:gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),read:gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),
      sampler:gl.getParameter(gl.SAMPLER_BINDING),viewport:gl.getParameter(gl.VIEWPORT),mask:gl.getParameter(gl.COLOR_WRITEMASK),
      on:[gl.BLEND,gl.DEPTH_TEST,gl.SCISSOR_TEST,gl.CULL_FACE].filter(cap=>gl.isEnabled(cap))}
    if (!probe) {
      const program = gl.createProgram()
      for (const [type,source] of [
        [gl.VERTEX_SHADER,'void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}'],
        [gl.FRAGMENT_SHADER,'precision highp float;precision highp sampler2D;uniform sampler2D t;out vec4 o;'+
          'void main(){o=texelFetch(t,ivec2(gl_FragCoord.xy/256.*vec2(textureSize(t,0))),0);}']
      ]) {
        const shader = gl.createShader(type)
        gl.shaderSource(shader,'#version 300 es\n'+source)
        gl.compileShader(shader)
        gl.attachShader(program,shader)
      }
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Audit probe: '+gl.getProgramInfoLog(program))
      const color = gl.createRenderbuffer(), fbo = gl.createFramebuffer(), nearest = gl.createSampler()
      gl.bindRenderbuffer(gl.RENDERBUFFER,color)
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA32F,256,256)
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,color)
      for (const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.samplerParameteri(nearest,k,gl.NEAREST)
      probe = {program,fbo,nearest,vao:gl.createVertexArray(),t:gl.getUniformLocation(program,'t')}
    }
    gl.useProgram(probe.program)
    gl.uniform1i(probe.t,unit)
    gl.bindSampler(unit,probe.nearest)
    gl.bindVertexArray(probe.vao)
    gl.bindFramebuffer(gl.FRAMEBUFFER,probe.fbo)
    gl.viewport(0,0,256,256)
    gl.colorMask(true,true,true,true)
    old.on.forEach(cap=>gl.disable(cap))
    gl.drawArrays(gl.TRIANGLES,0,3)
    const pixels = new Float32Array(256*256*4)
    gl.readPixels(0,0,256,256,gl.RGBA,gl.FLOAT,pixels)
    old.on.forEach(cap=>gl.enable(cap))
    gl.colorMask(...old.mask)
    gl.viewport(...old.viewport)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,old.fbo)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,old.read)
    gl.bindVertexArray(old.vao)
    gl.bindSampler(unit,old.sampler)
    gl.useProgram(old.program)
    gl.activeTexture(active)
    return pixels
  }

  // GTAO target, unit 20: b = visibility, a = contact shadow.
  function occlusion(gl) {
    const p = sample(gl,20)
    if (!p) return null
    const visible = []
    let contact = 0
    for (let i=0;i<p.length;i+=4) {visible.push(p[i+2]);if (p[i+3]<.95) contact++}
    visible.sort((a,b)=>a-b)
    const n = visible.length
    return {mean:round(visible.reduce((a,b)=>a+b)/n),p5:round(at(visible,.05)),
      black:round(visible.filter(v=>v<.02).length/n,4),contact:round(contact/n)}
  }

  // Shadow atlas, unit 13: 4 x 4 tiles of lamp depth, 1 where nothing is hit.
  function shadows(gl) {
    const p = sample(gl,13)
    if (!p) return null
    const tiles = Array.from({length:16},()=>({hit:0,low:1,high:0}))
    for (let y=0;y<256;y++) for (let x=0;x<256;x++) {
      const z = p[(y*256+x)*4], tile = tiles[(x>>6)+(y>>6)*4]
      if (z<.99999) {tile.hit++;tile.low=Math.min(tile.low,z);tile.high=Math.max(tile.high,z)}
    }
    // A tile keeps its last lamp after release, so only judge assigned slots.
    const live = tiles.filter((_,slot)=>market.slots[slot])
    return {assigned:live.length,filled:live.filter(t=>t.hit>80 && t.high-t.low>.005).length}
  }

  const nextFrame = work => new Promise((resolve,reject)=>{
    const seen = market.frames
    window.afterFrame = () => {
      if (market.frames===seen) return
      window.afterFrame = null
      try {resolve(work?.())} catch(error) {reject(error)}
    }
  })

  window.audit = {
    async visit(pose,lamps) {
      const {gl} = market, view = gl.canvas, errors = new Set()
      const check = () => {const e=gl.getError();if (e) errors.add('GL 0x'+e.toString(16))}
      const small = Object.assign(document.createElement('canvas'),{width:48,height:30}).getContext('2d',{willReadFrequently:true})
      market.jump(pose)
      await nextFrame()
      // Let exposure, history and the local probe settle, watching each frame.
      const since = performance.now()
      let frames = 0, black = 0
      while (performance.now()-since<2300 || frames<45) await nextFrame(()=>{
        check()
        small.drawImage(view,0,0,48,30)
        const d = small.getImageData(0,0,48,30).data
        let sum = 0
        for (let i=0;i<d.length;i+=4) sum+=d[i]+d[i+1]+d[i+2]
        if (sum/(48*30*3)<1.5) black++
        frames++
      })
      // A one-pixel readback makes each interval cover the queued GPU work.
      const pixel = new Uint8Array(4), ms = []
      let last = 0, draws = 0, triangles = 0
      for (let i=0;i<31;i++) await nextFrame(()=>{
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null)
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        const now = performance.now()
        if (i) {ms.push(now-last);draws+=market.stats.draws;triangles+=market.stats.triangles}
        last = now
      })
      ms.sort((a,b)=>a-b)
      return nextFrame(()=>{
        const full = Object.assign(document.createElement('canvas'),{width:view.width,height:view.height}).getContext('2d')
        full.drawImage(view,0,0)
        const hdr = market.inspect(), ao = occlusion(gl), shadow = shadows(gl)
        check()
        return {
          image:measure(full,lamps),png:full.canvas.toDataURL('image/png'),
          pose:Array.from(market.pose),nonFinite:hdr.invalid,peak:round(hdr.peak,1),frames,black,ao,shadow,
          errors:[...errors],lost:gl.isContextLost(),tier:market.tier,
          perf:{ms:round(at(ms,.5),2),p95:round(at(ms,.95),2),draws:Math.round(draws/ms.length),triangles:Math.round(triangles/ms.length)}
        }
      })
    },
    async reference(name,lamps) {
      const img = new Image()
      img.src = 'captures/'+name+'.jpg'
      try {await img.decode()} catch {return null}
      const ctx = Object.assign(document.createElement('canvas'),{width:img.naturalWidth,height:img.naturalHeight}).getContext('2d')
      ctx.drawImage(img,0,0)
      return measure(ctx,lamps)
    }
  }
}

function judge(name,r) {
  const {image:i,ao,shadow} = r, bad = []
  const need = (ok,text) => {if (!ok) bad.push(text)}
  need(!r.errors.length && !r.lost,'WebGL errors '+(r.errors.join(' ') || 'context lost'))
  need(r.nonFinite===0,r.nonFinite+' non-finite HDR samples')
  need(r.black===0,r.black+' of '+r.frames+' frames black')
  need(i.deadTiles===0,i.deadTiles+' solid black tiles')
  need(Math.hypot(r.pose[0]-r.wanted[0],r.pose[2]-r.wanted[2])<.05,'camera missed its position')
  need(i.stops>=limits.stops,'dynamic range '+i.stops+' stops')
  need(i.contrast>=limits.contrast,'contrast '+i.contrast)
  need(i.clipped<=limits.clipped,'clipped highlights '+(i.clipped*100).toFixed(1)+'%')
  need(i.crushed<=limits.crushed,'crushed shadows '+(i.crushed*100).toFixed(1)+'%')
  if (lanterns[name]) {
    need(i.lanternSat>=limits.lanternSat,'lantern saturation '+i.lanternSat)
    need(i.salmon<=limits.salmon,'salmon share of the lanterns '+i.salmon)
  }
  need(ao && ao.mean>=limits.aoMean[0] && ao.mean<=limits.aoMean[1] && ao.p5<.95 && ao.black<=limits.aoBlack,
    'ambient occlusion '+JSON.stringify(ao))
  need(shadow && shadow.assigned>0 && shadow.filled===shadow.assigned,'shadow atlas '+JSON.stringify(shadow))
  return bad
}

const args = ['--enable-gpu','--disable-dev-shm-usage','--ignore-gpu-blocklist','--disable-frame-rate-limit','--disable-gpu-vsync']
if (existsSync('/dev/nvidia0') && !process.env.DISPLAY) args.push('--use-angle=gl-egl')
mkdirSync(out,{recursive:true})
const server = await createServer({server:{port:0,hmr:false,host:'127.0.0.1'},logLevel:'error'})
await server.listen()
const browser = await chromium.launch({executablePath:browserPath(),args})
const report = {views:{}}, failures = []
try {
  const page = await browser.newPage({viewport:size}), errors = []
  page.setDefaultTimeout(90000)
  // An error while loading, such as a shader that fails to link, is final.
  let stop
  const broken = new Promise((_,reject)=>stop=reject)
  broken.catch(()=>{})
  const note = text => {errors.push(text.slice(0,300));stop(new Error('Page failed: '+text.slice(0,1500)))}
  page.on('pageerror',e=>note(e.message))
  page.on('console',m=>{if (m.type()==='error' || /GL_INVALID|CONTEXT_LOST/.test(m.text())) note(m.text())})
  await page.addInitScript(instrument)
  // A fixed scale keeps the quality controller from resizing the captures.
  await page.goto(server.resolvedUrls.local[0]+'?scale=1')
  await Promise.race([broken,page.waitForFunction(()=>window.market?.frames>4 && !document.querySelector('#loading'))])
  const start = await page.evaluate(()=>({gpu:market.gpu,views:market.views,stats:{...market.stats}}))
  Object.assign(report,{gpu:start.gpu,scene:start.stats,limits})
  for (const name of names.length ? names : all) {
    const pose = start.views[name] ?? poses[name], lamps = lanterns[name]
    const [result,reference] = [await page.evaluate(([p,l])=>audit.visit(p,l),[pose,lamps]),
      await page.evaluate(([n,l])=>audit.reference(n,l),[name,lamps])]
    writeFileSync(join(out,name+'.png'),Buffer.from(result.png.split(',')[1],'base64'))
    delete result.png
    result.wanted = pose
    const bad = judge(name,result)
    for (const text of bad) failures.push(name+': '+text)
    report.views[name] = {...result,reference,failures:bad}
  }
  for (const text of errors) failures.push('page: '+text)
} finally {
  await browser.close()
  await server.close()
}
report.failures = failures
writeFileSync(join(out,'report.json'),JSON.stringify(report,null,1))

const table = pick => Object.fromEntries(Object.entries(report.views).map(([name,r])=>[name,pick(r)]))
const versus = (r,key) => r.image[key]+(r.reference ? ' ('+r.reference[key]+')' : '')
console.log(report.gpu+', '+size.width+' x '+size.height+'. Published captures in brackets.')
console.table(table(r=>({mean:versus(r,'mean'),stops:versus(r,'stops'),contrast:versus(r,'contrast'),
  'clipped':versus(r,'clipped'),'crushed':versus(r,'crushed'),'HDR peak':r.peak,
  ...(r.image.lanternSat ? {'lantern sat':versus(r,'lanternSat'),salmon:versus(r,'salmon')} : {})})))
console.table(table(r=>({'non-finite':r.nonFinite,'black frames':r.black+'/'+r.frames,'AO mean':r.ao?.mean,'AO p5':r.ao?.p5,
  contact:r.ao?.contact,'shadow tiles':r.shadow && r.shadow.filled+'/'+r.shadow.assigned,tier:r.tier,
  draws:r.perf.draws,triangles:r.perf.triangles,'frame ms':r.perf.ms,'p95 ms':r.perf.p95})))
console.log(failures.length ? 'FAILED\n  '+failures.join('\n  ') : 'All checks passed.')
console.log('Images and report.json are in '+out)
process.exitCode = failures.length ? 1 : 0
