import { random } from './galaxy-art'

// Render the distant Milky Way once, including when WebGL is unavailable.
export function nebula(canvas:HTMLCanvasElement) {
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  const w=canvas.width=1600,h=canvas.height=960,rnd=random(1396)
  const noise=Float32Array.from({length:65536},()=>rnd()-.5)
  function field(x:number,y:number){
    const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
    const k=i+j*256
    return (noise[k&65535]*(1-a)+noise[(k+1)&65535]*a)*(1-b)+
      (noise[(k+256)&65535]*(1-a)+noise[(k+257)&65535]*a)*b
  }
  const pixels=ctx.createImageData(w,h)
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++){
    const v=y+x*.431+field(x/171,y/137)*66
    let n=.51
    for(let i=1;i<256;i*=2)n+=field(x*i/119,v*i/89)*.76/i**.37
    const d=Math.min(Math.abs(v-812),Math.abs(v-465)*1.45,Math.abs(v-1315)*1.35)
    const glow=(.16+2.7/(1+(d/49)**2)+1/(1+(d/130)**2))*Math.max(0,n)**3
    pixels.data[k++]=glow*11
    pixels.data[k++]=glow*21
    pixels.data[k++]=glow*45
    pixels.data[k++]=255
  }
  ctx.putImageData(pixels,0,0)
  for(let i=0;i<16000;i++){
    const x=rnd()*w,y=rnd()*h
    ctx.globalAlpha=rnd()**3*.95
    ctx.fillStyle='#b8d5ff'
    const r=.29+rnd()**5*1.2
    ctx.fillRect(x,y,r,r)
  }
}
