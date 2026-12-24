const {test}=require('node:test'),fs=require('node:fs');
test('library prioritizes unread articles and persists completion across reload',()=>{
 const source=fs.readFileSync('assessment-integration-check.cjs','utf8');
 const checks=`{
 saved=JSON.parse(mem['english-genius-release-v1']);saved.level='A1';saved.readingTarget='A1';saved.currentImport=null;saved.stage='reading';saved.articles=[];saved.completed=0;saved.goal=3;mem['english-genius-release-v1']=JSON.stringify(saved);
 x=boot();x.ctx.window.ENGLISH_ARTICLES=JSON.parse(require('fs').readFileSync('data/articles-library.json','utf8'));x.click('lx-go-learning');
 assert.equal(x.q('lx-reading-title').textContent,'A Rainy Morning');
 x.click('lx-enter-precision');x.q('lx-comprehension-items').children[0].children[1].fire('click');x.q('lx-reader-difficulty').value='ok';x.q('lx-reader-difficulty').fire('change');x.click('lx-complete-article');
 assert.equal(x.q('lx-reading-title').textContent,'A Seed on the Window');
 let restored=JSON.parse(mem['english-genius-release-v1']);assert(restored.articles.includes('import:library-01'));assert.equal(restored.readingFeedback.at(-1).source,'原创题目答案未经审核');
 x=boot();x.ctx.window.ENGLISH_ARTICLES=JSON.parse(require('fs').readFileSync('data/articles-library.json','utf8'));assert.equal(x.q('lx-reading-title').textContent,'A Seed on the Window');x.click('lx-library-next');assert.equal(x.q('lx-reading-title').textContent,'A Rainy Morning');
 restored=JSON.parse(mem['english-genius-release-v1']);restored.readingTarget='B2';mem['english-genius-release-v1']=JSON.stringify(restored);x=boot();x.ctx.window.ENGLISH_ARTICLES=JSON.parse(require('fs').readFileSync('data/articles-library.json','utf8'));x.click('lx-go-learning');assert.equal(x.q('lx-reading-title').textContent,'A Map with Missing Streets');assert.equal(x.q('lx-reading-book-label').textContent,'B2 · 内置文章');
 }`;
 new Function('require','__dirname',source+'\n'+checks)(require,__dirname);
});
