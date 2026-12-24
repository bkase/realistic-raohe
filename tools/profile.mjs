// Optional npm test -- --profile route. Keep input independent of frame rate.
// Synchronous readback counts queued GPU work at the cost of a pipeline stall.
// Use for relative comparisons on the same machine, never during normal play.
export async function profile(page,width=1920){
  await page.setViewportSize({width,height:Math.round(width*9/16)})
  const result=await page.evaluate(async()=>{
    const {gl,stats}=market, pixel=new Uint8Array(4)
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
      market.jump(pose(0))
      for(let i=0;i<38;i++)await frame()
      const times=[]
      let draws=0,triangles=0
      let last=performance.now()
      for(let i=0;i<148;i++){
        market.jump(pose(i/147))
        await frame()
        const now=performance.now()
        times.push(now-last)
        last=now
        draws+=stats.draws
        triangles+=stats.triangles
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

// Replay slow and fast frame intervals through QualityState in Blood.
// Each transition ends the replay batch so we render every target size.
export async function exerciseBudget(page){
  return page.evaluate(async()=>{
    const {gl}=market, events=[]
    const initialWidth=gl.drawingBufferWidth
    const atLion=Math.abs(market.pose[0]-17.045)<.02
    async function run(ms,frames) {
      market.replay(ms,48)
      for(let i=0;i<frames;i++) {
        await new Promise(requestAnimationFrame)
        const last=events.at(-1)
        if (!last || last[0]!==market.tier || last[1]!==market.scale)
          events.push([market.tier,market.scale,market.samples,gl.drawingBufferWidth])
      }
    }
    try{
      await run(38,12)
      const reduced=gl.drawingBufferWidth
      await run(1000/60,48)
      return {events,atLion,initialWidth,reduced,final:gl.drawingBufferWidth,
        error:gl.getError(),lost:gl.isContextLost(),restored:market.tier===0 && market.samples===2}
    }finally{market.replay(0,0)}
  })
}
