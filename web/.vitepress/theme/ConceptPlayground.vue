<script setup lang="ts">
import {bookEvent,learningPrompt} from './book-activity';
import {computed,onMounted,onBeforeUnmount,ref} from 'vue';
import GraphOrbitMap from './GraphOrbitMap.vue';
import {adjacency,traversalFrames,binaryFrames,insertionIndex,hashInsert,inversions,partitionValues,conceptTitles,conceptEntries,graphStations,initialGraphEdges,type ConceptId} from './concept-activities';
const props=defineProps<{concept:ConceptId}>();
const hint = computed(() => conceptEntries.find(entry => entry.id === props.concept)?.hint);
onMounted(()=>{if(['binary','graph'].includes(props.concept))bookEvent('start',props.concept);});
const prediction=ref(''),reflection=ref('');
const notes=['mid = (left + right) // 2','if a[mid] == target: return mid','if a[mid] < target: left = mid + 1','else: right = mid - 1'];
const names=graphStations.map(station => station.name);
const edges=ref([...initialGraphEdges]);
const matrix=computed(()=>adjacency(names.length,edges.value));
const firstStation=ref<number>();
const flatGraph=ref(false);
const changedRoute=ref<{from:number;to:number;connected:boolean}>();
function chooseStation(station:number) {
  const first = firstStation.value;
  firstStation.value = first === undefined ? station : undefined;
  if (first === undefined || first === station) return;
  const from = Math.min(first, station);
  const to = Math.max(first, station);
  const index = edges.value.findIndex(([a,b]) => a === from && b === to);
  if (index < 0) edges.value.push([from,to]);
  else edges.value.splice(index,1);
  changedRoute.value = {from,to,connected:index < 0};
  bookEvent('complete','graph');learningPrompt('graph-edge','为什么加一条双向航线，矩阵里会同时改变两个位置？');
}
function changedCell(row:number,column:number) {
  const route = changedRoute.value;
  return route && ((route.from === row && route.to === column) || (route.to === row && route.from === column));
}
const graphStatus = computed(() => {
  if (firstStation.value !== undefined) return `已选驿站 ${names[firstStation.value]}，再选一座驿站。`;
  const route = changedRoute.value;
  if (!route) return '依次点两座驿站，连接或撤去一条双向航线。';
  const {from,to,connected} = route;
  return `航线 ${names[from]} ↔ ${names[to]} 已${connected ? '开通' : '撤去'}，矩阵中的两个对称位置已更新。`;
});
const kind=ref<'bfs'|'dfs'>('bfs'),start=ref(0),step=ref(0);
const traversal=computed(()=>traversalFrames(5,edges.value,start.value,kind.value));
const walk=computed(()=>traversal.value[Math.min(step.value,traversal.value.length-1)]);
const array=props.concept==='binary'?Array.from({length:16},(_,i)=>i+1):[1,3,3,5,7,9,11,13],target=ref(props.concept==='binary'?11:7),side=ref(false),inserted=ref(false);
const binary=computed(()=>binaryFrames(array,target.value));
const search=computed(()=>binary.value[Math.min(step.value,binary.value.length-1)]);
const binaryFound = ref(false);
const binaryMap = ref<HTMLElement>();
const binaryYaw = ref(0);
const binaryPitch = ref(0);
let binaryDrag: { id: number; x: number; y: number; yaw: number; pitch: number } | undefined;
let suppressBinaryClick = false;
let binaryReader: HTMLElement | null = null;

