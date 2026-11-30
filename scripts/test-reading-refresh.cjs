const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const detail=(id,open)=>({id,open,getAttribute:()=>null,querySelector:()=>({textContent:id,getAttribute:()=>null})});
let nodes=[detail('a',true),detail('b',false)];const scroll={scrollTop:420,scrollLeft:0,isConnected:true};const root={querySelectorAll:s=>s==='details'?nodes:[]};
const ctx=vm.createContext({document:{querySelector:()=>root,scrollingElement:scroll,getElementById:()=>null},Map});
const src=fs.readFileSync('public/auto-refresh.js','utf8');vm.runInContext(src.slice(src.indexOf('function siteDetailEntries'),src.indexOf('async function siteAutoRefresh')),ctx);
ctx.draw=()=>{nodes=[detail('new',false),detail('b',true),detail('a',false)];scroll.scrollTop=0;};vm.runInContext('sitePreserveView(draw)',ctx);assert.equal(nodes[2].open,true);assert.equal(nodes[1].open,false);assert.equal(nodes[0].open,false);assert.equal(scroll.scrollTop,420);
console.log('PASS: disclosures and scrolling survive explicit refresh');
