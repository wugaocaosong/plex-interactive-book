import {bookChat} from '../ebook-chat'
import {studioRuntime} from '../studio/runtime'
import {getLearning} from '../learning-store'
import {request,owner} from '../classroom/api'

export type Check={title:string,status:string,ok?:boolean}
const binary=async (path:string)=>{
 const response=await fetch(path,{signal:AbortSignal.timeout(15000)})
 if(!response.ok)throw Error()
 return response.arrayBuffer()
}
async function recognize(){
 const model=await binary('/brand/handbook-e/xiao-e.glb')
 const view=new DataView(model)
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(8,true)!==model.byteLength)throw Error()
 const {GLTFLoader}=await import('three/examples/jsm/loaders/GLTFLoader.js')
 const gltf=await new GLTFLoader().parseAsync(model,'')
 const {Mesh}=await import('three')
 let count=0
 gltf.scene.traverse(o=>{if(o instanceof Mesh){
  count++;o.geometry.dispose()
  for(const m of [o.material].flat()){m.map?.dispose();m.dispose()}
 }})
 if(!count)throw Error()
}
async function decode(){
 const audio=new OfflineAudioContext(1,44100,44100)
 const track=await audio.decodeAudioData(await binary('/brand/xiao-1.wav'))
 if(!track.duration)throw Error()
}
async function camera(kind:'camera'|'microphone'){
 const id=kind==='camera'?'videoinput':'audioinput'
 const devices=await navigator.mediaDevices?.enumerateDevices()
 const state=await navigator.permissions?.query({name:kind as PermissionName}).catch(()=>undefined)
 if(state?.state==='denied')return '已禁用'
 if(!devices?.some(device=>device.kind===id))return '未检测到'
 return state?.state==='granted'?'已授权':'待授权'
}
async function python(){
 const runtime=studioRuntime()
 try{
   await new Promise<void>((resolve,reject)=>runtime.start('arr = [3, 1, 2]\nprint(arr[1] + arr[2])',()=>{},trace=>{
     if(!trace.error&&trace.output.join('').trim()==='3')resolve()
     else reject(Error())
   },()=>reject(Error())))
 }finally{runtime.stop()}
}
// No permission prompts, simulated completions, or writes to the learner's notebook.
export async function preflight(warm:()=>Promise<void>,update:(items:Check[])=>void){
 const checks:[string,()=>Promise<void|string>][]=[
  ['演示资源',warm],
  ['教材服务',async()=>{
    const data=await request<{owner:number}>('saves',undefined,'GET')
    if(!owner||data.owner!==owner)throw Error()
  }],
  ['示例记录',async()=>{
    const [loaded,marks]=await Promise.all([getLearning('pilot-sample',false),getLearning<unknown[]>('bookmarks',[])])
    if(!loaded||!Array.isArray(marks)||!marks.length)return '请核对'
  }],
  ['图形',async()=>{
    const gl=document.createElement('canvas').getContext('webgl2')
    if(!gl)return '仅简版'
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }],
  ['小 E 模型',recognize],['语音',decode],['Python',python],
  ['摄像头',()=>camera('camera')],['麦克风',()=>camera('microphone')],
  ['手势模型',async()=>{const bytes=await binary('/input-models/hand_landmarker.task');if(bytes.byteLength<2048||new TextDecoder().decode(bytes.slice(0,20)).includes('<!'))throw Error()}],
  ['小 E 答疑',async()=>{
    const reply=await bookChat({request_id:crypto.randomUUID(),message:'请用一句话说出二分查找的前提。'},AbortSignal.timeout(30000),()=>{})
    if(!reply.reply||!reply.source?.startsWith('llm'))return '本地提示'
  }]
 ]
 const rows:Check[]=checks.map(([title])=>({title,status:'检查中'}))
 update(rows.slice())
 await Promise.all(checks.map(async([title,test],i)=>{
   try{
    const status=await test()||'就绪'
    rows[i]={title,status,ok:status==='就绪'||status==='已授权'}
   }catch{rows[i]={title,status:title==='小 E 答疑'?'未连接':'不可用',ok:false}}
   update(rows.slice())
 }))
 return rows.filter(r=>!r.ok).length
}
