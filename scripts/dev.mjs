import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, extname, sep } from 'node:path';
import status from '../netlify/functions/status.mjs';
import analyze from '../netlify/functions/analyze.mjs';
const root=resolve(fileURLToPath(new URL('../public',import.meta.url)));
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8','.csv':'text/csv; charset=utf-8'};
const port=Number(process.env.PORT||4196);
http.createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,'http://localhost').pathname;
    if(['/api/status','/api/analyze'].includes(path)){
      const chunks=[];let length=0;
      for await(const b of req){length+=b.length;if(length>131072){res.writeHead(413);res.end('Too large');return}chunks.push(b)}
      const headers=new Headers();for(const[k,v]of Object.entries(req.headers))if(v!==undefined)headers.set(k,Array.isArray(v)?v.join(','):v);
      const request=new Request(`http://${req.headers.host}${req.url}`,{method:req.method,headers,...(req.method==='GET'?{}:{body:Buffer.concat(chunks)})});
      const response=await(path==='/api/status'?status(request):analyze(request));
      res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
    }
    let decoded;try{decoded=decodeURIComponent(path)}catch{res.writeHead(400);res.end();return}
    const file=resolve(root,'.'+(decoded==='/'?'/index.html':decoded));
    if(!file.startsWith(root+sep)){res.writeHead(403);res.end();return}
    const data=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(data);
  }catch{res.writeHead(404);res.end('Not found')}
}).listen(port,'127.0.0.1',()=>console.log(`Local adapter preview: http://127.0.0.1:${port} (platform rate limits are not emulated)`));
