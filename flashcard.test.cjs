const {test}=require('node:test'),fs=require('node:fs');
test('contractions, vocabulary meanings, hints and review survive reload',()=>{
 const source=fs.readFileSync('assessment-integration-check.cjs','utf8');
 const checks=`{
 saved=JSON.parse(mem['english-genius-release-v1']);saved.level='A1';saved.readingTarget='A1';saved.stage='reading';saved.words={};saved.marked=[];saved.readingQueue=[];saved.currentImport=null;mem['english-genius-release-v1']=JSON.stringify(saved);
 x=boot();const engine=x.ctx.window.EnglishLearningEngine,p=engine.profile(saved.detail,[],[]);p.target='A1';const req=engine.request(p,'home');
 const text="I'm happy, but don't say 'm. We're home.";
 const article={protocol:req.protocol,kind:'article',targetLevel:'A1',topic:'home',title:'Home',text,grammarNotes:[],questions:[{prompt:'Who is happy?',options:['I','You'],answer:0,rationale:'我。'}],vocabulary:[{word:'happy',meaning:'快乐的'}]};
 x.q('lx-import-data').value=JSON.stringify({request:req,article});x.click('lx-import-article');assert(x.q('lx-import-result').textContent.includes('已导入'));
 const buttons=x.q('lx-article').querySelectorAll('button').map(b=>b.textContent);assert(buttons.includes("I'm"));assert(buttons.includes("don't"));assert(buttons.includes("We're"));assert(!buttons.includes('m'));
 x.ctx.setTimeout=fn=>{fn();return 1};x.q('lx-article').querySelectorAll('button').find(b=>b.textContent==='happy').fire('click');
 saved=JSON.parse(mem['english-genius-release-v1']);assert.equal(saved.words.happy.meaning,'快乐的');assert(saved.words.happy.originalSentence.includes("I'm happy"));
 saved.words.happy.srs={interval:1,repetitions:1,due:0};mem['english-genius-release-v1']=JSON.stringify(saved);x=boot();x.click('lx-due-review');assert.equal(x.q('lx-active-word').textContent,'happy');assert(x.q('lx-card-answer').hidden);
 x.all('[data-rating]')[1].fire('click');assert(!x.q('lx-card-answer').hidden);assert(x.q('lx-card-pos').textContent.includes('A1'));assert(x.q('lx-card-meaning').textContent.includes('快乐的'));assert.equal(JSON.parse(mem['english-genius-release-v1']).words.happy.rating,'fuzzy');
 }`;
 new Function('require','__dirname',source+'\n'+checks)(require,__dirname);
});

test('card shows Chinese meaning and feedback controls remain independent',()=>{
 const source=fs.readFileSync('assessment-integration-check.cjs','utf8');
 const checks=`{
 saved=JSON.parse(mem['english-genius-release-v1']);saved.words.bread={reading:true,originalSentence:'It sells fruit, bread, and milk.',srs:{interval:1,repetitions:1,due:0}};mem['english-genius-release-v1']=JSON.stringify(saved);
 x=boot();x.click('lx-due-review');assert.equal(x.q('lx-active-word').textContent,'bread');assert(x.q('lx-card-answer').hidden);assert.equal(x.q('lx-card-hint'),null);
 x.all('[data-rating]')[2].fire('click');assert(!x.q('lx-card-answer').hidden);assert(x.q('lx-card-meaning').textContent.includes('面包'));assert.equal(JSON.parse(mem['english-genius-release-v1']).words.bread.rating,'forgot');
 }`;
 new Function('require','__dirname',source+'\n'+checks)(require,__dirname);
});

test('card presents the level and Chinese definition without context or part of speech',()=>{
 const source=fs.readFileSync('assessment-integration-check.cjs','utf8');
 const checks=`{
 saved=JSON.parse(mem['english-genius-release-v1']);saved.words.abandon={reading:true,srs:{interval:1,repetitions:1,due:0}};mem['english-genius-release-v1']=JSON.stringify(saved);
 x=boot();x.click('lx-due-review');assert.equal(x.q('lx-active-word').textContent,'abandon');assert(x.q('lx-card-answer').hidden);x.all('[data-rating]')[0].fire('click');assert(!x.q('lx-card-answer').hidden);assert.equal(x.q('lx-card-pos').textContent,'B1');assert(x.q('lx-card-meaning').textContent.includes('放弃'));assert.equal(x.q('lx-active-word').textContent,'abandon');x.click('lx-card-next');assert(x.q('lx-flash-wrap').hidden||(x.q('lx-active-word').textContent!=='abandon'&&x.q('lx-card-answer').hidden));assert.equal(x.q('lx-card-context'),null);
 }`;
 new Function('require','__dirname',source+'\n'+checks)(require,__dirname);
});

test('money has a locally available definition and level',()=>{
 const source=fs.readFileSync('assessment-integration-check.cjs','utf8');
 const checks=`{saved=JSON.parse(mem['english-genius-release-v1']);saved.words.money={reading:true,srs:{interval:1,repetitions:1,due:0}};mem['english-genius-release-v1']=JSON.stringify(saved);x=boot();x.click('lx-due-review');assert(x.q('lx-card-answer').hidden);x.all('[data-rating]')[0].fire('click');assert(!x.q('lx-card-answer').hidden);assert.equal(x.q('lx-card-pos').textContent,'A1');assert(x.q('lx-card-meaning').textContent.includes('金钱'));}`;
 new Function('require','__dirname',source+'\n'+checks)(require,__dirname);
});
