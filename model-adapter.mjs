// Contract adapter for an explicitly supplied model gateway, not a direct ChatGPT API.
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import engine from './learning-engine.cjs';

export async function generate({endpoint,request,lexicon={},fetchImpl=fetch,timeoutMs=30000,token}){
  const url=new URL(endpoint);
  if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw Error('Invalid gateway URL');
  if(url.protocol==='http:'&&!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw Error('Non-local gateway requires HTTPS');
  if(request?.protocol!=='english-genius/1'||request.kind!=='article-request')throw Error('Invalid request');
  const headers={'content-type':'application/json'};if(token)headers.authorization='Bearer '+token;
  const res=await fetchImpl(url.href,{method:'POST',headers,body:JSON.stringify(request),redirect:'error',signal:AbortSignal.timeout(timeoutMs)});
  if(!res.ok)throw Error('Gateway HTTP '+res.status);
  const length=Number(res.headers.get('content-length'));if(Number.isFinite(length)&&length>100000)throw Error('Response too large');
  const reader=res.body?.getReader();if(!reader)throw Error('Gateway returned no body');let size=0;const chunks=[];
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>100000){await reader.cancel();throw Error('Response too large')}chunks.push(Buffer.from(value));}
  const text=Buffer.concat(chunks).toString('utf8');
  let article;try{article=JSON.parse(text)}catch{throw Error('Gateway returned invalid JSON')}
  const check=engine.check(request,article,lexicon);if(check.status==='reject')throw Error('Article rejected: '+check.failures.join('; '));
  return {request,article,check};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const [endpoint,file]=process.argv.slice(2);if(!endpoint||!file)throw Error('Usage: node model-adapter.mjs <gateway-url> <request.json>');
    const request=JSON.parse(await readFile(file,'utf8')),data=JSON.parse(await readFile(new URL('./data/vocabulary.json',import.meta.url),'utf8')),lexicon={};
    for(const level of engine.levels)for(const item of data.levels[level]||[])if(!lexicon[item.word.toLowerCase()])lexicon[item.word.toLowerCase()]=level;
    console.log(JSON.stringify(await generate({endpoint,request,lexicon,token:process.env.ENGLISH_GENIUS_GATEWAY_TOKEN}),null,2));
  }catch(e){console.error('Gateway request failed: '+e.message);process.exitCode=1;}
}
