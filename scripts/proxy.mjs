// Local-only, fixed-upstream helper. Never deploy this as a public relay.
import http from 'node:http';
const upstream=new URL(process.env.UPSTREAM_BASE_URL||'https://openrouter.ai/api/v1');
if(upstream.protocol!=='https:'||upstream.username||upstream.password||upstream.search||upstream.hash)throw Error('UPSTREAM_BASE_URL must be a credential-free HTTPS URL.');
const target=upstream.href.replace(/\/$/,'').replace(/\/chat\/completions$/,'')+'/chat/completions';
const origins=new Set((process.env.ALLOWED_ORIGINS||'http://127.0.0.1:4173,http://localhost:4173').split(','));
const limit=Number(process.env.MAX_REQUESTS_PER_MINUTE||120);let windowStart=Date.now(),count=0;
const server=http.createServer(async(req,res)=>{
 const origin=req.headers.origin;if(!origin||!origins.has(origin)){res.writeHead(403);res.end('Origin not allowed');return;}
 res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');res.setHeader('Access-Control-Allow-Private-Network','true');
 if(req.url!=='/v1/chat/completions'){res.writeHead(404);res.end();return;}
 if(req.method==='OPTIONS'){res.writeHead(204);res.end();return;}
 if(req.method!=='POST'){res.writeHead(405);res.end();return;}
 if(!req.headers.authorization?.startsWith('Bearer ')){res.writeHead(401);res.end('Authorization required');return;}
 if(Date.now()-windowStart>60000){windowStart=Date.now();count=0;}if(++count>limit){res.writeHead(429,{'Retry-After':'60'});res.end('Local rate limit');return;}
 let bytes=0;const parts=[];for await(const chunk of req){bytes+=chunk.length;if(bytes>131072){res.writeHead(413);res.end('Request too large');return;}parts.push(chunk);}
 try{const body=Buffer.concat(parts).toString('utf8');const parsed=JSON.parse(body);if(!Array.isArray(parsed.messages)||typeof parsed.model!=='string')throw Error();const response=await fetch(target,{method:'POST',headers:{'Content-Type':'application/json',Authorization:req.headers.authorization},body,signal:AbortSignal.timeout(120000)});res.writeHead(response.status,{'Content-Type':'application/json'});res.end(await response.text());}catch{res.writeHead(502,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Upstream request failed; check endpoint and parameters.'}));}
});
server.listen(Number(process.env.PORT||8787),'127.0.0.1',()=>console.log('Local proxy listening on 127.0.0.1. Fixed upstream; explicit origin allowlist; keys are not logged.'));
