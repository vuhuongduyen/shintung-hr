import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../../public/employee-evaluation.js',import.meta.url),'utf8');
const loadCode=source.slice(source.indexOf("render=function(){document.body.classList.toggle('hr-workspace'"),source.indexOf('\nfunction hrOwnWorkCount'));
const snapshot=id=>({session:{user:{id},mode:{}},data:{cases:[],signature:null}});
function client(){
 const nodes=new Map(),calls=[];let renders=0,resolve,reject;const el=()=>({innerHTML:'',textContent:'',classList:{toggle(){}},open:false});
 nodes.set('#content',el());
 const context={window:{},document:{body:{classList:{toggle(){}}},activeElement:null,addEventListener(){}},Date,Error,Promise,page:'employeeEvaluation',adminTab:'users',renderBeforeEmployeeEvaluation(){},renderWorkspaceNav:()=>'',head:()=>'',esc:String,hrMyTasks:()=>[],openHrReview(){},hrApi(path){calls.push(path);return new Promise((ok,fail)=>{resolve=ok;reject=fail;});},renderHrContent(){renders++;nodes.get('#content').innerHTML='cached table';},$:key=>{if(!nodes.has(key))nodes.set(key,el());return nodes.get(key);}};
 vm.createContext(context);vm.runInContext("let hrView='cases',hrData=null,hrSession=null,hrOpenCase=null,hrDirectOnLoad=false,hrLoadPending=null,hrLoadGeneration=0,hrUpdatedAt=0,hrRefreshing=false,hrRefreshError='';\n"+loadCode,context);
 const run=code=>vm.runInContext(code,context);return {run,calls,nodes,get renders(){return renders;},resolve:result=>resolve(result),reject:error=>reject(error),seed(){context.seedValue=snapshot('A');run('hrSession=seedValue.session;hrData=seedValue.data;hrUpdatedAt=Date.now();window.hrAccountIdentity="A";');}};
}
test('switching menus reuses an authorized in-memory snapshot immediately without a new request inside freshness window',()=>{const c=client();c.seed();c.run('render()');assert.equal(c.renders,1);assert.equal(c.calls.length,0);assert.equal(c.nodes.get('#content').innerHTML,'cached table');});
test('stale view stays visible while one shared request refreshes it, then adopts fresh data',async()=>{const c=client();c.seed();c.run('hrUpdatedAt=0;render()');assert.equal(c.renders,1);assert.deepEqual(c.calls,['bootstrap']);const pending=c.run('hrLoadPending');assert.equal(c.run('hrLoadGeneration'),1);c.run('render()');assert.equal(c.calls.length,1);c.resolve(snapshot('A'));await pending;assert.equal(c.renders,2);assert.equal(c.run('hrRefreshError'),'');});
test('transient network failure retains the previous table with a stale-data notice; loss of permission clears it',async()=>{const c=client();c.seed();c.run('render()');let pending=c.run('hrLoad()');c.reject(Error('offline'));await pending;assert.equal(c.run('hrData!==null'),true);assert.match(c.nodes.get('#hrSnapshotStatus').textContent,/lần cập nhật/);pending=c.run('hrLoad()');c.reject(Object.assign(Error('FORBIDDEN'),{status:403}));await pending;assert.equal(c.run('hrData'),null);assert.match(c.nodes.get('#content').innerHTML,/FORBIDDEN/);});
test('account changes discard old snapshot and late responses cannot restore it',async()=>{const c=client();c.seed();const pending=c.run('hrLoad()');// The old request belongs to A.
 c.run('page="overview";hrObserveAccount("B")');assert.equal(c.run('hrData'),null);c.resolve(snapshot('A'));await pending;assert.equal(c.run('hrData'),null);assert.equal(c.run('window.hrAccountIdentity'),'B');});
test('background updates do not replace open edit dialogs',async()=>{const c=client();c.seed();c.run('render()');c.nodes.set('#modal',{open:true});const pending=c.run('hrLoad()');c.resolve(snapshot('A'));await pending;assert.equal(c.renders,1);});
