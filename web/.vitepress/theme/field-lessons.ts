import {guidebookLessons} from './field-guidebook'
import {greedLessons} from './field-greed'
import {statesLessons} from './field-states'
import {traceLessons} from './field-trace'
import {divideLessons} from './field-divide'
import {cargoLessons} from './field-cargo'
import {lookupLessons} from './field-lookup'
import {skygraphLessons} from './field-skygraph'
import {signalsLessons} from './field-signals'
import {branchesLessons} from './field-branches'
import {beaconsLessons} from './field-beacons'
import {docksLessons} from './field-docks'
import {storageLessons} from './field-storage'
import {dataLessons} from './field-data'
import {complexityLessons} from './field-complexity'
import {dailyLesson,conceptLesson} from './field-intro'
import {packLesson} from './field-pack'
import {sortLesson} from './field-sort'

import type { BookPage } from './types'
import { treeLesson } from './field-tree'

export type Lesson = {
  section: string
  prepare: (body:HTMLElement)=>void
  click: (button:HTMLButtonElement,root:HTMLElement)=>void
}
const lessons=[...guidebookLessons,...greedLessons,...statesLessons,...traceLessons,...divideLessons,...cargoLessons,...lookupLessons,...skygraphLessons,...signalsLessons,...branchesLessons,...beaconsLessons,...docksLessons,...storageLessons,...dataLessons,...complexityLessons,dailyLesson,conceptLesson,treeLesson,sortLesson,packLesson]

export function withFieldLessons(page:BookPage):BookPage{
  const lesson=lessons.find(item=>item.section===page.id)
  if(!lesson||typeof document==='undefined')return page
  const body=document.createElement('div')
  body.innerHTML=page.html
  if(body.querySelector('[data-field-page]'))return page
  lesson.prepare(body)
  const animations=page.animations.map(group=>group.map((frame,i)=>{
    if(!/^[a-z]+_[a-z0-9_]+$/i.test(frame.caption||frame.alt))return frame
    const topic=(group[0].caption||group[0].alt).replace(/^图解步骤.*?· /,'')
    const caption=topic+' · 第 '+(i+1)+' 帧 / '+group.length
    return {...frame,alt:caption,caption}
  }))
  return {...page,animations,html:body.innerHTML}
}

export function handleFieldLesson(target:HTMLElement){
  const button=target.closest<HTMLButtonElement>('button[data-field-key]')
  const sheet=button?.closest<HTMLElement>('[data-field-page]')
  const root=sheet?.closest<HTMLElement>('.book-host,.study-article')
  const lesson=lessons.find(item=>item.section===sheet?.dataset.fieldPage)
  if(!lesson||!root||!button)return false
  lesson.click(button,root)
  return true
}
