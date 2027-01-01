import { createHash, timingSafeEqual } from 'node:crypto';
import { SYSTEM_PROMPT } from './prompt.mjs';
import { demo } from './demo.mjs';
import { prepareResult } from './workflow.mjs';

export class AppError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
export function configuration(env = process.env) {
  const endpoint = (env.CHAT_BASE_URL || 'https://api.deepseek.com').trim().replace(/\/$/, '');
  const model = (env.CHAT_MODEL || 'deepseek-flash').trim();
  const key = (env.CHAT_API_KEY || '').trim();
  const accessCode = (env.DEMO_ACCESS_CODE || '').trim();
  let validEndpoint = false;
  try { const u = new URL(endpoint); validEndpoint = u.protocol === 'https:' && !u.username && !u.password && !u.search && !u.hash; } catch {}
  return { endpoint, model, key, accessCode, configured: !!key && accessCode.length >= 8 && validEndpoint && !!model };
}
export function publicStatus(env = process.env) {
  const c = configuration(env);
  return { configured: c.configured, model: c.model, server_managed: true, access_code_required: true,
    max_batch: 5, configuration_note: c.configured ? '' : '请在 Netlify 后台设置 CHAT_API_KEY 和至少8位的 DEMO_ACCESS_CODE。' };
}
export function authorize(request, config) {
  const supplied = request.headers.get('x-demo-code') || '';
  const hash = s => createHash('sha256').update(s).digest();
  if (!supplied || supplied.length > 256 || !timingSafeEqual(hash(supplied), hash(config.accessCode))) {
    throw new AppError('演示访问码不正确，请重新输入。', 401);
  }
}
export function checkOrigin(request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) throw new AppError('不接受跨站分析请求。', 403);
}
export function recordsOf(input, max = 20) {
  if (!Array.isArray(input) || !input.length || input.length > max) throw new AppError(`每次请提交1–${max}条评论。`);
  const seen = new Set();
  const records = input.map((r, i) => {
    if (!r || typeof r !== 'object' || typeof r.text !== 'string') throw new AppError('评论格式有误。');
    const row = { id: String(r.id || `row-${i+1}`).trim(), product: String(r.product || '').trim(),
      rating: r.rating === '' || r.rating == null ? null : Number(r.rating), text: r.text.trim(), context: String(r.context || '').trim() };
    if (seen.has(row.id)) throw new AppError('评论编号重复。');
    seen.add(row.id);
    if (!row.id || row.id.length > 120 || !row.text || row.text.length > 8000 || row.product.length > 200 || row.context.length > 1500) throw new AppError('评论不能为空，或本条内容过长。');
    if (row.rating !== null && ![1,2,3,4,5].includes(row.rating)) throw new AppError('星级应为1–5，或留空。');
    return row;
  });
  if (records.reduce((n,r) => n+r.text.length,0) > 20000) throw new AppError('本批文字过长，请拆成小批次。');
  return records;
}
function clipped(value, length = 500) { return typeof value === 'string' ? value.slice(0,length) : ''; }
export function checkedResult(source, raw) {
  if (!raw || raw.id !== source.id || !['analyzed','insufficient'].includes(raw.status)) throw new AppError('模型结果编号或状态有误。');
  const result = { ...source, status: raw.status, summary: clipped(raw.summary,400), issues: [], actions: [],
    reply_draft: clipped(raw.reply_draft,1200), missing_info: Array.isArray(raw.missing_info) ? raw.missing_info.slice(0,6).map(x=>clipped(x,200)) : [] };
  if (raw.status === 'insufficient') return prepareResult(result);
  for (const issue of (Array.isArray(raw.issues) ? raw.issues : []).slice(0,4)) {
    if (!issue || typeof issue.evidence !== 'string' || !issue.evidence || !source.text.includes(issue.evidence)) throw new AppError('有引文不在原评论中，本条结果未通过校验。');
    if (!clipped(issue.category).trim() || !clipped(issue.problem).trim()) throw new AppError('问题分类不完整。');
    result.issues.push({ category:clipped(issue.category,80), problem:clipped(issue.problem), evidence:issue.evidence, impact:clipped(issue.impact) });
  }
  if (!result.issues.length) throw new AppError('缺少原文证据，未采用本条建议。');
  for (const a of (Array.isArray(raw.actions) ? raw.actions : []).slice(0,6)) {
    if (!a || !['客服','运营','产品'].includes(a.role) || !clipped(a.action).trim()) throw new AppError('行动建议格式有误。');
    result.actions.push(Object.fromEntries(['role','action','reason','verification'].map(k=>[k,clipped(a[k],600)])));
  }
  result.triage = raw.triage;
  return prepareResult(result);
}
export async function callProvider(config, records, fetcher = fetch) {
  const url = config.endpoint.endsWith('/chat/completions') ? config.endpoint : config.endpoint+'/chat/completions';
  let response;
  try {
    response = await fetcher(url, { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer '+config.key },
      body:JSON.stringify({ model:config.model, messages:[{role:'system',content:SYSTEM_PROMPT},{role:'user',content:JSON.stringify({records})}],
        max_tokens:Math.min(8000,1000+700*records.length), stream:false }), signal:AbortSignal.timeout(45000) });
  } catch { throw new AppError('模型连接超时或失败，请稍后重试；不会自动重复扣费调用。',502); }
  if (!response.ok) throw new AppError(`模型服务返回 HTTP ${response.status}，请检查模型、额度和后台配置。`,502);
  let payload, raw;
  try {
    payload = await response.json();
    const content = payload.choices[0].message.content;
    raw = JSON.parse(content.trim().replace(/^```(?:json)?\s*|\s*```$/g,''));
    if (!Array.isArray(raw.results)) throw new Error();
  } catch { throw new AppError('模型结果不完整，请减少每批条数后重试。',502); }
  const usage = Object.fromEntries(Object.entries(payload.usage || {}).filter(([k,v])=>['prompt_tokens','completion_tokens','total_tokens'].includes(k)&&typeof v==='number'));
  return { results:raw.results, usage };
}
const cache = new Map();
const demoIndex = new Map(recordsOf(demo.records).map((r,i)=>[r.id,{record:r,result:demo.results[i]}]));
export async function analyze(body, request, options = {}) {
  if (!body || !['live','replay'].includes(body.mode)) throw new AppError('请选择示例回放或实时分析。');
  const records = recordsOf(body.records,body.mode==='live'?5:20);
  if (body.mode === 'replay') {
    const results=records.map(row=>{
      const saved=demoIndex.get(row.id);
      if (!saved || JSON.stringify(saved.record)!==JSON.stringify(row)) throw new AppError('示例已修改，需要实时分析，不能套用旧结果。');
      return structuredClone(saved.result);
    });
    return {mode:'replay',results,cached_count:results.length};
  }
  const config=configuration(options.env);
  if (!config.configured) throw new AppError('在线模型尚未配置；请先使用示例回放。',503);
  authorize(request,config);
  const now=Date.now(), pending=[], results=new Map();
  const key = r=>createHash('sha256').update(JSON.stringify(['v4.0-triage',config.endpoint,config.model,r])).digest('hex');
  for (const [k,v] of cache) if (now-v.created>15*60*1000) cache.delete(k);
  for (const r of records) {const hit=cache.get(key(r));if(hit)results.set(r.id,structuredClone(hit.value));else pending.push(r);}
  const cached_count=results.size;
  let usage={};
  if (pending.length) {
    const provider=options.provider || callProvider;
    const answer=await provider(config,pending);usage=answer.usage||{};
    const raw=new Map();
    if (!Array.isArray(answer.results)) throw new AppError('模型返回格式有误。',502);
    for (const r of answer.results) {if (!r || raw.has(r.id)) throw new AppError('模型返回重复或无效编号。',502);raw.set(r.id,r);}
    for (const r of pending) {
      try {
        const value=checkedResult(r,raw.get(r.id));results.set(r.id,value);
        cache.set(key(r),{created:now,value:structuredClone(value)});
      } catch (error) { results.set(r.id,{...r,status:'error',summary:'',issues:[],actions:[],reply_draft:'',missing_info:[],error:error instanceof AppError?error.message:'本条结果未通过校验。'}); }
    }
    while(cache.size>100)cache.delete(cache.keys().next().value);
  }
  return {mode:'live',results:records.map(r=>results.get(r.id)),cached_count,usage};
}
export function json(data,status=200) { return Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}}); }
export async function analysisHandler(request,options={}) {
  try {
    checkOrigin(request);
    if (request.method !== 'POST') return json({error:'请使用POST请求。'},405);
    if (!(request.headers.get('content-type')||'').startsWith('application/json')) return json({error:'请求应为JSON格式。'},415);
    if (Number(request.headers.get('content-length')||0)>131072) return json({error:'请求过大，请拆分评论。'},413);
    const text=await request.text();
    if (Buffer.byteLength(text,'utf8')>131072) return json({error:'请求过大，请拆分评论。'},413);
    let body;try{body=JSON.parse(text);}catch{throw new AppError('请求JSON格式有误。');}
    return json(await analyze(body,request,options));
  } catch(error) { return json({error:error instanceof AppError?error.message:'分析服务暂时不可用，请稍后重试。'},error instanceof AppError?error.status:500); }
}
