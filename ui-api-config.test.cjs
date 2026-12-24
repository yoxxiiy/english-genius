const {test}=require('node:test'),fs=require('node:fs');
test('API settings persist separately, are submitted only on generation, and can be cleared',async()=>{
 const source=fs.readFileSync('assessment-integration-check.cjs','utf8');
 const checks=`{
 x=boot();x.ctx.window.location={origin:'http://127.0.0.1:18765'};
 x.q('lx-api-base').value='https://provider.example/v1';x.q('lx-api-key').value='sk-test-private';x.q('lx-api-model').value='model';x.q('lx-api-key').fire('input');
 assert(JSON.parse(mem['english-genius-api-config-v1']).apiKey==='sk-test-private');
 assert(!mem['english-genius-release-v1'].includes('sk-test-private'));
 x=boot();x.ctx.window.location={origin:'http://127.0.0.1:18765'};assert.equal(x.q('lx-api-key').value,'sk-test-private');
 let sent;x.ctx.fetch=async(url,opts)=>{sent=JSON.parse(opts.body);return {ok:false,json:async()=>({error:'do not echo sk-test-private'})}};
 x.click('lx-ai-generate');await new Promise(setImmediate);
 assert.equal(sent.apiConfig.apiKey,'sk-test-private');assert(!x.q('lx-ai-status').textContent.includes('sk-test-private'));
 x.ctx.localStorage.removeItem=k=>delete mem[k];x.click('lx-api-clear');assert(!mem['english-genius-api-config-v1']);assert.equal(x.q('lx-api-key').value,'');
 }`;
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 await new AsyncFunction('require','__dirname','setImmediate',source+'\n'+checks)(require,__dirname,setImmediate);
});
