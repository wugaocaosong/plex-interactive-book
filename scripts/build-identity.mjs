import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';

export function bookIdentity(root){
 const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
 const commit=git('rev-parse','HEAD').trim();
 const names=[...new Set([...git('diff','--name-only','-z','HEAD').split('\0'),...git('ls-files','--others','--exclude-standard','-z').split('\0')].filter(Boolean))].sort();
 const hash=createHash('sha256').update(commit);
 for(const name of names){const file=resolve(root,name);hash.update('\0'+name+'\0');if(existsSync(file))hash.update(readFileSync(file));}
 return {commit,modified:!!names.length,fingerprint:hash.digest('hex').slice(0,20)};
}
