import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFile(resolve(root,p),'utf8');
const write=(p,s)=>writeFile(resolve(root,p),s,'utf8');
await mkdir(resolve(root,'public'),{recursive:true});
let app=await read('web/app.js');
app=app.replace("busy:false}","busy:false,accessCode:''}");
const requestStart=app.indexOf('async function request('), requestEnd=app.indexOf('function textValue(',requestStart);
app=app.slice(0,requestStart)+`async function request(path,body){
  const headers=body?{'Content-Type':'application/json','X-Demo-Code':state.accessCode}:{};
  const response=await fetch(path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined});
  if(response.status===429)throw Error('操作较频繁，请稍后再试。');
  let data;try{data=await response.json()}catch{throw Error('在线接口未就绪，请先使用示例回放。')}
  if(response.status===401)state.accessCode='';
  if(!response.ok)throw Error(data.error||'分析暂时不可用，请稍后重试。');
  return data;
}
`+app.slice(requestEnd);
const oldGuard=/if\(!replay&&!state\.configured\)\{message\([\s\S]*?;return\}/;
if(!oldGuard.test(app))throw Error('Source input guard not found');
app=app.replace(oldGuard,`if(!replay&&records.length>5)return message('实时分析每批最多5条，请拆成小批次。',true);
if(!replay&&!state.configured)return message('网站实时接口尚未配置；当前可先回放示例。',true);
if(!replay&&!state.accessCode){openAccess();return message('请先输入演示访问码。',true)}
`);
app=app.replace('if(!state.online&&replay){','if(replay){');
const configStart=app.indexOf("$('connect').onclick="), initStart=app.indexOf('async function init()',configStart);
if(configStart<0||initStart<0)throw Error('Source configuration block not found');
app=app.slice(0,configStart)+`function openAccess(){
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
`;
let html=await read('web/index.html');
const dialogStart=html.indexOf('<dialog id="config">'),dialogEnd=html.indexOf('</dialog>',dialogStart)+9;
html=html.slice(0,dialogStart)+`<dialog id="config"><form id="configForm"><div class="section-title"><h2>开启实时分析</h2><button type="button" id="closeConfig" aria-label="关闭">×</button></div><p class="muted">输入随演示链接提供的访问码，无需填写 API 密钥。</p><label>演示访问码<input id="accessCode" type="password" required maxlength="256" autocomplete="off" placeholder="输入访问码"></label><p id="configMessage" role="status"></p><button class="primary" type="submit">启用本次会话</button></form></dialog>`+html.slice(dialogEnd);
html=html.replace('id="connect">连接模型','id="connect">开启实时分析');
html=html.replace('支持评论正文、商品、星级等中文或英文表头。每次最多 20 条。','支持中文或英文表头。实时分析每批最多5条；可先载入示例体验。');
html=html.replace('示例回放使用已经审阅的记录；分析新评论需要连接模型。','示例立即回放、不调用模型。分析新评论需演示访问码。');
html=html.replace('<script src="/app.js"></script>','<script src="/demo.js"></script><script src="/app.js"></script>');
html=html.replace('</div><p id="inputNote"','<a href="/example_reviews.csv" download class="sample-link">示例 CSV</a></div><p id="inputNote"');
await write('public/index.html',html);
await write('public/app.js',app);
await write('public/style.css',(await read('web/style.css'))+'\n.sample-link{color:inherit;font-size:12px;padding:8px;text-decoration:underline}.example-tools{flex-wrap:wrap}\n');
const demo=JSON.parse(await read('data/demo.json'));
await write('public/demo.js','window.REVIEW_DEMO='+JSON.stringify(demo).replaceAll('<','\\u003c')+';\n');
await copyFile(resolve(root,'data/example_reviews.csv'),resolve(root,'public/example_reviews.csv'));
await write('public/_headers',`/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'
  Cache-Control: no-cache
`);
console.log('Built static page and public replay data. No runtime environment or secrets read by build.');
