const {test}=require('node:test');
const fs=require('node:fs');
test('dashboard and JSON download reflect persisted feedback',()=>{
  const existing=fs.readFileSync('assessment-integration-check.cjs','utf8');
  const checks=`
    saved=JSON.parse(mem['english-genius-release-v1']);
    saved.readingTarget='B1';saved.feedbackSinceAdjustment=1;
    saved.readingFeedback=[{title:'Article one',difficulty:'easy',comprehension:.8,markedRate:.035},{title:'Article two',difficulty:'ok',comprehension:1,markedRate:0}];
    mem['english-genius-release-v1']=JSON.stringify(saved);x=boot();
    assert(x.q('lx-track-levels').textContent.includes('B1'));
    assert(x.q('lx-track-next').textContent.includes('2 篇'));
    assert(x.q('lx-track-history').textContent.includes('Article one · 容易 · 理解 80% · 生词标记 3.5%'));
    let captured,download;
    E.prototype.click=function(){download=this.download};E.prototype.remove=function(){};
    x.ctx.Blob=class{constructor(parts,options){this.parts=parts;this.options=options}};
    x.ctx.URL={createObjectURL(blob){captured=blob;return 'blob:test'},revokeObjectURL(){}};
    x.click('lx-download-record');
    assert.equal(download,'记录.json');
    const exported=JSON.parse(captured.parts[0]);
    assert.equal(exported.readingTarget,'B1');assert.equal(exported.readingFeedback.length,2);
    assert.equal(x.q('lx-export-data').value,captured.parts[0]);
    assert(x.q('lx-status').textContent.includes('已发起下载'));
    x.ctx.URL.createObjectURL=()=>{throw Error('blocked')};x.click('lx-download-record');
    assert(x.q('lx-status').textContent.includes('下载失败'));assert(x.q('lx-export-data').value.includes('readingTarget'));
    saved.detail=null;mem['english-genius-release-v1']=JSON.stringify(saved);x=boot();x.click('lx-download-record');
    assert.equal(x.q('lx-export-data').value,'请先完成评估。');
  `;
  new Function('require','__dirname',existing+'\n'+checks)(require,__dirname);
});
