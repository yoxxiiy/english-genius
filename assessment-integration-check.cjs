const fs=require('fs'),vm=require('vm'),assert=require('assert');
const path=require('path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const dataset=fs.readFileSync(path.join(__dirname,'data/vocabulary-data.js'),'utf8');
class E{
 constructor(tag){this.tag=tag;this.style={};this.children=[];this.dataset={};this.attrs={};this.events={};this.hidden=false;this.value='';this._text=''}
 append(...items){this.children.push(...items)}
 replaceChildren(...items){this.children=items;this._text=''}
 set textContent(value){this._text=String(value);this.children=[]}
 get textContent(){return this._text+this.children.map(v=>typeof v==='string'?v:v.textContent).join('')}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=v;if(k==='class')this.className=v;if(k==='value')this.value=v;if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,x)=>x.toUpperCase())]=String(v)}
 addEventListener(type,fn){(this.events[type]??=[]).push(fn)}
 get valueAsNumber(){return Number(this.value)}
 matches(s){if(s[0]==='#')return this.id===s.slice(1);if(s[0]==='.')return (this.className||'').split(' ').includes(s.slice(1));const m=s.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);if(!m)return this.tag===s;const key=m[1].replace(/^data-/,'').replace(/-([a-z])/g,(_,x)=>x.toUpperCase());const actual=m[1].startsWith('data-')?this.dataset[key]:this.attrs[m[1]];return actual!==undefined&&(m[2]===undefined||actual===m[2])}
 querySelectorAll(s){return this.children.flatMap(n=>typeof n==='string'?[]:[...(n.matches(s)?[n]:[]),...n.querySelectorAll(s)])}
 querySelector(s){return this.querySelectorAll(s)[0]||null}
 fire(t,details={}){if(this.disabled)return;for(const fn of this.events[t]||[])fn({detail:1,preventDefault(){},target:this,...details})}
}
const mem={};
function boot(failSave=false){
 const outer=new E('outer'),stack=[outer],raw=html.replace(/<!doctype[\s\S]*?<body>/i,'').replace(/<\/body>[\s\S]*$/i,'').replace(/<style>[\s\S]*?<\/style>/g,'').replace(/<script(?:\s[^>]*)?>[\s\S]*?<\/script>/g,'');
 for(const token of raw.match(/<[^>]+>|[^<]+/g)){if(token.startsWith('</')){stack.pop();continue}if(token.startsWith('<')){const m=token.match(/^<([\w-]+)/);if(!m)continue;const e=new E(m[1]);for(const a of token.matchAll(/([\w-]+)="([^"]*)"/g))e.setAttribute(a[1],a[2]);e.hidden=/\shidden(?:\s|>)/.test(token);stack.at(-1).append(e);if(!['input','br','hr','meta'].includes(e.tag))stack.push(e)}else stack.at(-1).append(token)}
 const window={addEventListener(){},setInterval(){}},localStorage={getItem:k=>mem[k]||null,setItem:(k,v)=>{if(failSave)throw Error('denied');mem[k]=v}};
 const ctx={document:{hidden:false,getElementById:id=>outer.querySelector('#'+id),createElement:t=>new E(t),createTextNode:t=>t},localStorage,window,clearTimeout(){},setTimeout(){return 1},console};
 vm.createContext(ctx);vm.runInContext(dataset,ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'data/dictionary-data.js'),'utf8'),ctx);ctx.ENGLISH_VOCABULARY=window.ENGLISH_VOCABULARY;
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
 assert.equal(scripts.length,2);vm.runInContext(scripts[0][1],ctx);ctx.EnglishAssessment=window.EnglishAssessment;vm.runInContext(scripts[1][1],ctx);
 const root=outer.querySelector('#lexicon-integration-preview'),q=id=>root.querySelector('#'+id),all=s=>root.querySelectorAll(s),click=id=>q(id).fire('click');
 return {q,all,click,ctx};
}
let x=boot();assert(!x.q('lx-mine').hidden);assert(x.all('[data-main]')[1].disabled);
x.click('lx-test-start');
for(let i=0;i<15;i++)x.q('lx-test').querySelector('.lx-choice').children[0].fire('click');
assert(x.q('lx-test').textContent.includes('16 / 17'));
x=boot();assert(x.q('lx-test').textContent.includes('16 / 17'));
for(let i=0;i<2;i++)x.q('lx-test').querySelector('.lx-choice').children[0].fire('click');
let saved=JSON.parse(mem['english-genius-release-v1']);assert.equal(Object.keys(saved.quickAnswers).length,17);assert(saved.level);assert.equal(saved.detail.total,17);assert.equal(saved.detail.byDimension['语境推断'].total,5);assert.equal(saved.detail.uncertainty,'高（试验规则，未经校准）');
x.click('lx-export');assert.equal(JSON.parse(x.q('lx-export-data').value).detail.total,17);
x=boot();assert(!x.q('lx-go-learning').hidden);
x.click('lx-deep');assert(x.q('lx-test').textContent.includes('18 / 40'));
x.q('lx-test').querySelector('.lx-choice').children[0].fire('click');
saved=JSON.parse(mem['english-genius-release-v1']);assert.equal(Object.keys(saved.quiz.answers).length,18);
x=boot();assert(x.q('lx-test').textContent.includes('19 / 40'));
for(let i=0;i<22;i++)x.q('lx-test').querySelector('.lx-choice').children[0].fire('click');
saved=JSON.parse(mem['english-genius-release-v1']);assert.equal(saved.detail.total,40);assert.equal(saved.detail.mode,'deep');assert(saved.detail.notice.includes('未经试测校准'));
x=boot();
const engine=x.ctx.window.EnglishLearningEngine,p=engine.profile(saved.detail,[],[]);p.target=saved.level.replace('+','');
const req=engine.request(p,'cats'),article={protocol:req.protocol,kind:'article',targetLevel:p.target,topic:'cats',title:'Cat story',text:'A cat runs.',grammarNotes:['simple'],questions:[{prompt:'Who runs?',options:['cat','dog'],answer:0,rationale:'The cat runs.'}]};
x.q('lx-import-data').value=JSON.stringify({request:req,article});x.click('lx-import-article');assert(x.q('lx-import-result').textContent.includes('已导入'));assert.equal(x.q('lx-reading-title').textContent,'Cat story');
x=boot();assert.equal(x.q('lx-reading-title').textContent,'Cat story');x.click('lx-enter-precision');x.q('lx-comprehension-items').children[0].children[1].fire('click');x.q('lx-reader-difficulty').value='easy';x.q('lx-reader-difficulty').fire('change');x.click('lx-complete-article');
saved=JSON.parse(mem['english-genius-release-v1']);assert.equal(saved.readingFeedback.length,1);assert.equal(saved.readingFeedback[0].comprehension,1);assert.equal(saved.importedArticles[0].feedback.difficulty,'easy');
x=boot();assert.equal(x.q('lx-reading-title').textContent,'Cat story');x.q('lx-import-data').value='invalid';x.click('lx-import-article');assert(x.q('lx-import-result').textContent.includes('导入失败'));assert.equal(x.q('lx-reading-title').textContent,'Cat story');
saved.words.cat={reading:true,srs:{interval:1,repetitions:1,due:0}};saved.readingQueue=['other'];mem['english-genius-release-v1']=JSON.stringify(saved);
x=boot();x.click('lx-due-review');assert.equal(x.q('lx-active-word').textContent,'cat');x.all('[data-rating]')[0].fire('click');saved=JSON.parse(mem['english-genius-release-v1']);assert(saved.words.cat.srs.due>Date.now());assert.deepEqual(saved.readingQueue,['other']);assert.equal(saved.learningProfile.review.know,1);x=boot();assert(x.q('lx-due-count').textContent.includes('0'));
x=boot(true);x.click('lx-test-start');assert(x.q('lx-status').textContent.includes('保存失败'));
console.log('PASS assessment, supplemental resume, simulated article import and reload, feedback, due review and storage failure');
