import type {Profile} from '../personal-chat'
// Keep the user's custom endpoint in this tab's memory only, like the chat window.
let current: Profile | undefined
export function setLabProfile(p:Profile){current=p.custom?{...p}:undefined}
export function labProfile(){return current}
