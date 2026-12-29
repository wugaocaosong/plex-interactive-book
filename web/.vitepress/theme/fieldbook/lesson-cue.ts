const kinds=['intro','algorithm','complexity','data','array','queue','hash','tree','heap','graph','search','sort','divide','backtrack','dp','greedy','practice']
export const listSection='chapter_array_and_linkedlist/linked_list'
export function cue(panel:HTMLElement,action:string,success=true){
  const {left,top,width,height}=panel.getBoundingClientRect()
  const detail={
    section:panel.dataset.lesson,
    kind:panel.dataset.lesson===listSection?'list':kinds[Number(panel.dataset.chapter)],
    x:left+width/2,y:top+height/2,action,success,
  }
  window.dispatchEvent(new CustomEvent('plex-lesson-move',{detail}))
}
