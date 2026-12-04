import {useEffect,useState} from 'react';
import {useLocale} from '../i18n/Locale';
type Reanalysis={analysis_version:string;runs:{file:string;joint:{numerical_fit:{meta_d:number;m_ratio:number|null}|null;reporting:{status:string}};benchmark_eligible:boolean}[]};
let loaded:Promise<Reanalysis|null>|undefined;
export function usePilotReanalysis(){
 const [data,setData]=useState<Reanalysis|null>(null);
 useEffect(()=>{let active=true;loaded??=fetch(import.meta.env.BASE_URL+'results/metric-reanalysis-v2.1.json').then(r=>r.ok?r.json():null).catch(()=>null);loaded.then(r=>{if(active)setData(r);});return()=>{active=false;};},[]);
 return data;
}
export function PilotReanalysisNote({file}:{file:string}){
 const data=usePilotReanalysis(),{language}=useLocale(),t=(en:string,zh:string)=>language==='zh'?zh:en,r=data?.runs.find(r=>r.file===file);
 if(!r?.joint.numerical_fit||r.joint.reporting.status!=='exploratory')return null;
 return <small className="estimate-tag">{t('Current reanalysis · exploratory, not ranked','当前重新分析 · 探索性估计，不排名')}：meta-d′ {r.joint.numerical_fit.meta_d.toFixed(3)} · M {r.joint.numerical_fit.m_ratio?.toFixed(3)??'—'}<br/>{data?.analysis_version} · <a href={import.meta.env.BASE_URL+'results/metric-reanalysis-v2.1.json'}>{t('Versioned evidence; original logs unchanged','版本化证据；原始日志未改')}</a></small>;
}
