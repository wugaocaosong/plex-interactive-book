export type Point = {x: number; y: number}
export type Bounds = {left: number; top: number; right: number; bottom: number}
export type Gait = 'pull'|'walk' | 'run' | 'climb' | 'fly'
export type Leg = {to: Point; gait: Gait; duration: number; arc?: number}
export const fit = (a: number, min: number, max: number) => Math.max(min, Math.min(a, max))
export const bound = ({x,y}: Point, b: Bounds): Point => ({
  x: fit(x,b.left,b.right), y: fit(y,b.top,b.bottom),
})

// Bounds refer to the top left of the companion, including its current scale.
export function stride(from: Point, leg: Leg, t: number, b: Bounds): Point {
  const phase = fit(t,0,1)
  if (phase === 1) return bound(leg.to,b)
  const angle = phase * Math.PI
  const s = (1-Math.cos(angle))/2
  const cycle = phase * Math.PI * 2 * Math.max(1,Math.round(leg.duration / (leg.gait === 'run'?380:620)))
  const climb = leg.gait === 'climb'
  const bounce = leg.gait === 'fly'||leg.gait === 'pull' ? (leg.arc??0)*Math.sin(angle) :
    climb ? 5*Math.sin(cycle*2)*Math.sin(angle) : (leg.gait === 'run'?6:3)*Math.abs(Math.sin(cycle))
  return bound({
    x:from.x+(leg.to.x-from.x)*s+(climb ? 5*Math.sin(cycle) : 0),
    y:from.y+(leg.to.y-from.y)*s-bounce,
  },b)
}

export function excursion(kind:'walk'|'climb'|'fly'|'visit', start:Point, b:Bounds,
  width:number, height:number, book?:Bounds, target?:Point): Leg[] {
  const west = target ? target.x < (b.left+b.right+width)/2 : start.x < (b.left+b.right)/2
  const sign = west?1:-1
  const outer = west?b.left:b.right
  const margin = book ? (west?book.left-width*.87:book.right-width*.13) : outer+sign*140
  const rail = fit(margin,b.left,b.right)
  const dock = {x:fit(margin+sign*width*.28,b.left,b.right),y:b.bottom}
  if (kind === 'walk') {
    // Keep the stroll on the same side of the text, even with a narrow gutter.
    const limit=fit(outer+sign*Math.max(32,Math.min(152,Math.abs(rail-outer))),b.left,b.right)
    const x=Math.abs(start.x-outer)<Math.abs(start.x-limit)?limit:outer
    return [{gait:'walk',to:{x,y:b.bottom},duration:1450}]
  }
  if (kind === 'fly') {
    const reach = Math.min((b.right-b.left)*.34,365)
    return [
      {gait:'fly',to:bound({x:start.x+sign*reach,y:b.top+(b.bottom-b.top)*.3},b),duration:1400,arc:48},
      {gait:'fly',to:start,duration:1350,arc:68},
    ]
  }
  const destination = bound({
    x:target ? rail : dock.x,
    y:target ? target.y-height*.5 : (book?.top??b.top)+height*.12,
  },b)
  // Approach the foot of the page first, then pull up along its edge.
  const base = {x:destination.x,y:b.bottom}
  const run = Math.hypot(base.x-start.x,base.y-start.y)
  const legs:Leg[] = []
  if (run>8) legs.push({to:base,gait:'run',duration:fit(run*1.3,410,1350)})
  legs.push({to:destination,gait:'climb',duration:fit((base.y-destination.y)*3.8,720,2120)})
  if (kind==='climb') legs.push({to:start,gait:'fly',duration:1430,arc:56})
  return legs
}

export type PilotCue = 'sit'|'walk'|'run'|'climb'|'fly'|'drop'|'visit'|'sequence'|'lights'|'relay'

// One continuous pass along the lower edge, up the binding and over to the lesson.
export function showPath(cue:'walk'|'run'|'sequence', start:Point, area:Bounds, target?:Point, book?:Bounds, width=0):Leg[]{
  const span=area.right-area.left
  const side=start.x>(area.right+area.left)/2?-1:1
  const edge=side<0?area.left:area.right
  const rail=book && cue==='sequence' ? (side<0?book.left-width*.59:book.right-width*.41) : edge
  const foot={x:fit(rail,area.left,area.right),y:area.bottom}
  const walk:Leg={gait:'walk',to:bound({x:start.x+side*Math.min(180,span*.2),y:area.bottom},area),duration:1600}
  const run:Leg={gait:'run',to:foot,duration:fit(span*1.22,960,1820)}
  if(cue==='walk')return [walk]
  if(cue==='run')return [run]
  const high=area.top+(area.bottom-area.top)*.12
  const across=bound({x:foot.x-side*span*.32,y:area.top+(area.bottom-area.top)*.38},area)
  return [walk,run,
    {gait:'climb',to:{x:foot.x,y:high},duration:1830},
    {gait:'fly',to:across,duration:1170,arc:46},
    {gait:'fly',to:bound(target??start,area),duration:1320,arc:62}]
}

// Align the hips with a free stretch of the paper edge. The character has
// to fit between the window title bar and the first line even at 200% size.
export function perchPath(start:Point, area:Bounds, book:Bounds, width:number, height:number,
  blocked:Bounds[]=[]) {
  const side=1
  const scale=Math.min(1,Math.max(0,book.top-7)/(.77*height))
  if(scale*width<39 || book.right-book.left<width*scale*2)return
  const y=book.top-height*.77
  const candidates=[.079,.12,.18,.31,.44,.56,.68,.79,.9]
  const x=candidates.map(t=>book.left+t*(book.right-book.left)-width/2).find(x=>
    x>=area.left && x<=area.right &&
    !blocked.some(r=>r.bottom>book.top-height*scale*.77 && r.top<book.top+height*scale*.17 &&
      r.right>x+width*.5*(1-scale) && r.left<x+width*.5*(1+scale)))
  if(x===undefined)return
  const bounds={...area,top:Math.min(area.top,y)}
  const approach=fit(book.left-width*.59,area.left,area.right)
  const seat={x,y:Math.min(y,area.bottom)}
  const foot={x:approach,y:area.bottom}
  const rim={x:approach,y:fit(book.top-height*.36,bounds.top,area.bottom)}
  const legs:Leg[]=[]
  const run=Math.hypot(start.x-foot.x,start.y-foot.y)
  if(run>8)legs.push({gait:'run',duration:fit(run*1.2,420,1280),to:foot})
  legs.push({gait:'climb',duration:fit((foot.y-rim.y)*3.6,730,1760),to:rim})
  legs.push({gait:'pull',duration:700,to:seat,arc:18})
  return {bounds,legs,scale,seat,side}
}
