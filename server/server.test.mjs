import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './server.mjs';

const origin='http://127.0.0.1:8787';
const wrap = value => ({ok:true,json:async()=>({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(value)}]}]})});
async function serve(upstream,fn,now=Date.now,config={}) {
  const server=createApp({apiKey:'test-key',upstream,now,allowedOrigin:origin,...config});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.address().port;
  const post=(path,data,headers={})=>fetch(url+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,...headers},body:JSON.stringify(data)});
  try { await fn(post); } finally { await new Promise(r=>server.close(r)); }
}
const payload={level:'A2',article:'I see a cat.',sentence:'I see a cat.',question:'see 的宾语是什么？'};
test('valid answer and isolation of credentials', async()=>{
  await serve(async(url,opts)=>{
    assert.equal(url,'https://api.openai.com/v1/responses');
    assert.equal(opts.headers.Authorization,'Bearer test-key');
    const body=JSON.parse(opts.body);
    assert.equal(body.text.format.strict,true);
    return wrap({answer:'看到什么？a cat 是宾语。',example_sentence:'I see a bird.'});
  },async post=>{
    const r=await post('/api/answer',payload);
    assert.equal(r.status,200);
    assert(!JSON.stringify(await r.json()).includes('test-key'));
  });
});
test('Beijing endpoint is fixed to validated workspace and uses only server credential',async()=>{
  await serve(async(url,opts)=>{
    assert.equal(url,'https://workspace-123.cn-beijing.maas.aliyuncs.com/compatible-mode/v1/responses');
    assert.equal(opts.headers.Authorization,'Bearer test-key');
    assert.equal(opts.redirect,'error');
    const request=JSON.parse(opts.body);
    assert.equal(request.model,'qwen4-max');
    assert.equal(request.text.format.type,'json_schema');
    return wrap({answer:'a cat 是宾语。',example_sentence:'I see a dog.'});
  },async post=>{
    const r=await post('/api/answer',payload);assert.equal(r.status,200);
    assert(!JSON.stringify(await r.json()).includes('test-key'));
  },Date.now,{provider:'dashscope',workspaceId:'workspace-123'});
  assert.throws(()=>createApp({provider:'dashscope',workspaceId:'evil.example'}));
  assert.throws(()=>createApp({provider:'dashscope',workspaceId:'../../malicious'}));
  assert.throws(()=>createApp({provider:'unsupported'}));
});
test('reject invalid requests before contacting model',async()=>{
  let calls=0;
  await serve(async()=>{calls++;},async post=>{
    assert.equal((await post('/api/answer',payload,{Origin:'https://evil.example'})).status,403);
    assert.equal((await post('/api/answer',{...payload,sentence:'not in article'})).status,400);
    assert.equal((await post('/api/answer',{...payload,extra:'x'})).status,400);
    assert.equal(calls,0);
  });
});
test('malformed or oversized answer rejected',async()=>{
  await serve(async()=>wrap({answer:'x'.repeat(149),example_sentence:'I see a bird.'}),async post=>{
    assert.equal((await post('/api/answer',payload)).status,502);
  });
  await serve(async()=>wrap({answer:'ok',example_sentence:'One. Two.'}),async post=>{
    assert.equal((await post('/api/answer',payload)).status,502);
  });
});
test('rate limit enforced',async()=>{
  await serve(async()=>wrap({answer:'解释。',example_sentence:'I see a bird.'}),async post=>{
    for(let i=0;i<12;i++)assert.equal((await post('/api/answer',payload)).status,200);
    assert.equal((await post('/api/answer',payload)).status,429);
  });
});
test('reading validates source sentences and derives word count',async()=>{
  const data={meta:{target_level:'A2',ielts_equivalent:null,topic:'pets',word_count:100,average_sentence_length:100},
    article:{title:'A cat',content:'I see a cat.'},vocabulary_targets:[],
    intensive_reading_breakdown:[{sentence_id:1,sentence_text:'I see a cat.',translation_zh:'我看见一只猫。',grammar_analysis:{sentence_pattern:'主谓宾',clause_breakdown:[{clause:'I see a cat',role:'主句'}],key_structures:['see a cat']}}],
    simulated_qa:{user_query:'宾语是？',assistant_reply:'看到什么？a cat 是宾语。例句：I see a dog.'}};
  await serve(async()=>wrap(data),async post=>{
    const r=await post('/api/article',{level:'A2',topic:'pets'});assert.equal(r.status,200);
    assert.equal((await r.json()).meta.word_count,4);
  });
  data.intensive_reading_breakdown[0].sentence_text='I see a dog.';
  await serve(async()=>wrap(data),async post=>assert.equal((await post('/api/article',{level:'A2',topic:'pets'})).status,502));
});
