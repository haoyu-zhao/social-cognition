import {readFileSync,writeFileSync} from 'node:fs';
import {fitMeta} from '../src/core/metad';
import {fitJointMeta} from '../src/core/joint-metad';
const [staticPath='reference/golden.json',jointPath='reference/joint-golden.json',output='evidence/current-oracle-validation.json']=process.argv.slice(2);
const staticOracle=JSON.parse(readFileSync(staticPath,'utf8')),jointOracle=JSON.parse(readFileSync(jointPath,'utf8'));
const staticCases=staticOracle.fixtures.map((f:any)=>{
 const fit=fitMeta(f.nR_S1,f.nR_S2);if(fit.fit_status!==f.expected_status)throw Error('Static status mismatch: '+f.id);
 const error=fit.fit_status==='ok'?Object.fromEntries(['dprime','meta_d','m_ratio','log_likelihood'].map(key=>[key,Math.abs(fit[key as keyof typeof fit] as number-f.reference[key])])):null;
 if(error&&Object.values(error).some(e=>e>.001))throw Error('Static numerical mismatch');return {id:f.id,status:fit.fit_status,error};
});
const jointCases=jointOracle.fixtures.map((f:any)=>{
 const fit=fitJointMeta(f.conditions,{comparison:'none'});if(fit.fit_status!=='ok')throw Error('Joint fixture not estimable');
 const error=Object.fromEntries(['dprime','meta_d','m_ratio','log_likelihood'].map(key=>[key,Math.abs(fit[key as keyof typeof fit] as number-f.reference[key])]));
 if(Object.values(error).some(e=>e>.001))throw Error('Joint numerical mismatch');return {id:f.id,status:fit.fit_status,error};
});
const report={executed_at:new Date().toISOString(),static_oracle:{name:staticOracle.oracle,version:staticOracle.version,fixtures:staticCases},joint_oracle:{name:jointOracle.oracle,environment:jointOracle.environment,fixtures:jointCases},interpretation:'Numerical cross-check only. The joint extension is independently verified with SciPy, not a native metadpy procedure.'};
writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
