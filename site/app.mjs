import {DATA,solve,indexCore} from './engine.mjs';
const $=id=>document.getElementById(id);let index=DATA;
const nfc=s=>String(s??'').normalize('NFC');
function countInput(){$('charCount').textContent=$('input').value.length+'/600 ký tự';}
const ns='http://www.w3.org/2000/svg';
function svgEl(name,attrs,text){const e=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=nfc(text);return e}
function draw(r){
 const root=$('graph');root.replaceChildren();if(!r.cols){root.textContent=r.reason;return}
 const W=138,H=60,top=46,max=Math.max(...r.cols.map(c=>c.length)),width=32+W*r.cols.length,height=top+H*max+25;
 const svg=svgEl('svg',{viewBox:'0 0 '+width+' '+height,width,height,role:'img','aria-label':'Lattice: '+r.text});root.append(svg);
 const defs=svgEl('defs',{}),marker=svgEl('marker',{id:'arr',markerWidth:8,markerHeight:8,refX:7,refY:3,orient:'auto'});marker.append(svgEl('path',{d:'M0,0 L7,3 L0,6 Z',fill:'#9d2827'}));defs.append(marker);svg.append(defs);
 const x=i=>16+i*W,y=j=>top+j*H;
 const total=r.cols.slice(1).reduce((a,c,i)=>a+c.length*r.cols[i].length,0);
 if(total<=4000)for(let i=0;i<r.cols.length-1;i++)for(let j=0;j<r.cols[i].length;j++)for(let k=0;k<r.cols[i+1].length;k++)svg.append(svgEl('line',{x1:x(i)+102,y1:y(j)+24,x2:x(i+1),y2:y(k)+24,stroke:'#967e5d','stroke-opacity':.14}));
 for(let i=0;i<r.cols.length-1;i++)svg.append(svgEl('line',{x1:x(i)+102,y1:y(r.path[i])+24,x2:x(i+1)-3,y2:y(r.path[i+1])+24,stroke:'#9d2827','stroke-width':2.6,'marker-end':'url(#arr)'}));
 r.cols.forEach((col,i)=>{svg.append(svgEl('text',{x:x(i)+51,y:26,'text-anchor':'middle',fill:'#235a64','font-size':13,'font-family':'monospace'},r.words[i]));col.forEach(([w,c],j)=>{const active=r.path[i]===j,box=svgEl('g',{});box.append(svgEl('rect',{x:x(i),y:y(j),width:102,height:48,rx:6,fill:active?'#f7e6db':'#fffaf0',stroke:active?'#9d2827':'#d2bfa1','stroke-width':active?2:1}),svgEl('text',{x:x(i)+51,y:y(j)+19,'text-anchor':'middle',fill:active?'#9d2827':'#30271f','font-size':14,'font-weight':active?700:400},w),svgEl('text',{x:x(i)+51,y:y(j)+37,'text-anchor':'middle',fill:'#235a64','font-size':10,'font-family':'monospace'},c));box.append(svgEl('title',{},w+' · '+c));svg.append(box)})});
}
let last=null,composing=false,drawFrame=null;
const labels={SUGGESTION:'GỢI Ý',UNIQUE_IN_DEMO:'DUY NHẤT TRONG TẬP',ABSTAIN:'GIỮ NGUYÊN',EMPTY:'CHƯA CÓ DỮ LIỆU'};
function details(r){
 if(!$('technical').open)return;
 if(!r){$('graph').textContent='Đang xử lý…';$('metrics').replaceChildren();$('gates').replaceChildren();$('status').textContent='';$('note').textContent='';$('code').textContent='—';return}
 draw(r);$('code').textContent=r.code||'—';$('status').textContent=labels[r.status]||r.status;$('status').className=r.status==='UNIQUE_IN_DEMO'?'ok':'warn';$('metrics').replaceChildren();$('gates').replaceChildren();
 $('note').textContent=r.reason||(r.sample?'Câu mẫu có ngoại lệ tiếng Việt. ':'')+'Điểm là heuristic; không phải độ tin cậy.';
 if(r.cols){for(const t of ['Ứng viên: '+r.cols.reduce((a,c)=>a+c.length,0),'Chuyển tiếp: '+r.comparisons,'Điểm: '+r.score.toFixed(2),'Margin: '+(r.margin===null?'—':r.margin.toFixed(2)),'Giải mã: '+r.ms.toFixed(1)+' ms']){const s=document.createElement('span');s.className='metric';s.textContent=t;$('metrics').append(s)}}
 (r.gates||[0,0,0]).forEach((g,i)=>{const s=document.createElement('span');s.className='gate '+(g===1?'ok':'warn');s.textContent='K'+(i+1)+' · '+(g===1?'PASS':'CHƯA XÁC NHẬN');$('gates').append(s)})
}
function show(r){
 last=r;countInput();const panel=$('output').closest('.result-panel');panel.dataset.state=r.status;
 $('output').textContent=r.status==='EMPTY'?'Kết quả sẽ xuất hiện tại đây.':r.status==='ABSTAIN'?r.text:nfc(r.text);
 $('liveMessage').textContent=r.status==='EMPTY'?'':r.status==='ABSTAIN'?'Giữ nguyên đầu vào — '+r.reason:r.status==='SUGGESTION'?(r.margin===0?'Có nhiều đường đồng điểm. Đây là một gợi ý, hãy kiểm tra lại.':'Gợi ý từ tập dữ liệu đang nạp · không bảo đảm đúng ý định.'):'Một đường trong tập ứng viên hiện tại · không bảo đảm đúng ý định.';
 $('alternative').textContent=r.alternative?'Phương án khác: '+nfc(r.alternative):'';
 $('copyOutput').disabled=r.status==='EMPTY'||r.status==='ABSTAIN';$('copyOutput').textContent='Sao chép';$('lambdaVal').textContent=$('lambda').value;refreshDetails();
}
function render(){
 if(composing)return;
 const input=$('input').value;if(!input.trim()){show({status:'EMPTY',text:'',reason:'Chưa nhập câu.'});return}
 const start=performance.now();try{const r=solve(input,index,Number($('lambda').value),$('context').value,$('assert').checked);r.ms=performance.now()-start;show(r)}catch{show({status:'ABSTAIN',text:input,reason:'Không thể xử lý dữ liệu hiện tại.'})}
}
// Publish the result synchronously for each committed input event.
 // Defer only the optional, potentially large SVG explanation.
