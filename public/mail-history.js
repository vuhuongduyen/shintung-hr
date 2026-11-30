// Demo outbox: recording a notification does not prove external delivery.
const mailHistoryTypes=[['issue','Phát hành / giao lập CAR'],['submissionReminder','Nhắc nộp STC-FR-04-05'],['monitorMonth','Nhắc kết thúc trước 1 tháng'],['monitorWeek','Nhắc kết thúc trước 7 ngày'],['overdue','Thông báo quá hạn'],['memberSign','Mời thành viên ký CAR'],['hrReview','HR chọn người khảo hạch'],['carApproval','Trình phê duyệt CAR'],['carMonitoring','Đã duyệt CAR · Thông báo giám sát'],['assessment','Lập / khảo hạch / ký STC-FR-04-07'],['assessmentComplete','Đánh giá hoàn tất / HR tổng kết'],['reviewInvite','Mời họp review'],['reviewSign','Trình ký kết quả STC-FR-04-09'],['reward','Trình ký tổng hợp thưởng'],['payment','Thông báo Thủ quỹ'],['correction','Yêu cầu bổ sung'],['digest','Tổng hợp công việc'],['other','Thông báo khác']];
let mailHistoryFilter={type:'all',search:'',from:'',to:'',car:'',status:'all'},mailHistoryPage=1;
function mailHistoryKind(m){if(m.subject?.startsWith('Phương án CAR đã được duyệt'))return 'carMonitoring';if(['reportReturn','assessmentReturn','reviewReturn'].includes(m.flowKind))return 'correction';if(['monitorMonth','monitorWeek','overdue'].includes(m.flowKind))return m.flowKind;const s=m.subject||'',k=m.flowKind||'';if(k==='submissionReminder')return k;if(m.batchId)return /Thủ quỹ|đề nghị.*chi|gửi.*chi/i.test(s)?'payment':'reward';if(m.meetingId)return /kết quả|ký|duyệt|phê duyệt/i.test(s)?'reviewSign':'reviewInvite';if(k==='memberSign')return k;if(k==='hrReview')return k;if(k==='assessmentComplete'||/đánh giá.*đủ chữ ký|đánh giá.*hoàn tất/i.test(s))return 'assessmentComplete';if(/bổ sung|từ chối/i.test(s))return 'correction';if(/assessment|examiner/i.test(k)||/đánh giá|khảo hạch/i.test(s)&&!/rủi ro/i.test(s))return 'assessment';if(/quá hạn|trễ hạn/i.test(s))return 'overdue';if(/Tổng hợp CAR cần xử lý/i.test(s))return 'digest';if(/phê duyệt|phê chuẩn/i.test(s))return 'carApproval';if(/lập CAR|giao CAR|giao lập|phát hành/i.test(s))return 'issue';return 'other';}
function mailHistoryTime(m){
 for(const value of [m.createdAt,m.date]){
  const raw=String(value||'').trim();
  if(/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(raw)){
   const t=Date.parse(raw.length===10?raw+'T00:00:00+07:00':raw);
   if(Number.isFinite(t))return t;
  }
  const day=raw.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/),time=raw.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if(day){const stamp=day[3]+'-'+day[2].padStart(2,'0')+'-'+day[1].padStart(2,'0')+'T'+(time?.[1]||'0').padStart(2,'0')+':'+(time?.[2]||'00')+':'+(time?.[3]||'00')+'+07:00';if(Number.isFinite(Date.parse(stamp)))return Date.parse(stamp);}
 }
 return 0;
}
function mailHistoryEventTime(m){const r=signingReceipt(m);return Date.parse(r?.sentAt||r?.at)||mailHistoryTime(m);}
function compareMailHistoryTime(a,b){
 const sent=receipt=>receipt?.status==='sent'&&receipt.confirmed&&Number.isFinite(Date.parse(receipt.sentAt));
 const confirmed=Number(!!sent(signingReceipt(b.m)))-Number(!!sent(signingReceipt(a.m)));
 return confirmed||mailHistoryEventTime(b.m)-mailHistoryEventTime(a.m);
}
function mailHistoryDate(m){const t=mailHistoryEventTime(m);return t?new Date(t+7*3600000).toISOString().slice(0,10):'';}
let signingReceiptsMap=new Map(),signingHistoryRequest=0,signingHistoryLoaded=false;
function signingReceipt(m){
 if(m.receiptKey)return signingReceiptsMap.get(m.receiptKey);
 const to=String(m.to).trim().toLowerCase();
 if(m.flowKind==='hrReview')return signingReceiptsMap.get('car-hr-review:'+JSON.stringify([String(m.car),Number(m.reportVersion),to]));
 if(m.flowKind==='memberSign')return signingReceiptsMap.get('car-sign:'+JSON.stringify([String(m.car),Number(m.reportVersion),to]));
 const stage=m.flowKind==='assessmentApproval'?'assessment-director':m.flowKind==='assessmentComplete'?'assessment-complete':m.subject?.startsWith('Phương án CAR đã được duyệt')?'approved':null;
 if(stage)return [...signingReceiptsMap.values()].find(r=>{if(r.caseId!=='car-stage:'+m.car||r.to!==to)return false;try{const [,kind,version]=JSON.parse(r.key.slice('car-stage:'.length));return kind===stage&&(!m.assessmentVersion||Number(m.assessmentVersion)===Number(version));}catch{return false;}});
 if(m.meetingId&&m.reviewKind)return [...signingReceiptsMap.values()].find(r=>{if(r.caseId!=='car-review:'+m.meetingId||r.to!==to)return false;try{const [,kind,version]=JSON.parse(r.key.slice('car-review:'.length));return kind===m.reviewKind&&(kind==='schedule'||version===m.circulationId);}catch{return false;}});
 const kind=m.subject?.startsWith('Yêu cầu lập phiếu đánh giá STC-FR-04-07')?'car-assessment':(/^(Yêu cầu lập CAR tiếp theo|Yêu cầu lập phiếu CAR nhánh)/.test(m.subject||''))?'car-branch':null;
 if(kind)return [...signingReceiptsMap.values()].find(r=>r.caseId===kind+':'+m.car&&r.to===to);
}
function maySendSignMail(m){
 if(m.receiptKey||!signingHistoryLoaded||m.flowKind!=='memberSign'||typeof carSharedActor==='undefined')return false;
 const c=state.cars.find(c=>String(c.id)===String(m.car));
 if(!c||c.demo||c.sample||c.testMode||/demo|sample|practice|giả lập|thực hành|minh họa/i.test([c.sourceKey,c.title,c.owner,c.dept].join(' '))||c.reportFlow!=='signing'||c.reportVersion!==m.reportVersion||c.workflowReturn?.status==='open')return false;
 const receipt=signingReceipt(m);
 return (!receipt||receipt.status==='queued')&&(carSharedActor?.manager||c.email===carSharedActor?.actor?.email)&&c.reportSigners?.some(p=>!p.supervisor&&!p.signedAt&&p.email?.toLowerCase()===m.to?.toLowerCase()&&c.report?.participantIds?.map(String).includes(String(p.id)));
}
async function readSigningMailHistory(){
 const seq=++signingHistoryRequest;
 signingHistoryLoaded=false;signingReceiptsMap=new Map();
 if(typeof carSharedRequest!=='function'||typeof carSharedReady==='undefined'||!carSharedReady)return;
 try{const rows=await carSharedRequest('sign-mail-status');if(seq!==signingHistoryRequest||!$('#mailHistoryResults'))return;
 signingReceiptsMap=new Map(rows.map(r=>[r.key,r]));signingHistoryLoaded=true;renderMailHistoryTable();
 }catch{if(seq===signingHistoryRequest&&$('#mailHistoryResults'))renderMailHistoryTable();}
}
function signingDeliveryLabel(m){
 const r=signingReceipt(m);
 if(!r)return m.flowKind==='memberSign'&&!signingHistoryLoaded?'Chưa xác minh tình trạng gửi':'Chưa gửi thư thật';
 if(r.status==='sent'&&r.confirmed)return 'Gmail HR đã gửi';
 return ({queued:'Chờ Gmail HR gửi',sending:'Đang gửi',skipped:'Đã bỏ qua',uncertain:'Cần xác minh với Gmail'})[r.status]||'Chưa xác minh tình trạng gửi';
}
function mailHistoryDetails(m){
 const h=m.history||{};
 return {
   kind:h.kind||mailHistoryKind(m),
   sender:emailSender(m),
   carCode:h.carCode??(m.car!=null?code(state.cars.find(c=>c.id===m.car)||{id:m.car}):''),
   meetingMonth:h.meetingMonth??state.reviews.find(r=>r.id===m.meetingId)?.month??'',
   batchNumber:h.batchNumber??state.rewardBatches.find(b=>b.id===m.batchId)?.number??'',
   mode:h.mode||'simulation'
 };
}
function mailHistoryCopies(m){return Array.isArray(m.cc)?m.cc:m.cc?[String(m.cc)]:[];}
function recordMailHistoryMetadata(){let changed=false;for(const m of state.mails){if(!m.id){m.id=crypto.randomUUID();changed=true;}if(!m.history){m.history=mailHistoryDetails(m);changed=true;}}if(changed)persist();}
const senderBeforeHistory=emailSender;emailSender=function(m){const fallback=senderBeforeHistory(m);return {...fallback,name:m.fromName||fallback.name,from:m.from||fallback.from,replyTo:m.replyTo||fallback.replyTo,...m.history?.sender};};
const showBrandedBeforeHistory=showBrandedMail;
showBrandedMail=function(m){showBrandedBeforeHistory(m);if(m.cc?.length){const cc=document.createElement('p');cc.className='hint';cc.textContent='CC: '+mailHistoryCopies(m).join('; ');$('#brandedEmail').before(cc);}};
const samplesBeforeReminderHistory=mailDesignSamples;
mailDesignSamples=function(){const rows=samplesBeforeReminderHistory(),c=state.cars.find(c=>c.status>=4&&c.status<=6)||state.cars[0];if(c)for(const [flowKind,label] of [['monitorMonth','Nhắc kết thúc giám sát trước 1 tháng'],['monitorWeek','Nhắc kết thúc giám sát trước 7 ngày']])rows.push({id:'design-'+flowKind,car:c.id,to:c.email,cc:[state.admin.mail.hrEmail],subject:label+' · '+code(c),flowKind,deadline:monitoringDeadline(c)||today(),body:`Còn ${flowKind==='monitorMonth'?'1 tháng':'7 ngày'} đến hạn kết thúc giám sát ${code(c)}. Vui lòng đối chiếu hành động đã hoàn tất, cập nhật bằng chứng và ghi rõ người phụ trách phần việc còn lại để chuẩn bị cho kỳ review.`});return rows;};
function monitoringReminderEvents(c,asOf=today()){const end=monitoringDeadline(c);if(!/^\d{4}-\d{2}-\d{2}$/.test(end)||c.status<4||c.status>6||c.monitoringClosedAt||c.assessmentCompletedAt||c.assessment?.status==='signed-demo')return [];const month=reviewMonthOffset(end,-1),week=addDays(end,-7),candidates=asOf>end?['overdue']:asOf>=week?['monitorWeek']:asOf>=month?['monitorMonth']:[];return candidates.filter(kind=>{const key=end+'|'+kind;return !c.monitoringReminderKeys?.includes(key)&&!state.mails.some(m=>m.car===c.id&&m.eventKey===key);}).map(kind=>({kind,key:end+'|'+kind,end,asOf}));}
function checkMonitoringReminders(asOf=today()){let count=0;for(const c of state.cars)for(const e of monitoringReminderEvents(c,asOf)){const title=e.kind==='monitorMonth'?'HR nhắc kết thúc giám sát trước 1 tháng':e.kind==='monitorWeek'?'HR nhắc kết thúc giám sát trước 7 ngày':'HR thông báo CAR quá hạn giám sát';const action=e.kind==='overdue'?'CAR đã quá hạn giám sát. Đề nghị cập nhật việc còn thiếu, lý do và phương án xử lý để HR đưa vào review STC-FR-04-09 trình TỔNG GIÁM ĐỐC quyết định. Không tự đóng hoặc tự mở CAR tiếp theo.':'Đề nghị rà soát tiến độ, hoàn thành công việc và chuẩn bị bằng chứng để xem xét tại review. Trường hợp còn thiếu việc, cập nhật rõ người phụ trách và đề xuất xử lý.';const record={id:crypto.randomUUID(),car:c.id,to:c.email,cc:c.email===state.admin.mail.hrEmail?[]:[state.admin.mail.hrEmail],subject:title+' · '+code(c),body:'Kính gửi '+c.owner+',\nCAR: '+code(c)+' — '+c.title+'\nHạn kết thúc giám sát: '+fmt(e.end)+'.\n'+action+'\nThông báo nhắc không thay đổi thời hạn được duyệt.\nHR / ĐDLĐ · Email mô phỏng, chưa gửi thư thật.',date:new Date().toLocaleString('vi-VN'),createdAt:new Date().toISOString(),flowKind:e.kind,eventKey:e.key,triggerDate:asOf,deadline:e.end,...hrSender()};state.mails.unshift(record);c.monitoringReminderKeys=c.monitoringReminderKeys||[];c.monitoringReminderKeys.push(e.key);count++;}if(count)persist();return count;}
const presentationBeforeHistory=emailPresentation;
emailPresentation=function(m){const p=presentationBeforeHistory(m);if(['monitorMonth','monitorWeek','overdue'].includes(m.flowKind)){const c=state.cars.find(c=>c.id===m.car);p.title=m.flowKind==='overdue'?'THÔNG BÁO QUÁ HẠN GIÁM SÁT CAR':'NHẮC HẠN KẾT THÚC GIÁM SÁT CAR';p.rows=p.rows.filter(([label])=>label!=='Hạn nộp báo cáo');p.rows.push(['Hạn kết thúc giám sát',fmt(m.deadline||monitoringDeadline(c||{}))]);if(typeof directorMail==='function'&&directorMail(m)){p.zh={title:p.title,zh:m.flowKind==='overdue'?'CAR 監督期限逾期通知':'CAR 監督期限提醒',action:'開啟 CAR 案件查閱進度',body:'人事部通知：CAR '+(c?code(c):'')+' 的監督期限為 '+fmt(m.deadline||monitoringDeadline(c||{}))+'。請確認改善進度、證據及尚未完成事項，於定期審查提出處理方案。提醒不變更已核准期限；不會自動結案或開立後續 CAR。此為示範郵件，尚未實際寄送。'};p.subject=m.subject+' / '+p.zh.zh;}}return p;};
function mailHistoryRecordStatus(m){return m.superseded?'Bản thông báo cũ':signingReceipt(m)?'Email công việc CAR':'Đã ghi nhận thông báo';}
function mailHistoryMessages(){
 const messages=state.mails.slice();
 const represented=new Set(messages.map(m=>signingReceipt(m)?.key).filter(Boolean));
 for(const receipt of signingReceiptsMap.values()){
  if(represented.has(receipt.key))continue;
  const carId=receipt.caseId.split(':')[1],car=state.cars.find(c=>String(c.id)===carId);
  if(receipt.caseId.startsWith('car-review:')){let kind,version;try{[,kind,version]=JSON.parse(receipt.key.slice('car-review:'.length));}catch{}messages.push({receiptKey:receipt.key,meetingId:receipt.caseId.slice('car-review:'.length),reviewKind:kind,circulationId:kind==='schedule'?undefined:version,to:receipt.to,subject:receipt.subject,body:receipt.body,createdAt:receipt.at,flowKind:kind==='schedule'?'reviewSchedule':kind==='complete'?'reviewComplete':'reviewSign'});continue;}
  if(receipt.caseId.startsWith('car-stage:')){let stage;try{[,stage]=JSON.parse(receipt.key.slice('car-stage:'.length));}catch{}messages.push({receiptKey:receipt.key,car:car?.id??carId,to:receipt.to,subject:receipt.subject,body:receipt.body,createdAt:receipt.at,flowKind:stage==='assessment-director'?'assessmentApproval':stage==='assessment-complete'?'assessmentComplete':'carApproval'});continue;}
  const signing=receipt.caseId.startsWith('car-sign:');
  const version=signing?receipt.body?.match(/#work\/car\/[^/]+\/sign\/(\d+)\//)?.[1]:receipt.body?.match(/#work\/car\/[^/]+\/director\/(\d+)$/)?.[1];
  messages.push({receiptKey:receipt.key,car:car?.id??carId,to:receipt.to,subject:receipt.subject,
   body:receipt.body,createdAt:receipt.at,flowKind:signing?'memberSign':receipt.caseId.startsWith('car-hr-review:')?'hrReview':receipt.caseId.startsWith('car-director:')?'directorApproval':undefined,reportVersion:version});
 }
 return messages;
}
function filteredMailHistory(messages=mailHistoryMessages()){return messages.map(m=>({m,h:mailHistoryDetails(m)})).filter(({m,h})=>{const f=mailHistoryFilter,date=mailHistoryDate(m),kind=h.kind,sender=h.sender,recipient=state.admin.users.find(u=>u.email?.toLowerCase()===String(m.to).toLowerCase()),text=[m.subject,m.to,mailHistoryCopies(m).join(' '),recipient?.name,sender.displayName,sender.department,h.carCode,h.meetingMonth,h.batchNumber].join(' ').toLocaleLowerCase('vi-VN');return(f.type==='all'||kind===f.type)&&(!f.search||text.includes(f.search.toLocaleLowerCase('vi-VN')))&&(!f.from||date&&date>=f.from)&&(!f.to||date&&date<=f.to)&&(!f.car||String(m.car)===String(f.car))&&(f.status==='all'||(f.status==='old'?m.superseded:!m.superseded));}).sort(compareMailHistoryTime);}
const mailPageBeforeHistory=mailPage;
mailPage=function(){recordMailHistoryMetadata();if(mailPresentationTab==='samples'){mailPageBeforeHistory();return;}$('#content').innerHTML=head('Email & lịch sử thông báo','Tra cứu thông báo theo hồ sơ, người nhận và thời điểm ghi nhận.',`<button onclick="mailPresentationTab='samples';mailPage()">Mẫu giao diện email</button><button class="primary" onclick="runMailHistoryCheck()">Kiểm tra hạn (demo)</button>`)+`<div class="note">Thư đã gửi xếp theo giờ gửi từ mới đến cũ (giờ Việt Nam). Thông báo chưa có xác nhận gửi nằm bên dưới, theo thời điểm ghi nhận.</div><div class="mail-history-controls"><div><label for="mailHistorySearch">Tìm thông báo</label><input id="mailHistorySearch" placeholder="Số CAR, người nhận, bộ phận, tiêu đề…" value="${esc(mailHistoryFilter.search)}"></div><div><label for="mailHistoryType">Loại email</label><select id="mailHistoryType"><option value="all">Tất cả loại email (${state.mails.length})</option>${mailHistoryTypes.map(([v,t])=>`<option value="${v}" ${mailHistoryFilter.type===v?'selected':''}>${t} (${state.mails.filter(m=>(m.history?.kind||mailHistoryKind(m))===v).length})</option>`).join('')}</select></div><div><label for="mailHistoryFrom">Từ ngày</label><input type="date" id="mailHistoryFrom" value="${mailHistoryFilter.from}"></div><div><label for="mailHistoryTo">Đến ngày</label><input type="date" id="mailHistoryTo" value="${mailHistoryFilter.to}"></div><div><label for="mailHistoryStatus">Trạng thái</label><select id="mailHistoryStatus"><option value="all">Tất cả</option><option value="active" ${mailHistoryFilter.status==='active'?'selected':''}>Thông báo hiện hành</option><option value="old" ${mailHistoryFilter.status==='old'?'selected':''}>Bản thông báo cũ</option></select></div><button onclick="resetMailHistoryFilters()">Xóa bộ lọc</button></div><div id="mailHistoryResults"></div>`;for(const [id,key] of [['mailHistorySearch','search'],['mailHistoryType','type'],['mailHistoryFrom','from'],['mailHistoryTo','to'],['mailHistoryStatus','status']])$('#'+id)[key==='search'?'oninput':'onchange']=()=>{mailHistoryFilter[key]=$('#'+id).value;mailHistoryPage=1;renderMailHistoryTable();};readSigningMailHistory();renderMailHistoryTable();};
function resetMailHistoryFilters(){mailHistoryFilter={type:'all',search:'',from:'',to:'',car:'',status:'all'};mailHistoryPage=1;mailPage();}
function renderMailHistoryTable(){const messages=mailHistoryMessages(),results=filteredMailHistory(messages),rows=results;
 const typeFilter=$('#mailHistoryType');
 if(typeFilter?.options){
  const counts=new Map();
  for(const m of messages){const kind=m.history?.kind||mailHistoryKind(m);counts.set(kind,(counts.get(kind)||0)+1);}
  typeFilter.options[0].textContent='Tất cả loại email ('+messages.length+')';
  for(const [kind,label] of mailHistoryTypes){const option=Array.from(typeFilter.options).find(o=>o.value===kind);if(option)option.textContent=label+' ('+(counts.get(kind)||0)+')';}
 }
 $('#mailHistoryResults').innerHTML=`<div class="panel"><div class="panelhead"><h2>Lịch sử toàn hệ thống</h2><span class="hint">${results.length} / ${messages.length} thông báo${mailHistoryFilter.car?' · Đang lọc theo CAR':''}</span></div><div class="tablewrap"><table class="mail-history-table"><thead><tr><th>Thời gian gửi / ghi nhận</th><th>Loại email / Hồ sơ</th><th>Người gửi / Bộ phận</th><th>Người nhận</th><th>Tiêu đề</th><th>Trạng thái</th><th>Tra cứu</th></tr></thead><tbody>${rows.map(({m,h},i)=>{const r=signingReceipt(m),s=r?{...h.sender,from:r.from||'Chờ xác nhận tài khoản gửi',replyTo:r.from||'—'}:h.sender,u=state.admin.users.find(u=>u.email?.toLowerCase()===String(m.to).toLowerCase());return `<tr><td>${esc(mailHistoryEventTime(m)?new Date(mailHistoryEventTime(m)).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'Chưa ghi nhận thời điểm')}${m.triggerDate?`<span class="secondary">Ngày kiểm tra hạn: ${fmt(m.triggerDate)}</span>`:''}</td><td><b>${esc(mailHistoryTypes.find(([v])=>v===h.kind)?.[1]||'Thông báo khác')}</b><span class="secondary">${esc(h.carCode||h.batchNumber||(h.meetingMonth?'Review '+h.meetingMonth:'—'))}</span></td><td><b>${esc(s.name||s.displayName)}</b><span class="secondary">${esc(s.department)}<br>${esc(s.from)}<br>Phản hồi: ${esc(s.replyTo)}</span></td><td>${u?`<b>${esc(u.name)}</b><br>`:''}${esc(m.to||'Chưa ghi nhận')}${m.cc?.length?`<span class="secondary">CC: ${mailHistoryCopies(m).map(esc).join('; ')}</span>`:''}</td><td>${esc(m.subject)}</td><td><span class="badge ${m.superseded?'amber':'blue'}">${mailHistoryRecordStatus(m)}</span><span class="secondary">${signingDeliveryLabel(m)}</span></td><td><div class="mail-history-actions"><button data-history-view="${i}">Xem mail</button><button data-history-task="${i}">Mở hồ sơ</button>${maySendSignMail(m)?'<button data-send-sign="'+i+'">Gửi thư mời ký</button>':''}</div></td></tr>`;}).join('')||'<tr><td colspan="7" class="empty">Không có email phù hợp bộ lọc.</td></tr>'}</tbody></table></div></div>`;
 const host=$('#mailHistoryResults');
 for(const button of host.querySelectorAll('[data-send-sign]'))button.onclick=async()=>{
  const m=rows[Number(button.dataset.sendSign)].m;button.disabled=true;
  try{const result=await carSharedRequest('send-sign-mail',{car:m.car,version:m.reportVersion,to:m.to});signingReceiptsMap=new Map(result.receipts.map(r=>[r.key,r]));toast(signingDeliveryLabel(m));renderMailHistoryTable();}
  catch(error){toast(error.message);button.disabled=false;}
 };
 for(const button of host.querySelectorAll('[data-history-view],[data-history-task]')){
   const view=button.hasAttribute('data-history-view');
   const mail=rows[Number(view?button.dataset.historyView:button.dataset.historyTask)].m;
   button.onclick=()=>{
     const i=state.mails.findIndex(m=>m===mail||(mail.id!=null&&m.id===mail.id));
     const receipt=signingReceipt(mail);
     if(view&&receipt){modal('Email công việc CAR','<p>'+esc(signingDeliveryLabel(mail))+'</p><p>'+esc(receipt.from||'Chờ xác nhận tài khoản gửi')+' → '+esc(receipt.to)+'</p><h3>'+esc(receipt.subject)+'</h3><p style="white-space:pre-wrap">'+esc(receipt.body)+'</p>');}
     else if(view&&i>=0)showMail(i);else if(!view)openEmailTask(emailTask(mail));
     const car=state.cars.find(c=>String(c.id)===String(mail.car));
     if(view&&mail.flowKind==='hrReview'&&carHrCanSubmit(car)&&!receipt){
      const recover=document.createElement('button');recover.textContent='Khôi phục thông báo cho tài khoản HR của tôi';
      recover.onclick=async()=>{recover.disabled=true;try{const r=await carSharedRequest('recover-hr-review-mail',{car:car.id,version:car.reportVersion});toast(r.confirmed?'Gmail đã xác nhận gửi.':'Trạng thái thư: '+r.status);}catch(error){toast(error.message);recover.disabled=false;}};
      $('#modalBody').append(recover);
     }
   };
 }
}
function runMailHistoryCheck(){const count=checkSubmissionReminders()+checkMonitoringReminders();recordMailHistoryMetadata();render();toast(count?'Đã tạo '+count+' thông báo nhắc hạn mô phỏng.':'Không có thông báo mới; các mốc đã ghi nhận không tạo trùng.');}
const renderBeforeMailHistory=render;
render=function(){checkMonitoringReminders();recordMailHistoryMetadata();renderBeforeMailHistory();};
const mailNav=navs.find(n=>n[0]==='mail');if(mailNav)mailNav[2]='Email & lịch sử';
rulePages.push({id:'monitoringMailHistory',title:'Nhắc trước 1 tháng, 7 ngày & lịch sử email',summary:'Phân biệt hạn nộp báo cáo và kết thúc giám sát; lưu thông báo theo loại.',body:()=>ruleTable(['Mốc / Nội dung','Quy định và cách hoạt động'],[['Trước hạn giám sát 1 tháng','Gửi thông báo từ HR tới người giám sát, đồng gửi HR/ĐDLĐ, để rà soát tiến độ, bằng chứng và việc còn thiếu. Đánh dấu CAR cần xem xét trong kỳ review trước hạn. Một tháng là tháng lịch, chặn ngày cuối tháng khi cần.'],['Trước hạn giám sát 7 ngày','Nhắc lại từ HR, nêu rõ hạn kết thúc, hồ sơ và yêu cầu cập nhật để hoàn thành. Lịch sử giữ riêng hai mốc; không đổi hạn đã phê duyệt.'],['Đã quá hạn','Ghi nhận thông báo quá hạn và đưa vào review. Người giám sát cập nhật lý do, bằng chứng, việc còn thiếu và đề xuất xử lý. Nêu lý do không tự gia hạn. Phát hành CAR tiếp theo khi HR ký và gửi STC-FR-04-09 có kết luận mở CAR mới; không tự đóng hồ sơ hoặc tự kết luận đánh giá đạt.'],['Hạn nộp STC-FR-04-05','Giữ hạn nộp sau 1 tháng từ phát hành và nhắc trước 7 ngày; tách biệt với hai mốc nhắc kết thúc giám sát.'],['Trách nhiệm','Bộ phận/người được giao thực hiện chịu trách nhiệm công việc của mình. HR/ĐDLĐ theo dõi, nhắc, tổng hợp và báo cáo. CAR chưa đóng không mặc định là lỗi ban ISO; đối chiếu bước chậm, phân công và bằng chứng từng bên.'],['Tài khoản gửi thư mời ký CAR','Hà Ái Quyên hoặc Vũ Thị Hương Duyên có thể gửi thư mời ký CAR bằng Gmail của chính mình khi được cấp quyền. Lịch sử lưu địa chỉ Gmail thực tế và thời điểm gửi. Đổi ID mô phỏng không cấp quyền gửi thư. Nếu web chưa gửi được ngay, hệ thống kiểm tra thư mời ký CAR còn chờ mỗi giờ và gửi bằng Gmail đã được phép của Duyên.'],['Thư mời ký CAR','Khi người giám sát gửi phiếu hoặc gửi lại phiên bản mới, hệ thống xếp một thư cho mỗi người tham gia còn chờ ký có email trong danh bạ đang hoạt động. Gmail của HR gửi thư kèm liên kết đến đúng phiên bản. Nếu Gmail chưa sẵn sàng, thư chờ gửi. HR hoặc người giám sát có thể chọn Gửi thư mời ký tại dòng thông báo cũ còn hiệu lực. Chỉ hiện đã gửi khi Gmail trả mã thư.'],['Thời gian gửi / ghi nhận','Thư đã gửi xếp theo giờ gửi từ mới đến cũ (giờ Việt Nam). Thông báo chưa có xác nhận gửi nằm bên dưới, theo thời điểm ghi nhận.'],['Tra cứu lịch sử','Menu Email & lịch sử liệt kê toàn bộ thông báo đã ghi nhận, có bảng kẻ khung, bộ lọc loại mail, người nhận/tiêu đề/hồ sơ, khoảng ngày và trạng thái; mở được mail và hồ sơ liên quan. Mỗi thông báo tới một địa chỉ nằm ở một dòng, hiển thị CC nếu có.'],['Không gửi trùng','Mỗi CAR, hạn và mốc nhắc chỉ tạo một thông báo tự động. Nếu lần kiểm tra đầu tiên đã vào khoảng 7 ngày thì gửi mốc 7 ngày, không dồn thêm mốc 1 tháng. Khi đã kết thúc giám sát, dừng nhắc hạn giám sát; CAR đang đánh giá vẫn được review đến khi đóng.'],['Giới hạn demo','Tự kiểm tra khi mở/tải lại web hoặc bấm Kiểm tra hạn (demo); chưa có tác vụ nền chạy khi đóng web. Lịch sử ghi đã tạo mô phỏng, không phải bằng chứng gửi/nhận mail thực tế. Bản sử dụng thật cần lịch chạy phía máy chủ và lưu kết quả gửi từ dịch vụ email.']])});
const groupsBeforeMailHistory=ruleGroups;ruleGroups=function(){const groups=groupsBeforeMailHistory(),target=rulePages.find(p=>p.id==='monitoringMailHistory');for(const g of groups)g.pages=g.pages.filter(p=>p.id!==target.id);groups.find(g=>g.id==='documents')?.pages.push(target);return groups;};
render();
