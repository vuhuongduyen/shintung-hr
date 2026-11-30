// Calendar month deadline, followed by the existing company working-day convention.
function carSubmissionDue(issued){
 let due=reviewMonthOffset(issued,1);const holidays=new Set(effectiveCarHolidays().map(h=>h.date));
 for(let i=0;i<370;i++){if(new Date(due+'T00:00:00Z').getUTCDay()!==0&&!holidays.has(due))return due;due=addDays(due,1);}throw Error('Không tính được hạn nộp');
}
function hrSender(){return {from:state.admin.mail.hrEmail,fromName:'HR / ĐDLĐ',replyTo:state.admin.mail.hrEmail};}
const mailBeforeHrSender=mail;
mail=function(c,subject,body){mailBeforeHrSender(c,subject,body);Object.assign(state.mails[0],hrSender());};
const signingBeforeDeadline=startReportSigning;
startReportSigning=function(c,computed){signingBeforeDeadline(c,computed);c.reportSubmittedAt=new Date().toISOString();};
function initializeSubmissionRules(){
 for(const c of state.cars){if(c.submissionRuleVersion===1)continue;
  c.submissionRuleVersion=1;
  if(c.status<=1&&c.issued){const due=carSubmissionDue(c.issued);if(c.submit!==due){c.previousSubmissionDeadline=c.submit;c.submit=due;log(c,'Áp dụng hạn nộp 1 tháng từ phát hành: '+fmt(due));}}
  else if(c.status>1)c.reportAlreadySubmitted=true;
  if(c.sourceKey==='provided-car177')c.sourceNotes=c.sourceNotes.replace('và hạn nộp 14/11','và hạn nộp trước đây 14/11')+' Hạn nộp demo hiện tính lại sau 1 tháng từ phát hành theo quy tắc mới.';
 }
}
function checkSubmissionReminders(asOf=today()){
 let count=0;if(state.admin.mail.events?.issue===false)return count;
 for(const c of state.cars){
  if(c.status>1||c.reportSubmittedAt||c.reportAlreadySubmitted||!c.submit)continue;
  const remaining=Math.round((new Date(c.submit+'T00:00:00Z')-new Date(asOf+'T00:00:00Z'))/86400000),key=c.submit+'|before7';
  if(remaining<0||remaining>7||c.submissionReminderKeys?.includes(key))continue;
  c.submissionReminderKeys=c.submissionReminderKeys||[];c.submissionReminderKeys.push(key);
  mail(c,'HR nhắc hạn nộp CAR · '+code(c),`Kính gửi ${c.owner},\nCAR ${code(c)}: ${c.title}\nNgày HR phát hành: ${fmt(c.issued)}. Hạn nộp STC-FR-04-05: ${fmt(c.submit)} (sau 1 tháng).\nCòn ${remaining} ngày. Vui lòng hoàn thiện, ký và gửi người tham gia ký trước hạn.\nHR / ĐDLĐ\nEmail mô phỏng; chưa gửi ra ngoài.`);state.mails[0].flowKind='submissionReminder';count++;
 }return count;
}
const renderBeforeSubmissionRule=render;
render=function(){if(!state.admin)state.admin=seedAdmin();initializeSubmissionRules();checkSubmissionReminders();renderBeforeSubmissionRule();};
const reminderBeforeSubmissionRule=reminders;
reminders=function(){checkSubmissionReminders();reminderBeforeSubmissionRule();persist();};
const showMailBeforeFrom=showMail;
showMail=function(i){showMailBeforeFrom(i);const m=state.mails[i];const p=document.createElement('p');p.className='hint';p.textContent='Từ: '+(m.fromName||'HR / ĐDLĐ')+' <'+(m.from||state.admin.mail.hrEmail)+'> · Phản hồi: '+(m.replyTo||state.admin.mail.hrEmail);$('#modalBody .modalbody').prepend(p);};
