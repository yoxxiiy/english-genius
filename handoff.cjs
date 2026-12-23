// Local JSON handoff only. Reads and writes no credentials; makes no network calls.
const fs=require('node:fs');
const e=require('./learning-engine.cjs');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
try {
  const [action,...args]=process.argv.slice(2);
  let out;
  if(action==='request'){
    const [file,topic]=args, state=read(file);
    if(!state.detail)throw Error('记录中没有评估结果');
    const words=Object.entries(state.words||{}).filter(([,v])=>v.reading).map(([w])=>w);
    const p=e.profile(state.detail,topic?[topic]:[],words);
    if(state.readingTarget)p.target=state.readingTarget.replace('+','');
    p.review=state.learningProfile?.review||null;
    p.recentReading=(state.readingFeedback||[]).slice(-3);
    out=e.request(p,topic);
  } else if(action==='check'){
    const [reqFile,articleFile]=args, data=read('data/vocabulary.json'),lex={};
    for(const level of e.levels)for(const entry of data.levels[level]||[]){const key=entry.word.toLowerCase();if(!lex[key])lex[key]=level;}
    out=e.check(read(reqFile),read(articleFile),lex);
  } else if(action==='adjust'){
    const [level,historyFile]=args;out={level:e.adjust(level,read(historyFile)),notice:'试验规则：建议变化仅供用户和教师判断'};
  } else throw Error('用法：node handoff.cjs request 记录.json 话题 | check 请求.json 文章.json | adjust 等级 反馈.json');
  console.log(JSON.stringify(out,null,2));
} catch(err){console.error('交接失败：'+err.message);process.exitCode=1;}
