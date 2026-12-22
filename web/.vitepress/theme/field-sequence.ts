import {studio,type Studio} from './field-studio'
export type Frame={view:string,ask:string,answer:string,hint:string}
export type Script=Omit<Studio,'update'|'actions'> & {actions?:string[][],frames:Frame[]}
export function sequence({frames,actions=[],...config}:Script){
  return studio({...config,actions:[...actions,['back','撤回']],update(root,key){
    let t=Number(root.dataset.value||0)
    const current=frames[t]
    let error=false
    if(key==='back')t=Math.max(0,t-1)
    else if(key!=='reset'&&current.answer){
      if(key===current.answer)t++
      else error=true
    }
    root.dataset.value=String(t)
    return [frames[t].view,error?current.hint:frames[t].ask]
  }})
}