function setBinaryView(yaw: number, pitch: number) {
  binaryYaw.value = Math.max(-28, Math.min(28, yaw));
  binaryPitch.value = Math.max(-13, Math.min(14, pitch));
  binaryReader = binaryMap.value?.closest<HTMLElement>('.reader') ?? null;
  binaryReader?.style.setProperty('--binary-yaw', `${binaryYaw.value}deg`);
  binaryReader?.style.setProperty('--binary-pitch', `${binaryPitch.value}deg`);
}
function startBinaryDrag(event: PointerEvent) {
  if (event.button !== 0 || !event.isPrimary) return;
  suppressBinaryClick = false;
  binaryDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw: binaryYaw.value, pitch: binaryPitch.value };
}
function moveBinaryDrag(event: PointerEvent) {
  const drag = binaryDrag;
  if (!drag || event.pointerId !== drag.id || !event.buttons) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!suppressBinaryClick && Math.hypot(dx, dy) < 5) return;
  suppressBinaryClick = true;
  if (!binaryMap.value?.hasPointerCapture(drag.id)) binaryMap.value?.setPointerCapture(drag.id);
  setBinaryView(drag.yaw + dx * 0.24, drag.pitch - dy * 0.2);
}
function endBinaryDrag() { binaryDrag = undefined; }
function guardBinaryClick(event: MouseEvent) {
  if (!suppressBinaryClick || event.detail === 0) return;
  suppressBinaryClick = false;
  event.preventDefault();
  event.stopPropagation();
}
onBeforeUnmount(() => {
  binaryReader?.style.removeProperty('--binary-yaw');
  binaryReader?.style.removeProperty('--binary-pitch');
});
function compareMiddle() {
  if (search.value.found >= 0) {binaryFound.value=true;bookEvent('complete','binary');}
  else if(search.value.mid>=0){step.value++;if(step.value===1)learningPrompt('binary-first','你凭什么确定目标不在刚折下的那一半？');if(search.value.mid<0)bookEvent('complete','binary');}
}
const position=computed(()=>insertionIndex(array,target.value,side.value));
const slots=ref<(number|null)[]>(Array(7).fill(null)),capacity=ref(7),hashPath=ref<number[]>([]),hashMessage=ref('点击一个编号，把它放入哈希表。');
function resetHash(){slots.value=Array(capacity.value).fill(null);hashPath.value=[];hashMessage.value='点击一个编号，把它放入哈希表。';}
function addKey(key:number){if(slots.value.includes(key)){hashMessage.value='这个编号已在表中。';return;}const result=hashInsert(slots.value,key);slots.value=result.slots;hashPath.value=result.path;hashMessage.value=result.inserted?`${key} % ${capacity.value} = ${key%capacity.value}；探测槽位：${result.path.join(' → ')}`:'表已满，没有空槽位。';}
const tokenIds=ref([0,1,2,3,4]);
const values=ref([7,3,5,3,1]),swaps=ref(0),dragged=ref<number>(),selected=ref<number>(),pivot=ref(5),prefix=ref(1),insertMessage=ref('左侧第一个元素构成有序区。');
function swapAt(i:number){if(i<0||i>=values.value.length-1)return;[values.value[i],values.value[i+1]]=[values.value[i+1],values.value[i]];[tokenIds.value[i],tokenIds.value[i+1]]=[tokenIds.value[i+1],tokenIds.value[i]];swaps.value++;}
function dropAt(i:number){if(dragged.value!==undefined&&dragged.value!==i){const [v]=values.value.splice(dragged.value,1);values.value.splice(i,0,v);const [id]=tokenIds.value.splice(dragged.value,1);tokenIds.value.splice(i,0,id);swaps.value++;}dragged.value=undefined;}
function insertNext(){if(prefix.value>=values.value.length)return;const v=values.value[prefix.value],at=insertionIndex(values.value.slice(0,prefix.value),v,true),distance=prefix.value-at;values.value.splice(prefix.value,1);values.value.splice(at,0,v);const [id]=tokenIds.value.splice(prefix.value,1);tokenIds.value.splice(at,0,id);prefix.value++;insertMessage.value=`拿起 ${v}，将 ${distance} 个元素右移后，插入第 ${at+1} 个位置。`;}
function chooseToken(i:number){
 if(props.concept==='partition'){pivot.value=values.value[i];return;}
 if(props.concept!=='swap')return;
 if(selected.value===undefined){selected.value=i;return;}
 dragged.value=selected.value;dropAt(i);selected.value=undefined;
}
function reset(){tokenIds.value=[0,1,2,3,4];values.value=[7,3,5,3,1];swaps.value=0;prefix.value=1;selected.value=undefined;insertMessage.value='左侧第一个元素构成有序区。';}
const groups=computed(()=>partitionValues(values.value,pivot.value));
const points=graphStations;
</script>
<template>
<section class="concept-playground" :aria-label="conceptTitles[concept]">
 <header><h3>{{conceptTitles[concept]}}</h3><p>{{hint}}</p></header>
 <template v-if="concept==='graph'||concept==='traversal'">
  <div class="concept-graph-row">
   <GraphOrbitMap v-if="concept==='graph' && !flatGraph" :edges="edges" :selected="firstStation" :changed="changedRoute" @select="chooseStation" @unavailable="flatGraph=true"/>
   <svg v-else viewBox="0 0 280 210" :role="concept==='graph' ? 'group' : 'img'" aria-label="五座驿站的双向航线图">
     <line v-for="[a,b] in edges" :key="a+'-'+b" :class="{'changed-route':changedCell(a,b)}" :x1="points[a].x" :y1="points[a].y" :x2="points[b].x" :y2="points[b].y"/>
     <g v-for="(p,i) in points" :key="i" :class="{visited:concept==='traversal'&&walk.order.includes(i),current:concept==='traversal'&&walk.current===i,'graph-station':concept==='graph',selected:firstStation===i}"
        :role="concept==='graph' ? 'button' : undefined" :tabindex="concept==='graph' ? 0 : undefined" :aria-label="concept==='graph' ? '驿站 '+p.name : undefined" :aria-pressed="concept==='graph' ? firstStation===i : undefined"
        @click="concept==='graph' && chooseStation(i)" @keydown.enter.prevent="concept==='graph' && chooseStation(i)" @keydown.space.prevent="concept==='graph' && chooseStation(i)">
       <circle :cx="p.x" :cy="p.y" r="21"/><text :x="p.x" :y="p.y+6" text-anchor="middle">{{p.name}}</text>
     </g>
   </svg>
   <p v-if="concept==='graph'" class="graph-status" role="status">{{graphStatus}}</p>
   <div v-else><label>遍历方式 <select v-model="kind" @change="step=0"><option value="bfs">BFS · 队列，先到先访问</option><option value="dfs">DFS · 栈，后进先访问</option></select></label><label>起点 <select v-model.number="start" @change="step=0"><option v-for="(name,i) in names" :key="i" :value="i">{{name}}</option></select></label><p>邻居按字母顺序安排；DFS 入栈时反向压入，保证 A 的 B 分支先被访问。</p><p>已访问：{{walk.order.map(i=>names[i]).join(' → ')||'尚未出发'}}</p><p>{{kind==='bfs'?'队列（左侧先出）':'栈（右侧先出）'}}：{{walk.pending.map(i=>names[i]).join(' · ')||'空'}}</p><button :disabled="step===0" @click="step--">退一步</button><button :disabled="step>=traversal.length-1" @click="step++">访问下一个顶点</button><button @click="step=0">重新出发</button></div>
  </div>
  <div v-if="concept==='graph'" class="concept-representations"><table><caption>邻接矩阵</caption><thead><tr><th></th><th v-for="n in names" :key="n" scope="col">{{n}}</th></tr></thead><tbody><tr v-for="(row,a) in matrix" :key="a"><th scope="row">{{names[a]}}</th><td v-for="(v,b) in row" :key="b" :class="{filled:v,'changed-cell':changedCell(a,b)}">{{v}}</td></tr></tbody></table><div><h4>邻接表</h4><p v-for="(row,a) in matrix" :key="a" :class="{'changed-row':changedRoute?.from===a||changedRoute?.to===a}">{{names[a]}} → {{row.flatMap((v,i)=>v?[names[i]]:[]).join('、')||'空'}}</p></div></div>
 </template>
 <template v-else-if="concept==='binary'">
  <div class="handbook-spread"><article><h4>在 16 个星标里找 {{target}}</h4><p>星标从小到大排列。先比较中点，再决定哪一段还值得找。</p><label>第一次比较后，你会保留哪一边？<input v-model="prediction" placeholder="写下预测"/></label>
