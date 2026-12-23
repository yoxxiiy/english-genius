const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process');
test('simulated assessment to JSON model handoff and matching check',()=>{
 const context={window:{}};vm.runInNewContext(fs.readFileSync('assessment-module.js','utf8'),context);const bank=context.window.EnglishAssessment;const items=bank.create('quick');const answers=Object.fromEntries(items.map(q=>[q.id,0]));const all=bank.items('quick',answers);all.forEach(q=>answers[q.id]=0);const result=bank.score(all,answers);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'english-genius-'));
 try{const state=path.join(dir,'state.json'),request=path.join(dir,'request.json'),article=path.join(dir,'article.json');fs.writeFileSync(state,JSON.stringify({detail:result,words:{cat:{reading:true}}}));
 const run=(...args)=>JSON.parse(cp.execFileSync(process.execPath,['handoff.cjs',...args],{encoding:'utf8'}));const req=run('request',state,'cats');assert.equal(req.profile.target,result.range[0]);assert.deepEqual(req.profile.markedWords,['cat']);fs.writeFileSync(request,JSON.stringify(req));
 fs.writeFileSync(article,JSON.stringify({protocol:req.protocol,kind:'article',targetLevel:req.profile.target,topic:req.topic,title:'A cat',text:'A cat runs.',grammarNotes:['simple sentence'],questions:[{prompt:'What runs?',options:['A cat','A dog'],answer:0,rationale:'The cat runs.'}]}));const checked=run('check',request,article);assert.equal(checked.status,'review');assert(checked.warnings.length);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
