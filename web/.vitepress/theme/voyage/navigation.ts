import type {InjectionKey, ShallowRef} from 'vue'
import type {Pin} from './timeline'

export const labNavigation: InjectionKey<{
  requested: ShallowRef<{ id:number; pin?:Pin; advanced?:boolean } | undefined>
  open:(id:number,pin?:Pin,advanced?:boolean)=>Promise<void>
}> = Symbol('book-labs')
