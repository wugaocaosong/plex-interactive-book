import {mkdirSync,copyFileSync} from 'node:fs'
const out='web/public/ocr/'
mkdirSync(out,{recursive:true})
for(const [src,file] of [
 ['tesseract.js/dist','worker.min.js'],
 ['tesseract.js-core','tesseract-core-lstm.wasm.js'],
 ...['chi_sim','eng'].map(lang=>['@tesseract.js-data/'+lang+'/4.0.0_best_int',lang+'.traineddata.gz'])
])copyFileSync('node_modules/'+src+'/'+file,out+file)
