import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {generateTrials} from '../src/core/protocol';
import type {Bank,Mode} from '../src/core/types';
const read=(f:string)=>JSON.parse(readFileSync(`public/data/${f}.json`,'utf8'));
const bank:Bank={pairs:read('word_pairs'),descriptions:read('descriptions'),manifest:read('manifest')};
mkdirSync('public/data/trials',{recursive:true});
const index=[];for(const mode of ['meta','tom1','tom2'] as Mode[])for(const [name,n] of [['demo',12],['pilot',100],['full',600]] as const){const trials=generateTrials(bank,mode,n,'arena-2026');const text=JSON.stringify({protocol_version:'ua-1.0.0',bank_version:bank.manifest.version,seed:'arena-2026',mode,n,split:'test',distinct_pairs:new Set(trials.map(t=>t.pair_id)).size,note:'Repeated matched variants are not independent stimuli. Experimenter manifest contains answers.',trials},null,2)+'\n';const filename=`${mode}-${name}.json`;writeFileSync(`public/data/trials/${filename}`,text);index.push({filename,n,mode,sha256:createHash('sha256').update(text).digest('hex'),distinct_pairs:new Set(trials.map(t=>t.pair_id)).size});}
writeFileSync('public/data/trials/index.json',JSON.stringify(index,null,2)+'\n');console.log(JSON.stringify(index,null,2));
