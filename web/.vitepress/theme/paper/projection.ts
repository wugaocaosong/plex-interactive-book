import {reactive} from 'vue'

// Transient view state only. The console is mounted after the demo entitlement check.
export const projection=reactive({
  chapter:-1,
  lens:'front' as 'front'|'detail'|'above',
  tools:true, leaving:false, curtain:false
})
export const exitProjection=()=>{
  projection.chapter=-1
  projection.lens='front'
  projection.leaving=false
  projection.tools=true
}
export const liveLabs=[6,7,13,14,4]
export const reducedMotion=()=>typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches
