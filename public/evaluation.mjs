import { csvCell } from './workflow.mjs';
export function assignedMode(records,index,group='A'){
  const pair=records[index].pair_id;
  const members=records.filter(r=>r.pair_id===pair);
  const position=members.findIndex(r=>r.id===records[index].id);
  const ordinal=[...new Set(records.map(r=>r.pair_id))].indexOf(pair);
  return (position+ordinal+(group==='B'?1:0))%2===0?'manual':'assisted';
}
export function elapsedSeconds(timer,now=Date.now()){
  return (timer.accumulated_ms+(timer.started_at===null?0:Math.max(0,now-timer.started_at)))/1000;
}
export function validateImported(sample,payload){
  if(!payload||!String(payload.mode).includes('实时分析')||String(payload.mode).includes('示例'))throw Error('请导入该样本的实时分析结果，不能用示例回放代替。');
  const rows=payload.results;
  if(!Array.isArray(rows)||rows.length!==1)throw Error('每次只导入当前样本的一条结果。');
  const r=rows[0];
  if(r.id!==sample.id||r.text!==sample.text||r.product!==sample.product||r.context!==sample.context||r.rating!==sample.rating)throw Error('结果与当前样本不一致，无法导入。');
  if(!['analyzed','insufficient'].includes(r.status))throw Error('本条分析失败，不能当作有效结果。');
  if(!Array.isArray(r.issues)||r.issues.some(i=>!i.evidence||!sample.text.includes(i.evidence)))throw Error('结果中的证据不在原文内。');
  if(r.status==='analyzed'&&!r.issues.length)throw Error('结果缺少可核对的证据。');
  return r;
}
export function validateEntry(sample,entry){
  if(!entry.summary?.trim()||!entry.action?.trim()||!entry.role)return '请填写问题摘要、处理角色及下一步动作。';
  if(entry.status==='analyzed'&&!(entry.categories||[]).length)return '请选择至少一个问题类别。';
  if(entry.status==='analyzed'&&(!entry.evidence?.trim()||!sample.text.includes(entry.evidence)))return '请粘贴一段原文中的连续证据。';
  if(entry.status==='insufficient'&&!entry.missing?.trim())return '信息不足时请记录需要追问的内容。';
  if(!(entry.elapsed_seconds>0))return '请先开始计时。';
  return '';
}
export function evaluationCSV(samples,entries,group){
  const header=['样本','配对组','分组','方法','总秒数（含等待复核修改）','中断备注','问题摘要','问题状态','问题类别','主要角色','下一步动作','证据','需补信息','模型tokens','接口等待秒数','建议采用情况（操作者记录）','问题正确（独立复核）','证据忠实（独立复核）','建议可执行（独立复核）'];
  return '\ufeff'+[header,...samples.filter(r=>entries[r.id]?.completed).map(r=>{const e=entries[r.id];return[r.id,r.pair_id,group,e.mode,e.elapsed_seconds.toFixed(1),e.notes||'',e.summary,e.status,(e.categories||[]).join('；'),e.role,e.action,e.evidence,e.missing,e.tokens??'',e.request_seconds??'',e.adoption||'未评',e.quality_problem||'未评',e.quality_evidence||'未评',e.quality_action||'未评']})].map(row=>row.map(csvCell).join(',')).join('\r\n');
}
export function evaluationSummary(samples,entries){
  const complete=samples.filter(r=>entries[r.id]?.completed).map(r=>entries[r.id]);
  const median=values=>{if(!values.length)return null;const s=[...values].sort((a,b)=>a-b),m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2};
  const byMode=Object.fromEntries(['manual','assisted'].map(mode=>{const rows=complete.filter(e=>e.mode===mode);return[mode,{completed:rows.length,median_seconds:median(rows.map(e=>e.elapsed_seconds)),quality_reviewed:rows.filter(e=>[e.quality_problem,e.quality_evidence,e.quality_action].every(v=>['pass','fail'].includes(v))).length}]}));
  return {completed:complete.length,total:samples.length,by_mode:byMode,claims:'Descriptive pilot only; no measured enterprise efficiency claim. Require independent quality review and account for pauses/order effects.'};
}
