'use strict';
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const {makeCore,createEngine,strip}=require('../src/core.cjs');
const [hp,viet,hpSus,vietSus,conv,out='reference/core.json']=process.argv.slice(2);
if(!conv)throw Error('Usage: node tools/refine.cjs HP.json Viet.txt HP-suspects.csv Viet-suspects.csv converter.cjs [output]');
const read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'');
const lines=p=>read(p).split(/\r?\n/).filter(x=>x.trim());
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const rows=JSON.parse(read(hp)).muc_tu;
if(!Array.isArray(rows)||new Set(rows.map(r=>r.id)).size!==rows.length||rows.some(r=>!/^hp:\d+$/.test(r.id)||typeof r.tu!=='string'))throw Error('Invalid HP records');
const suspectLines=lines(hpSus);if(!suspectLines[0]?.startsWith('id,tu,'))throw Error('HP suspect CSV header');
const excludedIds=suspectLines.slice(1).map(l=>/^hp:\d+(?=,)/.exec(l)?.[0]).filter(Boolean);
const excluded=new Set(excludedIds), rowIds=new Set(rows.map(r=>r.id));
if(excludedIds.length!==excluded.size||excludedIds.some(id=>!rowIds.has(id)))throw Error('Invalid HP suspect IDs');
const vietWords=lines(viet).map(x=>x.trim().normalize('NFC'));const vietSet=new Set(vietWords);
const ambiguityLines=lines(vietSus);if(!ambiguityLines[0]?.startsWith('no_tone_key,count,'))throw Error('Viet ambiguity CSV header');
// Ambiguity is not an OCR error. Preserve all eligible alternatives.
const converter=require(path.resolve(conv));
const base=makeCore(rows,converter,{excludedIds,vietWords});
const named=/^(?:\([^)]{1,40}\)\s*[.,;]?\s*)*(?:tên riêng|tên một vị phật|tên một nước|tên một quốc gia|tên một tỉnh|tên một thành phố|tên một con sông|tên một người|viết tắt của|kí hiệu của|ký hiệu của)\b/iu;
// Only explicit signals; absence is not proof of common-word status.
const excludedNameIds=new Set(rows.filter(r=>(r.nghia||[]).some(d=>typeof d==='string'&&named.test(d))).map(r=>r.id));
const filteredRows=rows.filter(r=>!excludedNameIds.has(r.id));
const candidates=makeCore(filteredRows,converter,{excludedIds,vietWords});
const strict=candidates.entries.filter(e=>e.corroborated);
const single=candidates.entries.filter(e=>!e.corroborated);
const candidateSet=new Set(candidates.entries.map(e=>e.text));
const acceptedIds=new Set(strict.flatMap(e=>e.ids));
const review=rows.filter(r=>!acceptedIds.has(r.id)).map(r=>({id:r.id,text:r.tu,flags:r.flags||[],reason:excludedNameIds.has(r.id)?'EXPLICIT_SCOPE_SIGNAL':excluded.has(r.id)||r.flags?.length?'OCR_REVIEW':candidateSet.has(r.tu)?'SINGLE_SOURCE':'FORMAT_OR_CODEC_OR_UNSUPPORTED',viet:vietSet.has(r.tu)}));
const disposition={};for(const r of review)disposition[r.reason]=(disposition[r.reason]||0)+1;
if(acceptedIds.size+review.length!==rows.length)throw Error('HP accounting mismatch');
const core={...candidates,entries:strict,stats:{...candidates.stats,unique:strict.length,lexicalCount:strict.filter(e=>e.tier!=='syllable').length,syllableFallback:strict.filter(e=>e.tier==='syllable').length,corroborated:strict.length},provenance:{policy:'strict-dual-evidence-v2',sha256:Object.fromEntries([['hp',hp],['viet',viet],['hpSus',hpSus],['vietSus',vietSus],['converter',conv]].map(([k,p])=>[k,sha(p)])),converterAudit:converter.audit()}};
const engine=createEngine(core), opts={assumeCommonText:true};
const groups={ascii:new Map(),cvss:new Map()};
for(const e of strict){if(strip(e.text)!==e.ascii)throw Error('ASCII mismatch');const p=engine.encode(e.text,opts);if(p.status!=='ENCODED'||engine.decode(p,opts).text!==e.text||engine.deaccent(e.text,opts).text!==e.ascii)throw Error('roundtrip: '+e.id);for(const [i,w] of e.text.split(' ').entries()){for(const [mode,key] of [['ascii',strip(w)],['cvss',e.cvss.split(' ')[i]]]){if(!groups[mode].has(key))groups[mode].set(key,new Set());groups[mode].get(key).add(w);}}}
const audit={policy:core.provenance.policy,hpRows:rows.length,hpDistinctHeadwords:new Set(rows.map(r=>r.tu)).size,hpFlagged:rows.filter(r=>r.flags?.length||excluded.has(r.id)).length,vietRows:vietWords.length,vietUnique:vietSet.size,vietAmbiguityRows:ambiguityLines.length-1,explicitScopeRows:excludedNameIds.size,previousUnits:base.entries.length,strictUnits:strict.length,strictLexical:core.stats.lexicalCount,strictSyllableFallback:core.stats.syllableFallback,singleSourceUnits:single.length,hpAcceptedRows:acceptedIds.size,reviewRows:review.length,reviewByReason:disposition,reviewCorroboratedRows:review.filter(r=>r.viet).length,vietOnlyNotInCandidateCore:[...vietSet].filter(w=>!candidateSet.has(w)).length,syllableKeys:Object.fromEntries(Object.entries(groups).map(([k,m])=>[k,{keys:m.size,ambiguous:[...m.values()].filter(s=>s.size>1).length}])),roundtripPassed:strict.length,provenance:core.provenance};
const dir=path.dirname(out);fs.mkdirSync(dir,{recursive:true});
const write=(p,o)=>fs.writeFileSync(p,JSON.stringify(o,null,2)+'\n');
write(out,core);write(path.join(dir,'audit-v2.json'),audit);write(path.join(dir,'review-v2.json'),{singleSource:single,headwords:review});write(path.join(dir,'viet-unpromoted.json'),[...vietSet].filter(w=>!candidateSet.has(w)).sort());console.log(JSON.stringify(audit,null,2));
