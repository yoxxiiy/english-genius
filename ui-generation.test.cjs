const {test}=require('node:test'),fs=require('node:fs');
test('generate button submits profile, loads article and restores controls',async()=>{
 const source=fs.readFileSync('assessment-integration-check.cjs','utf8');
 const checks=`{
 x=boot();x.ctx.window.location={origin:'http://127.0.0.1:18765'};
 const savedState=JSON.parse(mem['english-genius-release-v1']);
 const p=x.ctx.window.EnglishLearningEngine.profile(savedState.detail);p.target=(savedState.readingTarget||savedState.level).replace('+','');
 const request=x.ctx.window.EnglishLearningEngine.request(p,'cats');
 const article={protocol:'english-genius/1',kind:'article',targetLevel:p.target,topic:'cats',title:'Generated Cat',text:'A cat runs.',grammarNotes:['simple'],questions:[{prompt:'Who runs?',options:['cat','dog'],answer:0,rationale:'The cat runs.'}],sentences:[{text:'A cat runs',translation:'猫跑。',grammar:'主谓'}]};
 let resolveFetch, sent; x.ctx.fetch=(url,opts)=>{sent=JSON.parse(opts.body);return new Promise(r=>resolveFetch=r)};
 x.q('lx-ai-topic').value='cats';x.click('lx-ai-generate');assert(x.q('lx-ai-generate').disabled);assert.equal(sent.topic,'cats');
 resolveFetch({ok:true,json:async()=>({request,article,check:{status:'review',warnings:['服务端检查提示']}})});await new Promise(setImmediate);
 assert.equal(x.q('lx-reading-title').textContent,'Generated Cat');assert(!x.q('lx-ai-generate').disabled);assert(x.q('lx-ai-status').textContent.includes('服务端检查提示'));assert(x.q('lx-ai-status').textContent.includes('标点'));x.click('lx-enter-precision');assert.equal(x.q('lx-translation').textContent,'猫跑。');
 x.ctx.fetch=async()=>({ok:false,json:async()=>({error:'Codex 不可用'})});x.click('lx-ai-generate');await new Promise(setImmediate);
 assert(!x.q('lx-ai-generate').disabled);assert(x.q('lx-ai-status').textContent.includes('手动导入'));
 x.q('lx-ai-topic').value='';x.ctx.fetch=async(url,opts)=>{assert.equal(JSON.parse(opts.body).topic,'科技与生活');return {ok:false,json:async()=>({error:'测试失败'})}};x.click('lx-ai-generate');await new Promise(setImmediate);
 x.ctx.window.location.origin='null';x.click('lx-ai-generate');assert(x.q('lx-ai-status').textContent.includes('node local-server.cjs'));
 savedState.detail=null;mem['english-genius-release-v1']=JSON.stringify(savedState);x=boot();x.ctx.window.location={origin:'http://127.0.0.1:18765'};x.click('lx-ai-generate');assert(x.q('lx-ai-status').textContent.includes('完成评估'));
 }
 `;
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 await new AsyncFunction('require','__dirname','setImmediate',source+'\n'+checks)(require,__dirname,setImmediate);
});
