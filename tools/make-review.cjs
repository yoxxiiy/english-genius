// Produce an empty reviewer worksheet from the current development question bank.
const fs=require('node:fs'),vm=require('node:vm');const c={window:{}};vm.runInNewContext(fs.readFileSync('assessment-module.js','utf8'),c);
const csv=v=>'"'+String(v??'').replaceAll('"','""')+'"';
const header=['题目ID','版本','作者初始等级','维度','来源标记待核实','题干','选项','当前答案','建议正确答案','理由','干扰项点评','建议等级','来源核查','审核人','审核日期','审核结论','备注'];
const rows=c.window.EnglishAssessment.audit().map(q=>[q.id,q.version,q.level,q.dimension,q.source,q.prompt,q.options.map((x,i)=>`${i}: ${x}`).join(' | '),q.answer,'','','','','','','','待审核','']);
fs.writeFileSync('题目审核表-待审核.csv','\ufeff'+[header,...rows].map(r=>r.map(csv).join(',')).join('\r\n')+'\r\n','utf8');
console.log('已生成 题目审核表-待审核.csv；未填写任何审核结论。');
