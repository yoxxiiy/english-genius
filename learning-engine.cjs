'use strict';
// Experimental, uncalibrated rules. No inference here constitutes a CEFR result.
const levels=['A1','A2','B1','B2','C1','C2'];
const index=l=>{const n=levels.indexOf(l);if(n<0)throw Error('Invalid level');return n};
function profile(result,interests=[],marked=[]){
  if(!result || !result.byDimension || !result.byLevel)throw Error('Assessment evidence required');
  const byLevel=result.byLevel;
  let lower=0;
  for(let i=0;i<5;i++){const x=byLevel[levels[i]];if(!x||!x.total||x.correct/x.total<0.6)break;lower=i;}
  // A1 is a floor for selecting content, not a claim that A1 was achieved.
  if(lower===4)lower=3;
  return {version:1,range:[levels[lower],levels[Math.min(lower+1,5)]],uncertainty:'高：题目及规则未经校准',
    vocabulary:result.byDimension['词汇']||null,grammar:result.byDimension['语法']||null,
    interests:interests.slice(0,10),markedWords:marked.slice(0,50),target:levels[lower]};
}
function supplement(bank,answers,result,limit=2){
  if(!Number.isInteger(limit)||limit<0||limit>2)throw Error('Invalid supplemental limit');
  const p=profile(result), candidates=[...p.range].filter(l=>l!=='C2');
  return bank.filter(q=>candidates.includes(q.level)&&!Object.hasOwn(answers,q.id)).slice(0,limit).map(q=>q.id);
}
function request(p,topic){
  if(!p || !Array.isArray(p.range)||p.range.length!==2||!topic?.trim())throw Error('Profile and topic required');
  index(p.target);
  return {protocol:'english-genius/1',kind:'article-request',profile:p,topic:topic.trim(),
    constraints:{targetLevel:p.target,wordCount:'适合目标等级的短文',useMarkedWords:'适量使用，不强求',grammar:'依据画像中语法表现保守控制',
      output:'JSON: protocol, kind=article, targetLevel, topic, title, text, grammarNotes, questions'}};
}
function check(req,article,lexicon){
  if(req?.protocol!=='english-genius/1'||req.kind!=='article-request'||article?.protocol!==req.protocol||article.kind!=='article')throw Error('Invalid protocol');
  const failures=[];const warnings=[];
  if(article.targetLevel!==req.profile.target)failures.push('目标等级不一致');
  if(typeof article.text!=='string'||!article.text.trim()||article.text.length>12000)failures.push('正文无效');
  if(typeof article.title!=='string'||!article.title.trim())failures.push('标题缺失');
  if(article.topic!==req.topic)failures.push('话题字段不一致');
  if(!Array.isArray(article.questions)||!article.questions.length||article.questions.some(q=>!q||typeof q.prompt!=='string'||!q.prompt.trim()||!Array.isArray(q.options)||q.options.length<2||q.options.some(o=>typeof o!=='string'||!o.trim())||!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length||typeof q.rationale!=='string'||!q.rationale.trim()))failures.push('理解题格式无效：需题干、选项、答案下标和理由');
  if(!Array.isArray(article.grammarNotes)||!article.grammarNotes.length)warnings.push('缺少语法结构说明，需人工核查');
  const text=typeof article.text==='string'?article.text:'';
  const words=text.toLowerCase().match(/[a-z]+(?:['’-][a-z]+)*/g)||[];
  const sentences=text.split(/[.!?]+/).filter(x=>/[a-z]/i.test(x));
  const ceiling={A1:12,A2:16,B1:20,B2:25,C1:30,C2:35}[req.profile.target];
  if(!words.length||!sentences.length)failures.push('未检测到英文句子');
  if(sentences.length&&words.length/sentences.length>ceiling)warnings.push('平均句长超过试验阈值');
  let unknown=0,above=0,known=0;
  for(const word of words){const l=lexicon?.[word];if(!l){unknown++;continue}known++;if(index(l)>index(req.profile.target))above++;}
  const vocabularyWeak=req.profile.vocabulary?.total && req.profile.vocabulary.correct/req.profile.vocabulary.total<0.6;
  const vocabThreshold=vocabularyWeak?0.08:0.15;
  if(known&&above/known>vocabThreshold)warnings.push('分级词表中高于目标等级的词比例超过试验阈值'+(vocabularyWeak?'（已按词汇弱项收紧）':''));
  if(!known||unknown/Math.max(1,words.length)>0.3)warnings.push('词表覆盖不足，词汇难度无法可靠判断');
  const grammarMarkers=(text.match(/\b(?:although|whereas|unless|whose|which|whom|had\s+\w+\s+\w+)\b/gi)||[]).length;
  if(req.profile.grammar?.total && req.profile.grammar.correct/req.profile.grammar.total<0.6){
    if(grammarMarkers||sentences.some(s=>(s.match(/[a-z]+/gi)||[]).length>12))warnings.push('语法表现较弱，检测到潜在复杂结构或较长句，须人工核查');
    else warnings.push('语法表现较弱；简单关键词检查无法排除复杂句，须人工核查');
  } else warnings.push('语法复杂度未经可靠自动分析，须人工核查');
  warnings.push('话题相关性、语法与读者适配性不能由此自动确认');
  return {status:failures.length?'reject':'review',failures,warnings,metrics:{words:words.length,sentences:sentences.length,known,unknown,above,grammarMarkers,vocabThreshold},
    notice:'试验性规则未校准；review 不等于通过或适合读者。'};
}
function adjust(current,history){
  let n=index(current);if(!Array.isArray(history)||history.length<3)return current;
  const last=history.slice(-3);
  if(last.some(x=>!x||!['easy','ok','hard'].includes(x.difficulty)||typeof x.comprehension!=='number'||x.comprehension<0||x.comprehension>1||!Number.isFinite(x.markedRate)||x.markedRate<0||x.markedRate>1))return current;
  if(last.every(x=>x.difficulty==='easy'&&x.comprehension>=0.8&&x.markedRate<=0.05))n=Math.min(n+1,5);
  else if(last.every(x=>x.difficulty==='hard'&&x.comprehension<0.6&&x.markedRate>=0.1))n=Math.max(n-1,0);
  return levels[n];
}
const api={levels,profile,supplement,request,check,adjust};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.EnglishLearningEngine=api;