<pre aria-label="二分查找步骤"><code v-for="(line,i) in notes" :key="line" class="code-line" :class="{'active-line':i===(binaryFound?1:step===0?0:array[binary[step-1]?.mid]<target?2:3)}">{{line}}</code></pre><label>为什么可以排除另一半？<input v-model="reflection" placeholder="用自己的话解释"/></label></article><div><h4>折页星标序列</h4><div class="binary-spatial-controls">
    <p role="status">{{binaryFound ? `找到目标 ${target}，下标是 ${search.mid}。` : search.mid<0 ? '区间为空，目标不在数组中。' : `查找区间 [${search.left}, ${search.right}] · 点亮起的中间格 ${array[search.mid]} 来比较。`}}</p>
    <label>目标值 {{target}} <input v-model.number="target" aria-label="目标值" type="range" min="0" max="17" @input="step=0;binaryFound=false"/></label>
    <button type="button" :disabled="step===0 && !binaryFound" @click="binaryFound ? binaryFound=false : step--">退一步</button>
    <button type="button" :disabled="search.mid<0 || binaryFound" @click="compareMiddle">比较中间格</button>
    <button type="button" @click="setBinaryView(0, 0)">视角回正</button>
  </div>
  <div ref="binaryMap" class="binary-spatial-map" aria-label="拖动旋转立体二分查找格"
    @pointerdown="startBinaryDrag" @pointermove="moveBinaryDrag" @pointerup="endBinaryDrag"
    @pointercancel="endBinaryDrag" @lostpointercapture="endBinaryDrag" @click.capture="guardBinaryClick">
    <div class="binary-spatial-row">
      <button v-for="(value,index) in array" :key="index" type="button"
        class="binary-spatial-block"
        :class="{ 'binary-discarded': index<search.left || index>search.right, 'binary-middle': index===search.mid, 'binary-found': binaryFound && index===search.mid }"
        :disabled="index!==search.mid || binaryFound"
        :aria-label="`比较下标 ${index}，数值 ${value}`"
        @click="compareMiddle">
        <small>{{index}}</small>{{value}}
      </button>
    </div>
  </div>
 </div></div></template>
 <template v-else-if="concept==='insertion'">
  <label>目标值 {{target}}<input v-model.number="target" aria-label="目标值" type="range" min="0" max="14" @input="step=0;inserted=false"/></label>
  <label><input v-model="side" type="checkbox" @change="inserted=false"/> 放到相同元素的右侧（关闭时放到左侧）</label><div class="concept-tokens"><template v-for="(v,i) in array" :key="i"><span v-if="i===position" class="insertion-marker">{{inserted?target:'↓'}}</span><span>{{v}}</span></template><span v-if="position===array.length" class="insertion-marker">{{inserted?target:'↓'}}</span></div><p>插入下标 {{position}}。对比目标为 3 时，两种边界的区别。</p><button @click="inserted=!inserted">{{inserted?'收回新元素':'放入新元素'}}</button>
 </template>
 <template v-else-if="concept==='hash'">
  <label>槽位数 {{capacity}}<input v-model.number="capacity" type="range" min="5" max="11" aria-label="槽位数" @input="resetHash"/></label><div class="concept-pairs"><button v-for="key in [12,19,26,33,7,14,21]" :key="key" :disabled="slots.includes(key)" @click="addKey(key)">投放 {{key}}</button></div><div class="concept-tokens"><span v-for="(v,i) in slots" :key="i" :class="{current:hashPath.includes(i)}"><small>槽 {{i}}</small>{{v??'空'}}</span></div><p role="status">{{hashMessage}}</p><p>这是开放寻址中的线性探测。改变槽位数会清空表，方便比较同一组编号的碰撞情况。</p><button @click="resetHash">清空哈希表</button>
 </template>
 <template v-else>
  <p v-if="concept==='swap'">拖动数字调整顺序、依次点击两个位置移动元素，或使用下面的相邻交换按钮。它是自由排序沙盘；只有交换相邻逆序元素时才对应冒泡的一次有效交换。</p><p v-else-if="concept==='insert-sort'">绿色区域是已经排好的前缀；每次拿起后面的一个元素，再插入到前缀中。相等元素保持原先先后关系。</p><p v-else>点击数字选择基准，只观察本轮划分，不把这一步当成整个快速排序。</p>
  <div class="concept-tokens"><button v-for="(v,i) in values" :key="i" :draggable="concept==='swap'" :class="{current:(concept==='partition'&&v===pivot)||(concept==='swap'&&selected===i),visited:concept==='insert-sort'&&i<prefix}" :aria-label="`第 ${i+1} 个元素 ${v}`" @dragstart="dragged=i" @dragover.prevent @drop.prevent="dropAt(i)" @click="chooseToken(i)"><small>位置 {{i}} · #{{tokenIds[i]+1}}</small>{{v}}</button></div>
  <template v-if="concept==='swap'"><div class="concept-pairs"><button v-for="i in values.length-1" :key="i" @click="swapAt(i-1)">交换 {{i-1}} ↔ {{i}}</button></div><p role="status">当前逆序对 {{inversions(values)}} · 已操作 {{swaps}} 次</p><p>逆序对为 0 时，序列已经非递减。也可以尝试把它重新打乱。</p></template>
  <template v-else-if="concept==='insert-sort'"><button :disabled="prefix===values.length" @click="insertNext">拿起下一个元素并插入</button><p role="status">{{insertMessage}}</p><p>有序前缀长度 {{prefix}} / {{values.length}}</p></template>
  <div v-else class="partition-groups"><section v-for="(group,i) in groups" :key="i"><h4>{{['小于','等于','大于'][i]}} {{pivot}}</h4><p>{{group.join(' · ')||'空'}}</p><small>{{group.length}} 个元素</small></section><p>这里采用保留所有元素的三路分组示意；分区内的顺序不代表原地快速排序的最终顺序。</p></div>
  <button @click="reset">恢复原始序列</button>
 </template>
