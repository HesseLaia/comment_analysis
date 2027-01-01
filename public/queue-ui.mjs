import { DECISIONS, editTask, setDecision, queueMetrics, taskVisible } from './workflow.mjs';
export function renderQueue({state,node,$,message}){
  const metrics=queueMetrics(state.actions);
  $('queueCounts').textContent=`待复核 ${metrics.pending} · 已采纳 ${metrics.adopted} · 暂不处理 ${metrics.deferred}`;
  $('actions').replaceChildren();
  const tasks=state.actions.filter(t=>taskVisible(t,state.filter));
  if(!tasks.length){$('actions').append(node('p','当前范围没有待处理任务。','muted'));return;}
  for(const task of tasks){
    const card=node('article',undefined,'task-card');
    const heading=node('div',undefined,'task-heading');heading.append(node('h3',task.category),node('span',`${task.role} · ${task.source_ids.length} 条`,'badge'));card.append(heading);
    const status=node('p',`${task.kind==='needs_info'?'先补信息':'进入初步处理'} · ${DECISIONS[task.decision]}`,'task-status');card.append(status);
    if(task.product)card.append(node('p',task.product,'muted small'));
    const label=node('label','处理动作'),area=node('textarea');area.rows=Math.min(6,Math.max(2,task.parts.length*2));area.value=task.action;
    area.addEventListener('input',()=>{editTask(task,area.value);select.value='pending';status.textContent=`${task.kind==='needs_info'?'先补信息':'进入初步处理'} · 待复核`;updateCounts()});label.append(area);card.append(label);
    const more=node('details');more.append(node('summary','原文依据与待核实事项'));
    more.append(node('p','按同类现象合并处理，不表示原因相同；下方保留每条评论的原始建议。','muted small'));
    for(const r of task.sources){
      more.append(node('p',`${r.id} · ${r.summary||'信息不足'}`,'issue'));
      for(const issue of r.issues)more.append(node('blockquote',issue.evidence,'quote'));
      if(r.actions[0])more.append(node('p','原始建议：'+r.actions[0].action,'small'));
      if(r.actions[1])more.append(node('p',`${r.actions[1].role}协作建议（未自动派发）：${r.actions[1].action}`,'muted small'));
      more.append(node('p','分流依据：'+r.triage.reason,'muted small'));
    }
    if(task.verifications.length)more.append(node('p','待核实：'+task.verifications.join('；'),'muted small'));
    card.append(more);
    const controls=node('div',undefined,'decision-controls'),decisionLabel=node('label','复核结论'),select=node('select');
    for(const [key,text]of Object.entries(DECISIONS)){const option=node('option',text);option.value=key;select.append(option)}select.value=task.decision;decisionLabel.append(select);
    const reasonLabel=node('label','修改 / 暂不处理原因'),reason=node('input');reason.value=task.decision_reason;reason.maxLength=500;reason.placeholder='选择修改或暂不处理时必填';reasonLabel.append(reason);
    const save=node('button','记录结论');save.type='button';save.onclick=()=>{try{setDecision(task,select.value,reason.value);status.textContent=`${task.kind==='needs_info'?'先补信息':'进入初步处理'} · ${DECISIONS[task.decision]}`;updateCounts();message('结论已记录，导出会包含复核状态。')}catch(e){message(e.message,true)}};
    controls.append(decisionLabel,reasonLabel,save);card.append(controls);$('actions').append(card);
  }
  function updateCounts(){const m=queueMetrics(state.actions);$('queueCounts').textContent=`待复核 ${m.pending} · 已采纳 ${m.adopted} · 暂不处理 ${m.deferred}`;}
}
