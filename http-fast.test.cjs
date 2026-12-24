const {test}=require('node:test'),assert=require('node:assert/strict'),http=require('node:http'),server=require('./local-server.cjs');
const stats={correct:1,total:2};
const detail={byLevel:Object.fromEntries(['A1','A2','B1','B2','C1'].map(k=>[k,stats])),byDimension:Object.fromEntries(['词汇','语法','阅读理解','语境推断'].map(k=>[k,stats]))};
const data={detail,words:{},learningProfile:{},readingTarget:'A1',readingFeedback:[],topic:'cats'};
const article={protocol:'english-genius/1',kind:'article',targetLevel:'A1',topic:'cats',title:'A cat',text:'A cat runs.',grammarNotes:['simple'],questions:[{prompt:'Who runs?',options:['cat','dog'],answer:0,rationale:'猫跑了。'}],sentences:[{text:'A cat runs.',translation:'一只猫跑。',grammar:'主谓结构。'}]};
const wrap=value=>new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(value)}}]}),{status:200});
test('HTTP direct mode validates output and retries rejected article without invoking Codex',async()=>{
 const secret='sk-mock-secret-123',seen=[];
 const result=await server.generate({...data,apiConfig:{apiKey:secret,baseUrl:'https://provider.example/v1/',model:'example'}},()=>{throw Error('unexpected Codex')},{env:{},upstream:async(url,opts)=>{seen.push({url,opts});return wrap(seen.length===1?{...article,targetLevel:'B2'}:article)}});
 assert.equal(seen.length,2);assert.equal(seen[0].url,'https://provider.example/v1/chat/completions');assert.equal(seen[0].opts.headers.Authorization,'Bearer '+secret);assert.equal(seen[0].opts.redirect,'error');assert.equal(JSON.parse(seen[0].opts.body).response_format.type,'json_object');assert.match(JSON.parse(seen[1].opts.body).messages[0].content,/目标等级不一致/);assert.equal(result.check.status,'review');assert(!JSON.stringify(result).includes(secret));
});
test('environment credentials use only environment destination and default address is valid',()=>{
 const a=server.apiSettings({baseUrl:'https://untrusted.example',apiKey:'',model:'other'},{LLM_API_KEY:'env-key',LLM_BASE_URL:'https://trusted.example/v1',LLM_MODEL:'safe'});
 assert.equal(a.url,'https://trusted.example/v1/chat/completions');assert.equal(a.model,'safe');
 assert.equal(server.apiSettings({apiKey:'k'},{ }).url,'https://api.openai.com/v1/chat/completions');
 assert.equal(server.apiSettings({apiKey:'browser',baseUrl:'http://127.0.0.1:11434/v1',model:'local'},{LLM_API_KEY:'env'}).key,'browser');
 assert.throws(()=>server.apiSettings({apiKey:'x',baseUrl:'http://remote.example/v1'},{}),/HTTPS/);
 assert.throws(()=>server.apiSettings({apiKey:'x',baseUrl:'https://user:pass@example.com/v1'},{}),/不能包含凭据/);
 assert.deepEqual(server.codexArgs('out.json','light-model').slice(0,8),['exec','--sandbox','read-only','--ephemeral','--effort','low','-m','light-model']);
});
test('HTTP failures and provider echoes never reveal API keys',async()=>{
 const key='sk-secret-never-return';
 await assert.rejects(server.generate({...data,apiConfig:{apiKey:key}},undefined,{env:{},upstream:async()=>new Response(key,{status:401})}),e=>!e.message.includes(key));
 let calls=0;await assert.rejects(server.generate({...data,apiConfig:{apiKey:key}},undefined,{env:{},upstream:async()=>{calls++;return wrap({...article,title:key})}}),e=>!e.message.includes(key));assert.equal(calls,2);
});
test('HTTP endpoint does not return credential, including on failure',async()=>{
 const key='sk-mock-endpoint-secret';const s=server.createApp({env:{},upstream:async()=>wrap(article)});await new Promise(r=>s.listen(0,'127.0.0.1',r));
 try{const result=await new Promise((resolve,reject)=>{const req=http.request({host:'127.0.0.1',port:s.address().port,path:'/api/generate',method:'POST',headers:{host:'127.0.0.1:18765',origin:'http://127.0.0.1:18765','content-type':'application/json'}},res=>{let body='';res.on('data',x=>body+=x);res.on('end',()=>resolve({status:res.statusCode,body}));});req.on('error',reject);req.end(JSON.stringify({...data,apiConfig:{apiKey:key}}));});assert.equal(result.status,200);assert(!result.body.includes(key));}finally{await new Promise(r=>s.close(r));}
});
