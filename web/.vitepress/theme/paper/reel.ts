export const reelStops = [
 {key:'library',label:'星轨书库',seconds:12,art:16},
 {key:'book',label:'翻开教材',seconds:13,art:2},
 {key:'orbit',label:'章节星系',seconds:15,art:7},
 {key:'pet',label:'小 E 伴学',seconds:20,art:1},
 {key:'search',label:'二分查找',seconds:20,art:10},
 {key:'doors',label:'三门问题',seconds:20,art:0},
 {key:'ring',label:'约瑟夫环',seconds:20,art:4},
 {key:'dispatch',label:'星际配送',seconds:20,art:9},
 {key:'board',label:'随手黑板',seconds:20,art:5},
 {key:'journey',label:'成长星图',seconds:15,art:13},
 {key:'outro',label:'片尾',seconds:5,art:16}
] as const
export const stopTime=reelStops.reduce((sum,s)=>sum+s.seconds,0)
export const elapsedFor=(i:number,t:number)=>reelStops.slice(0,Math.max(0,i)).reduce((sum,s)=>sum+s.seconds,0)
  +Math.max(0,Math.min(t,reelStops[i]?.seconds??0))
export const stamp=(seconds:number)=>[Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join(':')
