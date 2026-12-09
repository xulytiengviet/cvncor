/* SPDX-License-Identifier: MIT | Copyright 2026 Long Ngo */
importScripts('runtime.js?v=0301');
const R=CVNCorRuntime;
let loaded=null,pack=R.buildIndex(R.SEED),config=0;
self.onmessage=async({data:d})=>{
 try{
  if(d.type==='init'){try{loaded=await R.loadModel(new URL('models/',self.location.href));pack=loaded.publicPack;self.postMessage({type:'ready',config,mode:pack.mode,forms:pack.forms,keys:pack.keys});}catch(e){self.postMessage({type:'ready',config,mode:'seed',forms:pack.forms,keys:pack.keys,error:String(e.message||e)});}return;}
  if(d.type==='configure'){config=d.config;pack=d.rows?R.buildIndex(d.rows,loaded?.stats||null,'canonical'):loaded?.publicPack||R.buildIndex(R.SEED);self.postMessage({type:'ready',config,mode:pack.mode,forms:pack.forms,keys:pack.keys,weighted:!!pack.stats});return;}
  if(d.type==='restore'&&d.config===config){const start=performance.now(),r=R.solve(d.text,pack,d.options);r.ms=performance.now()-start;self.postMessage({type:'result',id:d.id,config,result:r});}
 }catch(e){self.postMessage({type:'error',id:d.id??null,config:d.config??config,error:String(e.message||e)});}
};
