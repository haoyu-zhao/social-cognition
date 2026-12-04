import {useEffect,useState} from 'react';
import type {Run} from '../core/types';
import type {Scores} from '../core/metrics';
import {JOINT_ANALYSIS_VERSION} from '../core/joint-metad';
const scoreCache=new Map<string,Scores>();
export function useScores(run:Run){const [scores,setScores]=useState<Scores|null>(null),[error,setError]=useState('');useEffect(()=>{const key=`${JOINT_ANALYSIS_VERSION}:${run.id}:${run.logs.length}:${run.status}`;const cached=scoreCache.get(key);if(cached){setScores(cached);return;}setScores(null);const worker=new Worker(new URL('../core/scoring.worker.ts',import.meta.url),{type:'module'});worker.onmessage=e=>{if(e.data.ok){scoreCache.set(key,e.data.result);setScores(e.data.result);}else setError(e.data.error);};worker.onerror=()=>setError('Scoring worker failed. Export raw data for the Python oracle.');worker.postMessage(run);return()=>worker.terminate();},[run]);return {scores,error};}
