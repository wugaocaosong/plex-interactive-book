<script setup lang="ts">
import {computed,onMounted,ref} from 'vue'
import {message,owner} from './api'
import {accept,consent,hasUndo,history,plan,refreshHistory,syncEnabled,syncNote,type Plan} from './sync'
import type {LearningRecord} from '../learning-store'

const busy=ref(false),error=ref(''),preview=ref<Plan>()
const remaining=computed(()=>preview.value?.conflicts.filter(x=>!x.use).length||0)
const date=(s:string)=>new Date(s).toLocaleString('zh-CN',{hour12:false})
function sample(row?:LearningRecord){
 if(!row)return '已删除'
 const src=typeof row.value==='string'?row.value:JSON.stringify(row.value)
 return src.length>110?src.slice(0,108)+'…':src
}
const names:Record<string,string>={bookmarks:'书签',reading:'阅读位置',progress:'进度',annotation:'笔记',blackboard:'黑板',coach:'实验步骤',archive:'实验存档',preferences:'阅读偏好',fieldbook:'科考手册',world:'远征记录'}
async function act(task:()=>Promise<unknown>){
 if(busy.value)return
 busy.value=true
 error.value=''
 try{await task()}catch(e){error.value=message(e)}
 finally{busy.value=false}
}
function inspect(revision?:number){
 void act(async()=>{preview.value=await plan(revision)})
}
function upload(){
 const p=preview.value
 if(!p)return
 void act(async()=>{
  await accept(p)
  preview.value=undefined
  await refreshHistory()
 })
}
onMounted(()=>void act(()=>refreshHistory()))
</script>
<template>
<div class="saves">
 <p>学生 {{owner}} · 仅同步本账号的阅读进度、书签、笔记、黑板与实验记录等学习数据。聊天、登录信息和 API 密钥留在本机。</p>
 <p v-if="syncNote" role="status">{{syncNote}}</p>
 <p v-if="error" role="alert">{{error}}</p>
 <div v-if="busy" role="status">正在核对存档…</div>
 <fieldset :disabled="busy" v-if="!preview">
   <label><input type="checkbox" :checked="syncEnabled" @change="act(async()=>consent(!syncEnabled))"> 在此设备开启自动同步</label>
   <p>开启后，联网阅读时定期上传新记录，重新打开教材时载入可安全合并的更新。内容有冲突时由你决定。</p>
   <div class="tools">
     <button class="primary" @click="inspect()">预览合并</button>
     <button v-if="hasUndo" @click="inspect(0)">找回合并前的本机记录</button>
     <button @click="act(()=>refreshHistory())">刷新</button>
   </div>
   <h3>最近存档</h3>
   <p v-if="!history.length&&!busy&&!error">这个账号还没有云存档。先预览，再确认上传。</p>
   <div v-for="v in history" :key="v.revision" class="revision">
    <span>第 {{v.revision}} 版　{{date(v.saved)}}<br><small>{{v.count}} 条记录 · {{Math.ceil(v.size/1024)}} KB</small></span>
    <button @click="inspect(v.revision)">查看合并</button>
   </div>
 </fieldset>
 <fieldset :disabled="busy" v-else>
   <h3>本机 {{preview.local.length}} 条　＋　{{preview.pull&&!preview.from?'历史本机':'云端第 '+preview.from+' 版'}} {{preview.remote.length}} 条</h3>
   <p>{{preview.merged.length}} 条可直接合并。{{preview.conflicts.length?'还有 '+remaining+' 处待选择。':'没有冲突。'}}确认后将保存为新的云端版本。本机有更改时会重新加载教材。</p>
   <section v-for="c in preview.conflicts" :key="c.id" class="diff">
    <strong>{{names[c.id.split(':')[0]]||'学习记录'}}</strong> <small>{{c.id}}</small>
    <div>
     <button :aria-pressed="c.use==='local'" @click="c.use='local'">保留本机 <small v-if="c.local">{{date(c.local.updatedAt)}}</small><br>{{sample(c.local)}}</button>
     <button :aria-pressed="c.use==='remote'" @click="c.use='remote'">{{preview.pull?'使用历史版':'使用云端'}} <small v-if="c.remote">{{date(c.remote.updatedAt)}}</small><br>{{sample(c.remote)}}</button>
    </div>
   </section>
   <div class="tools">
    <button class="primary" :disabled="!!remaining" @click="upload">确认合并并保存</button>
    <button @click="preview=undefined;error=''">取消</button>
   </div>
 </fieldset>
</div>
</template>
<style scoped>
fieldset{margin:0;padding:0;border:0;min-width:0}
label{font-weight:700;cursor:pointer}
input{accent-color:#183e74}
.revision,.tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:.6rem 0}
.revision{border-top:1px solid #183e7433;justify-content:space-between}
.diff{margin:1em 0;overflow-wrap:anywhere}
.diff>div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(170px,100%),1fr));gap:10px;margin-top:5px}
.diff button{text-align:left;overflow-wrap:anywhere;font-size:14px}
</style>
