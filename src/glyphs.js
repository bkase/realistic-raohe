const color = n => '#'+n.toString(16).padStart(6,'0')

// One atlas canvas. Geometry, text layout and menu prices come from Blood.
export function paint(ctx,photos,u,f,text,i,x,y,w,h) {
  const width = u[i], height = u[i+1], photo = u[i+4], count = u[i+5]
  ctx.save()
  ctx.fillStyle = color(u[i+2])
  ctx.fillRect(x-2,y-2,w+4,h+4)
  ctx.translate(x,y)
  ctx.scale(w/width,h/height)
  ctx.beginPath()
  ctx.rect(0,0,width,height)
  ctx.clip()
  const line = Math.min(width,height)*.021
  if (u[i+3]) {
    ctx.strokeStyle = color(u[i+3])
    ctx.lineWidth = line
    ctx.strokeRect(2*line,2*line,width-4*line,height-4*line)
  }
  if (photo<32) {
    const img = photos[photo>>4], cell = photo&15, n = photo<16?4:3
    const a = img.width/n, b = img.height/n
    ctx.drawImage(img,(cell%n+.02)*a,((cell/n|0)+.02)*b,.96*a,.96*b,13,18,217,220)
  }
  ctx.lineJoin='round'
  ctx.textAlign='center'
  i+=6
  for (let j=0;j<count;j++) {
    const size=f[i+2], flags=u[i+8], length=u[i+9]
    const run=text((i+10)*4,length)
    ctx.save()
    ctx.translate(f[i],f[i+1])
    ctx.rotate(f[i+6])
    ctx.fillStyle=color(u[i+3])
    ctx.strokeStyle=color(u[i+4])
    ctx.font=u[i+7]+' '+size+'px '+(flags&2?'Brush,Market':'Market,Brush')+',sans-serif'
    ctx.textBaseline=flags&2?'alphabetic':'middle'
    if (f[i+5]) ctx.lineWidth=f[i+5]
    function draw(s,y,span) {
      if (f[i+5]) ctx.strokeText(s,0,y,span)
      ctx.fillText(s,0,y,span)
    }
    if (flags&1) {
      const step=Math.min(size,height*.9/run.length)
      for(let k=0;k<run.length;k++) draw(run[k],(k-(run.length-1)/2)*step,size)
    } else draw(run,0,1.91*Math.min(f[i],width-f[i]))
    ctx.restore()
    i+=10+Math.ceil(length/4)
  }
  ctx.restore()
}
