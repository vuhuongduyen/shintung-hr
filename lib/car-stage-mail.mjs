import {carApprovedNotice} from '../public/car-approved-notice.mjs';
import {hasDirectoryRole,sampleAddress} from './user-directory.mjs';
import {isSampleCar} from './car-assessment-mail.mjs';
const email=v=>String(v||'').trim().toLowerCase();
const real=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email(v))&&!sampleAddress(v);
const link=(origin,c,step,version)=>origin+'/?work='+encodeURIComponent(['car',c.id,step,version].filter(x=>x!==undefined).join('/'));
// The same notifications apply to original and continuation CARs.
export function carStageJobs(car,people,origin){
 if(!car||isSampleCar(car))return [];
 let stage,targets,version,subject,body,step;
 const number=car.carNumber||'STC-FR-04-05-'+car.id,a=car.assessment;
 if([4,5].includes(car.status)&&car.reportFlow==='approved'&&car.approvalSignature?.accountId){
  const urls=link(origin,car,'report',car.reportVersion||0);
  const recipients=new Set(people.filter(p=>p.active&&real(p.email)&&(email(p.email)===email(car.email)||hasDirectoryRole(p,'hr'))).map(p=>email(p.email)));
  return [...recipients].map(recipient=>({id:'car-stage:'+JSON.stringify([String(car.id),'approved',car.reportVersion||0,recipient]),caseId:'car-stage:'+car.id,...carApprovedNotice(car,recipient,urls)}));
 }else if(car.status===6&&a?.status==='director'&&a.signatures?.[0]?.date&&a.signatures?.[1]?.date){
  stage='assessment-director';targets=people.filter(p=>hasDirectoryRole(p,'director'));if(targets.length!==1)return [];
  version=a.version||1;step='assessment-director';subject='呈請總經理簽核成效評估表 STC-FR-04-07';
  body=['總經理您好：','監督人及考核人員已完成評估。敬請查閱結果與佐證，簽核或退回補正。','案件編號：'+number,'評估版本：'+version];
 }else if(car.status===7&&car.assessmentCompletedAt&&a?.status==='signed-demo'&&a.signatures?.[2]?.date){
  stage='assessment-complete';targets=people.filter(p=>hasDirectoryRole(p,'hr'));version=a.version||1;step='assessment-summary';subject='Đánh giá STC-FR-04-07 đã đủ chữ ký — HR tổng kết';
  body=['Phiếu đánh giá đã hoàn tất theo hồ sơ được lưu. HR vui lòng kiểm tra kết quả và ký tổng kết, kể cả trường hợp không thưởng.','Số CAR: '+number,'Phiên bản đánh giá: '+version,'Khen thưởng: '+(car.isContinuation?'CAR nhánh không xét khen thưởng.':'HR kiểm tra theo điều kiện và ký tổng kết.')];
 }else return [];
 return targets.filter(p=>real(p.email)).map(p=>({id:'car-stage:'+JSON.stringify([String(car.id),stage,version,email(p.email)]),caseId:'car-stage:'+car.id,recipient:email(p.email),subject:subject+' · '+number,body:[...body,link(origin,car,step,version)].join('\n')}));
}
export function carStageTransitionJobs(prior,car,actor,people,origin){
 if(!prior)return [];
 const old=new Set(carStageJobs(prior,people,origin).map(j=>j.id));
 return carStageJobs(car,people,origin).filter(j=>!old.has(j.id)&&(
  car.reportFlow==='approved'&&actor.roles?.includes('director')||
  car.assessment?.status==='director'&&email(prior.examinerEmail)===email(actor.email)||
  car.assessment?.status==='signed-demo'&&actor.roles?.includes('director')));
}
