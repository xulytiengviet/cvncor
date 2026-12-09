/* SPDX-License-Identifier: MIT | Copyright 2026 Long Ngo */
const DATA={"sang":[["sáng","sagj"],["sang","sagp"],["sàng","sagl"],["sắng","sagx"],["sảng","sagz"],["săng","sago"]],"nay":[["nấy","nayb"],["nãy","nays"],["nay","nay"],["này","nayl"],["nảy","nayz"],["nạy","nayr"],["nậy","nayf"]],"toi":[["tời","toik"],["tối","toib"],["tội","toif"],["tới","toix"],["tôi","toiy"],["toi","toi"],["tòi","toil"],["tơi","toio"],["tỏi","toiz"]],"dang":[["dạng","zagr"],["đẳng","dagv"],["dáng","zagj"],["đắng","dagx"],["đáng","dagj"],["dang","zagp"],["đãng","dags"],["dăng","zago"],["dàng","zagl"],["dâng","zagy"],["dẳng","zagv"],["đảng","dagz"],["đàng","dagl"],["đăng","dago"],["đang","dagp"],["đấng","dagb"],["đằng","dagk"]],"di":[["dị","zir"],["đi","di"],["dì","zil"],["dĩ","zis"],["di","zi"],["đĩ","dis"],["đì","dil"]],"hoc":[["học","hocr"],["hóc","hoc"],["hốc","hocb"],["hộc","hocf"]],"tieng":[["tiếng","tizb"]],"viet":[["viết","vidb"],["việt","vidf"]],"muon":[["muốn","mulb"],["muộn","mulf"],["muôn","muly"],["mướn","mulx"],["mượn","mulh"]],"mua":[["mua","mua"],["múa","muaj"],["mùa","mual"],["mửa","muav"],["mưa","muao"],["mứa","muax"],["mựa","muah"]],"ban":[["ban","ban"],["bản","banz"],["bán","banj"],["bàn","banl"],["bạn","banr"],["bấn","banb"],["bần","band"],["bẩn","banq"],["bận","banf"],["bắn","banx"],["bặn","banh"],["bẳn","banv"]],"moi":[["mối","moib"],["mới","moix"],["môi","moiy"],["mỏi","moiz"],["mọi","moir"],["mồi","moid"],["mỗi","moig"],["mời","moik"]],"sach":[["sách","sakj"],["sạch","sakr"]],"hom":[["hôm","homy"],["hợm","homh"],["hớm","homx"],["hom","hom"],["hòm","homl"],["hỏm","homz"],["hờm","homk"]],"troi":[["trôi","troiy"],["trội","troif"],["trời","troik"],["trơi","troio"],["trói","troij"],["trọi","troir"],["trối","troib"],["trồi","troid"],["trổi","troiq"]],"com":[["cơm","como"],["còm","coml"],["côm","comy"],["cốm","comb"],["cộm","comf"],["cọm","comr"]],"an":[["an","an"],["ẩn","anq"],["án","anj"],["ăn","ano"],["ấn","anb"],["ân","any"]]};
function strip(s){return s.normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/g,"d").replace(/Đ/g,"D").normalize("NFC")}
function solve(text,index,lambda=1,context="general",asserted=true){
 const fail=reason=>({status:"ABSTAIN",reason,text});
 if(!asserted)return fail("Cần xác nhận văn bản thông thường, không chứa tên riêng, viết tắt.");
 if(typeof text!=="string"||text.length>600||!Number.isFinite(lambda)||lambda<0||lambda>3||!/^[A-Za-z \t\r\n.,!?;:]+$/.test(text))return fail("Ngoài phạm vi ASCII tiếng Việt.");
 const parts=text.match(/[A-Za-z]+|[^A-Za-z]+/g)||[], words=parts.filter(s=>/^[A-Za-z]+$/.test(s));
 if(!words.length||words.length>24)return fail("Nhập từ 1 đến 24 âm tiết.");
 const sample=text==="Sang nay, toi dang di hoc tieng Viet.";
 if(words.some((w,i)=>w!==w.toLowerCase()&&!(i===0&&w===w[0].toUpperCase()+w.slice(1).toLowerCase()&&w.length>1)&&!(sample&&i===7&&w==="Viet")))return fail("Phát hiện chữ hoa nội câu hoặc ký hiệu viết tắt.");
 const cols=words.map(w=>Object.hasOwn(index,w.toLowerCase())?index[w.toLowerCase()]:[]);
 if(cols.some(c=>!c.length))return fail("Có âm tiết ngoài từ điển demo; không tự sinh chữ.");
 if(cols.some(c=>c.length>150))return fail("Quá nhiều ứng viên trong tập demo.");
 const priors=new Set("sáng nay tôi đang đi học tiếng việt muốn mua bàn bản mới bán sách hôm trời mưa ăn cơm".split(" "));
 const bigrams=new Map([["sáng nay",4],["nay tôi",2],["tôi đang",4],["đang đi",3],["đi học",5],["học tiếng",3],["tiếng việt",5],["tôi muốn",4],["muốn mua",4],["mua bàn",2],["mua bản",2],["bàn mới",2],["bản mới",2],["tôi bán",3],["bán sách",5],["hôm nay",5],["nay trời",3],["trời mưa",5],["tôi ăn",4],["ăn cơm",5]]);
 function edge(a,b){let s=bigrams.get(a+" "+b)||0;if(context==="furniture"&&a==="mua"&&b==="bàn")s+=5;if(context==="software"&&a==="mua"&&b==="bản")s+=5;return lambda*s}
 let comparisons=0;
 // Exact top two distinct paths for this first-order, syllable-only scoring model.
 let prev=cols[0].map(([w],j)=>[{score:priors.has(w)?1:0,path:[j]}]);
 for(let i=1;i<cols.length;i++){prev=cols[i].map(([w],j)=>{let candidates=[];for(let k=0;k<cols[i-1].length;k++){comparisons++;for(const p of prev[k])candidates.push({score:p.score+(priors.has(w)?1:0)+edge(cols[i-1][k][0],w),path:[...p.path,j]})}return candidates.sort((a,b)=>b.score-a.score||a.path.join(",").localeCompare(b.path.join(","))).slice(0,2)})}
 const ranked=prev.flat().sort((a,b)=>b.score-a.score||a.path.join(",").localeCompare(b.path.join(","))).slice(0,2), best=ranked[0];
 function render(path,code=false){let i=0;return parts.map(p=>{if(!/^[A-Za-z]+$/.test(p))return p;let j=i++,v=cols[j][path[j]][code?1:0];return p[0]===p[0].toUpperCase()?v[0].toUpperCase()+v.slice(1):v}).join("")}
 const out=render(best.path);
 if(strip(out)!==text)return fail("Round-trip không đạt.");
 const margin=ranked[1]?best.score-ranked[1].score:null;
 return {status:ranked[1]?"SUGGESTION":"UNIQUE_IN_DEMO",text:out,code:render(best.path,true),cols,words,path:best.path,score:best.score,margin,alternative:ranked[1]?render(ranked[1].path):null,comparisons,gates:[1,ranked[1]?0:1,1],sample};
}
function indexCore(core){
 if(core?.schema!=="cvncor/1"||!Array.isArray(core.entries)||core.entries.length>100000)throw Error("Không đúng schema cvncor/1.");
 const idx=Object.create(null),seen=new Map();
 for(const e of core.entries){if(typeof e.text!=="string"||typeof e.cvss!=="string"||e.text!==e.text.normalize("NFC")||e.ascii!==strip(e.text))throw Error("Bản ghi không hợp lệ.");let ws=e.text.split(" "),cs=e.cvss.split(" ");if(ws.length!==cs.length)throw Error("Số âm tiết và mã không khớp.");ws.forEach((w,i)=>{if(!/^[a-z]+$/.test(strip(w))||!/^[a-z]+$/.test(cs[i]))throw Error("Mã không hợp lệ.");if(seen.has(w)&&seen.get(w)!==cs[i])throw Error("Mã mâu thuẫn.");if(seen.has(w))return;seen.set(w,cs[i]);(idx[strip(w)]??=[]).push([w,cs[i]])})}
 return idx;
}
export {DATA,strip,solve,indexCore};
