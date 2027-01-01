import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { prepareResult,buildTasks,taskVisible,setDecision,editTask,queueMetrics,tasksCSV,CATEGORIES } from '../lib/workflow.mjs';
import { assignedMode,elapsedSeconds,validateImported,validateEntry,evaluationCSV,evaluationSummary } from '../lib/evaluation.mjs';
import { checkedResult } from '../lib/core.mjs';
import { demo } from '../lib/demo.mjs';
const make=(id='a',overrides={})=>({id,product:'Printer A',text:'Driver failed. Blank labels.',rating:1,context:'USB',status:'analyzed',summary:'无法安装',issues:[{category:'连接与驱动',problem:'安装失败',evidence:'Driver failed.'}],actions:[{role:'客服',action:'确认系统及驱动版本',verification:'系统版本'},{role:'运营',action:'核查引导'}],missing_info:['系统版本'],...overrides});
test('triage selects one main role, limits support suggestions and normalizes legacy categories',()=>{
  const r=prepareResult(make('a',{issues:[{category:'进纸定位与纸张适配',evidence:'Blank labels.'}],triage:{role:'运营',category:'走纸与校准',kind:'ready'},actions:[...make().actions,{role:'产品',action:'记录故障'}]}));
  assert.equal(r.triage.role,'运营');assert.equal(r.triage.category,'走纸与校准');assert.equal(r.actions.length,2);assert.equal(r.actions[0].role,'运营');
  assert.equal(prepareResult(make('i',{status:'insufficient',issues:[],actions:[]})).triage.kind,'needs_info');
});
test('same product/category/role merges references without asserting shared causes; other products stay separate',()=>{
  const tasks=buildTasks([make('a'),make('b',{actions:[{role:'客服',action:'确认接口与线缆'}]}),make('c',{product:'Printer B'})]);
  assert.equal(tasks.length,2);assert.deepEqual(tasks[0].source_ids,['a','b']);assert.equal(tasks[0].action,'确认系统及驱动版本\n确认接口与线缆');assert.ok(!tasks[0].action.includes('根因'));
});
test('information-poor rows become follow-up tasks; failed rows never create actions',()=>{
  const tasks=buildTasks([make('i',{status:'insufficient',issues:[],actions:[],missing_info:['异常现象']}),make('e',{status:'error'})]);
  assert.equal(tasks.length,1);assert.equal(tasks[0].category,'待补充信息');assert.ok(tasks[0].verifications.includes('异常现象'));
});
test('editing resets adoption; modified and deferred decisions require reasons',()=>{
  const t=buildTasks([make()])[0];setDecision(t,'accepted','');editTask(t,'先确认系统');assert.equal(t.decision,'pending');
  assert.throws(()=>setDecision(t,'accepted',''),/修改后采纳/);assert.throws(()=>setDecision(t,'edited',''),/原因/);
  setDecision(t,'edited','补充操作顺序');assert.equal(queueMetrics([t]).adopted,1);
  assert.throws(()=>setDecision(t,'deferred',''),/原因/);setDecision(t,'deferred','重复工单');assert.equal(queueMetrics([t]).deferred,1);
});
test('filtering includes secondary-category sources without mutating the task or decision',()=>{
  const t=buildTasks([make('a',{issues:[...make().issues,{category:'走纸与校准',evidence:'Blank labels.'}]})])[0];
  setDecision(t,'accepted','');assert.equal(taskVisible(t,'走纸与校准'),true);assert.equal(taskVisible(t,'打印质量'),false);assert.equal(t.decision,'accepted');
});
test('CSV retains original and edited actions, reasons, IDs; protects spreadsheet formula cells',()=>{
  const t=buildTasks([make('=id',{product:'=HYPERLINK("x")'})])[0];editTask(t,'新动作');setDecision(t,'edited','改为先确认');const csv=tasksCSV([t]);
  for(const word of ['修改后采纳','改为先确认','原始建议','新动作','确认系统及驱动版本',"'=HYPERLINK", "'=id"])assert.ok(csv.includes(word));
});
test('server output normalizes and limits role suggestions while preserving exact evidence checks',()=>{
  const row=make();const r=checkedResult(row,{...row,triage:{role:'运营',category:'连接与驱动',kind:'ready'}});assert.equal(r.actions[0].role,'运营');assert.equal(r.actions.length,2);assert.ok(CATEGORIES.includes(r.issues[0].category));
});
const samples=JSON.parse(await readFile(new URL('../data/evaluation_samples.json',import.meta.url),'utf8')).records;
test('holdout has 18 unique real records, 9 disjoint pairs and no replay-text or source-ID overlap',async()=>{
  const refs=JSON.parse(await readFile(new URL('../evaluation/provenance.json',import.meta.url),'utf8'));
  const old=JSON.parse(await readFile(new URL('../data/demo_sources.json',import.meta.url),'utf8')).sources;
  assert.equal(samples.length,18);assert.equal(new Set(samples.map(r=>r.text.trim().toLowerCase())).size,18);assert.equal(new Set(samples.map(r=>r.pair_id)).size,9);
  for(const r of samples)assert.ok(!demo.records.some(d=>d.text.trim().toLowerCase()===r.text.trim().toLowerCase()));
  for(const r of refs)assert.ok(!old.some(d=>d.source_review_id===r.review_id));
  assert.equal(refs.filter(r=>r.selection_stratum==='insufficient').length,6);assert.equal(refs.filter(r=>r.selection_stratum==='multi').length,6);
});
test('counterbalanced A/B groups give each pair one manual and one assisted task, 9 of each overall',()=>{
  for(const group of ['A','B']){const modes=samples.map((r,i)=>assignedMode(samples,i,group));assert.equal(modes.filter(m=>m==='manual').length,9);for(let i=0;i<18;i+=2)assert.notEqual(modes[i],modes[i+1]);}
  for(let i=0;i<18;i++)assert.notEqual(assignedMode(samples,i,'A'),assignedMode(samples,i,'B'));
});
test('timer includes wall time during model navigation; explicit pauses excluded',()=>{
  assert.equal(elapsedSeconds({accumulated_ms:2000,started_at:1000},6000),7);
  assert.equal(elapsedSeconds({accumulated_ms:2000,started_at:null},600000),2);
});
test('evaluation imports reject replay, altered sample context and invented evidence',()=>{
  const row=samples[0],r={...make(),...row,status:'insufficient',issues:[]};
  const body={mode:'实时分析 · 模型结果',results:[r]};assert.equal(validateImported(row,body).id,row.id);
  assert.throws(()=>validateImported(row,{...body,mode:'示例回放'}));
  assert.throws(()=>validateImported(row,{...body,results:[{...r,context:'changed'}]}));
  assert.throws(()=>validateImported(row,{...body,results:[{...r,status:'analyzed',issues:[{evidence:'not in source'}]}]}));
});
test('evaluation requires final artifact and time; empty pilot contains no invented measurements',()=>{
  assert.ok(validateEntry(samples[0],{}));const entry={summary:'缺乏具体信息',action:'追问',role:'客服',status:'insufficient',missing:'现象',elapsed_seconds:4};assert.equal(validateEntry(samples[0],entry),'');
  const s=evaluationSummary(samples,{});assert.equal(s.completed,0);assert.equal(s.by_mode.manual.median_seconds,null);assert.equal(s.by_mode.assisted.quality_reviewed,0);
  const csv=evaluationCSV(samples,{[samples[0].id]:{...entry,completed:true,mode:'manual'}},'A');assert.ok(csv.includes('未评'));assert.equal(csv.split('\r\n').length,2);
});
