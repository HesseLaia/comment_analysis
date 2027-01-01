'use strict';
const $=id=>document.getElementById(id);
const state={tab:'single',records:[],examples:[],demoResults:[],configured:false,online:false,results:[],actions:[],filter:'',busy:false,accessCode:''};
const colors=['#5887dc','#e5a34f','#55a88e','#c67ca5','#8f80ce','#c5ac45','#64a3ba','#d17b6b'];
function node(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
function message(text,error=false){$('message').textContent=text;$('message').className=error?'error':''}
async function request(path,body){
  const headers=body?{'Content-Type':'application/json','X-Demo-Code':state.accessCode}:{};
  const response=await fetch(path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined});
  if(response.status===429)throw Error('操作较频繁，请稍后再试。');
  let data;try{data=await response.json()}catch{throw Error('在线接口未就绪，请先使用示例回放。')}
  if(response.status===401)state.accessCode='';
  if(!response.ok)throw Error(data.error||'分析暂时不可用，请稍后重试。');
  return data;
}
function textValue(v){return v===undefined||v===null?'':String(v)}
function normalize(r,i){const rating=r.rating===''||r.rating==null?null:Number(r.rating);return{id:textValue(r.id||r.review_id||'row-'+(i+1)),product:textValue(r.product),rating:Number.isFinite(rating)?rating:null,text:textValue(r.text),context:textValue(r.context)}}
function currentRecords(){if(state.tab==='batch')return state.records.map((r,i)=>normalize({...r,product:$('product').value.trim()||r.product,context:$('context').value.trim()||r.context},i));return[normalize({id:state.records[0]?.id||'single-1',product:$('product').value.trim(),rating:$('rating').value,text:$('text').value,context:$('context').value.trim()},0)]}
function exampleMatch(r){return state.examples.find(e=>e.id===r.id&&e.text.trim()===r.text.trim()&&e.product===r.product&&e.context===r.context&&e.rating===r.rating)}
function isReplay(records){return records.length>0&&records.every(r=>exampleMatch(r))}
function updateButton(){const records=currentRecords();$('run').textContent=state.busy?'正在处理…':isReplay(records)?'回放示例':'分析评论';$('run').disabled=state.busy}
function setTab(tab){state.tab=tab;$('singleTab').setAttribute('aria-pressed',String(tab==='single'));$('batchTab').setAttribute('aria-pressed',String(tab==='batch'));$('textLabel').hidden=tab!=='single';$('csvArea').hidden=tab!=='batch';updateButton()}
// RFC-style CSV state machine: quoted commas/newlines, doubled quotes and BOM.
function parseCSV(source){source=source.replace(/^\uFEFF/,'');const rows=[];let row=[],cell='',quoted=false;for(let i=0;i<source.length;i++){const c=source[i];if(c==='"'){if(quoted&&source[i+1]==='"'){cell+='"';i++}else if(quoted){quoted=false}else if(cell===''){quoted=true}else{throw Error('CSV 引号格式不正确，请检查文件。')}}else if(c===','&&!quoted){row.push(cell);cell=''}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&source[i+1]==='\n')i++;row.push(cell);if(row.some(v=>v.trim()))rows.push(row);row=[];cell=''}else cell+=c}if(quoted)throw Error('CSV 有未闭合的引号。');row.push(cell);if(row.some(v=>v.trim()))rows.push(row);if(rows.length<2)throw Error('CSV 需要表头和至少一条评论。');const headers=rows.shift().map(h=>h.trim().toLowerCase());const aliases={text:['text','review_text','评论正文','评论内容','评论','正文'],product:['product','product_title','商品','商品名称','产品','产品名称'],rating:['rating','星级','评分'],context:['context','背景','已知规格','规格'],id:['id','review_id','sample_id','评论编号','编号']};const index={};for(const[k,values]of Object.entries(aliases))index[k]=headers.findIndex(h=>values.includes(h));if(index.text<0)throw Error('没有找到评论正文列。请使用 text、review_text 或“评论正文”等表头。');if(rows.length>20)throw Error('当前文件超过 20 条，请先保留最多 20 条评论。');return rows.map((row,i)=>{const r={};for(const[k,col]of Object.entries(index))r[k]=col<0?'':row[col]||'';return normalize(r,i)}).filter(r=>r.text.trim())}
async function loadExamples(batch){try{if(!state.examples.length)throw Error('暂时没有可用示例。');$('product').value='';$('context').value='';$('rating').value='';if(batch){state.records=state.examples.slice(0,8).map(r=>({...r}));setTab('batch');$('file').value='';$('fileInfo').textContent='已载入 '+state.records.length+' 条真实示例。'}else{const r=state.examples[0];state.records=[{...r}];$('text').value=r.text;$('product').value=r.product;$('context').value=r.context;$('rating').value=r.rating==null?'':String(r.rating);setTab('single')}$('inputNote').textContent='已载入真实历史评论。回放展示既有审阅结果；修改内容后需要实时分析。';message('示例已载入，点击“回放示例”查看。');updateButton()}catch(e){message(e.message,true)}}
function addStat(label,value){const e=node('div',undefined,'stat');e.append(node('span',label),node('strong',String(value)));$('stats').append(e)}
function inputChanged(){updateButton();if(state.results.length){$('resultMode').textContent='上次结果 · 尚未更新';message('输入已更改，当前仍显示上次结果。请重新处理。')}}
function groupedActions(results){const groups=new Map();for(const r of results)for(const a of r.actions||[]){const key=JSON.stringify([a.role,a.action,a.verification]);if(groups.has(key)){const g=groups.get(key);g.source_ids.push(r.id);g.source_id=g.source_ids.join('、')}else groups.set(key,{...a,source_id:r.id,source_ids:[r.id]})}return [...groups.values()]}
function resultIssues(r){return Array.isArray(r.issues)?r.issues:[]}
function render(){const all=state.results;$('empty').hidden=all.length>0;$('results').hidden=!all.length;if(!all.length)return;const analyzed=all.filter(r=>r.status==='analyzed');const count=new Map();for(const r of analyzed)for(const c of new Set(resultIssues(r).map(i=>i.category)))count.set(c,(count.get(c)||0)+1);$('stats').replaceChildren();addStat('评论数量',all.length);addStat('已分析',analyzed.length);addStat('问题类别',count.size);$('chart').replaceChildren();const ranked=[...count].sort((a,b)=>b[1]-a[1]);if(!ranked.length)$('chart').append(node('p','当前没有提取到可定位的问题，请查看各条结果。','muted'));ranked.forEach(([category,n],i)=>{const b=node('button',undefined,'chart-row');b.setAttribute('aria-pressed',String(state.filter===category));const label=node('div',undefined,'chart-label');label.append(node('span',category),node('span',n+' 条 / '+analyzed.length+' 条已分析'));const track=node('div',undefined,'track'),fill=node('div',undefined,'fill');fill.style.width=(n/Math.max(1,analyzed.length)*100)+'%';fill.style.background=colors[i%colors.length];track.append(fill);b.append(label,track);b.onclick=()=>{state.filter=state.filter===category?'':category;render()};$('chart').append(b)});$('filterName').textContent=state.filter?'· '+state.filter:'';$('evidence').replaceChildren();for(const r of all){if(state.filter&&!resultIssues(r).some(i=>i.category===state.filter))continue;const box=node('details',undefined,'review');box.open=!!state.filter;box.append(node('summary',(r.product||'未填写商品')+' · '+(r.summary||r.error||'信息不足')));box.append(node('div',r.product||'未填写商品','review-title'),node('div',r.id+' · '+(r.rating==null?'星级未知':r.rating+' 星')+' · '+({analyzed:'已分析',insufficient:'信息不足',error:'处理失败'}[r.status]||r.status),'review-meta'));if(r.error)box.append(node('p',r.error,'error'));if(r.summary)box.append(node('p',r.summary,'issue'));for(const i of resultIssues(r)){if(state.filter&&i.category!==state.filter)continue;box.append(node('div',i.category+' · '+(i.problem||''),'issue'));if(i.evidence)box.append(node('blockquote',i.evidence,'quote'));if(i.impact)box.append(node('p','影响：'+i.impact,'muted small'))}if(r.missing_info?.length)box.append(node('p','待补充：'+r.missing_info.join('；'),'muted small'));const detail=node('details');detail.append(node('summary','查看完整原文'),node('p',r.text||'','original'));box.append(detail);if(r.reply_draft){const reply=node('details');reply.append(node('summary','查看回复草稿'),node('p',r.reply_draft,'original'));box.append(reply)}$('evidence').append(box)}renderActions()}
function renderActions(){
  $('actions').replaceChildren();
  const matched=state.filter?new Set(state.results.filter(r=>resultIssues(r).some(i=>i.category===state.filter)).map(r=>r.id)):null;
  for(const role of ['运营','客服','产品']){
    const items=state.actions.filter(a=>a.role===role&&(!matched||a.source_ids.some(id=>matched.has(id))));
    if(!items.length)continue;
    const group=node('details',undefined,'role-group');group.open=role==='运营';
    group.append(node('summary',role+' · '+items.length+' 项建议'));
    for(const a of items){
      const card=node('div',undefined,'action-card'),label=node('label','处理动作'),area=node('textarea');
      area.rows=2;area.value=a.action||'';area.oninput=()=>a.action=area.value;label.append(area);card.append(label);
      const more=node('details');more.append(node('summary','依据与待核实事项'));
      if(a.reason)more.append(node('p',a.reason,'muted small'));
      if(a.verification)more.append(node('p','待核实：'+a.verification,'muted small'));
      more.append(node('p','来源评论：'+a.source_ids.filter(id=>!matched||matched.has(id)).join('、'),'muted small'));
      card.append(more);group.append(card);
    }
    $('actions').append(group);
  }
  if(!state.actions.length)$('actions').append(node('p','暂无行动建议。','muted'));
}
async function analyze(){if(state.busy)return;const records=currentRecords();if(!records.length||records.some(r=>!r.text.trim()))return message('请先输入评论，或载入真实示例。',true);if(records.length>20)return message('每次最多分析 20 条评论。',true);if(new Set(records.map(r=>r.id)).size!==records.length)return message('评论编号重复，请检查 CSV 中的编号列。',true);const replay=isReplay(records);if(!replay&&records.length>5)return message('实时分析每批最多5条，请拆成小批次。',true);
if(!replay&&!state.configured)return message('网站实时接口尚未配置；当前可先回放示例。',true);
if(!replay&&!state.accessCode){openAccess();return message('请先输入演示访问码。',true)}
state.busy=true;updateButton();message(replay?'正在回放已有审阅结果…':'正在分析评论，请稍候…');try{let data;if(replay){const results=records.map(r=>{const result=state.demoResults.find(x=>x.id===r.id);if(!result)throw Error('该示例没有完整回放结果。');return{...result,id:r.id,product:r.product,rating:r.rating,text:r.text}});data={mode:'replay',results,cached_count:results.length}}else data=await request('/api/analyze',{records,mode:replay?'replay':'live'});if(!Array.isArray(data.results))throw Error('结果格式不完整，请重新尝试。');const inputs=new Map(records.map(r=>[r.id,r]));state.results=data.results.map(r=>({...inputs.get(r.id),...r}));state.actions=groupedActions(state.results);state.filter='';$('resultMode').textContent=data.mode==='replay'?'示例回放 · 已有审阅':'实时分析 · 模型结果';const errors=state.results.filter(r=>r.status==='error').length;message(errors?'已返回结果，其中 '+errors+' 条处理失败。可查看失败原因。':data.mode==='replay'?'回放完成。这些是已有审阅结果，没有调用实时模型。':'分析完成。请核对证据和建议后使用。',!!errors);render()}catch(e){message(e.message||'分析失败，请检查连接。',true);$('resultMode').textContent='本次处理失败';if(state.results.length)message((e.message||'分析失败')+' 上次结果仍保留，尚未更新。',true)}finally{state.busy=false;updateButton()}}
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=node('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function csvCell(v){let s=textValue(v);if(/^[\s]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
function exportCSV(){const rows=[['角色','处理动作','依据','待核实','来源评论'],...state.actions.map(a=>[a.role,a.action,a.reason,a.verification,a.source_id])];download('review_actions.csv','\uFEFF'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8')}
function exportMarkdown(){const mode=$('resultMode').textContent;const lines=['# 评论分析记录','',mode,'','用户描述及模型概括不等于已证实原因。',''];for(const r of state.results){lines.push('## '+(r.product||'未填写商品')+' · '+r.id,'',r.summary||r.error||'信息不足','');for(const i of resultIssues(r))lines.push('### '+i.category,'',i.problem||'','',...textValue(i.evidence).split('\n').map(s=>'> '+s),'',i.impact?'影响：'+i.impact:'','');lines.push('<details><summary>原文</summary>','',...textValue(r.text).split('\n').map(s=>'> '+s),'','</details>','')}lines.push('## 行动清单','');for(const a of state.actions)lines.push('- **'+a.role+'**：'+a.action,'  - 依据：'+(a.reason||'未提供'),'  - 待核实：'+(a.verification||'未提供'),'  - 来源：'+a.source_id,'');download('review_analysis.md',lines.join('\n'),'text/markdown;charset=utf-8')}
$('singleTab').onclick=()=>setTab('single');$('batchTab').onclick=()=>setTab('batch');$('exampleOne').onclick=()=>loadExamples(false);$('exampleBatch').onclick=()=>loadExamples(true);$('run').onclick=analyze;$('resetFilter').onclick=()=>{state.filter='';render()};$('downloadCsv').onclick=exportCSV;$('downloadMd').onclick=exportMarkdown;for(const id of ['text','product','context','rating'])$(id).addEventListener('input',inputChanged);
$('file').onchange=async()=>{try{const file=$('file').files[0];if(!file)return;if(file.size>3*1024*1024)throw Error('文件较大，请先保留最多 20 条评论。');state.records=parseCSV(await file.text());if(!state.records.length)throw Error('没有读到非空评论。');$('fileInfo').textContent='已读入 '+state.records.length+' 条评论 · '+file.name;inputChanged();message('文件已载入，请确认后点击分析。')}catch(e){state.records=[];$('fileInfo').textContent='';message(e.message,true);updateButton()}};
function openAccess(){
  if(!state.configured)return message('实时接口尚未配置；示例可以直接回放。',true);
  $('configMessage').textContent='';$('config').showModal();
}
$('connect').onclick=openAccess;
$('closeConfig').onclick=()=>{$('accessCode').value='';$('config').close()};
$('config').addEventListener('close',()=>{$('accessCode').value=''});
$('configForm').onsubmit=e=>{
  e.preventDefault();const code=$('accessCode').value.trim();
  if(!code)return;$('accessCode').value='';state.accessCode=code;$('config').close();
  message('演示码已保存，将在实际分析时验证。');updateButton();
};
async function init(){
  const demo=window.REVIEW_DEMO;
  if(demo){state.examples=(demo.records||[]).map(normalize);state.demoResults=demo.results||[]}
  try{const status=await request('/api/status');state.online=true;state.configured=!!status.configured}
  catch{state.online=false;state.configured=false}
  $('connection').textContent=state.configured?'实时接口已配置':'示例可用 · 实时未配置';
  $('exampleOne').disabled=!state.examples.length;$('exampleBatch').disabled=!state.examples.length;
  updateButton();
}
init();
