// Read-only work projection. The selected demo ID is not authentication.
function signInboxMatches(user,person,data){if(!user||!person)return false;if(person.id&&person.id!=='supervisor')return String(person.id)===String(user.id);if(person.email)return String(person.email).toLowerCase()===String(user.email||'').toLowerCase();return !!person.name&&person.name===user.name&&(data.admin?.users||[]).filter(u=>u.active&&u.name===person.name).length===1;}
function signInboxTasks(data,userId){const users=data.admin?.users||[],user=users.find(u=>String(u.id)===String(userId)&&u.active);if(!user)return [];const tasks=[],role=r=>users.find(u=>u.active&&u.roles?.includes(r)),mine=p=>signInboxMatches(user,p,data),add=(kind,r,label,form,options={})=>{const version=kind.startsWith('review')?r.circulationId||r.workflowReturn?.id||r.resultDocument?.version||'draft':kind.startsWith('assessment')?r.assessment?.version||'draft':kind.startsWith('reward')?r.stage:r.reportVersion||0;tasks.push({key:[user.id,kind,r.id,version].join(':'),kind,id:r.id,label,form,title:r.title||r.number||r.month||'',personId:user.id,personName:user.name,version,...options});};
 for(const original of data.cars||[]){const c=typeof reportActiveSigners==='function'?reportSignatureView(original):original;const owner={email:c.email,name:c.owner},assessed=!!c.assessmentCompletedAt||c.assessment?.status==='signed-demo';
  if(c.status<=1&&mine(owner))add('report-draft',c,c.workflowReturn?.status==='open'?'CAR bị trả · Bổ sung và gửi lại':c.status===0?'Tiếp nhận và lập CAR':'Lập CAR · Ký và gửi người tham gia','STC-FR-04-05');
  if(c.status===2&&c.reportFlow==='signing')for(const s of c.reportSigners||[])if(!s.supervisor&&!s.signedAt&&mine(s))add('report-member',c,'Người tham gia ký báo cáo CAR','STC-FR-04-05',{signerId:s.id});
  if(c.status===2&&c.reportFlow==='hrReview'&&user.roles?.includes('hr'))add('report-hr',c,'HR chọn người khảo hạch và trình TỔNG GIÁM ĐỐC ký duyệt','STC-FR-04-05');
  if(c.status===3&&c.workflowReturn?.status!=='open'&&!c.approvalSignature&&user.roles?.includes('director'))add('report-director',c,'TỔNG GIÁM ĐỐC chọn cấp độ A/B/C/D và duyệt CAR','STC-FR-04-05');
  if(c.status===6&&!assessed){const a=c.assessment||{};
   if(['draft','returned'].includes(a.status)||!a.status){if(mine(owner))add('assessment-draft',c,a.status==='returned'?'Đánh giá bị trả · Bổ sung và gửi lại':'Lập phiếu đánh giá · Ký và gửi khảo hạch','STC-FR-04-07');}
   if(a.status==='examiner'&&mine({id:c.examinerId,email:c.examinerEmail,name:c.examinerName||a.signatures?.[1]?.name}))add('assessment-examiner',c,'Người khảo hạch xem xét, kết luận và ký','STC-FR-04-07');
   if(a.status==='director'&&mine(role('director')))add('assessment-director',c,'TỔNG GIÁM ĐỐC ký kết quả đánh giá','STC-FR-04-07');
  }
  if(assessed&&!(data.rewards||[]).some(r=>String(r.carId)===String(c.id)&&r.confirmed)&&mine(role('hr')))add('assessment-summary',c,'HR xem xét và xác nhận tổng kết','STC-FR-04-07');
 }
 for(const r of data.reviews||[]){if(r.approvedAt||r.meetingStatus==='completed'||(!r.resultDocument&&!r.resultDraft))continue;
  if(r.signingStage==='members')for(const s of r.resultSigners||[])if(s.role==='Người tham gia'&&mine(s)&&!(r.resultSignatures||[]).some(x=>x.role===s.role&&(s.email?x.email===s.email:x.name===s.name)&&x.date))add('review-member',r,'Người tham gia ký kết quả review','STC-FR-04-09',{signerEmail:s.email});
  if(r.signingStage==='director'&&mine((r.resultSigners||[]).find(s=>s.role==='TỔNG GIÁM ĐỐC')))add('review-director',r,'TỔNG GIÁM ĐỐC duyệt kết quả review','STC-FR-04-09');
  if(!r.signingStage&&['pendingApproval','returned'].includes(r.meetingStatus)&&mine(role('hr')))add('review-hr',r,r.meetingStatus==='returned'?'Review bị trả · HR bổ sung và gửi lại':'HR ký và gửi kết quả review','STC-FR-04-09');
 }
 for(const b of data.rewardBatches||[]){const slot={draft:'hr',hrSigned:'director',directorSigned:'board',cashier:'cashier'}[b.stage];if(slot&&mine(b.parties?.[slot]))add('reward-'+slot,b,slot==='cashier'?'Thủ quỹ kiểm tra bảng thưởng đã duyệt':'Ký và chuyển bảng tổng hợp thưởng','Bảng tổng hợp thưởng');}
 return [...new Map(tasks.map(t=>[t.key,t])).values()];
}
