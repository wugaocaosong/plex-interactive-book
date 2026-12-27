import atlas from '../reader-atlas.json'
import {chapters, expeditions, missionKind,names} from '../paper/leaves'

// Stable page identifiers remain valid when the catalog order or label changes.
import {routes,classics} from './routes'
export {classics}
export const missions=routes.map(([section,title,goal,question],id)=>({
 id,section,title,goal,question,
 label:names[missionKind(id)],
 subject:id===0?'序幕':id===16?'终章':atlas[id].name,
 folio:id===0?'序幕':id===16?'终章':'第 '+id+' 章',
 classic:section in chapters,
 // Teaching events use the chapter key even for special full-spread units.
 topic:id===9?'chapter_graph/graph_traversal':id===0?'chapter_introduction/algorithms_are_everywhere':section,
 prep:Object.keys(expeditions).find(key=>atlas[id].sections.some(s=>s.id===key))
}))

export const related=[1,2,10,6,5,8,10,13,9,8,6,12,11,7,15,14,9]
export const validId=(id:number)=>Number.isInteger(id)&&id>=0&&id<missions.length
export function fromSection(section:string){
 if(section==='chapter_reference/index')return 16
 if(section==='chapter_hello_algo/index')return 0
 if(section.startsWith('unit/monty/'))return 0
 if(section.startsWith('unit/lab/'))return 9
 const chapter=atlas.findIndex(c=>c.sections.some(s=>s.id.split('/')[0]===section.split('/')[0]))
 return chapter<0?undefined:chapter
}
export const voyageURL=(id:number)=>'/read/'+missions[id].section+'#paper-'+missionKind(id)+'@0'
export const preloadStages=()=>Promise.all([import('./Frontier.vue'),import('./Discovery.vue'),import('./Workshop.vue'),import('./Rescue.vue')])
