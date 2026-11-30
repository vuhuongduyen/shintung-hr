import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const source=fs.readFileSync('public/car-shared.js','utf8');
function client(local,reply){const calls=[],writes=[],paints=[],nodes=new Map(),node=()=>({style:{},hidden:false,append(){},replaceChildren(){},before(el){nodes.set('#'+el.id,el);},querySelector(){return null;}});nodes.set('#content',node());nodes.set('#modal',{open:false});nodes.set('.demobar>span',node());const ctx=vm.createContext({state:structuredClone(local),page:'overview',carWorkspaceRoutes:['overview','cars','assigned'],window:{addEventListener(){}},location:{hash:''},localStorage:{getItem:()=>JSON.stringify(local),setItem:(...args)=>writes.push(args)},document:{visibilityState:'visible',createElement:node,addEventListener(){}},$:key=>nodes.get(key),fetch:async url=>{calls.push(url);return {ok:true,json:async()=>structuredClone(reply)};},accountRequest:async()=>({users:[]}),projectSharedDirectory(){},refreshSignInbox(){},render(){paints.push(1);},head:(title,body)=>title+' '+body,carVisibleToAccount:()=>true,openCarReturn(){},editReport(){},newCar(){},signReportDemo(){},toast(){},rulePages:[],ruleTable(){},reportDraft:null,setInterval(){},queueMicrotask,ensureAssessmentSample(){},ensureCarReturnExample(){},ensureRewardWorkflowDemos(){},ensureMultiCarReviewDemo(){},loadCar177Sample(){},completeCar177Report(){},initializeSubmissionRules(){},checkSubmissionReminders(){},checkMonitoringReminders(){},recordMailHistoryMetadata(){},migrateRewardBoardPolicy(){}});vm.runInContext(source,ctx);return {ctx,calls,writes,nodes,paints};}
const local=title=>({cars:[{id:193,title}],reviews:[],rewards:[],rewardBatches:[],rewardHistory:[],mails:[],admin:{users:[],departments:[],logs:[]},last:193});
test('different browser-local CAR 193 packets render the same server CAR and never overwrite legacy source on load',async()=>{const canonical={...local('Nguồn ChatGPT'),fullCarPractice:null},reply={initialized:true,data:canonical,revision:3,actor:{id:'owner',email:'o@test'},manager:true,canInitialize:true};const a=client(local('Chrome riêng'),reply),b=client(local('ChatGPT riêng'),reply);await new Promise(setImmediate);assert.equal(a.ctx.state.cars[0].title,'Nguồn ChatGPT');assert.equal(b.ctx.state.cars[0].title,'Nguồn ChatGPT');assert.equal(a.writes.length,0);assert.equal(b.writes.length,0);assert(a.calls.every(url=>url.endsWith('/bootstrap')));assert.equal(vm.runInContext('carLegacyPacket.cars[0].title',a.ctx),'Chrome riêng');});
test('before source cutover the local packet is retained, not shown as common data and never imported automatically',async()=>{const c=client(local('Gốc chưa chuyển'),{initialized:false,revision:0,data:null,canInitialize:true,actor:{id:'owner'},manager:true});await new Promise(setImmediate);assert.equal(c.ctx.state.cars.length,0);assert.equal(c.writes.length,0);assert(c.calls.every(url=>url.endsWith('/bootstrap')));assert.match(c.nodes.get('#content').innerHTML,/chưa chuyển dữ liệu gốc/);assert.equal(vm.runInContext('carLegacyPacket.cars[0].title',c.ctx),'Gốc chưa chuyển');});

test('timer and focus do not redraw reading screens; new CAR data is adopted exactly once on navigation',async()=>{
 const reply={initialized:true,revision:1,actor:{id:'HR'},manager:true,data:local('old')};
 const {ctx,paints}=client(local('demo'),reply);
 await new Promise(setImmediate);
 const initial=paints.length;
 await Promise.all([ctx.carSharedReload(),ctx.carSharedReload()]);
 assert.equal(paints.length,initial);
 reply.revision=2;reply.data.cars[0].title='updated';await ctx.carSharedReload();
 assert.equal(paints.length,initial);assert.equal(ctx.state.cars[0].title,'old');
 ctx.carSharedUseLatest();assert.equal(ctx.state.cars[0].title,'updated');assert.equal(paints.length,initial);
 reply.revision=3;reply.manager=false;reply.data.cars=[];await ctx.carSharedReload();
 assert.equal(ctx.state.cars.length,0);assert.equal(paints.length,initial+1);
});
