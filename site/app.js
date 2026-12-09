/* SPDX-License-Identifier: MIT | Copyright 2026 Long Ngo */
(function(){
'use strict';
const $=id=>document.getElementById(id),R=globalThis.CVNCorRuntime;
if(!R){$('liveMessage').textContent='Lỗi khởi động bộ khôi phục. Hãy tải lại trang (Ctrl+F5).';return;}
const nfc=s=>String(s??'').normalize('NFC');
function countInput(){$('charCount').textContent=$('input').value.length+'/600 ký tự';}
const ns='http://www.w3.org/2000/svg';
function svgEl(name,attrs,text){const e=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=nfc(text);return e}
function draw(r){
 const root=$('graph');root.replaceChildren();if(!r?.cols){root.textContent=r?.reason||'Chưa có dữ liệu.';return}if(r.cols.length>32||r.cols.reduce((n,c)=>n+c.length,0)>1200){root.textContent='Ma trận quá lớn để vẽ; đường đi vẫn được tính đầy đủ.';return}
 const W=138,H=60,top=46,max=Math.max(...r.cols.map(c=>c.length)),width=32+W*r.cols.length,height=top+H*max+25;
 const svg=svgEl('svg',{viewBox:'0 0 '+width+' '+height,width,height,role:'img','aria-label':'Lattice: '+r.text});root.append(svg);
 const defs=svgEl('defs',{}),marker=svgEl('marker',{id:'arr',markerWidth:8,markerHeight:8,refX:7,refY:3,orient:'auto'});marker.append(svgEl('path',{d:'M0,0 L7,3 L0,6 Z',fill:'#9d2827'}));defs.append(marker);svg.append(defs);
 const x=i=>16+i*W,y=j=>top+j*H;
 const total=r.cols.slice(1).reduce((a,c,i)=>a+c.length*r.cols[i].length,0);
 if(total<=4000)for(let i=0;i<r.cols.length-1;i++)for(let j=0;j<r.cols[i].length;j++)for(let k=0;k<r.cols[i+1].length;k++)svg.append(svgEl('line',{x1:x(i)+102,y1:y(j)+24,x2:x(i+1),y2:y(k)+24,stroke:'#967e5d','stroke-opacity':.14}));
 for(let i=0;i<r.cols.length-1;i++)svg.append(svgEl('line',{x1:x(i)+102,y1:y(r.path[i])+24,x2:x(i+1)-3,y2:y(r.path[i+1])+24,stroke:'#9d2827','stroke-width':2.6,'marker-end':'url(#arr)'}));
 r.cols.forEach((col,i)=>{svg.append(svgEl('text',{x:x(i)+51,y:26,'text-anchor':'middle',fill:'#235a64','font-size':13,'font-family':'monospace'},r.words[i]));col.forEach(([w,c],j)=>{const active=r.path[i]===j,box=svgEl('g',{});box.append(svgEl('rect',{x:x(i),y:y(j),width:102,height:48,rx:6,fill:active?'#f7e6db':'#fffaf0',stroke:active?'#9d2827':'#d2bfa1','stroke-width':active?2:1}),svgEl('text',{x:x(i)+51,y:y(j)+19,'text-anchor':'middle',fill:active?'#9d2827':'#30271f','font-size':14,'font-weight':active?700:400},w),svgEl('text',{x:x(i)+51,y:y(j)+37,'text-anchor':'middle',fill:'#235a64','font-size':10,'font-family':'monospace'},c));box.append(svgEl('title',{},w+' · '+c));svg.append(box)})});
}

let worker=null,ready=false,initialized=false,revision=0,config=0,inflight=null,queued=null,last=null,frame=null,composing=false,localRows=null,fallback=null,fallbackLoading=false,mode='seed',weighted=false,workerError='',bootTimer=null,loadRevision=0;
const seed=R.buildIndex(R.SEED);
const labels={SUGGESTION:'GỢI Ý',PARTIAL:'GỢI Ý MỘT PHẦN',ABSTAIN:'GIỮ NGUYÊN',EMPTY:'CHƯA CÓ DỮ LIỆU'};
function explain(){
 if(frame!==null)cancelAnimationFrame(frame);frame=null;if(!$('technical').open)return;
 frame=requestAnimationFrame(()=>{frame=null;try{draw(last);$('metrics').replaceChildren();$('gates').replaceChildren();$('status').textContent=last?labels[last.status]||last.status:'';$('code').textContent=last?.code||'— (chưa có chuỗi mã đầy đủ)';
 $('note').textContent=last?.reason||'Điểm số mô hình chưa được hiệu chỉnh thành xác suất đúng.';
 if(last?.cols)for(const s of ['Ứng viên: '+last.cols.reduce((n,c)=>n+c.length,0),'Chuyển tiếp: '+last.comparisons,'Điểm: '+last.score.toFixed(2),'Margin: '+(last.margin===null?'—':last.margin.toFixed(2)),'Giải mã: '+last.ms.toFixed(1)+' ms','Mã trùng cần phân biệt: '+last.collisions]){const e=document.createElement('span');e.className='metric';e.textContent=s;$('metrics').append(e);}
 for(const [i,g] of (last?.gates||[0,0,0]).entries()){const e=document.createElement('span');e.className='gate '+(g===1?'ok':'warn');e.textContent='K'+(i+1)+' · '+(g===1?'PASS (phạm vi kiểm tra)':'CHƯA XÁC NHẬN');$('gates').append(e);}
 }catch(e){$('note').textContent='Không vẽ được ma trận: '+e.message;}});}
function show(r){last=r;$('output').closest('.result-panel').dataset.state=r.status;$('output').textContent=r.status==='EMPTY'?'Kết quả sẽ xuất hiện tại đây.':r.status==='ABSTAIN'?r.text:nfc(r.text);
 const tail=r.mode==='seed'?' · tập dự phòng, trọng số minh họa':r.mode==='canonical'&&!weighted?' · trọng số dự phòng':'';
 $('liveMessage').textContent=r.status==='EMPTY'?'':r.status==='ABSTAIN'?'Giữ nguyên đầu vào — '+r.reason:r.status==='PARTIAL'?'Khôi phục một phần. Chưa nhận diện: '+r.unknown.map(x=>x.word).slice(0,12).join(', ')+tail:r.margin!==null&&r.margin<Math.log(2)?'Hai đường có điểm gần nhau; cần đọc lại (ngưỡng heuristic).'+tail:'Gợi ý theo tập đang nạp, không bảo đảm đúng ý định.'+tail;
 if(r.collisions)$('liveMessage').textContent+=' · Có mã CVNSS4.0 trùng; cần ID phân biệt.';
 $('alternative').textContent=r.alternative?'Phương án khác: '+nfc(r.alternative):'';$('copyOutput').disabled=r.status==='EMPTY'||r.status==='ABSTAIN';$('copyOutput').textContent='Sao chép';explain();}
function badge(message=''){ $('dataset').textContent=(mode==='public'?'Web · 6.427 dạng âm tiết':mode==='canonical'?'Core cục bộ · 19.642 đơn vị':'Tập dự phòng · '+seed.forms+' âm tiết');$('runtimeStatus').textContent=message|| (mode==='public'?'Mô hình bigram đã nạp và kiểm chứng.':mode==='canonical'?(weighted?'Core v0.2 đã xác minh · trọng số bigram.':'Core v0.2 đã xác minh · trọng số dự phòng.'):'Đang dùng tập dự phòng; mô hình đầy đủ chưa sẵn sàng.');}
function ticket(){return {type:'restore',id:++revision,config,text:$('input').value,options:{lambda:Number($('lambda').value),context:$('context').value,asserted:$('assert').checked}};}
function valid(t){return t.id===revision&&t.config===config&&!composing&&t.text===$('input').value;}
function sync(t,pack){const start=performance.now();try{const r=R.solve(t.text,pack,t.options);r.ms=performance.now()-start;if(valid(t))show(r);}catch(e){if(valid(t))show({status:'ABSTAIN',text:t.text,reason:e.message,mode:pack.mode});}}
function dispatch(){if(!ready||!worker||inflight||!queued)return;const t=queued;queued=null;inflight=t;try{worker.postMessage(t);}catch(e){workerFailed(e.message);}}
function render(){countInput();$('lambdaVal').textContent=$('lambda').value;if(composing)return;const t=ticket();queued=null;
 if(!t.text.trim()){show({status:'EMPTY',text:'',reason:'Chưa nhập câu.'});return;}
 if(worker&&ready){last=null;$('output').textContent=t.text;$('output').closest('.result-panel').dataset.state='PENDING';$('liveMessage').textContent='Đang tìm đường tối ưu…';$('alternative').textContent='';$('copyOutput').disabled=true;queued=t;explain();dispatch();}
 else if(localRows&&!fallback){last=null;$('output').textContent=t.text;$('liveMessage').textContent='Đang nạp Core cục bộ…';$('copyOutput').disabled=true;explain();}
 else sync(t,fallback||seed);}
function configure(){ready=false;queued=null;revision++;if(worker&&initialized){try{worker.postMessage({type:'configure',config,rows:localRows});}catch(e){workerFailed(e.message);}}else if(!worker){fallback=localRows?R.buildIndex(localRows,fallback?.stats||null,'canonical'):fallbackPublic||seed;mode=fallback.mode;weighted=!!fallback.stats;badge(workerError);render();}}
let fallbackPublic=null;
async function loadFallback(){if(fallbackLoading)return;fallbackLoading=true;try{const m=await R.loadModel(new URL('site/models/',document.baseURI));if(worker)return;fallbackPublic=m.publicPack;fallback=localRows?R.buildIndex(localRows,m.stats,'canonical'):m.publicPack;mode=fallback.mode;weighted=true;badge('Mô hình đã nạp, chế độ tương thích (không có Worker).');render();}catch(e){if(!worker){badge('Không nạp được mô hình: '+e.message+' · vẫn dùng dữ liệu hiện có.');}}finally{fallbackLoading=false;}}
function workerFailed(message){if(bootTimer!==null){clearTimeout(bootTimer);bootTimer=null;}worker?.terminate();worker=null;inflight=null;queued=null;ready=false;initialized=false;workerError='Worker không khả dụng: '+message;fallback=localRows?R.buildIndex(localRows,null,'canonical'):seed;mode=fallback.mode;weighted=false;badge(workerError+' · chế độ tương thích.');render();loadFallback();}
function startWorker(){try{worker=new Worker(new URL('site/worker.js?v=0301',document.baseURI));worker.onerror=e=>workerFailed(e.message||'Lỗi JavaScript');worker.onmessage=({data:d})=>{
 if(d.type==='ready'){if(bootTimer!==null){clearTimeout(bootTimer);bootTimer=null;}const first=!initialized;initialized=true;if(d.config!==config){if(first)configure();return;}ready=true;mode=d.mode;weighted=d.weighted??d.mode==='public';badge(d.error?'Không tải được mô hình: '+d.error+' · vẫn dùng tập dự phòng.':undefined);render();return;}
 if(d.type==='result'){const t=inflight;if(t&&t.id===d.id){inflight=null;if(valid(t))show(d.result);dispatch();}return;}
 if(d.type==='error'){if(d.id!==null){const t=inflight;inflight=null;if(t&&valid(t))show({status:'ABSTAIN',text:t.text,reason:d.error});dispatch();}else workerFailed(d.error);}
 };bootTimer=setTimeout(()=>{if(!initialized)workerFailed('Quá thời gian khởi động');},20000);worker.postMessage({type:'init'});}catch(e){workerFailed(e.message);}}
$('input').addEventListener('input',e=>{if(!e.isComposing)render();});
$('input').addEventListener('compositionstart',()=>{composing=true;revision++;queued=null;last=null;$('copyOutput').disabled=true;$('liveMessage').textContent='Đang nhập văn bản…';explain();});
$('input').addEventListener('compositionend',()=>{composing=false;render();});
$('clear').addEventListener('click',()=>{$('input').value='';render();$('input').focus();});
$('technical').addEventListener('toggle',explain);
for(const id of ['lambda','context','assert'])$(id).addEventListener('input',render);
document.querySelectorAll('[data-example]').forEach(b=>b.addEventListener('click',()=>{$('input').value=b.dataset.example;render();$('input').focus();}));
document.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(nfc($(b.dataset.copy).textContent));b.textContent='Đã sao chép';}catch{b.textContent='Hãy chọn và sao chép thủ công';}}));
$('load').addEventListener('change',async e=>{const seq=++loadRevision;try{const f=e.target.files[0];if(!f)return;if(f.size>40*1024*1024)throw Error('Tệp quá lớn.');$('loadMessage').textContent='Đang kiểm tra SHA-256…';const rows=await R.verifyCore(await f.arrayBuffer());if(seq!==loadRevision)return;localRows=rows;config++;$('loadMessage').textContent='Đã xác minh Core chính thức. Đang lập chỉ mục…';configure();}catch(err){if(seq===loadRevision)$('loadMessage').textContent='Không nạp được: '+err.message;}});
$('reset').addEventListener('click',()=>{loadRevision++;localRows=null;config++;$('load').value='';$('loadMessage').textContent='Đã chọn dữ liệu công khai.';configure();});
badge('Đang khởi động mô hình bigram; kết quả tạm dùng tập dự phòng.');render();startWorker();
})();
