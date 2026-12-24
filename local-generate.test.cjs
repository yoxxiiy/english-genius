const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),serverModule=require('./local-server.cjs');
const stats={correct:1,total:2},detail={byLevel:Object.fromEntries(['A1','A2','B1','B2','C1'].map(x=>[x,stats])),byDimension:Object.fromEntries(['词汇','语法','阅读理解','语境推断'].map(x=>[x,stats]))};
const input={detail,words:{cat:{reading:true}},learningProfile:{},readingTarget:'A1',readingFeedback:[],topic:'cats'};
const article={protocol:'english-genius/1',kind:'article',targetLevel:'A1',topic:'cats',title:'A cat',text:'A cat runs.',grammarNotes:['simple'],questions:[{prompt:'Who runs?',options:['cat','dog'],answer:0,rationale:'The cat runs.'}],sentences:[{text:'A cat runs.',translation:'一只猫跑。',grammar:'主谓。'}]};
test('article schema requires all properties and disallows extras at each object',async()=>{
 const schema=JSON.parse(await fs.readFile('skills/english-genius/article.schema.json','utf8'));
 function visit(node){if(node.type==='object'){assert.equal(node.additionalProperties,false);assert.deepEqual([...node.required].sort(),Object.keys(node.properties).sort());for(const v of Object.values(node.properties))visit(v);}if(node.type==='array')visit(node.items);}
 visit(schema);assert.equal(schema.properties.questions.minItems,1);assert.deepEqual(schema.properties.protocol.enum,['english-genius/1']);
});
test('generation uses low effort and requests complete sentence breakdown',async()=>{
 const args=serverModule.codexArgs('example.json');assert.deepEqual(args.slice(0,7),['exec','--sandbox','read-only','--ephemeral','--effort','low','--output-schema']);
 let promptSeen;const result=await serverModule.generate(input,async(prompt,out)=>{promptSeen=prompt;await fs.writeFile(out,JSON.stringify(article));});
 assert.equal(result.article.sentences.length,1);assert.match(promptSeen,/sentences 必须逐句覆盖正文/);assert.match(promptSeen,/一句简短中文/);assert.match(promptSeen,/35–60词/);assert.match(promptSeen,/"cat"/);assert(!promptSeen.includes('## 出错与接入'));
});
test('sentence punctuation mismatch warns without rejecting',async()=>{const result=await serverModule.generate(input,async(_,out)=>fs.writeFile(out,JSON.stringify({...article,text:'A small, playful cat runs.',sentences:[{...article.sentences[0],text:'A small playful cat runs'}]})));assert(result.check.warnings.some(w=>w.includes('标点')));});
test('local endpoint validates requests, retries rejected output and cleans temporary files',async()=>{
 let calls=0,tempDir,prompts=[];const s=serverModule.createApp({runner:async(prompt,out)=>{calls++;tempDir=path.dirname(out);prompts.push(prompt);await fs.writeFile(out,JSON.stringify(calls===1?{...article,targetLevel:'C2'}:article));}});
 await new Promise(r=>s.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+s.address().port+'/api/generate';
 const post=(data,headers={})=>new Promise((resolve,reject)=>{const req=http.request(url,{method:'POST',headers:{host:'127.0.0.1:18765',origin:'http://127.0.0.1:18765','content-type':'application/json',...headers}},res=>{let body='';res.setEncoding('utf8');res.on('data',x=>body+=x);res.on('end',()=>resolve({status:res.statusCode,json:async()=>JSON.parse(body)}));});req.on('error',reject);req.end(JSON.stringify(data));});
 try{
  assert.equal((await post(input,{origin:'https://attacker.example'})).status,403);
  assert.equal((await post(input,{host:'attacker.example'})).status,403);
  assert.equal((await post(input,{'content-type':'text/plain'})).status,403);
  assert.equal((await post(input,{'sec-fetch-site':'cross-site'})).status,403);
  assert.equal((await post({...input,topic:''})).status,400);assert.equal(calls,0);
  assert.equal((await post({...input,detail:{}})).status,400);assert.equal(calls,0);
  const response=await post(input);assert.equal(response.status,200);const body=await response.json();assert.equal(body.article.title,'A cat');assert.equal(body.check.status,'review');assert.equal(calls,2);assert.match(prompts[1],/目标等级不一致/);
  await assert.rejects(fs.stat(tempDir),{code:'ENOENT'});
 }finally{await new Promise(r=>s.close(r));}
});
test('runner failure and invalid output report failure without returning articles',async()=>{
 await assert.rejects(serverModule.generate(input,async()=>{throw Error('Codex 不可用')}),/Codex 不可用/);
 let calls=0;await assert.rejects(serverModule.generate(input,async(_,out)=>{calls++;await fs.writeFile(out,'not json');}),/两次未通过/);assert.equal(calls,2);
});
test('endpoint returns a recoverable error when Codex fails',async()=>{
 const s=serverModule.createApp({runner:async()=>{throw Error('Codex 不可用')}});await new Promise(r=>s.listen(0,'127.0.0.1',r));
 try{const response=await new Promise((resolve,reject)=>{const req=http.request({host:'127.0.0.1',port:s.address().port,path:'/api/generate',method:'POST',headers:{host:'127.0.0.1:18765',origin:'http://127.0.0.1:18765','content-type':'application/json'}},res=>{let body='';res.on('data',x=>body+=x);res.on('end',()=>resolve({status:res.statusCode,body:JSON.parse(body)}));});req.on('error',reject);req.end(JSON.stringify(input));});assert.equal(response.status,502);assert.match(response.body.error,/Codex 不可用/);}finally{await new Promise(r=>s.close(r));}
});
