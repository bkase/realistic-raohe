// Optional npm test -- --profile route. Keep input independent of frame rate.
// Synchronous readback counts queued GPU work at the cost of a pipeline stall.
// Use for relative comparisons on the same machine, never during normal play.
export async function profile(page,width=1920){
  await page.setViewportSize({width,height:Math.round(width*9/16)})
  const result=await page.evaluate(async()=>{
    const {walk,renderer}=market
    const gl=renderer.getContext(),pixel=new Uint8Array(4)
    const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>{
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      resolve()
    }))
    const routes={
      gate:t=>[-.49-1.06*t,1.58,11-6*t,-.09+.26*t,.19-.18*t,68],
      aisle:t=>[-1.93,1.56,-2-5.7*t,.14-.3*t,.07-.14*t,68],
      turn:t=>[-1.6,1.58,-5.71-.67*t,-.12-1.58*t,-.51*t,61],
      table:t=>[-2.64-t,1.58-t*.32,-20.82-.79*t,1.06-.1*t,-.18-.41*t,61],
      temple:t=>[14+t*3.04,1.52,5-t*2.77,-.69+.52*t,.15-.23*t,64]
    }
    const rows=[]
    for(const [route,pose] of Object.entries(routes)){
      walk.jump(pose(0))
      for(let i=0;i<38;i++)await frame()
      const times=[]
      let draws=0,triangles=0
      let last=performance.now()
      for(let i=0;i<148;i++){
        walk.jump(pose(i/147))
        await frame()
        const now=performance.now()
        times.push(now-last)
        last=now
        draws+=renderer.info.render.calls
        triangles+=renderer.info.render.triangles
      }
      times.sort((a,b)=>a-b)
      const n=times.length
      rows.push({route,ms:+(times.reduce((a,b)=>a+b,0)/n).toFixed(2),
        p95:+times[Math.floor(.95*n)].toFixed(2),overBudget60Hz:times.filter(t=>t>1000/60).length,over25ms:times.filter(t=>t>25).length,
        draws:Math.round(draws/n),triangles:Math.round(triangles/n),width:gl.drawingBufferWidth})
    }
    return rows
  })
  console.table(result)
}

// Feed a slow stretch followed by a clean 60 Hz stretch into the actual
// controller. Keep rendering the real HDR targets, including MSAA changes.
export async function exerciseBudget(page){
  return page.evaluate(async()=>{
    const {perf,renderer,camera,ctx}=market
    if(ctx.compact)return null
    const gl=renderer.getContext()
    const initialWidth=gl.drawingBufferWidth
    const atLion=Math.abs(camera.position.x-17.045)<.02
    const record=perf.record
    const events=[]
    let time=performance.now()+30000,ms=38
    perf.record=()=>{
      for(let i=0;i<10;i++){
        time+=ms
        if(record(time,ms)){
          events.push([perf.tier,perf.scale,perf.samples])
          return true
        }
      }
      return false
    }
    const frames=async n=>{
      for(let i=0;i<n;i++)await new Promise(resolve=>requestAnimationFrame(resolve))
    }
    try{
      await frames(40)
      const reduced=gl.drawingBufferWidth
      ms=1000/60
      await frames(195)
      return {events,atLion,initialWidth,reduced,final:gl.drawingBufferWidth,
        error:gl.getError(),lost:gl.isContextLost(),restored:perf.tier===0 && perf.samples===2}
    }finally{perf.record=record}
  })
}
