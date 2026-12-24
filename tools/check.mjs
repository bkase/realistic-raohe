// Run with npm test. Pass --capture to regenerate the reference viewpoints.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import { resolve, dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium,webkit } from 'playwright'
import {phoneCheck} from './phone.mjs'
import { createServer } from 'vite'
import {profile,exerciseBudget} from './profile.mjs'

function browserPath() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH
  const file = chromium.executablePath()
  if (existsSync(file)) return file
  // Also allow neighbouring browser revisions already installed by Playwright.
  const cache = dirname(dirname(dirname(file)))
  if (!existsSync(cache)) return
  for (const candidate of readdirSync(cache).filter(p => /^chromium-\d+$/.test(p)).sort().reverse()) {
    const path = join(cache, candidate, file.slice(cache.length+1).split('/').slice(1).join('/'))
    if (existsSync(path)) return path
  }
}

const capture = process.argv.includes('--capture')
const benchmark=process.argv.find(x=>/^--profile(=\d+)?$/.test(x))
const errors = []
function watch(page) {
  page.setDefaultTimeout(90000)
  page.on('request',r=>{if(/\/(cast|voices)\//.test(r.url()))errors.push('Unexpected crowd asset request')})
  page.on('pageerror', err => errors.push(err.message))
  page.on('console', msg => {
    if (msg.type()==='error' || /GL_INVALID|CONTEXT_LOST/.test(msg.text())) errors.push(msg.text().slice(0,300))
  })
  page.on('response', res => { if (res.status()>=400) errors.push(res.status()+' '+res.url().slice(0,100)) })
}
const args = ['--enable-gpu','--disable-dev-shm-usage','--ignore-gpu-blocklist']
if(benchmark)args.push('--disable-frame-rate-limit','--disable-gpu-vsync')
if (existsSync('/dev/nvidia0') && !process.env.DISPLAY) {
  args.push('--use-angle=gl-egl')
}
const useWebkit=process.argv.includes('--webkit')
const browser = useWebkit ? await webkit.launch({executablePath:process.env.WEBKIT_PATH})
  : await chromium.launch({executablePath:browserPath(),args})
const server = await createServer({ server:{port:0, hmr:false, host:'127.0.0.1'}, logLevel:'error' })
try {
  await server.listen()
  if(useWebkit || process.argv.includes('--phone')){
    await phoneCheck(browser,server.resolvedUrls.local[0],watch)
    assert.deepEqual(errors,[])
    console.log('Phone layout, sound unlock, walking and rotation passed.')
  }else await desktopCheck()
} catch (e) {
  console.error(errors)
  throw e
} finally {
  await browser.close()
  await server.close()
}

async function desktopCheck(){
  const page = await browser.newPage({hasTouch:true,viewport:capture?{width:1680,height:1050}:{width:1280,height:800}})
  watch(page)
  await page.goto(server.resolvedUrls.local[0] + (capture||benchmark?'?scale=1':''))
  await page.waitForFunction(() => window.market?.frames>4 && !document.querySelector('#loading'))
  const info = await page.evaluate(()=>({
    gpu:market.gpu,...market.stats,views:Object.keys(market.views),lions:market.lions,
    compact:market.compact
  }))
  console.log(info)
  if(benchmark){
    const size=page.viewportSize()
    await profile(page,Number(benchmark.split('=')[1])||1920)
    await page.setViewportSize(size)
  }
  assert.equal(info.stalls,46)
  assert.equal(info.programs,31)
  assert.ok(info.draws>0 && info.triangles>100000)
  assert.ok(info.signs===info.jobs && info.jobs>=172 && info.fans>0)
  assert.ok(info.fixtures>0)
  assert.equal(info.probe,!info.compact)
  assert.ok(Math.abs(info.lions[0]-17.045)<.001)
  assert.ok(info.lights>500 && info.bounce && info.batches<info.count/20)
  assert.equal(info.menus,13)
  assert.equal(info.views.length,10)
  if (capture) {
    mkdirSync('captures',{recursive:true})
    await page.locator('#controls').evaluate(el=>el.style.visibility='hidden')
  }
  async function save(name) {
    await page.waitForTimeout(1130)
    await page.screenshot({path:'captures/'+name+'.jpg', type:'jpeg',quality:95})
  }
  for (const [i,name] of info.views.entries()) {
    await page.keyboard.press('Digit'+((i+1)%10))
    await page.waitForFunction(n=>{
      const [x,,z]=market.views[n]
      return Math.abs(market.pose[0]-x)+Math.abs(market.pose[2]-z)<.03
    },name)
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    const sample=await page.evaluate(()=>({
      ...market.inspect(),error:market.gl.getError(),finite:market.pose.every(Number.isFinite),
      draws:market.stats.draws,triangles:market.stats.triangles
    }))
    assert.equal(sample.error,0,name)
    assert.equal(sample.invalid,0,name+' non-finite HDR samples')
    assert.ok(sample.finite && sample.peak>.1 && sample.draws>0 && sample.triangles>0,name)
    if (capture) await save(name)
    if(name==='temple'){
      const inspect=()=>page.evaluate(()=>Array.from(market.guardians))
      const distant=await inspect()
      assert.equal(distant.length,2)
      assert.ok(distant.every(n=>n<2000))
      for(const [filename,position] of [
        ['guardians',[15.67,1.47,5.11,.004,.005,55]],
        ['lioness',[14.38,1.29,2.34,.436,-.09,55]],
        ['lion',[17.045,1.21,2.4,-.41,-.077,54]]
      ]){
        await page.evaluate(v=>market.jump(v),position)
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
        if(capture)await save(filename)
      }
      assert.ok((await inspect()).some(n=>n>=40000))
    }
    if (name==='gate') assert.equal(await page.evaluate(()=>market.sheltered),false)
    if(name==='buns'){
      await page.waitForFunction(()=>market.history)
      const check=await page.evaluate(()=>{
        const ids=Array.from(market.slots).filter(Boolean)
        return {assigned:ids.length,distinct:new Set(ids).size,
          depthSize:market.stats.shadowSize,historySize:market.inspect().historyWidth}
      })
      assert.ok(check.assigned>0 && check.assigned<=16)
      assert.equal(check.distinct,check.assigned)
      assert.equal(check.depthSize,info.compact?1024:2048)
      assert.ok(check.historySize>0)
      console.log('Live shadows and reflection history',check)
    }
    if(name==='table'){
      assert.ok(await page.evaluate(()=>market.parasol && market.sheltered))
      if(info.probe)await page.waitForFunction(()=>market.fade===1 && market.probeReady &&
        Math.hypot(market.probeX-market.pose[0],market.probeZ-market.pose[2])<.01)
    }
    if (name==='shelter') assert.equal(await page.evaluate(()=>market.sheltered),true)
  }
  if (capture) {
    for (const [name,view] of Object.entries({
      beef:[3.958,1.135,-44.79,-2.189,-.534,50],
      plate:[-4.122,1.11,-21.804,.84,-.62,40],
      eat:[-3.6,1.51,-22.12,1.25,-.65,59],
      dine3:[-9,1.56,2.33,1.06,-.42,66],
      dining:[-2.22,1.59,-20.83,1.02,-.115,69],
      fruit:[-2.62,1.5,-5.94,1.57,-.32,63],
      fry:[2.63,1.62,-5.77,-1.53,-.41,55],
      canopy:[-1.87,1.57,-4.1,-.24,.63,72],
      grill:[-2.82,1.49,-10.00,1.5,-.367,55],
      crossing:[1.89,1.58,-23.18,.092,.14,67]
    })) {
      await page.evaluate(view=>market.jump(view),view)
      await save(name)
    }
  }

  async function returnToGate(){
    await page.keyboard.press('Digit1')
    // Camera jumps take effect on the next Blood tick. A previous viewpoint
    // can already satisfy the walking target before the key reaches the engine.
    await page.waitForFunction(()=>Math.abs(market.pose[2]-market.views.gate[2])<.01)
  }
  await returnToGate()
  await page.keyboard.down('w')
  await page.waitForFunction(()=>market.pose[2]<10.55)
  await page.keyboard.up('w')
  await page.waitForFunction(()=>market.steps>0 && market.foot[2]>=0 && market.foot[1]>9)
  await page.mouse.move(260,300)
  await page.mouse.down()
  await page.mouse.move(430,250,{steps:6})
  await page.mouse.up()
  await page.waitForFunction(()=>market.pose[3]<-.25)
  await page.keyboard.down('c')
  await page.waitForFunction(()=>market.pose[1]<.86)
  await page.keyboard.up('c')
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'true')
  assert.equal(await page.evaluate(()=>market.audio),'worklet')
  await page.keyboard.press('m')
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'false')
  await returnToGate()
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  await touch('touchStart',[{id:1,x:140,y:420},{id:2,x:900,y:320}])
  await touch('touchMove',[{id:1,x:140,y:355},{id:2,x:1035,y:320}])
  await page.waitForFunction(()=>market.pose[2]<11.08 && market.pose[3]<-.22)
  await touch('touchEnd',[])
  console.log('Walk, look, crouch, multi-touch, rain cover, sound and ten camera views passed.',
    await page.evaluate(()=>({fps:market.fps,draws:market.stats.draws,triangles:market.stats.triangles,audio:market.audio,frames:market.frames})))
  assert.equal(await page.evaluate(()=>market.gl.isContextLost()),false)
  assert.deepEqual(errors,[])
  if(!info.compact){
    await page.goto(server.resolvedUrls.local[0]+'?view=lions')
    await page.waitForFunction(()=>window.market?.frames>8 && !document.querySelector('#loading'))
    const result=await exerciseBudget(page)
    assert.ok(result.atLion && result.restored && !result.lost)
    assert.equal(result.error,0)
    assert.ok(result.reduced<result.initialWidth && result.events.some(e=>e[2]===0))
    assert.equal(result.final,page.viewportSize().width)
    console.log('Adaptive lighting, render size and sample budget transitions passed',result)
  }
  await page.close()
  if (existsSync('dist/Raohe.html')) {
    const offline=await browser.newPage({offline:true,viewport:{width:1000,height:625}})
    watch(offline)
    // Exercise the file-origin fallback on a browser without a worklet.
    // Listen to the actual buffers scheduled on its native AudioContext.
    await offline.addInitScript(()=>{
      const Native=window.AudioContext
      window.AudioContext=class extends Native {
        get audioWorklet(){return undefined}
        createBufferSource(){
          const source=super.createBufferSource()
          const start=source.start.bind(source)
          source.start=(...args)=>{
            for(let i=0;i<2;i++){
              const data=source.buffer.getChannelData(i)
              if(!data.every(Number.isFinite))throw Error('Non-finite audio sample')
              if(data.some(x=>Math.abs(x)>1e-6))window.audioChannels=(window.audioChannels||0)|(1<<i)
            }
            start(...args)
          }
          return source
        }
      }
    })
    await offline.goto(pathToFileURL(resolve('dist/Raohe.html')).href)
    await offline.waitForFunction(()=>!document.querySelector('#loading'))
    await offline.keyboard.press('Digit0')
    await offline.waitForFunction(()=>window.audioChannels===3)
    await offline.waitForTimeout(1100)
    assert.deepEqual(await offline.evaluate(()=>[...document.fonts].map(f=>f.status)),['loaded','loaded'])
    assert.equal(await offline.getAttribute('#sound','aria-pressed'),'true')
    assert.equal(await offline.evaluate(()=>window.badShader),undefined)
    assert.ok(await offline.evaluate(()=>window.RAOHE_ASSETS['raohe.wasm']?.startsWith('data:application/wasm;base64,')))
    assert.equal(await offline.evaluate(()=>document.querySelector('#view').getContext('webgl2').getError()),0)
    assert.equal(await offline.evaluate(()=>document.querySelector('#view').getContext('webgl2').isContextLost()),false)
    assert.deepEqual(await offline.evaluate(()=>['cooking.webp','cooking-produce.webp','dining.webp','architecture/shops.webp','food.webp'].map(
      name=>window.RAOHE_ASSETS[name]?.startsWith('data:image/webp;base64,'))),[true,true,true,true,true])
    assert.ok(await offline.evaluate(()=>window.RAOHE_ASSETS['architecture/guardians.bin']?.startsWith('data:application/octet-stream;base64,')))
    console.log('Standalone file opened offline with embedded fonts, geometry, materials and audio.')
    await offline.close()
  }
  if(existsSync('captures/index.html')){
    const gallery=await browser.newPage({offline:true,viewport:{width:728,height:860}})
    watch(gallery)
    await gallery.goto(pathToFileURL(resolve('captures/index.html')).href)
    assert.equal(await gallery.locator('nav button').count(),23)
    assert.ok(await gallery.evaluate(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0)))
    await gallery.locator('nav button:has(img[src="gate.jpg"])').click()
    await gallery.locator('#earlier').click()
    assert.equal(await gallery.getAttribute('#earlier','aria-pressed'),'true')
    assert.ok((await gallery.getAttribute('#prior','src')).endsWith('previous/gate.jpg'))
    await gallery.locator('#latest').click()
    const box=await gallery.locator('.view').boundingBox()
    await gallery.mouse.move(box.x+.62*box.width,box.y+76)
    await gallery.mouse.down()
    await gallery.mouse.move(box.x+.37*box.width,box.y+78,{steps:3})
    await gallery.mouse.up()
    assert.equal(await gallery.locator('input').inputValue(),'37')
    await gallery.close()
    console.log('All comparison images, buttons and drag control passed offline.')
  }
  assert.deepEqual(errors,[])
}
