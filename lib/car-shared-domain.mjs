import {sampleAddress} from './user-directory.mjs';
// Shared CAR data and permissions. Browser simulation IDs never grant server access.
export const collections=['cars','reviews','rewards','rewardBatches','rewardHistory','mails'];
export const email=v=>String(v||'').trim().toLowerCase();
export const clone=v=>JSON.parse(JSON.stringify(v));
export const fail=(ok,message)=>{if(!ok)throw Error(message);};
export const recordKey=(collection,row)=>collection==='rewardHistory'?String(row.id)+':'+String(row.version||0):String(row.id);
export const same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
export const manager=a=>a.isOwner||a.roles?.some(r=>['admin','hr','director'].includes(r));
export function owns(c,a){return email(c?.email)===email(a.email);}
export function participant(c,a){return (c?.reportSigners||[]).some(s=>!s.supervisor&&email(s.email)===email(a.email)&&(!Array.isArray(c.report?.participantIds)||c.report.participantIds.map(String).includes(String(s.id))));}
export function canRead(c,a){return manager(a)||owns(c,a)||(Number(c.status)>1&&participant(c,a))||(c.status===6&&email(c.examinerEmail)===email(a.email));}
export function cleanWorkspace(input){
 fail(input&&Array.isArray(input.cars),'CAR_INVALID');const data={};
 for(const key of collections){const seen=new Set();data[key]=(input[key]||[]).map(x=>{fail(x&&typeof x==='object'&&x.id!=null,'CAR_INVALID');const id=recordKey(key,x);fail(id.length<=160&&!seen.has(id),'CAR_DUPLICATE');seen.add(id);return clone(x);});}
 data.admin={users:[],departments:[],mail:{},logs:[],permissions:{},scopes:{},...clone(input.admin||{})};data.last=Math.max(Number(input.last)||0,...data.cars.map(c=>Number(c.id)||0));data.fullCarPractice=input.fullCarPractice?clone(input.fullCarPractice):null;
 fail(JSON.stringify(data).length<=1500000,'CAR_SIZE');return data;
}
function showCarInWorkspace(car){
 const number=String(car.carNumber||car.id).match(/^(?:STC-FR-04-05-)?(\d+)(?:-\d+)*$/i);
 if(!number||(+number[1]>=177&&+number[1]<=197))return true;
 const sample=car.demo||car.sample||car.testMode||car.rewardDemo||sampleAddress(car.email)
  ||/demo|practice|sample|example/i.test(car.sourceKey||'')
  ||/^\[(?:giả lập|mẫu|demo|thực hành)/i.test(car.title||'');
 return !sample;
}
export function visibleWorkspace(data,a){
 const hidden=new Set(data.cars.filter(c=>!showCarInWorkspace(c)).map(c=>String(c.id)));
 const hiddenCar=id=>hidden.has(String(id));
 const exclusivelyHidden=(rows,key)=>rows?.length&&rows.every(row=>hiddenCar(row[key]));
 data={...data,cars:data.cars.filter(c=>!hiddenCar(c.id)),
  reviews:data.reviews.filter(r=>!exclusivelyHidden(r.rows,'id')),
  rewards:data.rewards.filter(r=>!hiddenCar(r.carId)),
  rewardBatches:data.rewardBatches.filter(b=>!exclusivelyHidden(b.records,'carId')),
  mails:data.mails.filter(m=>!hiddenCar(m.car))};
 if(manager(a))return clone(data);
 const cars=data.cars.filter(c=>canRead(c,a)),ids=new Set(cars.map(c=>String(c.id))),reviews=data.reviews.filter(r=>(r.resultSigners||[]).some(s=>email(s.email)===email(a.email))||(r.recipients||[]).some(to=>email(to)===email(a.email))||((r.rows||[]).length&&(r.rows||[]).every(c=>ids.has(String(c.id))))).map(r=>{const result=clone(r),allowed=rows=>(rows||[]).filter(c=>ids.has(String(c.id)));result.rows=allowed(result.rows);for(const key of ['resultDraft','handedOff'])if(result[key])result[key]=Object.fromEntries(Object.entries(result[key]).filter(([id])=>ids.has(String(id))));if(result.resultDocument?.snapshot)result.resultDocument.snapshot.rows=allowed(result.resultDocument.snapshot.rows);return result;}),reviewIds=new Set(reviews.map(r=>String(r.id)));
 const admin={...clone(data.admin),logs:[],mail:{},users:(data.admin?.users||[]).filter(u=>email(u.email)===email(a.email))};
 return {cars:clone(cars),reviews:clone(reviews),rewards:[],rewardBatches:[],rewardHistory:[],mails:clone(data.mails.filter(m=>email(m.to)===email(a.email)&&(ids.has(String(m.car))||reviewIds.has(String(m.meetingId))))),admin,last:data.last,fullCarPractice:null};
}
const without=(value,fields)=>Object.fromEntries(Object.entries(value).filter(([k])=>!fields.includes(k)));
function examinerScore(value,a){
 return value&&['sev','prob','det'].every(k=>Number.isInteger(value[k])&&value[k]>=1&&value[k]<=10)
  &&value.rpn===value.sev*value.prob*value.det&&email(value.scoredBy)===email(a.email);
}
function examinerReturned(old,next,a){
 const prev=old?.assessment,assessment=next?.assessment,event=next?.workflowReturn;
 if(prev?.status!=='examiner'||assessment?.status!=='returned'||!old.examinerEmail||email(old.examinerEmail)!==email(a.email))return false;
 return event?.kind==='assessment'&&event.status==='open'&&email(event.fromEmail)===email(a.email)&&email(event.toEmail)===email(old.email)
  &&same(next.assessmentVersions,[...(old.assessmentVersions||[]),prev])&&same(next.returnHistory,[...(old.returnHistory||[]),event])
  &&same(next.history?.slice(0,-1),old.history)&&same(assessment,{...prev,status:'returned',version:(prev.version||1)+1,returnReason:event.reason,examinerNote:'',directorNote:'',result:'',resultIndex:null,signatures:prev.signatures.map(s=>({...s,date:''}))})
  &&next.assessmentPending===true&&same(without(old,['assessment','assessmentVersions','assessmentPending','history','returnHistory','workflowReturn']),without(next,['assessment','assessmentVersions','assessmentPending','history','returnHistory','workflowReturn']));
}
function examinerSigned(old,next,a){
 if(!old||!next||Number(old.status)!==6||!old.examinerEmail||email(old.examinerEmail)!==email(a.email))return false;
 const prev=old.assessment,after=next.assessment;
 if(prev?.status!=='examiner'||after?.status!=='director'||!prev.signatures?.[0]?.date||prev.signatures?.[1]?.date)return false;
 const sig=after.signatures?.[1],sigs=after.signatures||[];
 return examinerScore(after.after,a)&&!!sig?.date&&sig.name===(old.examinerName||prev.signatures[1]?.name)&&!!after.examinerNote?.trim()&&
   Number.isInteger(after.resultIndex)&&after.resultIndex>=0&&after.resultIndex<=3&&
   same(without(old,['assessment','history']),without(next,['assessment','history']))&&
   same(old.history,(next.history||[]).slice(0,-1))&&
   same(without(prev,['status','after','result','resultIndex','examinerNote','signatures']),without(after,['status','after','result','resultIndex','examinerNote','signatures']))&&
   same(prev.signatures.filter((_,i)=>i!==1),sigs.filter((_,i)=>i!==1));
}
const issuanceFields=['title','description','dept','type','received','owner','email','isInternalAudit','isTargetRelated'];
function issueDetails(car){
 return Object.fromEntries(issuanceFields.filter(key=>car[key]!==undefined).map(key=>[key,car[key]]));
}
export function correctIssuance(data,input,actor,people,at){
 fail(actor.roles?.includes('hr'),'CAR_FORBIDDEN');
 const car=data.cars.find(c=>String(c.id)===String(input.id));fail(car,'CAR_NOT_FOUND');
 const history=car.issueCorrections||[];
 fail(input.version===history.length,'CAR_CONFLICT');
 const patch=input.changes;
 fail(patch&&typeof patch==='object'&&!Array.isArray(patch)&&Object.keys(patch).length>0,'CAR_INVALID');
 const before=issueDetails(car),next={...before};
 for(const [key,value] of Object.entries(patch)){
  if(key==='email'){
   const supervisor=people.find(p=>p.active&&p.roles?.includes('supervisor')&&email(p.email)===email(value));
   fail(supervisor,'CAR_ISSUE_SUPERVISOR');next.owner=supervisor.name;next.email=email(supervisor.email);
  }else if(key==='isInternalAudit'||key==='isTargetRelated'){
   fail(typeof value==='boolean','CAR_INVALID');next[key]=value;
  }else{
   fail(['title','type','dept','received','description'].includes(key)&&typeof value==='string','CAR_INVALID');
   const text=value.trim();
   if(key==='dept')fail((data.admin.departments||[]).some(d=>d.active&&d.name===text),'CAR_ISSUE_DEPARTMENT');
   if(key==='type')fail(['Khách hàng','Bên ngoài','Nội bộ','Sản xuất','Môi trường'].includes(text),'CAR_INVALID');
   if(key==='title'||key==='description')fail(text.length<=(key==='title'?180:5000)&&(key!=='title'||text.length>0)&&!/[<>]/.test(text),'CAR_ISSUE_TEXT');
   if(key==='received'){
    const date=new Date(text+'T00:00:00Z');
    fail(/^\d{4}-\d{2}-\d{2}$/.test(text)&&Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===text&&text<=(car.issued||at.slice(0,10)),'CAR_ISSUE_DATE');
   }
   next[key]=text;
  }
 }
 if(same(before,next))return false;
 // The original issue header remains attached to the version already circulated for signatures.
 if(car.status>1||car.signedReportSnapshot||car.reportSigners?.some(s=>s.signedAt)){
  car.signedIssueHeaders||={};
  car.signedIssueHeaders[car.reportVersion||0]??=before;
 }
 car.issueCorrections=[...history,{at,actor:actor.email,before,after:next}];
 Object.assign(car,next);
 car.history=[...(car.history||[]),at+' · '+actor.name+' · Điều chỉnh thông tin phát hành CAR'];
 return true;
}
function writableCar(old,next,a){
 if(old&&next&&(!same(issueDetails(old),issueDetails(next))||['id','issued','issuedAt','issueCorrections','signedIssueHeaders'].some(k=>!same(old[k],next[k]))))return false;
 const prev=old?.assessment,assessment=next?.assessment;
 if(next&&prev?.before&&!same(prev.before,assessment?.before))return false;
 if(assessment?.status==='director'&&prev?.status!=='director')return examinerSigned(old,next,a);
 if(next&&!same(prev?.after,assessment?.after)){
  if(prev?.after||Object.values(assessment?.after||{}).some(v=>v!==''&&v!=null))return false;
 }
 if(assessment?.status==='signed-demo'&&prev?.status!=='signed-demo'){
  if(prev?.status!=='director'||!a.roles?.includes('director')||!prev.signatures?.[1]?.date||!same(prev.after?.rpn,next.newRpn))return false;
 }
 if(assessment?.status==='returned'&&prev?.status==='examiner')return examinerReturned(old,next,a);
 if(assessment?.status==='returned'&&prev?.status==='director'&&!a.roles?.includes('director'))return false;
 if(manager(a))return true;
 if(!old)return next&&owns(next,a)&&Number(next.status)<=1;
 if(!owns(old,a)||!next||!owns(next,a))return false;
 // Supervisors cannot approve their own CAR or rewrite others' existing signatures.
 if(![0,1,4,5,6].includes(Number(old.status)))return false;
 if(old.status<=1&&![0,1,2].includes(Number(next.status)))return false;
 if(old.status>=4&&Number(next.status)<4)return false;
 const sending=old.status<=1&&next.status===2&&next.reportFlow==='signing'&&Number(next.reportVersion)===Number(old.reportVersion||0)+1;
 for(const key of ['hrRisk','grade','approvedBy','approvalSignature','examinerId','examinerEmail','examinerName'])if(!same(old[key],next[key])&&!(sending&&['hrRisk','grade','approvedBy','approvalSignature'].includes(key)&&!next[key]))return false;
 if(sending){if(!(next.reportSigners||[]).every(s=>s.supervisor?email(s.email)===email(a.email):!s.signedAt))return false;}
 else if(!same(old.reportSigners,next.reportSigners))return false;
 return true;
}
export function applyPatch(data,changes,a){
 fail(Array.isArray(changes)&&changes.length<=300,'CAR_INVALID');const next=clone(data),seen=new Set();
 for(const change of changes){const {collection,id,before,after}=change;fail([...collections,'settings'].includes(collection),'CAR_INVALID');const key=collection+':'+id;fail(!seen.has(key),'CAR_INVALID');seen.add(key);
 if(collection==='settings'){fail(manager(a),'CAR_FORBIDDEN');const old={admin:data.admin,fullCarPractice:data.fullCarPractice};fail(same(old,before),'CAR_CONFLICT');fail(after&&after.admin,'CAR_INVALID');next.admin=clone(after.admin);next.fullCarPractice=after.fullCarPractice||null;continue;}
 const rows=next[collection],index=rows.findIndex(x=>recordKey(collection,x)===String(id)),old=index<0?null:rows[index];fail(same(old,before),'CAR_CONFLICT');fail(after===null||recordKey(collection,after)===String(id),'CAR_INVALID');
 if(collection==='rewards'){
  fail(same(old?.hrSignature,after?.hrSignature),'CAR_FORBIDDEN');
  if(old?.hrSignature)fail(same({...old,batchId:after?.batchId},after),'CAR_FORBIDDEN');
  if(!old?.confirmed&&after?.confirmed&&data.cars.some(c=>c.id===after.carId&&c.assessmentCompletedAt))fail(false,'CAR_USE_REWARD_FORM');
 }
 const ownMail=collection==='mails'&&!old&&after&&next.cars.some(c=>String(c.id)===String(after.car)&&(owns(c,a)||((after.flowKind==='assessmentApproval'&&examinerSigned(data.cars.find(x=>String(x.id)===String(c.id)),c,a)||after.flowKind==='assessmentReturn'&&email(after.to)===email(c.email)&&examinerReturned(data.cars.find(x=>String(x.id)===String(c.id)),c,a)))));
 fail(collection==='cars'?writableCar(old,after,a):manager(a)||ownMail,'CAR_FORBIDDEN');
 // Existing records are retained; normal UI has no irreversible delete operation.
 fail(after!==null,'CAR_DELETE_DISABLED');if(index<0)rows.push(clone(after));else rows[index]=clone(after);
 }
 next.last=Math.max(next.last||0,...next.cars.map(c=>Number(c.id)||0));return cleanWorkspace(next);
}
function pendingSigner(c,a,version){
 fail(c&&Number(c.reportVersion)===Number(version),'CAR_CONFLICT');fail(c.status===2&&['signing','hrReview'].includes(c.reportFlow),'CAR_NOT_PENDING');fail(!c.workflowReturn||c.workflowReturn.status!=='open','CAR_NOT_PENDING');
 const signers=(c.reportSigners||[]).filter(s=>!s.supervisor&&email(s.email)===email(a.email)&&(!Array.isArray(c.report?.participantIds)||c.report.participantIds.map(String).includes(String(s.id))));fail(signers.length===1,'CAR_FORBIDDEN');const s=signers[0];const valid=s.signedAt&&(s.signedVersion==null||Number(s.signedVersion)===Number(c.reportVersion));fail(!valid,'CAR_ALREADY_SIGNED');return s;
}
export function reportAction(data,input,a,at,id){
 const next=clone(data),c=next.cars.find(c=>String(c.id)===String(input.id)),s=pendingSigner(c,a,input.version);const old=clone(c);
 if(input.action==='sign'){
 s.signedAt=at;s.signedVersion=c.reportVersion;s.signedById=s.id;s.accountId=a.id;s.signedByEmail=a.email;s.demo=true;
 (c.signatureEvents??=[]).push({kind:'report',version:c.reportVersion,signerId:s.id,actorId:a.id,actorEmail:a.email,at,demo:true});
 if(c.reportSigners.every(p=>p.signedAt&&(p.signedVersion==null||Number(p.signedVersion)===Number(c.reportVersion)))){c.reportFlow='hrReview';c.hrNotifiedVersion=c.reportVersion;const recipient=next.admin?.mail?.hrEmail||(next.admin?.users||[]).find(u=>u.active&&u.roles?.includes('hr'))?.email;if(recipient)next.mails.unshift({id,car:c.id,to:recipient,subject:'CAR đã đủ chữ ký — HR chọn người khảo hạch',body:'Báo cáo CAR phiên bản '+c.reportVersion+' đã đủ chữ ký. Mở hồ sơ để chọn người khảo hạch và trình TỔNG GIÁM ĐỐC ký duyệt.',date:at,flowKind:'hrReview',reportVersion:c.reportVersion});}
 }else if(input.action==='return'){
 const event={id,kind:'report',status:'open',at,reason:String(input.reason||'').trim().slice(0,5000),fromRole:'Người tham gia',fromName:a.name,fromId:s.id,fromEmail:a.email,toRole:'Người giám sát',toName:c.owner,toEmail:c.email,sourceVersion:c.reportVersion};
 (c.reportVersions??=[]).push({version:c.reportVersion,signers:clone(c.reportSigners),snapshot:clone(c.signedReportSnapshot||c.report),hrRisk:c.hrRisk||null,grade:c.grade||'',approvalSignature:c.approvalSignature||null,returnedAt:at,returnRecord:clone(event)});
 Object.assign(c,{status:1,reportFlow:'revision',reportSigners:[],signedReportSnapshot:null,hrRisk:null,rpn:'',grade:'',approvedBy:'',approvalSignature:null,hrNotifiedVersion:null,workflowReturn:event});(c.returnHistory??=[]).push(event);
 }else fail(false,'CAR_INVALID');
 (c.history??=[]).push(at+' · '+a.name+(input.action==='sign'?' ký báo cáo CAR':' trả báo cáo CAR')+' (mô phỏng, tài khoản xác thực)');
 return {data:next,before:old,after:c};
}
export function signingSample(data,a,at){
 fail(a.isOwner,'CAR_FORBIDDEN');const next=clone(data),sourceKey='shared-report-signing-sample:'+a.id,existing=next.cars.find(c=>c.sourceKey===sourceKey);if(existing)return {data:next,id:existing.id};
 const id=Math.max(next.last||0,...next.cars.map(c=>Number(c.id)||0))+1,date=new Date(at).toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}),due=new Date(Date.parse(date+'T00:00:00Z')+90*86400000).toISOString().slice(0,10),legacy=next.admin.users.find(u=>u.active&&email(u.email)===email(a.email)),memberId=legacy?.id||'shared-user:'+a.personId;
 if(!legacy)next.admin.users.push({id:memberId,name:a.name,email:a.email,roles:['participant'],active:true});
 const report={start:date,prepared:'Giám sát mẫu CAR (giả lập)',participantIds:[memberId],participants:a.name,who:'Nhóm cấp phát nhãn (giả lập)',where:'Khu đóng gói giả lập',when:date,what:'Hai mã nhãn có hình thức tương tự được đặt cạnh nhau, có nguy cơ lấy nhầm khi cấp phát (giả lập).',how:'Bước kiểm tra khi cấp phát chưa đối chiếu mã nhãn với lệnh sản xuất nên không phát hiện nhầm lẫn.',why:'Hai khay nhãn giống màu không có vách ngăn, nhân viên có thể lấy nhầm mã khi chuẩn bị.',temporary:'Tách các khay và đối chiếu mã nhãn trước khi tiếp tục cấp phát (giả lập).',preventive:'Lắp vách ngăn, gắn biển mã riêng và kiểm tra chéo với lệnh sản xuất (giả lập).',monitorMonths:'3',submittedDue:due,training:'yes',trainingNote:'Hướng dẫn nhận diện mã nhãn (giả lập).',procedureRevision:false};
 next.cars.unshift({id,sourceKey,demo:true,title:'[GIẢ LẬP] Phiếu CAR chờ '+a.name+' ký',description:'Mẫu dùng chung để xem vị trí nút Ký phiếu CAR. Không gửi email thật, không phải chữ ký thực tế.',type:'Nội bộ',dept:'Bộ phận giả lập',owner:report.prepared,email:'car-demo-supervisor@example.invalid',received:date,issued:date,issuedAt:at,submit:date,due,monitoringEnd:due,status:2,reportReady:true,reportFlow:'signing',reportVersion:1,report,signedReportSnapshot:clone(report),reportSigners:[{id:'supervisor',supervisor:true,name:report.prepared,email:'car-demo-supervisor@example.invalid',signedAt:at,demo:true},{id:memberId,name:a.name,email:a.email,signedAt:null,demo:true}],cause:report.why,action:report.preventive,history:[at+' · Tạo mẫu CAR dùng chung; chữ ký giám sát là giả lập, đang chờ người tham gia ký.'],reportVersions:[],returnHistory:[],isTargetRelated:true});next.last=id;return {data:next,id};
}


export function directorPending(car){
 return car?.status===3&&car.workflowReturn?.status!=='open'&&!car.approvalSignature&&(!car.reportFlow||car.reportFlow==='leadership');
}
export function directorBellTasks(cars){
 return cars.filter(c=>directorPending(c)&&showCarInWorkspace(c)).sort((a,b)=>Number(b.id)-Number(a.id)).map(c=>({
  id:c.id,kind:'report-director',version:c.reportVersion||0,key:'director:'+c.id+':'+(c.reportVersion||0),
  label:'Chọn cấp độ và ký duyệt CAR / 選定等級並簽核',number:c.carNumber||'STC-FR-04-05-'+c.id
 }));
}