</section>
</template>
<style>
.concept-playground{padding:24px;color:#edf7f6;line-height:1.8}.concept-playground header small{color:#95cdc7;letter-spacing:2px}.concept-playground h3{font-size:24px;margin:12px 0}.concept-playground button,.concept-playground select{min-height:42px;border:1px solid #77a9a6;border-radius:9px;padding:8px 14px;background:#163d48;color:#edf7f6;margin:5px;cursor:pointer}.concept-playground button:disabled{opacity:.4;cursor:default}.concept-playground button[aria-pressed=true],.concept-playground .current{background:#956d28!important;outline:2px solid #edcd82}.concept-playground label{display:block;margin:12px 0}.concept-playground input[type=range]{display:block;width:min(100%,460px);accent-color:#70c4b6;margin:12px 0}.concept-graph-row{display:flex;gap:24px;align-items:center;flex-wrap:wrap}.concept-graph-row svg{width:260px;max-width:100%;flex-shrink:0}.concept-graph-row>div{flex:1;min-width:220px}.concept-graph-row line{stroke:#74a7ad;stroke-width:3}.concept-graph-row circle{fill:#143743;stroke:#8bc1c7;stroke-width:2}.concept-graph-row text{fill:white;font-size:18px}.concept-graph-row g.visited circle{fill:#3e8777}.concept-graph-row g.current circle{fill:#a47b31}.concept-representations{display:flex;gap:30px;flex-wrap:wrap}.concept-representations table{border-collapse:collapse}.concept-representations td,.concept-representations th{border:1px solid #6b9299;padding:8px 14px;text-align:center}.concept-representations .filled{background:#295f5e}.concept-representations p{margin:5px 0}.concept-tokens{display:flex;gap:10px;flex-wrap:wrap;margin:22px 0}.concept-tokens>span,.concept-tokens>button{display:flex;flex-direction:column;justify-content:center;align-items:center;min-width:54px;min-height:70px;padding:8px 12px;border:1px solid #83aaa7;border-radius:9px;background:#20434a;font-size:24px;margin:0}.concept-tokens small{display:block;font-size:11px;opacity:.7}.concept-tokens .discarded{opacity:.24;text-decoration:line-through}.concept-tokens .visited{background:#286653}.concept-tokens .insertion-marker{border:2px dashed #edcb80;background:#64522d}.partition-groups{display:flex;gap:14px;flex-wrap:wrap}.partition-groups section{flex:1;min-width:150px;padding:15px;border:1px solid #7aa8a2;border-radius:12px;background:#173842}.partition-groups>p{flex-basis:100%}.concept-playground :focus-visible{outline:3px solid #edcb80;outline-offset:3px}@media(max-width:600px){.concept-playground{padding:14px}.concept-tokens{gap:6px}.concept-tokens>span,.concept-tokens>button{min-width:40px;padding:6px}}
</style>
