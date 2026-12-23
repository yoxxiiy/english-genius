const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
class E {
  constructor(tag){this.style={};this.tag=tag;this.children=[];this.dataset={};this.attrs={};this.events={};this.hidden=false;this.value='';this._text='';}
  append(...v){this.children.push(...v)}
  replaceChildren(...v){this.children=v;this._text=''}
  set textContent(s){this._text=String(s);this.children=[]}
  get textContent(){return this._text+this.children.map(x=>typeof x==='string'?x:x.textContent).join('')}
  setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=v;if(k==='class')this.className=v;if(k==='value')this.value=v;if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,x)=>x.toUpperCase())]=String(v);}
  addEventListener(t,f){(this.events[t]??=[]).push(f)}
  get valueAsNumber(){return Number(this.value)}
  matches(s){if(s[0]==='#')return this.id===s.slice(1);if(s[0]==='.')return (this.className||'').split(' ').includes(s.slice(1));const m=s.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);if(!m)return this.tag===s;const key=m[1].replace(/^data-/, '').replace(/-([a-z])/g,(_,x)=>x.toUpperCase());const actual=m[1].startsWith('data-')?this.dataset[key]:this.attrs[m[1]];return actual!==undefined&&(m[2]===undefined||actual===m[2]);}
  querySelectorAll(s){return this.children.flatMap(n=>typeof n==='string'?[]:[...(n.matches(s)?[n]:[]),...n.querySelectorAll(s)])}
  querySelector(s){return this.querySelectorAll(s)[0]||null}
  fire(t,details={}){if(this.disabled)return;for(const f of this.events[t]||[])f({detail:1,preventDefault(){},target:this,...details})}
}
const outer=new E('outer'),stack=[outer],raw=html.replace(/<style>[\s\S]*?<\/style>/g,'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'');
for(const token of raw.match(/<[^>]+>|[^<]+/g)){if(token.startsWith('</')){stack.pop();continue}if(token.startsWith('<')){const m=token.match(/^<([\w-]+)/);if(!m)continue;const e=new E(m[1]);for(const a of token.matchAll(/([\w-]+)="([^"]*)"/g))e.setAttribute(a[1],a[2]);e.hidden=/\shidden(?:\s|>)/.test(token);stack.at(-1).append(e);if(!['input','br','hr','meta'].includes(e.tag))stack.push(e);}else stack.at(-1).append(token);}
let saved;const pending=[];
const window={ENGLISH_VOCABULARY:JSON.parse(fs.readFileSync(__dirname+'/data/vocabulary.json','utf8')),openai:{setWidgetState:s=>{saved=JSON.parse(JSON.stringify(s));return Promise.resolve()}},addEventListener(){}};
let now=Date.now();window.setInterval=f=>window.timer=f;class Clock extends Date{static now(){return now}};const localStorage={getItem:()=>JSON.stringify({version:2,level:'B1',main:'learn',view:'vocabulary',source:'book'}),setItem(){}};const ctx={localStorage,Date:Clock,document:{getElementById:id=>outer.querySelector('#'+id),createElement:t=>new E(t),createTextNode:t=>t},window,clearTimeout:id=>{if(pending[id])pending[id].cancel=true},setTimeout:f=>{pending.push({f});return pending.length-1;},console};
vm.createContext(ctx);for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
const root=outer.querySelector('#lexicon-integration-preview'),q=id=>root.querySelector('#'+id),all=s=>root.querySelectorAll(s),click=id=>q(id).fire('click');
assert.equal(q('lx-books').children.length,6);
q('lx-books').children[0].fire('click');
assert.equal(q('lx-entries').children.length,24);
assert(q('lx-book-name').textContent.includes('A1'));
const first=q('lx-entries').children[0].children[0];
first.checked=true;first.fire('change');
assert(q('lx-book-summary').textContent.includes('1 /'));
q('lx-next').fire('click');
assert(q('lx-page-label').textContent.includes('2 /'));
q('lx-word-search').value='apple';q('lx-word-search').fire('input');
assert(q('lx-entries').textContent.toLowerCase().includes('apple'));
q('lx-all').fire('click');assert(!q('lx-start-book').disabled);
q('lx-start-book').fire('click');assert(!q('lx-flash-wrap').hidden);
assert(q('lx-active-word').textContent.length>0);
console.log('PASS: real A1–C2 shelves, pagination, search, selecting words and starting cards');
