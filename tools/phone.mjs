import assert from 'node:assert/strict'

// Exercise the touch layout in a browser engine on this host. The timings
// from an emulated viewport do not predict the frame rate of a real phone.
export async function phoneCheck(browser,url,watch){
  const page=await browser.newPage({
    hasTouch:true,isMobile:true,deviceScaleFactor:3,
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
  })
  await page.goto(url+'?stats')
  await page.waitForFunction(()=>window.market?.frames>=5 && !document.querySelector('#loading'))
  const info=await page.evaluate(()=>{
    const {gl,stats,mobile,compact,samples,tier}=market
    return {mobile,compact,samples,profile:tier,size:[gl.drawingBufferWidth,gl.drawingBufferHeight],
      textureMiB:stats.texture/1048576,geometryMiB:stats.geometry/1048576,
      programs:stats.programs,probe:stats.probe,hasBounce:stats.bounce}
  })
  console.log('Touch viewport',info)
  assert.ok(info.mobile && info.hasBounce && !info.probe && !info.samples)
  assert.equal(info.programs,31)
  assert.ok(info.size[1]<=1180 && info.size[1]>info.size[0])
  assert.ok(info.compact || info.profile>=2)
  assert.ok(info.textureMiB<135 && info.geometryMiB<80)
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
  assert.ok(state.size[0]<=1180)
  assert.ok(state.programs<=info.programs+2)
  await page.close()
}
