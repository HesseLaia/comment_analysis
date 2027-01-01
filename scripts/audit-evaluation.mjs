import { readFile,writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { assignedMode } from '../lib/evaluation.mjs';
const load=async path=>JSON.parse(await readFile(new URL('../'+path,import.meta.url),'utf8'));
const {records}=await load('data/evaluation_samples.json');
const demo=await load('data/demo.json'),references=await load('evaluation/references_agent.json'),provenance=await load('evaluation/provenance.json');
assert.equal(records.length,18);assert.equal(new Set(records.map(r=>r.id)).size,18);
let quotes=0;
for(const r of records){
  assert.ok(!demo.records.some(d=>d.text.trim().toLowerCase()===r.text.trim().toLowerCase()));
  const prior=references.find(x=>x.id===r.id);assert.ok(prior);assert.ok(provenance.some(p=>p.id===r.id));
  for(const issue of prior.prior_agent_annotation.issues){assert.ok(r.text.includes(issue.evidence_quote));quotes++;}
}
assert.equal(records.filter((_,i)=>assignedMode(records,i,'A')==='assisted').length,9);
const report={scope:'Dataset readiness only, NOT live-model or human evaluation',records:18,replay_overlap:0,
  paired_groups:9,manual:9,assisted:9,prior_agent_quotes_checked:quotes,all_prior_quotes_exact_substrings:true,
  provider_calls:0,human_timing_records:0,independent_human_quality_reviews:0,
  live_model_performance:'not measured',efficiency_improvement:'not measured'};
await writeFile(new URL('../evaluation/readiness.json',import.meta.url),JSON.stringify(report,null,2)+'\n','utf8');
console.log(JSON.stringify(report,null,2));
