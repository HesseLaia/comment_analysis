import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { demo } from '../lib/demo.mjs';
import { AppError, publicStatus, analyze, analysisHandler, recordsOf, callProvider } from '../lib/core.mjs';
import { config as routing } from '../netlify/functions/analyze.mjs';

const env={CHAT_API_KEY:'unit-test-fake-secret',DEMO_ACCESS_CODE:'unit-test-code'};
const request=(body,code='unit-test-code',origin='https://workbench.example')=>new Request('https://workbench.example/api/analyze',{
  method:'POST',headers:{'Content-Type':'application/json','X-Demo-Code':code,Origin:origin},body:JSON.stringify(body)});
function fakeResult(row){return {...structuredClone(demo.results[0]),...row};}

test('status keeps credentials private and uses confirmed DeepSeek defaults',()=>{
  assert.equal(publicStatus({}).configured,false);
  const status=publicStatus(env);assert.equal(status.configured,true);assert.equal(status.model,'deepseek-flash');
  const s=JSON.stringify(status);assert.ok(!s.includes(env.CHAT_API_KEY)&&!s.includes(env.DEMO_ACCESS_CODE));
});
test('all 8 real examples replay without credentials; changed text is rejected',async()=>{
  const b={mode:'replay',records:demo.records};
  const result=await analyze(b,request(b,''),{env:{}});assert.equal(result.results.length,8);
  const changed=structuredClone(b);changed.records[0].text+=' changed';
  await assert.rejects(analyze(changed,request(changed),{env:{}}),AppError);
});
test('live guard rejects absent configuration, incorrect code, and cross-origin before provider use',async()=>{
  const b={mode:'live',records:demo.records.slice(0,1)};let calls=0;
  const provider=async()=>{calls++;throw Error('must not run')};
  assert.equal((await analysisHandler(request(b),{env:{},provider})).status,503);
  assert.equal((await analysisHandler(request(b,'wrong'),{env,provider})).status,401);
  assert.equal((await analysisHandler(request(b,'unit-test-code','https://other.example'),{env,provider})).status,403);
  assert.equal(calls,0);
});
test('input limits enforce 5 live records, duplicate IDs and valid star values',()=>{
  assert.throws(()=>recordsOf(demo.records,5),AppError);
  assert.throws(()=>recordsOf([demo.records[0],demo.records[0]]),AppError);
  assert.throws(()=>recordsOf([{id:'x',text:'x',rating:9}]),AppError);
});
test('valid live transport path and warm cache retain evidence without returning secrets',async()=>{
  const row={...demo.records[0],id:'test-live-cache'};const body={mode:'live',records:[row]};let calls=0;
  const provider=async(_,records)=>{calls++;return {results:records.map(fakeResult),usage:{total_tokens:10}}};
  const a=await analyze(body,request(body),{env,provider});const b=await analyze(body,request(body),{env,provider});
  assert.equal(a.results[0].status,'analyzed');assert.equal(b.cached_count,1);assert.equal(calls,1);
  assert.ok(row.text.includes(a.results[0].issues[0].evidence));assert.ok(!JSON.stringify(a).includes(env.CHAT_API_KEY));
});
test('invented quotes become per-record error and do not produce action drafts',async()=>{
  const row={...demo.records[0],id:'bad-quote'};const body={mode:'live',records:[row]};
  const provider=async()=>{const raw=fakeResult(row);raw.issues[0].evidence='invented evidence';return {results:[raw]}};
  const result=await analyze(body,request(body),{env,provider});assert.equal(result.results[0].status,'error');assert.deepEqual(result.results[0].actions,[]);
});
test('upstream URL and model match user settings; provider errors never expose response body',async()=>{
  let seen;
  const config={endpoint:'https://api.deepseek.com',model:'deepseek-flash',key:env.CHAT_API_KEY};
  const body=await callProvider(config,demo.records.slice(0,1),async(url,init)=>{seen={url,init};return Response.json({choices:[{message:{content:JSON.stringify({results:[demo.results[0]]})}}],usage:{total_tokens:20}})});
  assert.equal(seen.url,'https://api.deepseek.com/chat/completions');assert.equal(JSON.parse(seen.init.body).model,'deepseek-flash');assert.equal(body.usage.total_tokens,20);
  await assert.rejects(callProvider(config,[],async()=>new Response(env.CHAT_API_KEY,{status:401})),e=>!e.message.includes(env.CHAT_API_KEY));
});
test('function routes and platform per-IP/domain throttle are configured',()=>{
  assert.equal(routing.path,'/api/analyze');assert.equal(routing.rateLimit.windowLimit,8);assert.deepEqual(routing.rateLimit.aggregateBy,['ip','domain']);
});
test('production frontend has no browser key configuration and keeps client-only replay',async()=>{
  const [js,html]=await Promise.all(['public/app.js','public/index.html'].map(p=>readFile(new URL('../'+p,import.meta.url),'utf8')));
  assert.ok(!js.includes("request('/api/config'"));assert.ok(!html.includes('id="key"'));assert.ok(html.includes('id="accessCode"'));
  assert.ok(js.includes('if(replay){'));assert.ok(!js.includes('window.REVIEW_OFFLINE'));assert.ok(!js.includes('innerHTML='));
});
test('CSV parsing still supports Chinese headers, BOM, quotes, and embedded newline',async()=>{
  const lines=(await readFile(new URL('../public/app.js',import.meta.url),'utf8')).split('\n');
  const code=['function textValue','function normalize','function parseCSV'].map(p=>lines.find(x=>x.startsWith(p))).join('\n');
  const parse=new Function(code+';return parseCSV')();
  const rows=parse('\ufeff评论正文,星级\n"line1,\nline2 ""quote""",2');
  assert.equal(rows[0].text,'line1,\nline2 "quote"');assert.equal(rows[0].rating,2);
});
test('build never embeds environment credentials into public assets',async()=>{
  const result=spawnSync(process.execPath,['scripts/build.mjs'],{cwd:new URL('../',import.meta.url),env:{...process.env,...env},encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  for(const path of ['public/app.js','public/demo.js','public/index.html']){
    const text=await readFile(new URL('../'+path,import.meta.url),'utf8');assert.ok(!text.includes(env.CHAT_API_KEY)&&!text.includes(env.DEMO_ACCESS_CODE));
  }
});
