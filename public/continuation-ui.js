const detailBeforeContinuation=detail;
detail=function(id){detailBeforeContinuation(id);const c=state.cars.find(x=>x.id===id);if(!c)return;
 for(const el of $('#modalBody').querySelectorAll('.kv>div')){const name=el.querySelector('small')?.textContent;if(name==='Mốc tối đa 6 tháng'||name==='Ngày đánh giá hiệu lực'&&!c.evaluate)el.remove();}
 if(isContinuationCar(c)||c.successorId!=null||c.monitoringClosedAt){
  const root=continuationRoot(c),chain=state.cars.filter(x=>x.id===root.id||isContinuationCar(x)&&continuationRoot(x).id===root.id).sort((a,b)=>(a.continuationIndex||0)-(b.continuationIndex||0));
  const block=document.createElement('div');block.className='note';block.innerHTML=`<b>Chuỗi CAR theo dõi tiếp</b><p>${chain.map(x=>`<button onclick="detail(${x.id})">${esc(code(x))}</button>`).join(' ')}</p>${isContinuationCar(c)?'<p><b>Không xét khen thưởng cho CAR tiếp theo, kể cả khi kết quả đánh giá đạt yêu cầu.</b></p>':''}${c.monitoringClosedAt?`<p>${esc(reviewDeadlineNote(c))}</p>`:''}`;$('#modalBody .modalbody').prepend(block);
 }
};
// New restrictions are prospective for immutable old summaries; active proposals must re-check.
const editRewardBeforeContinuation=editReward;
editReward=function(id=null,carId=null){editRewardBeforeContinuation(id,carId);const r=state.rewards.find(r=>r.id===id),c=state.cars.find(c=>c.id===(r?.carId??carId??Number($('#rewardCar')?.value)));if(c&&isContinuationCar(c)&&$('#rewardForm')){const note=document.createElement('div');note.className='note';note.textContent='CAR tiếp theo: hệ thống luôn tính 0đ, không cộng cơ bản, cấp độ hoặc sửa quy trình. HR vẫn ghi nhận tổng kết không thưởng để hoàn tất hồ sơ.';$('#rewardForm').prepend(note);}};
rulePages.push({id:'overdueContinuation',title:'CAR quá hạn & số theo dõi tiếp',summary:'Quyết định tại review, phải đánh giá CAR cũ và loại thưởng CAR tiếp theo.',body:()=>ruleTable(['Nhóm quy định','Cách áp dụng'],[
 ['Khi nào CAR bị quá hạn giám sát?','Khi lập STC-FR-04-05, người giám sát nhập ngày bắt đầu CAR và số tháng giám sát. Hệ thống tính ra ngày phải kết thúc theo dõi, có điều chỉnh ngày nghỉ theo lịch đã thiết lập. Nếu đã qua ngày này mà CAR vẫn chưa kết thúc theo dõi thì CAR bị quá hạn giám sát. Ví dụ: bắt đầu 01/09/2026, giám sát 3 tháng → hạn 01/12/2026; từ 02/12/2026 là quá hạn nếu chưa kết thúc theo dõi. Từ tháng 11/2026, hệ thống nhắc HR đưa CAR vào review để xem xét tiến độ và hướng xử lý.'],
 ['Khi đã quá hạn giám sát','Ngay khi HR ký và gửi biên bản STC-FR-04-09, hệ thống giao đánh giá CAR kết thúc theo dõi. Nếu kết luận có mở CAR mới, hệ thống đồng thời phát hành CAR nhánh. TỔNG GIÁM ĐỐC ký để chốt biên bản.'],
 ['Không bỏ bước đánh giá','Cả hai phương án đều yêu cầu đánh giá CAR hiện tại. Kết thúc theo dõi không đồng nghĩa đã hoàn tất hồ sơ hoặc đã khắc phục đạt. CAR cũ đang đánh giá tiếp tục được review đến khi đóng.'],
 ['Số CAR tiếp theo','STC-FR-04-05-170 → STC-FR-04-05-170-01 → STC-FR-04-05-170-02… Suffix tăng theo CAR gốc, không lồng thành 170-01-01. CAR gốc khác có dãy riêng. Không lấy số STT CAR độc lập kế tiếp; không tái sử dụng suffix đã cấp.'],
 ['Hiệu lực và tự động phát hành CAR tiếp theo','Ngày tiếp nhận vấn đề và ngày phát hành CAR nhánh đều là ngày HR ký và gửi biên bản. Hạn lập CAR nhánh tính từ ngày phát hành theo quy định một tháng hiện hành.'],
 ['Liên kết và lịch sử','Giữ CAR gốc, CAR trước, CAR sau và biên bản review phê duyệt. Không sao chép chữ ký hoặc kết quả đạt sang CAR mới. Hồ sơ cũ đã có số được giữ nguyên; số nhánh áp dụng cho lần phát hành tiếp theo theo quy định mới.'],
 ['Điều kiện khen thưởng','Tất cả CAR tiếp theo như 170-01, 170-02… không thuộc diện khen thưởng, kể cả dữ liệu và kết quả đạt, RPN giảm, cấp A/B/C hoặc có sửa quy trình. Tổng tiền các thành viên là 0đ. HR vẫn xác nhận tổng kết không thưởng. Điều kiện này không làm mất quy tắc xét thưởng riêng của CAR gốc.'],
 ['Kiểm soát tính thưởng','Hệ thống nhận diện từ liên kết CAR và số nhánh; HR không thể bật đủ điều kiện để vượt quy tắc. Không đưa CAR tiếp theo vào bảng chi thưởng năm. Bản demo dùng dữ liệu trình duyệt và chữ ký / email mô phỏng.']])});
render();
