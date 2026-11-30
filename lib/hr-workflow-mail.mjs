import {notificationPayload} from './notification-email.mjs';
import {calculate,txt} from './hr-domain.mjs';
export function workflowRecipients(c,action,people){
 const active=people.filter(p=>p.active),hr=active.filter(p=>p.roles?.includes('hr')||p.id==='DG08'),byEmail=email=>active.filter(p=>p.email?.toLowerCase()===email?.toLowerCase());
 let rows=action==='issue'?c.assignments:action==='hr-sign'?byEmail(c.ceoEmail):action==='hr-return'?c.assignments.filter(a=>a.state==='returned'):['ceo-return','ceo-sign'].includes(action)?byEmail(c.hrEmail):c.state==='hr_review'&&['submit','decline'].includes(action)?hr:[];
 return [...new Map(rows.filter(p=>p.email).map(p=>[p.email.toLowerCase(),p])).values()];
}
export function workflowMail(c,action,base){
 const url=base+'/?hrCase='+encodeURIComponent(c.id),calc=calculate(c),score=(calc.total*100).toFixed(2)+'%',titles={issue:'Mời đánh giá và ký phiếu','hr-sign':'Hồ sơ cần TỔNG GIÁM ĐỐC xem và ký / 請總經理審閱並簽核','hr-return':'Hồ sơ cần bổ sung và ký lại','ceo-return':'TỔNG GIÁM ĐỐC trả hồ sơ cần bổ sung / 總經理退回文件，請補充','ceo-sign':'TỔNG GIÁM ĐỐC đã ký quyết định / 總經理已簽署決定',submit:'Đủ phiếu đánh giá — HR cần tổng hợp',decline:'Đủ phiếu còn lại — HR cần tổng hợp','hr-due':'Hồ sơ đánh giá mới cần HR kiểm tra'},zh=['hr-sign','ceo-return','ceo-sign'].includes(action);
 const lines=['PHÒNG NHÂN SỰ — CÔNG TY TNHH SHINTUNG VN'+(zh?' / 人事部':''),titles[action]||action,`Nhân viên${zh?' / 員工':''}: ${c.employee.id} — ${c.employee.name}`,`Bộ phận${zh?' / 部門':''}: ${c.employee.department}`,`Kỳ đánh giá: ${c.employee.effective} – ${c.employee.end}`,`Hạn người đánh giá nộp: ${c.employee.submitDue}`,`Hạn HR hoàn tất: ${c.employee.hrDue}`];
 if(action==='issue')lines.push('HR đã duyệt hồ sơ và phân công. Vui lòng chấm điểm, xác nhận chữ ký rồi nộp phiếu.');
 if(action==='hr-due')lines.push('Hồ sơ và phân công được tạo ở trạng thái nháp. HR kiểm tra, bổ sung người đánh giá rồi nhấn Duyệt & gửi mail. Chưa gửi người đánh giá.');
 if(zh){lines.push(`Tổng điểm / 加權總分: ${score}`,`Kết luận đề xuất / 建議結論: ${calc.conclusion}`,`Đề xuất HR / 人事建議: ${c.recommendation||'—'}`);}
 if(action==='hr-sign')lines.push('HR đã ký kết quả tổng hợp; TỔNG GIÁM ĐỐC xem bảng kết luận và toàn bộ phiếu đính kèm trước khi ký hoặc trả bổ sung.','人事已簽署彙總結果，請總經理審閱結果表及全部評估附件後簽核或退回補充。');
 if(action==='hr-return'||action==='ceo-return')lines.push('Hồ sơ được trả để bổ sung; chữ ký của bản trước giữ trong lịch sử. Cần xem lại và ký lại phiên bản hiện tại.',`Nội dung cần bổ sung${zh?' / 退回原因（原文）':''}: ${c.returnReason||'—'}`);
 if(action==='ceo-sign')lines.push(`Quyết định / 決定: ${c.decision==='approve'?'Đồng ý / 同意':c.decision==='reject'?'Không đồng ý / 不同意':'Phương án khác / 其他方案'}`,`Ý kiến / 意見（原文）: ${c.ceoNote||'—'}`,'HR chỉ xác nhận hợp đồng sau khi hợp đồng đã được ký thực tế. Không tự gia hạn hợp đồng.','實際勞動契約簽訂後再由人事確認，不會自動續約。');
 lines.push(`${zh?'Mở đúng hồ sơ / 開啟文件':'Mở đúng hồ sơ'}: ${url}`,'Đăng nhập bằng email được phân công. Nhận xét tự do giữ nguyên bản gốc.');
 const mail={subject:'[NHÂN SỰ SHINTUNG] '+(titles[action]||action)+' — '+c.employee.id,body:lines.join('\n')};
 return {...mail,htmlBody:notificationPayload(mail).body.content};
}
export function currentMail(c,m){
 if(!c||c.testMode||c.state==='superseded')return false;
 if(m.kind==='hr-due')return c.state==='draft';
 if(m.version!==(c.summaryVersion||1))return false;
 if(m.kind==='issue')return c.state==='issued'&&c.assignments.some(a=>a.email.toLowerCase()===m.recipient&&['waiting','draft','returned'].includes(a.state));
 if(m.kind==='hr-sign')return c.state==='ceo_review'&&c.ceoEmail===m.recipient;
 if(m.kind==='hr-return')return c.state==='issued'&&c.assignments.some(a=>a.state==='returned'&&a.email.toLowerCase()===m.recipient);
 if(m.kind==='ceo-return'||['submit','decline'].includes(m.kind))return c.state==='hr_review';
 if(m.kind==='ceo-sign')return ['approved','decision_recorded','contract_confirmed'].includes(c.state);
 return false;
}
