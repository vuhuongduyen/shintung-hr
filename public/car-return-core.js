// Browser-local return decisions. No approved decision is undone here.
function carReturnClone(value){return value==null?value:JSON.parse(JSON.stringify(value));}
function carReturnRole(data,role){const u=(data.admin?.users||[]).find(u=>u.active&&u.roles?.includes(role));return u?{id:u.id,name:u.name,email:u.email}:null;}
function carReturnActors(kind,record,data){
 if(kind==='report'&&typeof reportActiveSigners==='function')record=reportSignatureView(record);
 const hr=carReturnRole(data,'hr'),director=carReturnRole(data,'director'),actor=(key,role,u)=>({key,role,name:u?.name||role,email:u?.email||''});
 if(kind==='report'){
  if(record.status===2&&record.reportFlow==='signing')return (record.reportSigners||[]).filter(s=>!s.supervisor&&!s.signedAt).map(s=>actor('member:'+s.id,'Người tham gia',s));
  if(record.status===2&&(!record.reportFlow||record.reportFlow==='hrReview'))return [actor('hr','HR / ĐDLĐ',hr)];
  if(record.status===3)return [actor('director','TỔNG GIÁM ĐỐC',director)];return [];
 }
 if(kind==='assessment'){
  if(record.assessmentCompletedAt)return [];
  if(record.assessment?.status==='examiner')return [actor('examiner','Người khảo hạch',{name:record.examinerName||record.assessment.signatures?.[1]?.name,email:record.examinerEmail})];
  if(record.assessment?.status==='director')return [actor('director','TỔNG GIÁM ĐỐC',director)];return [];
 }
 if(kind==='review'){
  if(record.approvedAt||!record.meetingStatus||record.meetingStatus==='completed')return [];
  if(record.signingStage==='members')return (record.resultSigners||[]).filter(s=>s.role==='Người tham gia'&&!(record.resultSignatures||[]).some(x=>x.role===s.role&&x.email===s.email&&x.date)).map(s=>actor('member:'+s.email,s.role,s));
  if(record.signingStage==='director')return [actor('director','TỔNG GIÁM ĐỐC',director)];
 }return [];
}
function carReturnFingerprint(kind,r){return JSON.stringify([kind,r.id,r.status,r.reportFlow,r.reportVersion,r.assessment?.status,r.assessment?.version,r.meetingStatus,r.signingStage,r.circulationId]);}
function applyCarReturn(kind,r,data,actorKey,reason,at,id){
 const actor=carReturnActors(kind,r,data).find(a=>a.key===actorKey);if(!actor)throw Error('Hồ sơ đã chuyển bước hoặc người này không còn chờ xử lý.');
 const hr=carReturnRole(data,'hr'),to=kind==='review'?{role:'HR / ĐDLĐ',name:hr?.name||'HR / ĐDLĐ',email:hr?.email||''}:{role:'Người giám sát',name:r.owner,email:r.email};
 const event={id,kind,status:'open',at,reason:String(reason||'').trim(),fromRole:actor.role,fromName:actor.name,fromId:actor.key.startsWith('member:')?actor.key.slice(7):null,fromEmail:actor.email,toRole:to.role,toName:to.name,toEmail:to.email,sourceVersion:kind==='report'?r.reportVersion:kind==='assessment'?r.assessment.version:r.circulationId};
 if(kind==='report'){
  r.reportVersions=r.reportVersions||[];r.reportVersions.push({version:r.reportVersion,signers:carReturnClone(r.reportSigners||[]),snapshot:carReturnClone(r.signedReportSnapshot||r.report),hrRisk:carReturnClone(r.hrRisk),grade:r.grade||'',approvalSignature:carReturnClone(r.approvalSignature),returnedAt:at,returnRecord:carReturnClone(event)});
  r.status=1;r.reportFlow='revision';r.reportSigners=[];r.signedReportSnapshot=null;r.hrRisk=null;r.rpn='';r.grade='';r.approvedBy='';r.approvalSignature=null;r.hrNotifiedVersion=null;
 }else if(kind==='assessment'){
  r.assessmentVersions=r.assessmentVersions||[];r.assessmentVersions.push(carReturnClone(r.assessment));
  const a=r.assessment;r.assessment={...a,status:'returned',version:(a.version||1)+1,returnReason:event.reason,examinerNote:'',directorNote:'',result:'',resultIndex:null,signatures:(a.signatures||[]).map(s=>({...s,date:''}))};r.assessmentPending=true;r.status=6;
 }else{
  r.circulationHistory=r.circulationHistory||[];r.circulationHistory.push({at,returnRecord:carReturnClone(event),circulationId:r.circulationId,signers:carReturnClone(r.resultSigners),signatures:carReturnClone(r.resultSignatures),document:carReturnClone(r.resultDocument),draft:carReturnClone(r.resultDraft)});
  r.resultSignatures=[];r.signingStage=null;r.meetingStatus='returned';r.circulationId=null;r.directorRequestedAt=null;
 }
 r.returnHistory=r.returnHistory||[];r.returnHistory.push(carReturnClone(event));r.workflowReturn=carReturnClone(event);return event;
}
function resolveCarReturn(record,kind,at){if(record.workflowReturn?.kind!==kind||record.workflowReturn.status!=='open')return;record.workflowReturn={...record.workflowReturn,status:'resolved',resolvedAt:at};}
