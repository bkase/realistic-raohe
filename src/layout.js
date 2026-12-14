// Positions in metres. Carts face across the street. Two open cross streets
// punctuate the longer rows, with a few narrower spots on the way through.
export const dining = [
  {x:-4.56,z:-22.42, color:0xffad26,roof:0xad2822,ids:[3,1]},
  {x:4.52,z:-43.97, color:0xc74423,roof:0x16485b,ids:[4,16]},
  {x:-10.28,z:1.54, color:0xffb02b,roof:null,ids:[0,12]}
]

export function layout() {
  const stalls = []
  function add(x, z, side, w, d, type, center = false) {
    stalls.push({ x, z, side, w, d, type, center, index: stalls.length, rot: -side * Math.PI / 2 })
  }
  const menus = [[1,9,3,7,2,10,11,8,6,0,3,1,7,5,4],[6,2,11,4,12,9,0,3,10,7,1,12,8,2,6]]
  for (let i=0, j=0; i<17; i++) {
    if (i===5 || i===11) continue
    for (const s of [-1,1]) {
      const x = s * (4.43 + Math.sin(i*11+s*5)*.17 + (i===8 ? -.22 : 0))
      add(x, (i===0 ? -2.33 : -2 - i*3.9) + .075*s, s, i===0 ? 3.37 : 3.72, 2.12, menus[(s+1)/2][j])
    }
    j++
  }
  const middles = [0,4,8,10,5,1,12,3,6,2,11,9,7]
  ;[-5.9,-9.42,-13.03,-17.25,-25.7,-29.5,-33.13,-36.96,-40.4,-49,-52.62,-56.7,-60.5].forEach((z,i)=>{
    add(.27*Math.sin(i*4.5),z,i%2===0?1:-1,3.2,1.85,middles[i],true)
  })
  add(-5.85,2.85,-1,3.54,2.12,3)
  add(5.65,2.86,1,3.54,2.12,11)
  add(-6.35,6.6,-1,3.54,2.12,10)
  return stalls
}
