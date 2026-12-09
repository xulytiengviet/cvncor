'use strict';
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const raw=fs.readFileSync(process.argv[2]||'reference/core.json');
const core=JSON.parse(raw);
if(core.schema!=='cvncor/1'||!Array.isArray(core.entries))throw Error('Invalid core schema');
const root=s=>s.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/gu,'').normalize('NFC');
const ascii=s=>s.normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').replace(/Đ/g,'D').normalize('NFC');
const forms=new Set(),roots=new Set(),keys=new Set(),codes=new Map(),entries=new Set();
let lexical=0,fallback=0,tokens=0;
for(const e of core.entries){
 if(typeof e.text!=='string'||typeof e.cvss!=='string'||e.text!==e.text.normalize('NFC')||e.ascii!==ascii(e.text)||entries.has(e.text))throw Error('Invalid or duplicate entry');
 entries.add(e.text);if(e.tier==='syllable')fallback++;else lexical++;
 const ws=e.text.split(' '),cs=e.cvss.split(' ');
 if(ws.length!==cs.length||ws.some(w=>!w)||cs.some(c=>!c))throw Error('Invalid alignment');
 for(let i=0;i<ws.length;i++){const w=ws[i],c=cs[i];forms.add(w);roots.add(root(w));keys.add(ascii(w));if(!codes.has(c))codes.set(c,new Set());codes.get(c).add(w);tokens++;}
}
console.log(JSON.stringify({schema:'cvncor/syllable-audit/1',coreSha256:createHash('sha256').update(raw).digest('hex'),policy:core.provenance?.policy??null,sourceHashes:core.provenance?.sha256??null,referenceUnits:entries.size,lexicalEntries:lexical,supplementalSyllables:fallback,syllableOccurrences:tokens,distinctUnicodeSyllables:forms.size,distinctToneNeutralRoots:roots.size,distinctAsciiKeys:keys.size,distinctCvssKeys:codes.size,ambiguousCvssKeys:[...codes.values()].filter(s=>s.size>1).length,rootDefinition:'NFD; remove five Vietnamese tone marks only; NFC; preserve vowel quality and đ. Observed corpus subset, not full CVNSS4.0 inventory.'},null,2));
