<script setup lang="ts">
import {onMounted,onBeforeUnmount,ref,watch} from 'vue'
import {EditorView,minimalSetup} from 'codemirror'
import {EditorState,StateEffect,StateField,RangeSetBuilder} from '@codemirror/state'
import {Decoration,GutterMarker,lineNumbers,lineNumberMarkers,keymap} from '@codemirror/view'
import {python} from '@codemirror/lang-python'
import {syntaxHighlighting,HighlightStyle} from '@codemirror/language'
import {tags} from '@lezer/highlight'
const props=defineProps<{code:string;line:number;breaks:number[];fault?:number}>()
const emit=defineEmits<{edit:[next:string];toggle:[line:number];run:[]}>()
const host=ref<HTMLElement>()
let view:EditorView|undefined
const state=StateEffect.define<null>()
const ink=HighlightStyle.define([
  {tag:[tags.keyword,tags.controlKeyword],color:'#164fa1',fontWeight:'bold'},
  {tag:tags.number,color:'#904211'},
  {tag:[tags.name,tags.variableName],color:'#122b51'},
  {tag:[tags.string,tags.comment],color:'#276250'},
  {tag:tags.operator,color:'#7a3023'}
])
class Stop extends GutterMarker {elementClass='studio-break'}
const stops=StateField.define({
  create:()=>0,
  update:(count,update)=>update.docChanged||update.effects.some(v=>v.is(state))?count+1:count,
  provide:f=>[
    lineNumberMarkers.compute([f],s=>{
      const list=new RangeSetBuilder<GutterMarker>()
      for(const i of props.breaks.filter(n=>n>0&&n<=s.doc.lines).sort((a,b)=>a-b)){
        const l=s.doc.line(i).from;list.add(l,l,new Stop())
      }
      return list.finish()
    }),
    EditorView.decorations.compute([f],s=>{
      const line=props.fault||props.line
      return line>0&&line<=s.doc.lines
        ?Decoration.set([Decoration.line({class:props.fault?'studio-fault':'studio-line'}).range(s.doc.line(line).from)])
        :Decoration.none
    })
  ]
})
onMounted(()=>{
  view=new EditorView({
    parent:host.value,
    state:EditorState.create({
      doc:props.code,
      extensions:[minimalSetup,python(),syntaxHighlighting(ink),
        EditorView.lineWrapping,EditorView.contentAttributes.of({'aria-label':'算法研究室 Python 源码',spellcheck:'false'}),
        keymap.of([{key:'Mod-Enter',run(){emit('run');return true}}]),
        lineNumbers({domEventHandlers:{mousedown:(v,line,e)=>{
          if(e instanceof MouseEvent&&e.button!==0)return false
          emit('toggle',v.state.doc.lineAt(line.from).number)
          return true
        }}}),stops,
        EditorView.updateListener.of(u=>{
          if(u.docChanged&&u.state.doc.toString()!==props.code)emit('edit',u.state.doc.toString())
        })
      ]
    })
  })
})
watch(()=>props.code,value=>{
  if(view&&view.state.doc.toString()!==value)view.dispatch({changes:{from:0,to:view.state.doc.length,insert:value}})
})
watch(()=>[props.line,props.breaks,props.fault],()=>{
  if(!view)return
  const i=props.fault||props.line
  const effects=[state.of(null)] as StateEffect<unknown>[]
  if(i&&i<=view.state.doc.lines)effects.push(EditorView.scrollIntoView(view.state.doc.line(i).from,{y:'nearest',yMargin:28}))
  view.dispatch({effects})
})
defineExpose({current:()=>view?.state.doc.lineAt(view.state.selection.main.head).number||1})
onBeforeUnmount(()=>view?.destroy())
</script>
<template><div class="studio-editor" ref="host"/></template>
