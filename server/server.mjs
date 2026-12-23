import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = file => readFile(path.join(here, file), 'utf8');
const [articleSchema, answerSchema, articlePrompt, answerPrompt, policy] = await Promise.all([
  read('reading-package.schema.json').then(JSON.parse),
  read('reading-answer.schema.json').then(JSON.parse),
  read('article-system-prompt.txt'),
  read('qa-system-prompt.txt'),
  read('level-policies.json').then(JSON.parse),
]);
const levels = ['A2','B1','B2','C1'];

// The upstream structured-output subset is smaller than JSON Schema.
function providerSchema(schema) {
  if (Array.isArray(schema)) return schema.map(providerSchema);
  if (!schema || typeof schema !== 'object') return schema;
  return Object.fromEntries(Object.entries(schema)
    .filter(([k]) => !['$schema','title','description','minimum','maximum','minLength','maxLength'].includes(k))
    .map(([k,v]) => [k,providerSchema(v)]));
}
function validate(s, value, at='$') {
  if (s.type === 'object') {
    if (!value || Array.isArray(value) || typeof value !== 'object') throw Error(at+' must be object');
    for (const key of s.required || []) if (!(key in value)) throw Error(at+'.'+key+' missing');
    if (s.additionalProperties === false)
      for (const key of Object.keys(value)) if (!Object.hasOwn(s.properties,key)) throw Error(at+'.'+key+' unexpected');
    for (const [key,child] of Object.entries(s.properties || {}))
      if (Object.hasOwn(value,key)) validate(child,value[key],at+'.'+key);
  } else if (s.type === 'array') {
    if (!Array.isArray(value)) throw Error(at+' must be array');
    value.forEach((v,i)=>validate(s.items,v,at+'['+i+']'));
  } else if (s.type === 'null') {
    if (value !== null) throw Error(at+' must be null');
  } else if (s.type === 'string') {
    if (typeof value !== 'string' || [...value].length < (s.minLength || 0) ||
       (s.maxLength && [...value].length > s.maxLength)) throw Error(at+' invalid string');
  } else if (s.type === 'integer' || s.type === 'number') {
    if (typeof value !== 'number' || !Number.isFinite(value) ||
       (s.type === 'integer' && !Number.isInteger(value)) ||
       (s.minimum != null && value < s.minimum)) throw Error(at+' invalid number');
  }
  if (s.enum && !s.enum.includes(value)) throw Error(at+' not permitted');
}
function validateReading(data, level) {
  validate(articleSchema,data);
  if (data.meta.target_level !== level) throw Error('level mismatch');
  const content=data.article.content.trim();
  const sentences=content.match(/[^.!?]+[.!?]+(?:["”']+)?/g)?.map(s=>s.trim()) || [];
  const counts = content.match(/\b[A-Za-z]+(?:['’\-][A-Za-z]+)*\b/g) || [];
  if (!sentences.length || sentences.join(' ') !== content.replace(/\s+/g,' ')) throw Error('sentence splitting failed');
  if (data.intensive_reading_breakdown.length!==sentences.length) throw Error('sentence coverage mismatch');
  data.intensive_reading_breakdown.forEach((item,i)=>{
    if (item.sentence_id!==i+1 || item.sentence_text!==sentences[i]) throw Error('sentence mismatch');
    if (item.grammar_analysis.clause_breakdown.some(c=>!item.sentence_text.includes(c.clause))) throw Error('clause mismatch');
  });
  for (const entry of data.vocabulary_targets) {
    if (!sentences.includes(entry.in_context_sentence) ||
        !new RegExp('(?:^|[^A-Za-z])'+entry.word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:$|[^A-Za-z])','i').test(entry.in_context_sentence))
      throw Error('vocabulary context mismatch');
  }
  data.meta.word_count=counts.length;
  data.meta.average_sentence_length=Math.round(counts.length/sentences.length*10)/10;
  const rule=policy[level];
  if (rule.max_words && counts.length>rule.max_words) throw Error('article too long');
  if (rule.words && (counts.length<rule.words[0] || counts.length>rule.words[1])) throw Error('article length mismatch');
  if (rule.average_sentence_length && (counts.length/sentences.length<rule.average_sentence_length[0] ||
      counts.length/sentences.length>rule.average_sentence_length[1])) throw Error('average sentence length mismatch');
  if (rule.sentence_length && sentences.some(sentence=>{
    const n=(sentence.match(/\b[A-Za-z]+(?:['’\-][A-Za-z]+)*\b/g)||[]).length;
    return n<rule.sentence_length[0] || n>rule.sentence_length[1];
  })) throw Error('sentence length mismatch');
  return data;
}
function validateAnswer(data) {
  validate(answerSchema,data);
  if ([...data.answer,...data.example_sentence].length>150) throw Error('answer too long');
  if (!/^[A-Za-z]/.test(data.example_sentence.trim()) ||
      (data.example_sentence.match(/[.!?]+/g)||[]).length!==1 ||
      !/[.!?]$/.test(data.example_sentence.trim())) throw Error('expected one English example');
  return data;
}
function text(v, max, name) {
  if (typeof v !== 'string' || !v.trim() || [...v].length>max) throw new InputError(name+' 无效');
  return v.trim();
}
class InputError extends Error {}
function body(req) {
  return new Promise((resolve,reject)=>{
    let chunks=[], size=0;
    req.on('data',chunk=>{
      size+=chunk.length;
      if(size>24000) { reject(new InputError('请求过大')); req.destroy(); }
      else chunks.push(chunk);
    });
    req.on('end',()=>{try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(new InputError('JSON 无效')); }});
    req.on('error',reject);
  });
}
function respond(res,status,payload) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(payload));
}
export function createApp({provider=process.env.AI_PROVIDER || 'openai',
  apiKey, model, workspaceId=process.env.DASHSCOPE_WORKSPACE_ID,
  allowedOrigin=process.env.APP_ORIGIN || 'http://127.0.0.1:8787', upstream=fetch, now=Date.now}={}) {
  if (!['openai','dashscope'].includes(provider)) throw Error('Unsupported AI provider');
  if (provider==='dashscope' && (typeof workspaceId!=='string' || !/^[a-z0-9][a-z0-9-]{1,62}$/.test(workspaceId))) {
    throw Error('Invalid DASHSCOPE_WORKSPACE_ID');
  }
  const endpoint=provider==='openai'
    ? 'https://api.openai.com/v1/responses'
    : `https://${workspaceId}.cn-beijing.maas.aliyuncs.com/compatible-mode/v1/responses`;
  const key=apiKey ?? (provider==='openai'?process.env.OPENAI_API_KEY:process.env.DASHSCOPE_API_KEY);
  const modelName=model ?? (provider==='openai'?(process.env.OPENAI_MODEL || 'gpt-4.1-mini'):(process.env.DASHSCOPE_MODEL || 'qwen4-max'));
  const buckets=new Map();
  return http.createServer(async(req,res)=>{
    if(req.method!=='POST' || !['/api/article','/api/answer'].includes(req.url)) return respond(res,404,{error:'未找到接口'});
    if(req.headers.origin!==allowedOrigin) return respond(res,403,{error:'来源不允许'});
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')) return respond(res,415,{error:'请求格式须为 JSON'});
    const ip=req.socket.remoteAddress || 'unknown', t=now();
    for(const [key,value] of buckets) if(t-value.start>=60000) buckets.delete(key);
    const b=buckets.get(ip)||{start:t,count:0}; b.count++; buckets.set(ip,b);
    if (b.count>12) return respond(res,429,{error:'请求过于频繁，请稍后再试'});
    if(!key) return respond(res,503,{error:'AI 服务尚未配置'});
    try {
      const data=await body(req);
      if (!data || Array.isArray(data) || typeof data!=='object') throw new InputError('请求无效');
      const level=text(data.level,2,'level');
      if(!levels.includes(level)) throw new InputError('等级无效');
      let schema,instructions,input,name;
      if(req.url==='/api/article') {
        const topic=text(data.topic,100,'topic');
        if(Object.keys(data).some(k=>!['level','topic'].includes(k))) throw new InputError('未知字段');
        schema=articleSchema;instructions=articlePrompt;name='graded_reading';
        input=JSON.stringify({level,topic,level_policy:policy[level]});
      } else {
        const sentence=text(data.sentence,700,'sentence'),article=text(data.article,8000,'article'),question=text(data.question,400,'question');
        if(!article.includes(sentence)) throw new InputError('句子必须来自文章');
        if(Object.keys(data).some(k=>!['level','sentence','article','question'].includes(k))) throw new InputError('未知字段');
        schema=answerSchema;instructions=answerPrompt;name='reading_answer';
        input=JSON.stringify({level,sentence,article,question});
      }
      const response=await upstream(endpoint,{
        method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
        body:JSON.stringify({model:modelName,instructions,input,text:{format:{type:'json_schema',name,strict:true,schema:providerSchema(schema)}},max_output_tokens:req.url==='/api/article'?6500:500}),
        redirect:'error', signal:AbortSignal.timeout(90000)
      });
      if(!response.ok) return respond(res,502,{error:'AI 服务暂不可用，请稍后重试'});
      const result=await response.json();
      if(result.status!=='completed') return respond(res,502,{error:'AI 未完成请求'});
      const pieces=(result.output||[]).flatMap(item=>item.content||[]);
      if(pieces.some(p=>p.type==='refusal')) return respond(res,422,{error:'无法回答该请求'});
      const outputs=pieces.filter(p=>p.type==='output_text');
      if(outputs.length!==1 || outputs[0].text.length>100000) throw Error('invalid model output');
      const parsed=JSON.parse(outputs[0].text);
      return respond(res,200,req.url==='/api/article'?validateReading(parsed,level):validateAnswer(parsed));
    } catch (error) {
      if(error instanceof InputError) return respond(res,400,{error:error.message});
      return respond(res,502,{error:'生成内容未通过校验，请重试'});
    }
  });
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const port=Number(process.env.PORT || 8787);
  createApp().listen(port,'127.0.0.1',()=>console.log('AI service listening on 127.0.0.1:'+port));
}
