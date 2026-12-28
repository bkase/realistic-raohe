import assert from 'node:assert/strict'

// Allow for rounding the two backing dimensions to whole pixels.
function checkSize([w,h]) {
  assert.ok(Math.max(w,h)<=1080 && (w-.5)*(h-.5)<=540000,`${w} × ${h} exceeds the phone cap`)
}

// Includes the 2048² sign atlas, 512² pavement pair and their mipmaps.
const textureBudgetMiB=66

// Exercise the touch layout in a browser engine on this host. The timings
// from an emulated viewport do not predict the frame rate of a real phone.
export async function phoneCheck(browser,url,watch){
  const page=await browser.newPage({
    hasTouch:true,isMobile:true,deviceScaleFactor:3,
    userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/135.0.7049.53 Mobile/15E148 Safari/604.1',
    viewport:{width:440,height:956},screen:{width:440,height:956}
  })
  watch(page)
  // Check that a gesture unlocks the context, including browsers that wait
  // for pointerup. The spy leaves the browser's audio implementation intact.
  await page.addInitScript(()=>{
    const Native=window.AudioContext
    window.AudioContext=class extends Native {
      constructor(...args){super(...args);window.testAudio=this}
    }
    const Worklet=window.AudioWorkletNode
    if (Worklet) window.AudioWorkletNode=class extends Worklet {
      constructor(...args){super(...args);window.testWorklet=this}
    }
  })
  await page.goto(url+'?stats')
  await page.waitForFunction(()=>window.market?.frames>=5 && !document.querySelector('#loading'))
  const info=await page.evaluate(()=>{
    const {gl,stats,mobile,compact,samples,tier}=market
    const wasm=market.wasmBytes()
    return {mobile,compact,samples,profile:tier,size:[gl.drawingBufferWidth,gl.drawingBufferHeight],
      wasmMiB:wasm/1048576,textureMiB:stats.texture/1048576,geometryMiB:stats.geometry/1048576,
      totalMiB:(wasm+stats.texture+stats.geometry)/1048576,
      programs:stats.programs,probe:stats.probe,hasBounce:stats.bounce}
  })
  console.log('Touch viewport',info)
  assert.ok(info.mobile && info.hasBounce && !info.probe && !info.samples)
  assert.equal(info.programs,31)
  checkSize(info.size)
  assert.ok(info.size[1]>info.size[0])
  assert.ok(info.compact || info.profile>=2)
  assert.ok(info.wasmMiB<65 && info.geometryMiB<42 && info.textureMiB<textureBudgetMiB && info.totalMiB<160)
  await page.waitForFunction(()=>document.querySelector('#frame-meter')?.textContent.includes('fps'))
  if(browser.browserType().name()==='chromium'){
    const cdp=await page.context().newCDPSession(page)
    const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await touch('touchStart',[{id:1,x:92,y:672},{id:2,x:290,y:514}])
    await touch('touchMove',[{id:1,x:92,y:616},{id:2,x:366,y:514}])
    await page.waitForFunction(()=>market.pose[2]<11.2 && market.pose[3]<-.13)
    await touch('touchEnd',[])
    await page.waitForFunction(()=>document.getElementById('stick').style.display==='none')
  }else{
    await page.touchscreen.tap(302,581)
    await page.keyboard.down('w')
    await page.waitForFunction(()=>market.pose[2]<11.2)
    await page.keyboard.up('w')
  }
  await page.waitForFunction(()=>window.testAudio?.state==='running')
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'true')
  await page.waitForFunction(()=>['worklet','buffer'].includes(market.audio))
  // Simulate a late worklet failure, after the initial unlock succeeded.
  await page.evaluate(()=>{
    if (market.audio==='worklet') testWorklet.dispatchEvent(new Event('processorerror'))
    market.jump(10)
  })
  await page.waitForFunction(()=>market.audio==='buffer' && market.guardians.includes(7500))
  assert.ok(await page.evaluate(()=>market.guardians.every(n=>n<=7500)))
  for(const key of ['Digit2','Digit3','Digit0','Digit7']){
    await page.keyboard.press(key)
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  }
  await page.setViewportSize({width:956,height:440})
  await page.waitForFunction(()=>market.gl.drawingBufferWidth>2*market.gl.drawingBufferHeight)
  const state=await page.evaluate(()=>{
    const {stats,gl}=market
    return {error:gl.getError(),lost:gl.isContextLost(),shaderError:!!window.badShader,
      programs:stats.programs,size:[gl.drawingBufferWidth,gl.drawingBufferHeight],samples:market.samples}
  })
  console.log('Rotated viewport after walking',state)
  assert.ok(!state.lost && !state.error && !state.shaderError && !state.samples)
  checkSize(state.size)
  assert.ok(state.programs<=info.programs+2)
  // A browser toolbar or tablet increases the area at the same long side.
  for (const [width,height] of [[440,788],[1024,768]]) {
    await page.setViewportSize({width,height})
    await page.waitForFunction(aspect=>{
      const gl=market.gl
      return Math.abs(gl.drawingBufferWidth/gl.drawingBufferHeight-aspect)<.01
    },width/height)
    const {size,texture}=await page.evaluate(()=>({
      size:[market.gl.drawingBufferWidth,market.gl.drawingBufferHeight],texture:market.stats.texture/1048576
    }))
    checkSize(size)
    assert.ok(texture<textureBudgetMiB,`${width} × ${height} used ${texture} MiB of textures`)
  }
  await page.close()
}
