import {useEffect,useState} from 'react';
import type {Bank,Run} from '../core/types';
import type {APISettings} from '../core/api';
import {Experiment} from './Experiment';
import {useLocale} from '../i18n/Locale';
export function DevelopmentExperiment({llm,settings,onComplete}:{llm:boolean;settings:APISettings;onComplete:(run:Run)=>void}){
 const {language}=useLocale(),[bank,setBank]=useState<Bank|null>(null),[error,setError]=useState('');
 useEffect(()=>{let active=true;Promise.all(['word_pairs','descriptions','manifest','graded_descriptions'].map(name=>fetch(`${import.meta.env.BASE_URL}data/information-pilot/${name}.json`).then(r=>{if(!r.ok)throw Error('Unable to load frozen development materials');return r.json();}))).then(([pairs,descriptions,manifest,graded_descriptions])=>{if(active)setBank({pairs,descriptions,manifest,graded_descriptions});}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[]);
 return bank?<Experiment bank={bank} mode="meta" llm={llm} settings={settings} onComplete={onComplete}/>:<div className="empty">{error||(language==='zh'?'正在加载开发实验材料…':'Loading development materials…')}</div>;
}
