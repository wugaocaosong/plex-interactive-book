import {createApp} from 'vue'
import Reader from './Reader.vue'
import type {Handbook} from './contract'

const handbook:Handbook=JSON.parse(document.getElementById('edition')!.textContent!)
document.getElementById('edition')!.remove()
createApp(Reader,{handbook}).mount('#reader')
