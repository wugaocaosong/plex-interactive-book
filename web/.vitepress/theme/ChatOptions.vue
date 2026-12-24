<script setup lang="ts">
import {ref,onBeforeUnmount} from 'vue'
import type {Profile} from './personal-chat'
const props=defineProps<{profile:Profile}>()
const emit=defineEmits<{apply:[p:Profile];close:[]}>()
const form=ref({...props.profile})
let sample:HTMLAudioElement|undefined
function listen(){
 sample?.pause()
 sample=new Audio('/brand/'+form.value.voice+'-2.wav')
 sample.playbackRate=form.value.speed
 void sample.play()
}
onBeforeUnmount(()=>sample?.pause())
</script>
<template>
<form class="e-options" @submit.prevent="emit('apply',{...form})" @keydown.esc.stop="emit('close')">
 <strong>小 E 设置</strong>
 <label>问候音色<select v-model="form.voice"><option value="Yaoyao">女声 · 瑶瑶</option><option value="Kangkang">男声 · 康康</option><option value="silent">仅显示字幕</option></select></label>
 <label>语速 {{form.speed}}× <input type="range" v-model.number="form.speed" min=".85" max="1.25" step=".05"/></label>
 <button v-if="form.voice!=='silent'" type="button" @click="listen">试听问候</button>
 <label>自动朗读回复<input type="checkbox" v-model="form.read" :disabled="form.voice==='silent'"/></label><p>使用设备上的中文语音，实际音色取决于系统。再次点击朗读可停止。</p>
 <label>问答服务<select v-model="form.custom"><option :value="false">本机 PLEX API</option><option :value="true">自定义 API</option></select></label>
 <template v-if="form.custom">
 <p>仅使用可信的 OpenAI 兼容接口，需允许跨域请求。发送时会向该地址提供问题、教材摘录、当前对话及所附图片或代码。密钥仅保留在当前页面内存中。</p>
 <label>接口地址<input type="url" required v-model.trim="form.url" placeholder="https://example.com/v1"/></label>
 <label>模型名称<input required v-model.trim="form.model"/></label>
 <label>API Key<input autocomplete="off" type="password" v-model="form.key" placeholder="本地无鉴权服务可留空"/></label>
 </template>
 <p v-else>使用本机已配置的模型。图片由浏览器识别文字，发送前可以校对。</p>
 <footer><button type="button" @click="emit('close')">取消</button><button>应用设置</button></footer>
</form>
</template>
<style scoped>
.e-options{position:absolute;inset:0;z-index:5;background:#091930;padding:20px;overflow:auto;font-size:14px}
label,footer{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:14px 0}
select,input{background:#142e4c;border:1px solid #4082b1;color:#fff;padding:8px;border-radius:8px;max-width:66%;min-width:0}
p{font-size:12px;line-height:1.7;color:#a6cce5}footer{justify-content:flex-end}
</style>