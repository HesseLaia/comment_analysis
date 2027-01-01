// Minimal DOM adapter exercises the actual shipped UI module, not a reimplementation.
// It does not replace a real browser/layout check.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { demo } from '../lib/demo.mjs';
class Element {
  constructor(tag='div'){this.tagName=tag;this.children=[];this.value='';this.hidden=false;this.style={};this.attributes={};this.listeners={};this._text='';}
  set textContent(text){this._text=String(text);this.children=[];}
  get textContent(){return this._text+this.children.map(c=>c.textContent??String(c)).join('');}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=[...children];this._text='';}
  setAttribute(k,v){this.attributes[k]=String(v);}
  addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);}
  fire(k){for(const fn of this.listeners[k]||[])fn({target:this});}
  click(){return this.onclick?.({target:this});}
  showModal(){this.open=true;}
  close(){this.open=false;this.fire('close');}
  querySelectorAll(selector){return all(this,e=>e.tagName==='input'&&(selector==='input'||selector==='input:checked'&&e.checked));}
}
const all=(root,predicate)=>root.children.flatMap(c=>c instanceof Element?[...(predicate(c)?[c]:[]),...all(c,predicate)]:[]);
test('actual frontend module replays, reviews, filters, edits and exports the same retained decisions',async()=>{
  const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
  const elements=new Map([...html.matchAll(/<(\w+)[^>]*\bid="([^"]+)"[^>]*>/g)].map(m=>[m[2],Object.assign(new Element(m[1]),{hidden:/\bhidden\b/.test(m[0])})]));
  const original={document:globalThis.document,window:globalThis.window,fetch:globalThis.fetch,sessionStorage:globalThis.sessionStorage};
  const createURL=URL.createObjectURL,revokeURL=URL.revokeObjectURL;let exported;
  globalThis.document={getElementById:id=>elements.get(id),createElement:tag=>new Element(tag)};
  globalThis.window={REVIEW_DEMO:structuredClone(demo),confirm:()=>true};
  globalThis.sessionStorage={getItem:()=>null,removeItem:()=>{}};
  globalThis.fetch=async path=>{assert.equal(path,'/api/status');return Response.json({configured:false});};
  URL.createObjectURL=blob=>{exported=blob;return 'blob:test'};URL.revokeObjectURL=()=>{};
  try{
    await import('../public/app.js?ui-flow');await new Promise(resolve=>setImmediate(resolve));
    await elements.get('exampleBatch').click();await elements.get('run').click();
    assert.equal(elements.get('results').hidden,false);
    assert.equal(elements.get('evidence').children.length,8);
    const actions=elements.get('actions');assert.ok(actions.children.length>0&&actions.children.length<8);
    let card=actions.children[0],area=all(card,e=>e.tagName==='textarea')[0],select=all(card,e=>e.tagName==='select')[0];
    const reason=all(card,e=>e.tagName==='input')[0],save=all(card,e=>e.tagName==='button')[0];
    select.value='accepted';save.click();assert.ok(card.textContent.includes('已采纳')||card.textContent.includes('采纳'));
    area.value='先确认环境条件';area.fire('input');assert.equal(select.value,'pending');
    select.value='edited';save.click();assert.ok(elements.get('message').textContent.includes('原因'));
    reason.value='补充必要追问';save.click();assert.ok(card.textContent.includes('修改后采纳'));
    elements.get('chart').children[0].click();elements.get('resetFilter').click();
    card=actions.children[0];assert.equal(all(card,e=>e.tagName==='textarea')[0].value,'先确认环境条件');assert.ok(card.textContent.includes('修改后采纳'));
    elements.get('downloadCsv').click();const csv=await exported.text();assert.ok(csv.includes('补充必要追问')&&csv.includes('修改后采纳')&&csv.includes('demo-01'));
    elements.get('evaluationExport').click();const json=JSON.parse(await exported.text());assert.equal(json.results.length,8);assert.equal(json.tasks[0].decision,'edited');assert.ok(!JSON.stringify(json).includes('accessCode'));
  }finally{Object.assign(globalThis,original);URL.createObjectURL=createURL;URL.revokeObjectURL=revokeURL;}
});
test('page IDs cover all direct frontend references and module assets are published',async()=>{
  for(const [page,script]of [['index.html','app.js'],['evaluate.html','evaluate.js']]){
    const html=await readFile(new URL('../public/'+page,import.meta.url),'utf8'),js=await readFile(new URL('../public/'+script,import.meta.url),'utf8');
    const ids=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
    for(const match of js.matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.includes(match[1]),`${page} misses ${match[1]}`);
    for(const match of js.matchAll(/from '\.\/([^']+)'/g))await readFile(new URL('../public/'+match[1],import.meta.url));
  }
});
test('actual evaluation module records manual and assisted artifacts, includes wait time, and exports an unscored backup',async()=>{
  const html=await readFile(new URL('../public/evaluate.html',import.meta.url),'utf8');
  const dataset=JSON.parse(await readFile(new URL('../data/evaluation_samples.json',import.meta.url),'utf8'));
  const elements=new Map([...html.matchAll(/<(\w+)[^>]*\bid="([^"]+)"[^>]*>/g)].map(m=>[m[2],new Element(m[1])]));
  const names=['document','fetch','sessionStorage','setInterval','location'];
  const original=Object.fromEntries(names.map(k=>[k,globalThis[k]]));
  const createURL=URL.createObjectURL,revokeURL=URL.revokeObjectURL;let exported;
  const storage=new Map();globalThis.sessionStorage={getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)};
  globalThis.document={getElementById:id=>elements.get(id),createElement:tag=>new Element(tag),createTextNode:text=>({textContent:text})};
  globalThis.fetch=async path=>{assert.equal(path,'/evaluation_samples.json');return Response.json(dataset)};
  globalThis.setInterval=()=>0;globalThis.location={href:''};URL.createObjectURL=blob=>{exported=blob;return 'blob:test'};URL.revokeObjectURL=()=>{};
  try{
    await import('../public/evaluate.js?ui-flow');await new Promise(resolve=>setImmediate(resolve));
    assert.equal(elements.get('sampleList').children.length,18);assert.ok(elements.get('progress').textContent.includes('已完成 0/18'));
    elements.get('start').click();await new Promise(resolve=>setTimeout(resolve,5));
    for(const [id,value]of Object.entries({summary:'缺少具体异常',status:'insufficient',action:'追问使用场景和异常现象',missing:'具体异常'}))elements.get(id).value=value;
    elements.get('entryForm').onsubmit({preventDefault(){}});assert.ok(elements.get('progress').textContent.includes('已完成 1/18'));
    elements.get('sampleList').children[1].click();elements.get('assist').click();assert.ok(elements.get('feedback').textContent.includes('先开始计时'));
    elements.get('start').click();elements.get('assist').click();assert.equal(globalThis.location.href,'/?from=evaluation');
    const transfer=JSON.parse(storage.get('review-evaluation-transfer'));assert.equal(transfer.id,'eval-02');
    await new Promise(resolve=>setTimeout(resolve,5));
    const sample=dataset.records[1],payload={mode:'实时分析 · 测试替身',results:[{...sample,status:'insufficient',summary:'未提供具体异常',issues:[],actions:[],missing_info:['异常现象'],triage:{role:'客服'}}],usage:{total_tokens:11},request_seconds:0.1};
    elements.get('importResult').files=[{size:100,text:async()=>JSON.stringify(payload)}];await elements.get('importResult').onchange();
    assert.equal(elements.get('summary').value,'未提供具体异常');assert.equal(elements.get('quality_problem').value,'unassessed');
    elements.get('entryForm').onsubmit({preventDefault(){}});assert.ok(elements.get('progress').textContent.includes('已完成 2/18'));
    elements.get('exportCsv').click();const csv=await exported.text();assert.ok(csv.includes('manual')&&csv.includes('assisted'));assert.equal(csv.split('\r\n').length,3);
    elements.get('sampleList').children[2].click();elements.get('start').click();await new Promise(resolve=>setTimeout(resolve,5));elements.get('exportJson').click();
    const backup=JSON.parse(await exported.text());assert.equal(backup.entries['eval-03'].timer.started_at,null);assert.ok(backup.entries['eval-03'].timer.accumulated_ms>0);
    assert.equal(backup.entries['eval-02'].quality_problem,'unassessed');assert.ok(backup.entries['eval-02'].elapsed_seconds>0);
  }finally{Object.assign(globalThis,original);URL.createObjectURL=createURL;URL.revokeObjectURL=revokeURL;}
});
