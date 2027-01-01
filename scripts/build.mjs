import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
await mkdir(resolve(root,'public'),{recursive:true});
for(const name of ['index.html','app.js','style.css','evaluate.html','evaluate.js'])await copyFile(resolve(root,'web',name),resolve(root,'public',name));
for(const name of ['workflow','evaluation'])await copyFile(resolve(root,'lib',name+'.mjs'),resolve(root,'public',name+'.mjs'));
for(const name of ['example_reviews.csv','evaluation_reviews.csv','evaluation_samples.json'])await copyFile(resolve(root,'data',name),resolve(root,'public',name));
await copyFile(resolve(root,'web/queue-ui.mjs'),resolve(root,'public/queue-ui.mjs'));
const demo=JSON.parse(await readFile(resolve(root,'data/demo.json'),'utf8'));
await writeFile(resolve(root,'public/demo.js'),'window.REVIEW_DEMO='+JSON.stringify(demo).replaceAll('<','\\u003c')+';\n','utf8');
await writeFile(resolve(root,'public/_headers'),`/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'
  Cache-Control: no-cache
`,'utf8');
console.log('Built page and public replay/evaluation inputs. No runtime secrets read.');
