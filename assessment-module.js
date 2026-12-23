/* Local reading placement question bank. No external requests. */
(function (global) {
  'use strict';
  const levels = ['A1', 'A2', 'B1', 'B2', 'C1'];
  const dimensions = ['词汇', '语法', '阅读理解', '语境推断'];
  // Correct option is always the index at the end of a row.
  // These are original teaching items, not official CEFR or IELTS questions.
  const rows = [
    ['A1','词汇','What does “apple” mean?',['苹果','椅子','小狗','书包'],0],
    ['A1','词汇','What does “blue” mean?',['红色','蓝色','绿色','黑色'],1],
    ['A1','语法','She ___ a student.',['am','is','are','be'],1],
    ['A1','语法','I ___ two cats.',['has','having','have','is'],2],
    ['A1','阅读理解','Mia has a red bag. Her brother has a blue bag. What color is Mia’s bag?',['红色','蓝色','绿色','黄色'],0],
    ['A1','阅读理解','Sam eats an egg for breakfast. What does Sam eat?',['面包','米饭','鸡蛋','苹果'],2],
    ['A1','语境推断','It is raining. Take your umbrella. What is an umbrella?',['雨伞','帽子','手套','水杯'],0],
    ['A1','语境推断','The water is hot. Do not touch it. What does “hot” mean here?',['冷的','热的','干净的','深的'],1],
    ['A2','词汇','What does “borrow” mean?',['借入','归还','出售','寻找'],0],
    ['A2','词汇','What does “quiet” mean?',['拥挤的','安静的','便宜的','明亮的'],1],
    ['A2','语法','Yesterday, I ___ my friend at the station.',['meet','meets','met','meeting'],2],
    ['A2','语法','There are ___ books on the table.',['some','much','a','an'],0],
    ['A2','阅读理解','The library closes at five. Anna arrives at four and reads for thirty minutes. When does she leave?',['四点半','五点半','三点半','五点'],0],
    ['A2','阅读理解','David usually walks to work. Today it is raining, so he takes a bus. How does he travel today?',['骑车','步行','开车','乘公共汽车'],3],
    ['A2','语境推断','The shop is closed today. We can come back tomorrow. What does “closed” mean?',['正在营业','已关门','很拥挤','很远'],1],
    ['A2','语境推断','Lily was hungry, so she made a sandwich. Why did she make it?',['她觉得冷','她要出门','她饿了','她想睡觉'],2],
    ['B1','词汇','What does “improve” mean?',['改善','拒绝','比较','忘记'],0],
    ['B1','词汇','What does “opportunity” mean?',['结果','机会','困难','承诺'],1],
    ['B1','语法','If it rains tomorrow, we ___ at home.',['stayed','staying','will stay','have stayed'],2],
    ['B1','语法','The book ___ I borrowed from the library is interesting.',['who','which','where','whose'],1],
    ['B1','阅读理解','Nora planned to take the train, but it was cancelled. She shared a taxi with a colleague and arrived on time. How did Nora reach her destination?',['坐火车','和同事拼出租车','步行','乘飞机'],1],
    ['B1','阅读理解','A school garden gives students a place to grow vegetables. Teachers also use it to explain how plants develop. What is one use of the garden?',['停放自行车','教授植物生长','举办音乐会','养宠物'],1],
    ['B1','语境推断','The task was challenging, but after several attempts Maya completed it. “Challenging” most nearly means:',['difficult','boring','quick','unnecessary'],0],
    ['B1','语境推断','Ben set a reminder because he often forgot meetings. What was the reminder for?',['取消会议','避免忘记会议','邀请更多人','记录会议内容'],1],
    ['B2','词汇','“Reliable” most nearly means:',['able to be trusted','expensive to produce','easy to replace','hard to find'],0],
    ['B2','词汇','“Scarce” most nearly means:',['widely available','in short supply','recently invented','carefully tested'],1],
    ['B2','语法','The report, ___ was published yesterday, recommends further research.',['that','what','which','where'],2],
    ['B2','语法','If the team had left earlier, it ___ the train.',['would catch','would have caught','will catch','catches'],1],
    ['B2','阅读理解','A city built protected cycle lanes. Cycling increased, but car use changed very little. Many new cyclists had previously used buses. What does the passage suggest?',['Most drivers switched to bicycles.','Cycling rose, though the effect on car use was limited.','Bus services were abolished.','Traffic disappeared.'],1],
    ['B2','阅读理解','A trial found that students who slept longer recalled more words the next day. The researchers noted that the study was small and recommended a larger trial. What did the researchers recommend?',['A larger study.','Less sleep before tests.','The immediate adoption of a new law.','Ending vocabulary tests.'],0],
    ['B2','语境推断','The manager’s proposal was tentative, pending more data. “Tentative” most nearly means:',['final and binding','provisional','widely rejected','secret'],1],
    ['B2','语境推断','The survey excluded people without internet access, so its results may not represent the entire population. What is the concern?',['The sample may be biased.','Every answer was false.','The internet was too slow.','The sample included everyone.'],0],
    ['C1','词汇','“Mitigate” most nearly means:',['make less severe','make permanent','explain in full','measure precisely'],0],
    ['C1','词汇','“Plausible” most nearly means:',['certain to be true','apparently reasonable','impossible to test','completely irrelevant'],1],
    ['C1','语法','Had the evidence been available earlier, the committee ___ differently.',['would decide','would have decided','decides','has decided'],1],
    ['C1','语法','Only after the data were checked ___ the error.',['the team discovered','did the team discover','the team did discover','discovered the team did'],1],
    ['C1','阅读理解','A policy reduced emissions in one city, but the researchers caution that its effect may depend on local transport alternatives. Which conclusion is supported?',['The policy will work equally everywhere.','Local conditions may affect the policy’s results.','Transport alternatives have no role.','Emissions increased in the city.'],1],
    ['C1','阅读理解','The author accepts that digital tools can widen access to education, while arguing that access alone does not guarantee effective learning. What is the author’s position?',['Technology has no educational value.','Access helps, but is insufficient by itself.','Online learning is always effective.','Schools should ban digital tools.'],1],
    ['C1','语境推断','The claim rests on a small sample; its apparent certainty is therefore unwarranted. “Unwarranted” most nearly means:',['not justified','widely accepted','carefully calculated','impossible to describe'],0],
    ['C1','语境推断','Respondents who had stopped using the service were omitted. The reported satisfaction rate may consequently overstate satisfaction. Why?',['Former users may have different views.','All responses came from former users.','The service had no current users.','Satisfaction was measured twice.'],0]
  ];
  const bank = rows.map((r,i)=>Object.freeze({id:'p'+String(i+1).padStart(2,'0'),level:r[0],dimension:r[1],prompt:r[2],options:r[3],answer:r[4],source:'原创（原开发版标记，待核实）',difficulty:r[0],version:'baseline-1',rationale:null,distractors:r[3].filter((_,j)=>j!==r[4]),review:{status:'pending',reviewer:null}}));
  function create(mode) {
    if (mode !== 'quick' && mode !== 'deep') throw new Error('Unknown assessment mode');
    return bank.filter(q=>mode==='deep'||(['词汇','阅读理解','语境推断'].includes(q.dimension)&&Number(q.id.slice(1))%2===1))
      .map(({answer,distractors,review,rationale,...question})=>({...question,options:[...question.options]}));
  }
  function items(mode,answers={}) {
    const base=create(mode);
    if(mode!=='quick'||base.some(q=>!Object.hasOwn(answers,q.id)))return base;
    const r=score(base,answers), candidates=[r.range[0],r.range[1]];
    const used=new Set(base.map(q=>q.id));
    const extras=create('deep').filter(q=>!used.has(q.id)&&candidates.includes(q.level)).slice(0,2);
    return base.concat(extras);
  }
  function score(items, answers) {
    const map=new Map(bank.map(q=>[q.id,q]));
    const byLevel=Object.fromEntries(levels.map(level=>[level,{correct:0,total:0}]));
    const byDimension=Object.fromEntries(dimensions.map(name=>[name,{correct:0,total:0}]));
    let attempted=0,correct=0;
    for(const item of items){
      const q=map.get(item.id);
      if(!q)throw new Error('Unknown assessment item');
      const value=answers[q.id];
      if(!Number.isInteger(value)||value < -1 || value >= q.options.length)throw new Error('Answer each question before scoring');
      attempted++;const hit=value===q.answer;correct+=Number(hit);
      byLevel[q.level].total++;byLevel[q.level].correct+=Number(hit);
      byDimension[q.dimension].total++;byDimension[q.dimension].correct+=Number(hit);
    }
    if(!attempted)throw new Error('Assessment is empty');
    // A conservative continuous ladder, never assume a higher level from a single correct item.
    let achieved=0;
    for(let i=0;i<levels.length;i++){
      const x=byLevel[levels[i]];
      if(!x.total || x.correct/x.total<0.6)break;
      achieved=i;
    }
    const lower=achieved===levels.length-1?achieved-1:achieved;
    const resultLevel=levels[lower];
    const feedback=dimensions.filter(d=>byDimension[d].total&&byDimension[d].correct/byDimension[d].total<0.6);
    const range=[resultLevel,levels[Math.min(lower+1,levels.length-1)]];
    return {level:resultLevel,range,uncertainty:'高（试验规则，未经校准）',correct,total:attempted,byLevel,byDimension,practice:feedback,
      notice:'试验性内部阅读起点；最低端 A1 仅为材料选择下限，不证明已达到 A1。题目及答案尚待审核，评分和补题规则未经试测校准，不是 CEFR 认证，也不能换算词汇量或考试成绩。'};
  }
  function audit(){return bank.map(q=>({...q,options:[...q.options],distractors:[...q.distractors],review:{...q.review}}));}
  global.EnglishAssessment=Object.freeze({create,items,score,audit,levels,dimensions});
})(window);
