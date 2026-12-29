import { AnimationClip, Euler, Quaternion, QuaternionKeyframeTrack } from 'three'
import type { Gait } from './pet-path'

// Poses for the seven animated nodes on the original Tripo mesh. GLTFLoader
// strips punctuation from node names (Arm.L becomes ArmL).
export function petClip(gait:Exclude<Gait,'pull'>, side:number) {
  const climb=gait==='climb', fly=gait==='fly', run=gait==='run'
  const duration=fly?1.15:run?.38:.62
  const times=Array.from({length:25},(_,i)=>duration*i/24)
  const rotations:Record<string,number[]>={Body:[],Head:[],Cape:[],ArmL:[],ArmR:[],LegL:[],LegR:[]}
  const q=new Quaternion(),e=new Euler()
  function rotate(bone:string,x:number,y:number,z:number) {
    q.setFromEuler(e.set(x,y,z,'YXZ'))
    rotations[bone].push(q.x,q.y,q.z,q.w)
  }
  for (const time of times) {
    const angle=time/duration*Math.PI*2, swing=Math.sin(angle), beat=Math.cos(angle)
    rotate('Body',fly?.17:run?.11:.02,side*(climb?1.03:fly?.32:.52),fly?-.14*side:.052*swing)
    rotate('Head',climb?-.2:fly?-.13:.025*beat,-side*(climb?.24:.17),-.055*swing)
    rotate('Cape',fly?.62+.14*swing:.1+.09*beat,0,.065*swing)
    for(const d of [-1,1]){
      const phase=swing*d, limb=d===1?'R':'L'
      rotate('Arm'+limb,fly?-.23:climb?-1.38-.84*phase:(run?.76:.47)*phase,0,
        d*(fly?.91+.12*beat:climb?.15+.14*phase:.09))
      rotate('Leg'+limb,fly?.4+.15*phase:climb?-.39+.54*phase:-(run?.64:.44)*phase,0,d*(climb?.1:.03))
    }
  }
  return new AnimationClip(gait+side,duration,Object.entries(rotations)
    .map(([name,values])=>new QuaternionKeyframeTrack(name+'.quaternion',times,values)))
}

// The hip and shoulder pivots are part of the imported skinned character.
// Clip translations are kept out of the solver to avoid a jump during blending.
export const gestures=['seated','nap','startle','grabbed','falling','landing','wave','watch','celebrate','pull','hop','point'] as const
export type Gesture = typeof gestures[number]
export function isGesture(name:string):name is Gesture {
  return (gestures as readonly string[]).includes(name)
}
export function gestureClip(name:Gesture,side:number) {
  const duration={seated:1.56,nap:3.4,startle:.62,grabbed:.82,falling:.65,landing:.54,
    wave:1.36,watch:2.8,celebrate:.84,pull:.7,hop:.72,point:1.85}[name]
  const times=Array.from({length:33},(_,i)=>duration*i/32)
  const rotations:Record<string,number[]>={Body:[],Head:[],Cape:[],ArmL:[],ArmR:[],LegL:[],LegR:[]}
  const q=new Quaternion(),e=new Euler()
  function rotate(bone:string,x:number,y:number,z:number){
    q.setFromEuler(e.set(x,y,z,'YXZ'))
    rotations[bone].push(q.x,q.y,q.z,q.w)
  }
  for(const time of times){
    const a=time/duration*Math.PI*2,s=Math.sin(a),c=Math.cos(a),beat=(1-c)*.5
    let lean=.02,turn=0,tilt=0,nod=.03*s,look=0,ear=0,cape=.06+.04*c
    switch(name){
      case 'seated': lean=-.09+.033*c;turn=.14*side;nod=.18+.09*s;ear=.08*s;cape=.38;break
      case 'nap': lean=.05;nod=.25+.12*beat;ear=-.19+.05*s;break
      case 'startle':lean=-.14*beat;nod=-.18*beat;ear=.15*s;break
      case 'grabbed':tilt=.16*s;ear=-.12*s;nod=-.17;cape=.3+.18*c;break
      case 'falling':lean=-.1;ear=.1*c;nod=.1;cape=.8;break
      case 'landing':lean=.33*beat;nod=.22*beat;look=.35*Math.sin(2*a)*beat;cape=.36*beat;break
      case 'celebrate': lean=-.09*beat;tilt=.09*s;nod=-.16*beat;cape=.44*beat;break
      case 'wave':turn=-side*.15;ear=-side*.11;nod=.05*s;break
      case 'watch':turn=side*.34;nod=.12+.055*s;ear=-side*.15;break
      case 'pull':turn=side*.78;lean=.45*beat;nod=.08;cape=.59*beat;break
      case 'hop':lean=.21*beat;ear=.22*s;cape=.7*beat;break
      case 'point':turn=side*.48;look=.15*side;ear=side*.08*c;break
    }
    rotate('Body',lean,turn,tilt)
    rotate('Head',nod,look,ear)
    rotate('Cape',cape,0,.055*s)
    for(const d of [-1,1]) {
      const limb=d===1?'R':'L'
      let arm=0,lift=.06,leg=.01,spread=.03
      switch(name){
        case 'seated':arm=.15+.05*s;lift=.21;leg=-1.1+d*.37*s;spread=.13;break
        case 'nap':arm=-.53;lift=.02;leg=.04;break
        case 'startle':lift=.12+1.1*beat;leg=-.35*beat;break
        case 'grabbed':arm=.5*s*d;lift=1.8+.35*c*d;leg=.48*s*d;spread=.16+.09*c*d;break
        case 'falling':arm=-.27;lift=1.85+.26*s;leg=-.28+.22*s*d;spread=.12;break
        case 'landing':arm=-.49*beat;lift=.58*beat;leg=-.26*beat;spread=.23*beat;break
        case 'celebrate':lift=1.3+.98*beat;leg=.5*s*d;spread=.3*beat;break
        case 'wave':if(d===side){arm=-.44;lift=1.86+.38*Math.sin(a*3)}break
        case 'watch':arm=-.33;lift=.12;break
        case 'pull':arm=-1.32+1.86*beat;lift=.23;leg=-.5-.53*beat;break
        case 'hop':arm=.15+.24*s;lift=1.17*beat;leg=-.62*beat;spread=.2*beat;break
        case 'point':if(d===side){arm=-1+.16*s;lift=.75+.16*c}break
      }
      rotate('Arm'+limb,arm,0,lift*d)
      rotate('Leg'+limb,leg,0,spread*d)
    }
  }
  return new AnimationClip(name+side,duration,Object.entries(rotations).map(
    ([bone,values])=>new QuaternionKeyframeTrack(bone+'.quaternion',times,values)))
}