function refreshDetails(){
 if(drawFrame!==null){cancelAnimationFrame(drawFrame);drawFrame=null;}
 if(!$('technical').open)return;
 drawFrame=requestAnimationFrame(()=>{drawFrame=null;details(last);});
}
function onInput(event){
 countInput();
 if(composing||event.isComposing)return;
 render();
}
$('input').addEventListener('input',onInput);
$('input').addEventListener('compositionstart',()=>{composing=true;last=null;$('copyOutput').disabled=true;$('liveMessage').textContent='Đang nhập văn bản…';refreshDetails();});
$('input').addEventListener('compositionend',()=>{composing=false;render();});
$('clear').addEventListener('click',()=>{$('input').value='';render();$('input').focus()});
$('technical').addEventListener('toggle',refreshDetails);for(const id of ['lambda','context','assert'])$(id).addEventListener('input',render);
document.querySelectorAll('[data-example]').forEach(b=>b.addEventListener('click',()=>{$('input').value=b.dataset.example;render();$('input').focus()}));
document.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(nfc($(b.dataset.copy).textContent));b.textContent='Đã sao chép'}catch{b.textContent='Hãy chọn và sao chép thủ công'}}));
$('load').addEventListener('change',async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>40*1024*1024)throw Error('Tệp quá lớn.');index=indexCore(JSON.parse(await f.text()));$('dataset').textContent='Core cục bộ · '+Object.keys(index).length+' khóa';$('loadMessage').textContent='Đã nạp dữ liệu.';render()}catch(err){$('loadMessage').textContent='Không nạp được: '+err.message}});
$('reset').addEventListener('click',()=>{index=DATA;$('load').value='';$('dataset').textContent='Tập minh họa';$('loadMessage').textContent='Đã trở về tập minh họa.';render()});render();
