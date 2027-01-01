"""Optional local browser smoke test. Requires installed Chrome + websocket-client.
Run dev adapter and a dedicated headless Chrome on localhost:9227 first.
No provider is called; synthetic import fixture stays in the local test profile.
"""
import base64,json,time,urllib.request
from pathlib import Path
import websocket
root=Path(__file__).resolve().parents[1]
scratch=root.parent/'tmp'/'review-v4-browser-check';scratch.mkdir(exist_ok=True)
opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
req=urllib.request.Request('http://127.0.0.1:9227/json/new?about:blank',method='PUT')
tab=json.load(opener.open(req));ws=websocket.create_connection(tab['webSocketDebuggerUrl'],timeout=12,suppress_origin=True)
sequence=0;errors=[];checks=[]
def call(method,params=None):
    global sequence
    sequence+=1;wanted=sequence;ws.send(json.dumps({'id':wanted,'method':method,'params':params or {}}))
    while True:
        item=json.loads(ws.recv())
        if item.get('method')=='Runtime.exceptionThrown':errors.append(item['params'])
        if item.get('id')==wanted:
            if 'error' in item:raise RuntimeError(item['error'])
            return item.get('result',{})
def js(expression):
    result=call('Runtime.evaluate',{'expression':expression,'awaitPromise':True,'returnByValue':True})
    if 'exceptionDetails' in result:raise RuntimeError(result['exceptionDetails'])
    return result.get('result',{}).get('value')
def wait(expression):
    result=js('(async()=>{for(let i=0;i<120;i++){if('+expression+')return true;await new Promise(r=>setTimeout(r,50));}return false})()')
    assert result,expression
def check(name,expression):
    assert js(expression),name;checks.append(name)
call('Page.enable');call('Runtime.enable')
call('Emulation.setDeviceMetricsOverride',{'width':1440,'height':1100,'deviceScaleFactor':1,'mobile':False})
call('Page.navigate',{'url':'http://127.0.0.1:4196/'})
wait("document.querySelector('#connection')?.textContent.includes('示例可用')")
js("document.querySelector('#exampleBatch').click();document.querySelector('#run').click()")
wait("document.querySelector('#results')?.hidden===false")
check('all eight examples render with a reviewable task queue',"document.querySelectorAll('#evidence>.review').length===8&&document.querySelectorAll('.task-card').length>0")
js("document.querySelector('.task-card select').value='accepted';document.querySelector('.decision-controls button').click()")
check('adoption recorded',"document.querySelector('.task-status').textContent.endsWith('采纳')")
js("let area=document.querySelector('.task-card textarea');area.value='先确认系统版本，再排查连接';area.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('.task-card select').value='edited';document.querySelector('.decision-controls button').click()")
check('edited adoption requires a reason',"document.querySelector('#message').textContent.includes('原因')")
js("document.querySelector('.decision-controls input').value='先补环境信息';document.querySelector('.decision-controls button').click()")
check('edited adoption retained',"document.querySelector('.task-status').textContent.endsWith('修改后采纳')")
js("document.querySelector('.chart-row').click();document.querySelector('#resetFilter').click()")
check('filtering does not drop edits or decisions',"document.querySelector('.task-card textarea').value==='先确认系统版本，再排查连接'&&document.querySelector('.task-status').textContent.endsWith('修改后采纳')")
js("window.__blob=null;URL.createObjectURL=blob=>{window.__blob=blob;return 'blob:test'};HTMLAnchorElement.prototype.click=function(){};document.querySelector('#downloadCsv').click()")
check('export contains decisions, reasons, edited actions and source references',"(async()=>{const csv=await window.__blob.text();return ['修改后采纳','先补环境信息','先确认系统版本','demo-'].every(v=>csv.includes(v))})()")
js("document.querySelector('#connect').click()")
check('missing deployment config offers honest replay fallback',"document.querySelector('#message').textContent.includes('尚未配置')")
call('Page.captureScreenshot',{'format':'png'})
png=call('Page.captureScreenshot',{'format':'png'})['data'];(scratch/'desktop_replay.png').write_bytes(base64.b64decode(png))
call('Emulation.setDeviceMetricsOverride',{'width':390,'height':844,'deviceScaleFactor':1,'mobile':True})
check('mobile main page has no horizontal overflow',"document.documentElement.scrollWidth<=window.innerWidth")
png=call('Page.captureScreenshot',{'format':'png'})['data'];(scratch/'mobile_replay.png').write_bytes(base64.b64decode(png))
call('Emulation.setDeviceMetricsOverride',{'width':1440,'height':1100,'deviceScaleFactor':1,'mobile':False})
call('Page.navigate',{'url':'http://127.0.0.1:4196/evaluate.html'})
wait("document.querySelectorAll('#sampleList button').length===18")
check('empty evaluation starts without fabricated results',"document.querySelector('#progress').textContent.includes('已完成 0/18')")
js("document.querySelector('#start').click()")
time.sleep(.15)
js("for(const [id,value]of Object.entries({summary:'未给出具体异常',status:'insufficient',action:'追问使用情境和异常现象',missing:'具体异常'}))document.getElementById(id).value=value;document.querySelector('#entryForm').requestSubmit()")
check('manual artifact and elapsed time can be recorded',"document.querySelector('#progress').textContent.includes('已完成 1/18')&&document.querySelector('#elapsed').textContent.includes('已完成')")
js("document.querySelectorAll('#sampleList button')[1].click();document.querySelector('#start').click();document.querySelector('#assist').click()")
wait("location.pathname==='/'&&document.querySelector('#text')?.value.length>0")
check('assisted sample transfers exact review into main workspace',"document.querySelector('#message').textContent.includes('已载入验证样本')")
call('Page.navigate',{'url':'http://127.0.0.1:4196/evaluate.html'})
wait("document.querySelector('#sampleTitle')?.textContent==='eval-02'")
check('timer survives navigation and includes workspace waiting',"document.querySelector('#elapsed').textContent.includes('计时中')")
samples=json.loads((root/'data/evaluation_samples.json').read_text(encoding='utf-8'))['records'];sample=samples[1]
fixture={'mode':'实时分析 · 测试替身（非真实模型）','results':[{**sample,'status':'insufficient','summary':'未提供具体异常','issues':[],'actions':[],'missing_info':['异常现象'],'triage':{'role':'客服'}}],'usage':{'total_tokens':11},'request_seconds':.1}
fixture_path=scratch/'test-only-import.json';fixture_path.write_text(json.dumps(fixture,ensure_ascii=False),encoding='utf-8')
doc=call('DOM.getDocument');input_node=call('DOM.querySelector',{'nodeId':doc['root']['nodeId'],'selector':'#importResult'})['nodeId'];call('DOM.setFileInputFiles',{'nodeId':input_node,'files':[str(fixture_path)]})
wait("document.querySelector('#feedback')?.textContent.startsWith('已导入')")
check('live-result import fills editable artifact without auto-scoring',"document.querySelector('#summary').value==='未提供具体异常'&&document.querySelector('#quality_problem').value==='unassessed'")
call('Emulation.setDeviceMetricsOverride',{'width':390,'height':844,'deviceScaleFactor':1,'mobile':True})
check('mobile evaluation page has no horizontal overflow',"document.documentElement.scrollWidth<=window.innerWidth")
assert not errors,errors
result={'passed':len(checks),'checks':checks,'runtime_errors':0,'provider_calls':0,'note':'Synthetic import only, not a real evaluation outcome. Dedicated local browser profile.'}
(scratch/'browser_smoke.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(result,ensure_ascii=False,indent=2))
call('Page.close');ws.close()
