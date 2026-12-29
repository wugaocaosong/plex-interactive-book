import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PinchLens} from '../web/.vitepress/theme/pinch-lens.ts'
import {perchPath,stride} from '../web/.vitepress/theme/pet-path.ts'
import {gestures,gestureClip} from '../web/.vitepress/theme/pet-poses.ts'

test('pinch requires three folded fingers and a deliberate hold, then releases on hand loss',()=>{
  const pinch=new PinchLens()
  const h=Array.from({length:21},()=>({x:.5,y:.6}))
  h[0].y=.84
  h[5].x=.42
  h[17].x=.58
  h[6].y=.48
  h[8].y=h[4].y=.31
  h[4].x=.52
  assert.equal(pinch.update(h,0),undefined)
  assert.equal(pinch.update(h,225),undefined)
  assert.equal(pinch.update(h,300)?.scale,1)
  h[4].x=.79
  const active=pinch.update(h,475)
  assert.equal(active.scale,1.72)
  assert.equal(active.x,.49)
  assert.equal(pinch.update([],498),undefined)
  assert.equal(pinch.update(h,520),undefined)
  h[4].x=.51
  h[12].y=.24
  assert.equal(pinch.update(h,600),undefined)
  assert.equal(pinch.update(h,1100),undefined)
})

test('book seating aligns the character hips to the margin at multiple scales and never covers reserved controls',()=>{
  for(const scale of [.7,1,1.5,2])for(const w of [1024,1366,1920]){
    const width=108*scale,height=140*scale
    const b={top:72,bottom:900-height-148,left:8,right:w-width-12}
    const book={left:w*.1,right:w*.9,top:100,bottom:786}
    const reserved=[{left:w*.31,right:w*.86,top:7,bottom:52}]
    const start={x:b.right,y:b.bottom}
    const route=perchPath(start,b,book,width,height,reserved)
    assert.ok(route)
    assert.deepEqual(route.legs.map(leg=>leg.gait),['run','climb','pull'])
    assert.equal(route.seat.y+height*.77,100)
    assert.ok(route.seat.y+height*.77*(1-route.scale)>=6.9)
    assert.ok(route.seat.x+width*(1+route.scale)/2<reserved[0].left)
    let from=start
    for(const leg of route.legs){
      assert.deepEqual(stride(from,leg,1,route.bounds),leg.to)
      from=leg.to
    }
    assert.deepEqual(from,route.seat)
  }
})
test('every new movement animates all seven original skeleton pivots with normalized cyclic tracks',()=>{
  for(const gesture of gestures)for(const direction of [-1,1]){
    const clip=gestureClip(gesture,direction)
    assert.equal(clip.tracks.length,7)
    for(const {values} of clip.tracks){
      for(let k=0;k<4;k++)assert.ok(Math.abs(values[k]-values[values.length-4+k])<.0001)
      for(let i=0;i<values.length;i+=4)assert.ok(Math.abs(Math.hypot(...values.slice(i,i+4))-1)<.0001)
    }
  }
})