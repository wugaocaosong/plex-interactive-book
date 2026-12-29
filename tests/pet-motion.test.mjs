import {test} from 'node:test'
import assert from 'node:assert/strict'
import {excursion,stride,showPath} from '../web/.vitepress/theme/pet-path.ts'
import {petClip} from '../web/.vitepress/theme/pet-poses.ts'

test('the companion stays in its viewport at every scale, including narrow gutters',()=>{
  for (const [w,h] of [[390,844],[960,540],[1440,900],[1920,1080]]) {
    for (const scale of [.7,1,2]) {
      const width=108*scale,height=140*scale
      const bounds={left:8,right:w-width-12,top:72,bottom:h-height-148}
      const book={left:.06*w,right:.94*w,top:100,bottom:h-110}
      for(const side of ['left','right']) {
        const start={x:bounds[side],y:bounds.bottom}
        for(const kind of ['climb','walk','fly','visit']){
          const plan=excursion(kind,start,bounds,width,height,book,
            kind==='visit'?{x:side==='left'?book.right:book.left,y:200}:undefined)
          let from=start
          for(const leg of plan){
            for(let frame=0;frame<=40;frame++){
              const {x,y}=stride(from,leg,frame/40,bounds)
              assert.ok(x>=bounds.left && x<=bounds.right && y>=bounds.top && y<=bounds.bottom)
            }
            assert.deepEqual(stride(from,leg,1,bounds),leg.to)
            from=leg.to
          }
          if(kind==='fly'||kind==='climb')assert.deepEqual(from,start)
          if(kind==='visit')assert.equal(from.x+width/2<w/2,side==='right')
        }
      }
    }
  }
})
test('walking, running, climbing and flying use seamless joint rotations',()=>{
  for (const gait of ['walk','run','climb','fly']) for(const side of [-1,1]){
    const clip=petClip(gait,side)
    assert.equal(clip.tracks.length,7)
    for(const {values} of clip.tracks){
      for(let k=0;k<4;k++)assert.ok(Math.abs(values[k]-values[values.length-4+k])<.0001)
      for(let i=0;i<values.length;i+=4)assert.ok(Math.abs(Math.hypot(...values.slice(i,i+4))-1)<.0001)
    }
  }
})

test('presentation shortcuts only run the requested action',()=>{
  const area={left:8,right:1246,top:72,bottom:480}
  const start={x:area.right,y:area.bottom}
  for (const cue of ['walk','run']) {
    const legs=showPath(cue,start,area)
    assert.deepEqual(legs.map(l=>l.gait),[cue])
    assert.equal(legs[0].to.y,area.bottom)
    assert.ok(legs[0].to.x<start.x)
  }
})

test('the presentation climbs at the page edge and comes to rest beside the question',()=>{
  for (const w of [960,1366,1920]) {
    const book={left:w*.12,right:w*.88,top:90,bottom:690}
    const area={left:8,right:w-120,top:72,bottom:480}
    for(const edge of ['left','right']) {
      const start={x:area[edge],y:area.bottom}
      const goal={x:Math.max(8,book.left-96),y:174}
      const legs=showPath('sequence',start,area,goal,book,108)
      assert.deepEqual(legs.map(l=>l.gait),['walk','run','climb','fly','fly'])
      assert.equal(legs[1].to.x,legs[2].to.x)
      assert.ok(Math.abs(legs[2].to.x+54-book[edge==='right'?'left':'right'])<12)
      assert.deepEqual(legs.at(-1).to,goal)
      assert.ok(legs.reduce((sum,leg)=>sum+leg.duration,0)<8000)
      let point=start
      for(const leg of legs) {
        assert.deepEqual(stride(point,leg,0,area),point)
        point=stride(point,leg,1,area)
        assert.deepEqual(point,leg.to)
      }
    }
  }
})
