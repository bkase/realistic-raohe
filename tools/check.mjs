// Run with npm test. Pass --capture to regenerate the reference viewpoints.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import { resolve, dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'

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
const errors = []
function watch(page) {
  page.setDefaultTimeout(90000)
  page.on('pageerror', err => errors.push(err.message))
  page.on('console', msg => {
    if (msg.type()==='error' || /Unavailable voice|GL_INVALID|CONTEXT_LOST/.test(msg.text())) errors.push(msg.text().slice(0,300))
  })
  page.on('response', res => { if (res.status()>=400) errors.push(res.status()+' '+res.url().slice(0,100)) })
}
const args = ['--enable-gpu','--disable-dev-shm-usage','--ignore-gpu-blocklist']
if (existsSync('/dev/nvidia0') && !process.env.DISPLAY) {
  args.push('--use-angle=gl-egl')
}
const browser = await chromium.launch({ executablePath: browserPath(), args })
const server = await createServer({ server:{port:0, hmr:false, host:'127.0.0.1'}, logLevel:'error' })
try {
  await server.listen()
  const page = await browser.newPage({hasTouch:true,viewport:capture?{width:1680,height:1050}:{width:1280,height:800}})
  watch(page)
  await page.goto(server.resolvedUrls.local[0] + (capture?'?scale=1':''))
  await page.waitForFunction(() => window.market?.frames>4 && !document.querySelector('#loading'))
  const info = await page.evaluate(() => {
    const {ctx,stats} = market
    const bounce = ctx.grid.uBounce.value.image.data
    return {gpu:window.diagnostics[0],...stats,lights:ctx.lamps.length,fixtures:ctx.fixtures?.length,
      animated:ctx.people.filter(a=>a.route).length,umbrellas:ctx.umbrellas.length,
      menus:new Set(ctx.stalls.map(a=>a.type)).size, people:ctx.people.length, vendors:ctx.stalls.length,
      bounce:bounce.some((x,i)=>i%4!==3 && x>0), views:Object.keys(market.views)}
  })
  console.log(info)
  assert.ok(info.animated>=25 && info.people>=70 && info.vendors>=40)
  assert.ok(info.lights>500 && info.bounce && info.batches<info.count/20)
  assert.equal(info.menus,13)
  assert.equal(info.views.length,9)
  if (capture) {
    mkdirSync('captures',{recursive:true})
    await page.locator('#controls').evaluate(el=>el.style.visibility='hidden')
  }
  async function save(name) {
    await page.waitForTimeout(1130)
    await page.screenshot({path:'captures/'+name+'.jpg', type:'jpeg',quality:95})
  }
  for (const [i,name] of info.views.entries()) {
    await page.keyboard.press('Digit'+(i+1))
    await page.waitForFunction(n=>{
      const {camera,views}=market
      const [x,,z]=views[n]
      return Math.abs(camera.position.x-x)+Math.abs(camera.position.z-z)<.03
    },name)
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    assert.equal(await page.evaluate(()=>market.renderer.getContext().getError()),0)
    if (capture) await save(name)
    if (name==='gate') assert.equal(await page.evaluate(()=>market.ctx.sheltered),false)
    if(name==='buns' && info.fixtures){
      await page.waitForFunction(()=>market.ctx.history.uHistoryValid.value===1)
      const check=await page.evaluate(()=>{
        const {ctx}=market
        const assigned=ctx.fixtures.filter(f=>f.slot>=0)
        return {assigned:assigned.length,distinct:new Set(assigned.map(f=>f.slot)).size,
          depthSize:ctx.grid.uShade.value.image.width,
          historySize:ctx.history.uSceneHistory.value.image.width}
      })
      assert.ok(check.assigned>0 && check.assigned<=16)
      assert.equal(check.distinct,check.assigned)
      assert.ok(check.depthSize>1000 && check.historySize>0)
      console.log('Live shadows and glossy reflection history',check)
    }
    if (name==='shelter') assert.equal(await page.evaluate(()=>market.ctx.sheltered),true)
  }
  if (capture) {
    for (const [name,view] of Object.entries({
      dining:[-2.22,1.59,-20.83,1.02,-.115,69],
      fruit:[-2.62,1.5,-5.94,1.57,-.32,63],
      fry:[2.63,1.62,-5.77,-1.53,-.41,55],
      canopy:[-1.87,1.57,-4.1,-.24,.63,72],
      grill:[-2.82,1.49,-10.00,1.5,-.367,55],
      crossing:[1.89,1.58,-23.18,.092,.14,67]
    })) {
      await page.evaluate(view=>market.walk.jump(view),view)
      await save(name)
    }
  }

  await page.keyboard.press('Digit1')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>market.camera.position.z<10.55)
  await page.keyboard.up('w')
  await page.waitForFunction(()=>market.ctx.tracks.some(t=>t.z>=0 && t.y>9))
  await page.mouse.move(260,300)
  await page.mouse.down()
  await page.mouse.move(430,250,{steps:6})
  await page.mouse.up()
  await page.waitForFunction(()=>market.camera.rotation.y<-.25)
  await page.keyboard.down('c')
  await page.waitForFunction(()=>market.camera.position.y<.86)
  await page.keyboard.up('c')
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'true')
  await page.keyboard.press('m')
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'false')
  await page.keyboard.press('Digit1')
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  await touch('touchStart',[{id:1,x:140,y:420},{id:2,x:900,y:320}])
  await touch('touchMove',[{id:1,x:140,y:355},{id:2,x:1035,y:320}])
  await page.waitForFunction(()=>market.camera.position.z<11.08 && market.camera.rotation.y<-.22)
  await touch('touchEnd',[])
  console.log('Walk, look, crouch, multi-touch, rain cover, sound and nine camera views passed.',
    await page.evaluate(()=>({fps:market.fps,draws:market.renderer.info.render.calls,frames:market.frames})))
  assert.equal(await page.evaluate(()=>market.renderer.getContext().isContextLost()),false)
  assert.deepEqual(errors,[])
  await page.close()
  if (existsSync('dist/Raohe.html')) {
    const offline=await browser.newPage({offline:true,viewport:{width:1000,height:625}})
    watch(offline)
    await offline.goto(pathToFileURL(resolve('dist/Raohe.html')).href)
    await offline.waitForFunction(()=>!document.querySelector('#loading'))
    await offline.keyboard.press('Digit3')
    await offline.waitForTimeout(1100)
    assert.deepEqual(await offline.evaluate(()=>[...document.fonts].map(f=>f.status)),['loaded','loaded'])
    assert.equal(await offline.getAttribute('#sound','aria-pressed'),'true')
    assert.equal(await offline.evaluate(()=>window.badShader),undefined)
    assert.equal(await offline.evaluate(()=>document.querySelector('#view').getContext('webgl2').isContextLost()),false)
    assert.deepEqual(await offline.evaluate(()=>['cooking.webp','architecture/shops.webp','food.webp'].map(
      name=>window.RAOHE_ASSETS[name]?.startsWith('data:image/webp;base64,'))),[true,true,true])
    console.log('Standalone file opened offline with embedded fonts, geometry, materials and audio.')
    await offline.close()
  }
  if(existsSync('captures/index.html')){
    const gallery=await browser.newPage({offline:true,viewport:{width:728,height:860}})
    watch(gallery)
    await gallery.goto(pathToFileURL(resolve('captures/index.html')).href)
    assert.equal(await gallery.locator('nav button').count(),15)
    assert.ok(await gallery.evaluate(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0)))
    await gallery.locator('nav button').nth(2).click()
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
} catch (e) {
  console.error(errors)
  throw e
} finally {
  await browser.close()
  await server.close()
}
