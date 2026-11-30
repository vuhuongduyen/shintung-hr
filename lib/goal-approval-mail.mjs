// One durable notification per submitted registration revision; no mail for drafts/samples.
export function approvalMail(p,person,revision,base,phase='registration'){
 if(p.sample||p.testMode)return null;
 if(!person?.active||person.id!==p.approverId||!person.canApprove||!/^\S+@\S+\.\S+$/.test(person.email||''))throw Error('GOAL_APPROVER_EMAIL_REQUIRED');
 const result=phase==='result',id='goal-approval:'+p.id+':'+(result?'result:':'')+revision;
 return {id,caseId:'goal-approval:'+p.id,recipient:person.email.trim().toLowerCase(),subject:(result?'[MỤC TIÊU / 目標] Kết quả chờ phê duyệt / 成果待核准 — ':'[MỤC TIÊU / 目標] Đăng ký cần xem xét / 請審閱登記 — ')+p.title,
 body:[...(result?[`Kết luận đánh giá / 評估結論: ${p.submissions.at(-1)?.evaluation?.note||''}`,'Vui lòng xem đánh giá và minh chứng, xác nhận mức điểm và phê duyệt kết quả. / 請查看評估與佐證，確認分數並核准成果。']:[]),`Mục tiêu / 目標: ${p.title}`,`Người phụ trách / 負責人: ${p.members.find(m=>m.leader)?.name||''}`,`Bắt đầu / 開始: ${p.start} · Hạn hoàn thành / 完成期限: ${p.due}`,`Mục tiêu / 目標內容: ${p.goal}`,`Kết quả cần đạt / 預期成果: ${p.expectedResult||'—'}`,`Cách kiểm chứng / 驗證方式: ${p.measure}`,`Điểm gợi ý / 建議分數: ${p.proposedPoints}`,'TỔNG GIÁM ĐỐC có thể duyệt hoặc điều chỉnh điểm ngay hoặc sau đó. Nhân viên vẫn thực hiện và báo cáo hằng tháng trong lúc chờ duyệt điểm. / 總經理可立即或稍後核准、調整分數；待核分期間，員工仍須執行並按月回報。','Chỉ ghi nhận điểm sau khi TỔNG GIÁM ĐỐC phê duyệt kết quả đạt và mức điểm. / 總經理核准達標成果及分數後，才認列積分。',`Mở hồ sơ / 開啟案件: ${base}/?goal=${encodeURIComponent(p.id)}`].join('\n')};
}

export function reportReviewMail(p,reportId,person,base){
 if(p.sample||p.testMode)return null;
 const r=p.reports.find(x=>x.id===reportId);
 if(!r?.reviewSentAt||!person?.active||person.id!==p.reviewerId||!/^\S+@\S+\.\S+$/.test(person.email||''))throw Error('GOAL_REVIEWER_EMAIL_REQUIRED');
 return {id:'goal-report-review:'+p.id+':'+r.id,caseId:'goal-approval:'+p.id,recipient:person.email.trim().toLowerCase(),subject:'[MỤC TIÊU / 目標] Báo cáo chờ đánh giá / 報告待評估 — '+p.title,body:[`Mục tiêu / 目標: ${p.title}`,`Người báo cáo / 回報人: ${r.name}`,`Tháng báo cáo / 報告月份: ${r.month}`,`Đã làm / 已完成: ${r.done}`,`Khó khăn / 困難: ${r.issues||'—'}`,`Tiếp theo / 後續: ${r.next}`,`Hạn phản hồi / 回覆期限: ${r.responseDue}`,'Phản hồi trong 5 ngày làm việc kể từ ngày tiếp theo ngày báo cáo; không tính Chủ nhật và ngày lễ. / 自回報翌日起五個工作日內回覆，不含週日及國定假日。',`Mở hồ sơ / 開啟案件: ${base}/?goal=${encodeURIComponent(p.id)}`].join('\n')};
}
