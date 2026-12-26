import {account,plex} from './plex-client';
type Kind='read'|'start'|'complete'|'correct'|'incorrect';
interface Entry {key:string;kind:Kind;section:string;target:string}
const pendingKey=()=> 'plex:activity:'+account()?.id;
let flight:Promise<void>|undefined;
const pending=():Entry[]=>{try{return JSON.parse(localStorage.getItem(pendingKey())||'[]');}catch{return [];}};
export function bookEvent(kind:Kind,target='',section=location.pathname.replace(/^\/read\//,'').replace(/(?:\.html|\/$)/,''),eventId=''){
 // This version's login accepts student accounts only and stores no role field.
 if(!account()||!section||!location.pathname.startsWith('/read/'))return;
 const stamp=new Date().toISOString().slice(0,10);
 const key=eventId?'voyage:'+kind+':'+eventId:[kind,section,target,stamp].join(':');
 const entry={key,kind,section,target};
 try{const previous=pending();if(!previous.some(r=>r.key===key))localStorage.setItem(pendingKey(),JSON.stringify([...previous,entry]));}catch{return;}
 void flushActivity();
}
export function flushActivity(){
 if(flight)return flight;
 flight=(async()=>{for(;;){const item=pending()[0];if(!item)return;await plex('/ebook/events',item);localStorage.setItem(pendingKey(),JSON.stringify(pending().filter(r=>r.key!==item.key)));}})().catch(()=>{}).finally(()=>{flight=undefined;});
 return flight;
}
export function learningPrompt(node:string,question:string){window.dispatchEvent(new CustomEvent('plex-book-prompt',{detail:{node,question}}));}
