import {scoreRun} from './metrics';
import type {Run} from './types';
self.onmessage=(event:MessageEvent<Run>)=>{try{self.postMessage({ok:true,result:scoreRun(event.data)});}catch{self.postMessage({ok:false,error:'Scoring failed. Export the run for the Python reference.'});}};
