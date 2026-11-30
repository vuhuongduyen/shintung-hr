const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const calls=[],ctx=vm.createContext({console,navs:[['assigned','▣','CAR được giao']],state:{cars:[],rewards:[]},page:'overview',go:(p,f)=>calls.push([p,f]),detail(){},editReport(){},renderWorkspaceNav:()=>'<button data-nav-route="assigned">CAR được giao</button><button data-nav-route="assessments"><span>Phiếu đánh giá</span></button><button data-nav-route="reviews">Review</button>',$:()=>({innerHTML:''})});
const work=fs.readFileSync('public/assessment-work.js','utf8');vm.runInContext(work.slice(0,work.indexOf('function assessmentPage')),ctx);
vm.runInContext(fs.readFileSync('public/car-workspace.js','utf8'),ctx);
for(let status=0;status<6;status++)assert.equal(ctx.carWorkspaceAssessment({status}).mode,'future');
assert.equal(ctx.carWorkspaceAssessment({status:6}).label,'Lập phiếu đánh giá');
assert.equal(ctx.carWorkspaceAssessment({status:6,assessment:{status:'returned'}}).mode,'edit');
assert.equal(ctx.carWorkspaceAssessment({status:6,assessment:{status:'examiner'}}).label,'Đánh giá kết quả và ký');
assert.equal(ctx.carWorkspaceAssessment({status:6,assessment:{status:'director'}}).mode,'edit');
assert.equal(ctx.carWorkspaceAssessment({status:7,assessment:{status:'signed-demo'}}).mode,'view');
assert.equal(ctx.carWorkspaceAssessment({status:7,assessmentCompletedAt:'2026-11-21'}).mode,'view');
ctx.go('assessments');assert.equal(calls[0][0],'assigned');assert.equal(vm.runInContext('carAssignedMode',ctx),'assessment');
const nav=ctx.renderWorkspaceNav();assert.doesNotMatch(nav,/data-nav-route="assessments"/);assert.match(nav,/data-nav-route="assigned"/);assert.match(nav,/data-nav-route="reviews"/);
const c={id:1,status:6,assessment:{status:'examiner'}};const before=JSON.stringify(c);ctx.carWorkspaceAssessment(c);assert.equal(JSON.stringify(c),before);
console.log('Unified CAR workspace: old route redirects, single menu, assessment stage gates, signed view and immutable records passed');

// Render the actual list and exercise the same handlers as the three filter controls.
vm.runInContext(fs.readFileSync('public/continuation-core.js','utf8'),ctx);
const nodes=new Map();
ctx.$=key=>{if(!nodes.has(key))nodes.set(key,{value:''});return nodes.get(key);};
Object.assign(ctx,{head:()=>'',esc:String,code:c=>String(c.id),carCurrentFlow:()=>({}),carVisibleToAccount:c=>!c.hidden});
ctx.state.cars=Object.freeze([
 {id:196,issued:'2026-11-26',status:6,owner:'A'},
 {id:199,issued:'2026-11-28',hidden:true,status:6,owner:'A'},
 {id:197,issuedAt:'2026-11-27T01:00:00Z',status:6,owner:'A'},
 {id:-1,carNumber:'STC-FR-04-05-196-02',issuedAt:'2026-11-27T08:00:00Z',status:0,owner:'B'},
 {id:195,issued:'2026-11-01',assessmentCompletedAt:'2026-11-28',status:7,owner:'A'}
].map(car=>Object.freeze({...car,title:'Test CAR',dept:'Test'})));
vm.runInContext("carAssignedMode='all'; assigned()",ctx);
const rowIds=()=>Array.from(ctx.$('#assignedTable').innerHTML.matchAll(/class="idlink" onclick="detail\((-?\d+)\)/g),m=>Number(m[1]));
assert.deepEqual(rowIds(),[197,-1,196,195]);
ctx.$('#assignee').value='A';ctx.$('#assignee').onchange();
assert.deepEqual(rowIds(),[197,196,195]);
ctx.$('#workStatus').value='assessment';ctx.$('#workStatus').onchange();
assert.deepEqual(rowIds(),[197,196]);
ctx.$('#assignedSearch').value='197';ctx.$('#assignedSearch').oninput();
assert.deepEqual(rowIds(),[197]);
console.log('CAR number order, branches, permissions and combined filters passed');

assert.deepEqual(['171','170-10','9','170-02','170','99','170-01'].sort(ctx.compareCarCodes),['171','170-10','170-02','170-01','170','99','9']);

const accountCar={id:221,status:6,email:'lead@test',examinerEmail:'exam@test',assessment:{status:'examiner'}};
ctx.carSharedReady=true;ctx.carSharedActor={actor:{email:'exam@test'}};
assert.equal(ctx.carWorkspaceAssessment(accountCar).mode,'edit');
ctx.carSharedActor={actor:{email:'other@test'}};
assert.equal(ctx.carWorkspaceAssessment(accountCar).mode,'readonly');
accountCar.assessment.status='director';ctx.carSharedActor.canApproveDirector=true;
assert.equal(ctx.carWorkspaceAssessment(accountCar).label,'TGĐ xem xét và ký');
accountCar.status=7;accountCar.assessment.status='signed-demo';accountCar.assessmentCompletedAt='2026-11-28';
ctx.carSharedActor.canSignReward=true;
assert.equal(ctx.carWorkspaceAssessment(accountCar).mode,'summary');
ctx.state.rewards=[{carId:221,confirmed:true}];
assert.equal(ctx.carWorkspaceAssessment(accountCar).label,'Xem tổng kết đã ký');
