// Shared deterministic rules; same code on server and in browser.
export const CATEGORIES = ['连接与驱动','打印质量','走纸与校准','兼容性与功能预期','耐用性与故障','售后与服务','价格与耗材','其他'];
export const ROLES = ['客服','运营','产品'];
export const DECISIONS = {pending:'待复核',accepted:'采纳',edited:'修改后采纳',deferred:'暂不处理'};
export function categoryOf(value) {
  if(CATEGORIES.includes(value))return value;
  const s=String(value||'');
  for(const [pattern,category] of [
    [/连接|驱动|安装|设置|connection|driver|setup/i,CATEGORIES[0]],
    [/清晰|打印质量|模糊|褪色|print quality|faded/i,CATEGORIES[1]],
    [/走纸|卡纸|校准|定位|进纸|feed|calibrat|jam/i,CATEGORIES[2]],
    [/兼容|功能|预期|尺寸|compatib|expectation/i,CATEGORIES[3]],
    [/故障|寿命|耐用|失效|损坏|durab|fail/i,CATEGORIES[4]],
    [/售后|客服|服务|退货|service|support/i,CATEGORIES[5]],
    [/价格|耗材|成本|price|cost/i,CATEGORIES[6]]
  ])if(pattern.test(s))return category;
  return '其他';
}
export function prepareResult(result) {
  const issues=(result.issues||[]).map(i=>({...i,category:categoryOf(i.category)}));
  const actions=(result.actions||[]).filter(a=>ROLES.includes(a.role)&&a.action?.trim());
  const raw=result.triage||{};
  const primaryCategory=issues.some(i=>i.category===raw.category)?raw.category:issues[0]?.category||'其他';
  const primary=actions.find(a=>a.role===raw.role)||actions.find(a=>a.role==='客服')||actions[0];
  const kind=result.status==='insufficient'?'needs_info':raw.kind==='ready'?'ready':raw.kind==='needs_info'?'needs_info':result.missing_info?.length?'needs_info':'ready';
  return {...result,issues,triage:{category:primaryCategory,role:primary?.role||'客服',kind,
    reason:typeof raw.reason==='string'?raw.reason:'先核对原文与使用条件，再决定处理方式。'},
    actions:primary?[primary,...actions.filter(a=>a!==primary).slice(0,1)]:[]};
}
export function buildTasks(results) {
  const tasks=new Map();
  for(const raw of results){
    if(raw.status==='error')continue;
    const r=prepareResult(raw),primary=r.actions[0];
    const category=r.status==='insufficient'?'待补充信息':r.triage.category;
    const key=JSON.stringify([r.product||'',category,r.triage.role]);
    if(!tasks.has(key))tasks.set(key,{id:key,category,role:r.triage.role,product:r.product||'',sources:[],source_ids:[],parts:[],verifications:[],kind:r.triage.kind,decision:'pending',decision_reason:'',action:'',original_action:''});
    const task=tasks.get(key);task.sources.push(r);task.source_ids.push(r.id);
    if(r.triage.kind==='needs_info')task.kind='needs_info';
    const action=primary?.action||'联系用户补充使用场景、具体异常及必要的环境信息，再判断处理方向。';
    if(!task.parts.includes(action))task.parts.push(action);
    for(const v of [primary?.verification,...(r.missing_info||[])])if(v&&!task.verifications.includes(v))task.verifications.push(v);
  }
  return [...tasks.values()].map(t=>({...t,action:t.parts.join('\n'),original_action:t.parts.join('\n')}));
}
export function taskVisible(task,filter){return !filter||task.sources.some(r=>r.issues.some(i=>i.category===filter));}
export function validateDecision(task,decision,reason='') {
  if(!Object.hasOwn(DECISIONS,decision))return '请选择有效状态。';
  if(['accepted','edited'].includes(decision)&&!task.action.trim())return '请先填写处理动作。';
  if(decision==='accepted'&&task.action!==task.original_action)return '动作已修改，请选择“修改后采纳”。';
  if(['edited','deferred'].includes(decision)&&!reason.trim())return '请简要记录修改或暂不处理的原因。';
  return '';
}
export function setDecision(task,decision,reason){const error=validateDecision(task,decision,reason);if(error)throw Error(error);task.decision=decision;task.decision_reason=reason.trim();}
export function editTask(task,text){if(task.action!==text){task.action=text;task.decision='pending';}}
export function queueMetrics(tasks){return{pending:tasks.filter(t=>t.decision==='pending').length,adopted:tasks.filter(t=>['accepted','edited'].includes(t.decision)).length,deferred:tasks.filter(t=>t.decision==='deferred').length};}
export function csvCell(value){const s=String(value??'');return '"'+(/^[\s]*[=+\-@]/.test(s)?"'"+s:s).replaceAll('"','""')+'"';}
export function tasksCSV(tasks){return '\ufeff'+[
  ['状态','复核原因','商品','主要类别','主要负责人','处理阶段','原始建议','最终动作','待核实','来源评论'],
  ...tasks.map(t=>[DECISIONS[t.decision],t.decision_reason,t.product,t.category,t.role,t.kind==='needs_info'?'先补信息':'进入处理',t.original_action,t.action,t.verifications.join('；'),t.source_ids.join('、')])
].map(row=>row.map(csvCell).join(',')).join('\r\n');}
