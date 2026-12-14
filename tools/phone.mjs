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
    const {ctx,renderer,perf}=market,gl=renderer.getContext()
    const textures=new Set(),buffers=new Set()
    ctx.scene.traverse(o=>{
      if(!o.material)return
      for(const m of [].concat(o.material)){
        for(const v of Object.values(m))if(v?.isTexture && v.image?.width)textures.add(v)
      }
      if(!o.geometry)return
      const {attributes,index}=o.geometry
      for(const a of [...Object.values(attributes),index,o.instanceMatrix,o.instanceColor]){
        if(a?.array)buffers.add(a.array.buffer)
      }
    })
    for(const u of Object.values(ctx.asphalt))textures.add(u.value)
    const mib=bytes=>Math.round(bytes/1048576)
    return {mobile:ctx.mobile,compact:ctx.compact,msaa:perf.samples,profile:perf.tier,
      size:[gl.drawingBufferWidth,gl.drawingBufferHeight],
      textureMiB:mib([...textures].reduce((s,t)=>s+t.image.width*t.image.height*4,0)),
      geometryMiB:mib([...buffers].reduce((s,b)=>s+b.byteLength,0)),
      programs:renderer.info.programs.length,probe:!!ctx.updateProbe,hasBounce:!!ctx.grid.uBounce}
  })
  console.log('Touch viewport',info)
  assert.ok(info.mobile && info.hasBounce && !info.probe && !info.msaa)
  assert.ok(info.size[1]<=1180 && info.size[1]>info.size[0])
  assert.ok(info.compact || info.profile>=2)
  assert.ok(info.textureMiB<135 && info.geometryMiB<80)
  await page.waitForFunction(()=>document.querySelector('#frame-meter')?.textContent.includes('fps'))
  if(browser.browserType().name()==='chromium'){
    const cdp=await page.context().newCDPSession(page)
    const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await touch('touchStart',[{id:1,x:92,y:672},{id:2,x:290,y:514}])
    await touch('touchMove',[{id:1,x:92,y:616},{id:2,x:366,y:514}])
    await page.waitForFunction(()=>market.camera.position.z<11.2 && market.camera.rotation.y<-.13)
    await touch('touchEnd',[])
    await page.waitForFunction(()=>document.getElementById('stick').style.display==='none')
  }else{
    await page.touchscreen.tap(302,581)
    await page.keyboard.down('w')
    await page.waitForFunction(()=>market.camera.position.z<11.2)
    await page.keyboard.up('w')
  }
  await page.waitForFunction(()=>window.testAudio?.state==='running')
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'true')
  for(const key of ['Digit2','Digit3','Digit0','Digit7']){
    await page.keyboard.press(key)
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  }
  await page.setViewportSize({width:956,height:440})
  await page.waitForFunction(()=>market.camera.aspect>2 && market.renderer.domElement.width>market.renderer.domElement.height)
  const state=await page.evaluate(()=>{
    const {renderer,perf}=market,gl=renderer.getContext()
    return {error:gl.getError(),lost:gl.isContextLost(),shaderError:!!window.badShader,
      programs:renderer.info.programs.length,size:[gl.drawingBufferWidth,gl.drawingBufferHeight],samples:perf.samples}
  })
  console.log('Rotated viewport after walking',state)
  assert.ok(!state.lost && !state.error && !state.shaderError && !state.samples)
  assert.ok(state.size[0]<=1180)
  assert.ok(state.programs<=info.programs+2)
  await page.close()
}
