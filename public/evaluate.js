import { CATEGORIES, csvCell } from './workflow.mjs';
import { assignedMode, elapsedSeconds, validateImported, validateEntry, evaluationCSV, evaluationSummary } from './evaluation.mjs';
const $=id=>document.getElementById(id),storageKey='review-workflow-pilot-v1';
let samples=[],state={schema_version:1,group:'A',current:0,entries:{}};
const fields=['summary','status','evidence','role','action','missing','adoption','notes','quality_problem','quality_evidence','quality_action'];
function feedback(text,error=false){$('feedback').textContent=text;$('feedback').className=error?'error':'muted small';}
function save(){try{sessionStorage.setItem(storageKey,JSON.stringify(state))}catch{feedback('会话存储不可用，请保持页面打开并及时导出备份。',true)}}
const current=()=>samples[state.current];
function entry(){const r=current();return state.entries[r.id]??=( {mode:assignedMode(samples,state.current,state.group),timer:{accumulated_ms:0,started_at:null},summary:'',status:'analyzed',categories:[],evidence:'',role:'客服',action:'',missing:'',adoption:'未评',notes:'',quality_problem:'unassessed',quality_evidence:'unassessed',quality_action:'unassessed',completed:false} );}
function formToEntry(){const e=entry();for(const f of fields)e[f]=$(f).value;e.categories=[...$('categories').querySelectorAll('input:checked')].map(x=>x.value);return e;}
function pause(){const e=entry();if(e.timer.started_at!==null){e.timer.accumulated_ms=elapsedSeconds(e.timer)*1000;e.timer.started_at=null;}save();}
function progress(){const s=evaluationSummary(samples,state.entries);$('progress').textContent=`已完成 ${s.completed}/${s.total} · 人工 ${s.by_mode.manual.completed}/9 · 工具辅助 ${s.by_mode.assisted.completed}/9 · 尚不构成效率结论`;}
function render(){
  const r=current(),e=entry();$('group').value=state.group;$('sampleTitle').textContent=r.id;$('method').textContent=e.mode==='manual'?'人工整理':'工具辅助';$('productInfo').textContent=`${r.product} · ${r.rating} 星 · ${r.pair_id}`;$('sampleText').textContent=r.text;
  $('assist').hidden=$('importArea').hidden=$('adoptionLabel').hidden=e.mode!=='assisted';
  $('categories').replaceChildren();for(const category of CATEGORIES){const label=document.createElement('label'),box=document.createElement('input');box.type='checkbox';box.value=category;box.checked=e.categories.includes(category);label.append(box,document.createTextNode(category));$('categories').append(label)}
  for(const f of fields)$(f).value=e[f]??'';
  $('complete').textContent=e.completed?'保存独立复核结果':'完成本条并记录耗时';$('start').disabled=e.completed;$('pause').disabled=e.completed;
  // Completed deliverables remain fixed; independent quality review stays editable.
  for(const f of fields.filter(x=>!x.startsWith('quality_')))$(f).disabled=e.completed;
  for(const box of $('categories').querySelectorAll('input'))box.disabled=e.completed;
  $('assist').disabled=e.completed;$('importResult').disabled=e.completed;
  $('sampleList').replaceChildren();samples.forEach((sample,i)=>{const button=document.createElement('button');button.type='button';button.textContent=`${state.entries[sample.id]?.completed?'✓ ':''}${sample.id} · ${assignedMode(samples,i,state.group)==='manual'?'人工':'辅助'}`;button.setAttribute('aria-current',String(i===state.current));button.onclick=()=>{formToEntry();pause();state.current=i;save();render()};$('sampleList').append(button)});progress();tick();
}
function tick(){if(!samples.length)return;const e=entry();$('elapsed').textContent=`${elapsedSeconds(e.timer).toFixed(0)} 秒${e.completed?' · 已完成':e.timer.started_at===null?' · 已暂停':' · 计时中'}`;}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('start').onclick=()=>{const e=entry();if(!e.completed&&e.timer.started_at===null){e.timer.started_at=Date.now();save();tick()}};
$('pause').onclick=()=>{pause();tick();feedback('计时已暂停；如有中断请记录备注。')};
$('entryForm').addEventListener('input',()=>{formToEntry();save()});
$('entryForm').onsubmit=event=>{event.preventDefault();const e=formToEntry();if(!e.completed){e.elapsed_seconds=elapsedSeconds(e.timer);const error=validateEntry(current(),e);if(error)return feedback(error,true);if(e.mode==='assisted'&&!e.imported_live)return feedback('辅助组需要先导入当前样本的实时结果。',true);pause();e.completed=true;e.completed_at=new Date().toISOString();}save();render();feedback('已保存。质量未复核时保持未评，不会自动生成效果结论。')};
$('assist').onclick=()=>{if(entry().timer.started_at===null)return feedback('请先开始计时，模型等待与复核时间都应计入。',true);formToEntry();save();try{sessionStorage.setItem('review-evaluation-transfer',JSON.stringify(current()));location.href='/?from=evaluation'}catch{feedback('无法传递样本，请下载 CSV 后手动载入，计时保持继续。',true)}};
$('importResult').onchange=async()=>{try{const file=$('importResult').files[0];if(!file)return;if(file.size>524288)throw Error('文件过大。');const payload=JSON.parse(await file.text()),r=validateImported(current(),payload),e=entry();
  const tasks=Array.isArray(payload.tasks)?payload.tasks.filter(t=>t.source_ids?.includes(r.id)):[];
  e.summary=r.summary||'';e.status=r.status;e.categories=[...new Set(r.issues.map(i=>i.category).filter(c=>CATEGORIES.includes(c)))];e.evidence=r.issues[0]?.evidence||'';e.role=r.triage?.role||'客服';e.action=tasks.map(t=>t.action).join('\n')||r.actions?.[0]?.action||'追问具体使用情境与异常现象';e.missing=(r.missing_info||[]).join('；');e.tokens=Number.isFinite(payload.usage?.total_tokens)?payload.usage.total_tokens:null;e.request_seconds=Number.isFinite(payload.request_seconds)?payload.request_seconds:null;e.imported_live=true;e.imported_result=r;save();render();feedback('已导入。请核对、修改，再记录本条；导入标签不代表质量已通过。');
}catch(error){feedback(error.message,true)}finally{$('importResult').value=''}};
$('group').onchange=()=>{const group=$('group').value;if(Object.keys(state.entries).length&& !confirm('更换分组会清空当前验证记录；请先导出备份。继续吗？')){$('group').value=state.group;return}state={schema_version:1,group,current:0,entries:{}};save();render()};
$('exportCsv').onclick=()=>{formToEntry();save();download('workflow_pilot.csv',evaluationCSV(samples,state.entries,state.group),'text/csv;charset=utf-8')};
$('exportJson').onclick=()=>{formToEntry();save();const backup=structuredClone(state);for(const e of Object.values(backup.entries)){e.timer.accumulated_ms=elapsedSeconds(e.timer)*1000;e.timer.started_at=null;}download('workflow_pilot_backup.json',JSON.stringify({...backup,dataset_ids:samples.map(r=>r.id),exported_at:new Date().toISOString()},null,2),'application/json')};
$('restore').onchange=async()=>{try{const file=$('restore').files[0];if(!file)return;if(file.size>1048576)throw Error('备份过大。');const data=JSON.parse(await file.text());if(data.schema_version!==1||!['A','B'].includes(data.group)||JSON.stringify(data.dataset_ids)!==JSON.stringify(samples.map(r=>r.id))||!data.entries||typeof data.entries!=='object')throw Error('备份版本或样本不匹配。');
  for(const [id,e]of Object.entries(data.entries)){const index=samples.findIndex(r=>r.id===id);if(index<0||!e.timer||!Number.isFinite(e.timer.accumulated_ms)||e.timer.accumulated_ms<0||(e.timer.started_at!==null&&!Number.isFinite(e.timer.started_at))||!Array.isArray(e.categories)||e.mode!==assignedMode(samples,index,data.group))throw Error('备份记录格式不正确。');if(e.timer.started_at!==null){e.timer.started_at=null;e.notes=(e.notes||'')+' [恢复时暂停；备份后的时间未计入]';}}
  if(!confirm('恢复会替换当前验证草稿，继续吗？'))return;state={...data,current:Math.min(samples.length-1,Math.max(0,Number(data.current)||0))};save();render();feedback('已恢复备份；活动计时已暂停，请确认后继续。');
}catch(error){feedback(error.message,true)}finally{$('restore').value=''}};
$('exportReport').onclick=()=>{const s=evaluationSummary(samples,state.entries),format=v=>v===null?'尚无记录':v.toFixed(1)+' 秒';download('workflow_pilot_summary.md',[
  '# 小规模验证记录','',`完成 ${s.completed}/${s.total} 条。分组 ${state.group}。`,'','| 方法 | 已完成 | 总耗时中位数 | 已独立复核 |','|---|---:|---:|---:|',...['manual','assisted'].map(mode=>{const v=s.by_mode[mode];return `| ${mode==='manual'?'人工':'工具辅助'} | ${v.completed} | ${format(v.median_seconds)} | ${v.quality_reviewed} |`}),
  '','总耗时包含阅读、等待、复核和修改，暂停时间另记。配对样本只按商品与粗略复杂度匹配，内容和长度仍有差异。','历史来源与示例相同；先前 Agent 标注不作为人工金标准。独立质量复核缺失时，不报告准确率或采纳率。','这里只记录描述性结果，不自动推算企业效率提升。需结合质量、配对差异、操作者学习与中断情况解释。',''
].join('\n'),'text/markdown;charset=utf-8')};
async function init(){try{const response=await fetch('/evaluation_samples.json');if(!response.ok)throw Error('验证样本无法加载。');samples=(await response.json()).records;try{const saved=JSON.parse(sessionStorage.getItem(storageKey)||'null');if(saved?.schema_version===1&&['A','B'].includes(saved.group)&&saved.entries&&Number.isInteger(saved.current)&&saved.current>=0&&saved.current<samples.length)state=saved;}catch{}render();setInterval(tick,500);}catch(error){feedback(error.message,true)}}
init();
