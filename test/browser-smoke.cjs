'use strict';
// Real Chromium over CDP; no npm dependencies, no external model requests.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'cvncor-chrome-'));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip'};
const server=http.createServer((req,res)=>{try{const url=new URL(req.url,'http://localhost'),rel=url.pathname.replace(/^\/cvncor\/?/,'');if(!url.pathname.startsWith('/cvncor/')){res.writeHead(404).end();return;}const p=path.resolve(root,rel||'index.html');if(!p.startsWith(root+path.sep))throw Error('path');const b=fs.readFileSync(p);res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Length':b.length,'Cache-Control':'no-store'});res.end(b);}catch{res.writeHead(404).end();}});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=20000){const end=Date.now()+ms;let last;do{try{last=await fn();if(last)return last;}catch(e){last=e;}await sleep(100);}while(Date.now()<end);throw Error('Timeout: '+String(last));}
let chrome,ws;
async function run(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const executable=process.env.CHROME_BIN||['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(p=>fs.existsSync(p));assert.ok(executable,'Chromium not installed');
 chrome=spawn(executable,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
 let spawnError;chrome.on('error',e=>spawnError=e);
 const port=await until(()=>{if(spawnError)throw spawnError;return fs.existsSync(path.join(profile,'DevToolsActivePort'))&&fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];});
 const target=await until(async()=>{const a=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();return a.find(x=>x.type==='page');});
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true});});
 let seq=0;const pending=new Map(),exceptions=[];ws.addEventListener('message',ev=>{const m=JSON.parse(ev.data);if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.text);if(m.id&&pending.has(m.id)){const q=pending.get(m.id);pending.delete(m.id);clearTimeout(q.timer);m.error?q.reject(Error(m.error.message)):q.resolve(m.result);}});
 function cmd(method,params={}){return new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timed out'));},10000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));});}
 const ev=async expression=>{const r=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
 const input=async s=>ev("(()=>{const e=document.getElementById('input');e.value="+JSON.stringify(s)+";e.dispatchEvent(new Event('input',{bubbles:true}));return true})()");
 const result=()=>ev("document.getElementById('output')?.textContent||''");
 const status=()=>ev("document.getElementById('runtimeStatus')?.textContent||''");
 await cmd('Runtime.enable');await cmd('Network.enable');await cmd('Network.setBlockedURLs',{urls:['https://fonts.googleapis.com/*','https://fonts.gstatic.com/*']});await cmd('Page.navigate',{url:origin+'/cvncor/'});
 await until(async()=>await status()==='Mô hình bigram đã nạp và kiểm chứng.',30000);
 await until(async()=>await result()==='Sáng nay, tôi đang đi học tiếng Việt.');
 console.log('PASS: initial sample and full model loaded under /cvncor/');
 for(const [s,out] of [['toi yeu tieng viet','tôi yêu tiếng việt'],['toi dang lam viec','tôi đang làm việc'],['chung ta can bao ve moi truong','chúng ta cần bảo vệ môi trường'],['toi dang di xyz','tôi đang đi xyz'],['toi 123','toi 123']]){
  await input(s);await until(async()=>await result()===out);if(s.includes('xyz'))await until(async()=>await ev("document.getElementById('liveMessage').textContent.includes('xyz')"));
 }
 console.log('PASS: ordinary sentences, partial result and out-of-scope preservation');
 await input('toi dang di hoc');await input('toi rat vui');await input('toi dang doc sach');await until(async()=>await result()==='tôi đang đọc sách');
 await ev("document.getElementById('clear').click()");await until(async()=>await result()==='Kết quả sẽ xuất hiện tại đây.');
 console.log('PASS: revision guard and clear');
 await cmd('Emulation.setDeviceMetricsOverride',{width:360,height:800,deviceScaleFactor:2,mobile:true});
 await input('Sang nay, Toi dang di hoc tieng Viet');await until(async()=>await result()==='Sáng nay, Tôi đang đi học tiếng Việt');
 assert.equal(await ev("document.documentElement.scrollWidth<=innerWidth+1"),true);
 await ev("document.getElementById('technical').open=true");await until(async()=>await ev("document.getElementById('graph').querySelector('svg')!==null"));assert.equal(await ev("document.documentElement.scrollWidth<=innerWidth+1"),true);
 console.log('PASS: mobile 360px and optional lattice');
 assert.deepEqual(exceptions,[]);console.log('PASS: no uncaught runtime errors');
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{try{ws?.close();}catch{}chrome?.kill('SIGTERM');server.close();setTimeout(()=>{try{fs.rmSync(profile,{recursive:true,force:true});}catch{}},200).unref();});
