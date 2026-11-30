const reviewHandoffMailRows=[
 [
  "Kết thúc theo dõi – Đánh giá",
  "Người giám sát phụ trách CAR được đánh giá",
  "Gửi 1 email yêu cầu lập phiếu đánh giá STC-FR-04-07, kèm liên kết mở phiếu và hạn gửi người khảo hạch. Người phụ trách phải lập, ký và gửi phiếu trong 7 ngày lịch, tính từ ngày sau khi HR ký gửi biên bản."
 ],
 [
  "Kết thúc theo dõi – Đánh giá – Mở CAR mới",
  "Người phụ trách đánh giá CAR cũ và người giám sát được giao CAR nhánh",
  "Gửi 2 email riêng: một thư giao đánh giá CAR cũ như trên, một thư giao lập phiếu CAR nhánh STC-FR-04-05. Thư thứ hai ghi mã CAR nhánh, CAR liền trước, hạn nộp và liên kết mở phiếu mới. Ngày phát hành và tiếp nhận của nhánh là ngày HR ký gửi; hạn nộp là một tháng từ ngày đó, có điều chỉnh ngày nghỉ."
 ]
];
function reviewHandoffMailGuide(){return `<h3>Email tự động khi HR ký và gửi biên bản review</h3><p>Ngay khi HR ký và gửi biên bản STC-FR-04-09, hệ thống tự động gửi email theo kết luận của từng CAR.</p>${ruleTable(["Kết luận đã gửi", "Người nhận email", "Email và việc cần làm"],reviewHandoffMailRows)}<p>Người khảo hạch có 7 ngày lịch từ ngày sau khi nhận phiếu đánh giá để ký trình TỔNG GIÁM ĐỐC. TỔNG GIÁM ĐỐC ký chốt biên bản review sau đó vẫn giữ nguyên các hạn đã tính.</p>`;}
function meetingDecisionGuide(){
 return ruleTable(["Tình trạng tại ngày họp", "Kết luận trong biên bản", "Cách xử lý"],[
 ["Quá hạn nộp phiếu CAR", "Quá hạn nộp phiếu CAR – Chưa lập CAR", "Hệ thống ghi nhận khi đã qua hạn nộp mà người giám sát chưa ký gửi. HR ghi việc cần làm và người phụ trách."],
 ["Phiếu CAR đang chờ ký hoặc xét duyệt", "Theo dõi ký duyệt phiếu CAR", "Mở phiếu để xem người đang cần ký, người chưa tới lượt hoặc người đang xem xét."],
 ["Đang giám sát, còn hạn", "Tiếp tục theo dõi / Kết thúc theo dõi – Đánh giá", "HR chọn tiếp tục khi còn việc cần làm hoặc cần theo dõi hiệu quả. Nếu đã khắc phục xong, HR có thể đề nghị kết thúc sớm để TỔNG GIÁM ĐỐC duyệt. Ngày họp trùng ngày hết hạn vẫn thuộc trường hợp này."],
 ["Đang giám sát, đã quá hạn", "Kết thúc theo dõi – Đánh giá / Kết thúc theo dõi – Đánh giá – Mở CAR mới", "Ngay khi HR ký và gửi biên bản STC-FR-04-09, hệ thống giao đánh giá CAR kết thúc theo dõi. Nếu kết luận có mở CAR mới, hệ thống đồng thời phát hành CAR nhánh. TỔNG GIÁM ĐỐC ký để chốt biên bản."],
 ["Chờ lập, bổ sung hoặc ký phiếu đánh giá", "Theo dõi hoàn tất phiếu đánh giá", "Theo dõi bước còn thiếu trên STC-FR-04-07. Nếu đã có phiếu, mở phiếu để xem nội dung và chữ ký còn thiếu."],
 ["CAR đã đóng hoặc HR đã xác nhận tổng kết", "Tra cứu trong lịch sử", "Loại khỏi kỳ mới và danh sách còn được phép cập nhật. Biên bản đã trình ký hoặc đã chốt giữ danh sách của kỳ đó. Khen thưởng cuối năm được xử lý riêng."]
 ]);
}
const rewardRule={base:[300000,150000,0,0],grade:{A:200000,B:150000,C:100000,D:0},revision:300000,ratio:.5};
const currency=n=>new Intl.NumberFormat('vi-VN').format(n)+'đ';
const rulePages=[
 {id:'flow',title:'Lưu trình CAR',summary:'Từ phát hành đến ký đánh giá và HR xác nhận thưởng.',body:()=>`
 <div class="note">Lưu trình đã thống nhất. Demo mô phỏng các bước ký và email; chưa có xác thực người dùng, lưu trữ dùng chung và gửi thư thật.</div>
 ${ruleTable(['Giai đoạn','Người thực hiện','Kết quả / bước tiếp theo'],[
 ['Ghi nhận & phát hành','HR / ĐDLĐ','Ghi vấn đề, chọn nhóm, giao người giám sát, đặt hạn nộp. Khi phát hành, hệ thống cấp số CAR và thông báo người được giao.'],
 ['Xóa bộ phận','Quản trị','Trong Quản trị → Bộ phận, chọn Xóa và xác nhận để xóa hẳn bộ phận khỏi danh mục. Nếu còn người dùng, hãy chuyển họ sang bộ phận khác trước. Hồ sơ CAR đã lập vẫn giữ tên bộ phận.'],
 ['Điều chỉnh thông tin phát hành','HR / ĐDLĐ','Trong Danh sách CAR, chọn dòng rồi nhấn Sửa. HR có thể cập nhật vấn đề, bộ phận, người giám sát và các thông tin phát hành. Khi lưu, danh sách và quyền giám sát cập nhật ngay. Hệ thống lưu lịch sử điều chỉnh, giữ số CAR, ngày phát hành, chữ ký và bản báo cáo đã gửi ký. Thao tác sửa không gửi lại email phát hành.'],
 ['Lập báo cáo STC-FR-04-05','Người giám sát và người tham gia','Phân tích nguyên nhân, lập hành động, đề xuất hạn khắc phục, thời gian giám sát và chứng từ. Lưu nháp để nhập tiếp.'],
 ['Lấy chữ ký thành viên','Người lập và thành viên tham gia','Chọn nhiều người, gửi yêu cầu ký một lần. Các thành viên có thể ký song song. Chờ đủ chữ ký bắt buộc trước khi chuyển HR.'],
 ['Tiếp nhận & chỉ định khảo hạch','HR / ĐDLĐ','Sau khi người giám sát và toàn bộ thành viên đã ký, HR nhận thông báo, chọn người khảo hạch và ký trình TỔNG GIÁM ĐỐC ký duyệt.'],
 ['Phê duyệt phương án','TỔNG GIÁM ĐỐC','Chọn đúng một cấp độ A/B/C/D khi ký phê duyệt CAR STC-FR-04-05; hệ thống tự chuyển cấp độ sang tổng kết thưởng.'],
 ['Bắt đầu giám sát','Hệ thống','Chữ ký TỔNG GIÁM ĐỐC tự chuyển CAR sang giám sát và xếp mail báo người giám sát cùng HR. Người giám sát thực hiện phương án, theo dõi hiệu quả và báo cáo tại kỳ review.'],
 ['Review tháng STC-FR-04-09','HR / ĐDLĐ, người tham gia và TỔNG GIÁM ĐỐC','HR lập lịch, ghi kết quả từng CAR vào biên bản, ký và gửi người tham gia. Thành viên ký song song, sau đó TỔNG GIÁM ĐỐC duyệt.'],
 ['Giao việc khi HR ký gửi biên bản','Hệ thống','Ngay khi HR ký và gửi biên bản STC-FR-04-09, hệ thống giao đánh giá CAR kết thúc theo dõi. Nếu kết luận có mở CAR mới, hệ thống đồng thời phát hành CAR nhánh. TỔNG GIÁM ĐỐC ký để chốt biên bản.'],
 ['Lập phiếu đánh giá STC-FR-04-07','Người giám sát','Nhận email kèm phiếu lấy sẵn dữ liệu CAR; điền nhận xét, bằng chứng, RPN mới, ký và gửi người khảo hạch HR đã chọn sẵn.'],
 ['Khảo hạch & BLĐ ký','Người khảo hạch, sau đó BLĐ','Xem xét dữ liệu, chọn kết luận đánh giá, ký hoặc trả bổ sung; BLĐ nhận xét và ký phần đánh giá.'],
 ['Tổng kết điều kiện & tiền thưởng','HR / ĐDLĐ','Sau khi BLĐ ký STC-FR-04-07: hệ thống tính đề xuất, HR kiểm tra điều kiện, phân bổ từng người và xác nhận tổng kết, kể cả trường hợp không được thưởng.'],
 ['Đóng hoàn toàn hồ sơ','HR / ĐDLĐ và hệ thống','CAR đã đóng hoặc đã được HR xác nhận tổng kết được loại khỏi các kỳ đang lập. HR tổng kết thưởng vào cuối năm.']])}
 <p>Trong các menu CAR, hồ sơ được xếp theo số CAR giảm dần trước khi phân trang. Trong cùng một số CAR gốc, nhánh có hậu tố lớn hơn hiển thị trước, ví dụ 171, 170-02, 170-01, 170. Thứ tự này cũng áp dụng khi tra cứu hoặc lọc.</p>
 <p class="hint">STC-FR-04-05: Báo cáo CAR. STC-FR-04-07: Phiếu đánh giá kết quả. STC-FR-04-09: Biên bản review định kỳ. Không dùng STC-FR-04-09 thay phiếu đánh giá cá nhân của CAR.</p>`},
 {id:'roles',title:'Vai trò & ký duyệt',summary:'Ai lập, ai theo dõi, ai ký và ai xác nhận.',body:()=>`
 ${ruleTable(['Vai trò','Trách nhiệm'],[
 ['HR / ĐDLĐ','Là cùng vai trò theo cách công ty đang vận hành: phát hành, giao người giám sát, tiếp nhận, chỉ định người khảo hạch, theo dõi review và xác nhận tổng kết thưởng.'],
 ['Người giám sát CAR','Tiếp nhận công việc; phối hợp lập STC-FR-04-05; theo dõi tiến độ, bằng chứng; lập và ký phần giám sát trên STC-FR-04-07.'],
 ['Người tham gia','Phối hợp xử lý, xem nội dung và ký xác nhận khi được yêu cầu. Có thể chọn nhiều người và gửi yêu cầu đồng thời.'],
 ['Người khảo hạch','Kiểm tra bằng chứng và kết quả, ghi nhận xét, ký và trình TỔNG GIÁM ĐỐC trong 7 ngày lịch kể từ ngày sau khi nhận phiếu.'],
 ['Ban lãnh đạo','Nhận xét và ký kết quả đánh giá STC-FR-04-07 theo phân công.'],
 ['TỔNG GIÁM ĐỐC','Chọn cấp độ A/B/C/D khi phê duyệt phiếu CAR. TỔNG GIÁM ĐỐC ký chốt biên bản. Hệ thống giữ ngày giao việc, các hạn và số CAR nhánh đã cấp khi HR ký gửi.'],
 ['Kinh doanh','Gửi báo cáo CAR đã được phê duyệt cho khách hàng theo quy trình.'],
 ['R&D','Lập, cập nhật PFMEA cho OEM / ODM theo phạm vi trách nhiệm trong quy trình.']])}
 <h3>Quy tắc chữ ký đã thống nhất</h3><ul class="rule-list"><li>Chọn người tham gia không đồng nghĩa đã ký. Mỗi người phải tự xem và xác nhận.</li><li>Lưu nháp không gửi yêu cầu ký. Nút Ký và gửi mới chuyển hồ sơ sang bước kế tiếp.</li><li>Lưu người ký, vai trò, thời điểm và phiên bản nội dung đã ký.</li><li>Nội dung thay đổi sau khi ký phải được xác nhận lại trên phiên bản mới; chữ ký cũ giữ trong lịch sử.</li><li>Phần tổng kết HR thực hiện sau BLĐ ký phải lưu riêng với phần đánh giá đã ký, giữ được nội dung được ký tại thời điểm đó.</li></ul>
 <p class="hint">Các quy tắc ký này là thiết kế mục tiêu. Demo hiện chưa có chữ ký cá nhân hoặc phân quyền đăng nhập theo từng vai trò.</p>`},
 {id:'records',title:'Số CAR & thời hạn',summary:'Cách cấp số, phân loại và theo dõi các mốc riêng.',body:()=>`
 ${ruleTable(['Quy tắc','Cách áp dụng'],[
 ['Cấu trúc số CAR','CAR độc lập: STC-FR-04-05-166, STC-FR-04-05-167… tăng liên tục qua các năm, không đặt lại 001. CAR mở tiếp dùng số nhánh theo CAR gốc: STC-FR-04-05-170-01, -02…; không lấy STT CAR độc lập mới.'],
 ['Thời điểm cấp số','Khi HR phát hành. Thiết kế sử dụng thực tế: nháp chưa cấp số; số đã phát hành bị hủy không được cấp lại. Demo hiện cấp số trên trình duyệt, chưa bảo đảm chống trùng giữa nhiều máy.'],
 ['Ngày trên tên file','Tên dự kiến: CAR STC-FR-04-05-166(ddMMyyyy).pdf, với ngày phát hành. Số và ngày được lưu riêng. Demo đang dùng chức năng in của trình duyệt.'],
 ['Ngày tiếp nhận','Là mốc tiếp nhận vấn đề thực tế; không mặc định thay bằng ngày nhập dữ liệu lên web khi nhập hồ sơ cũ.'],
 ['Hạn nộp báo cáo','Từ ngày HR phát hành CAR, hạn nộp STC-FR-04-05 là sau 1 tháng lịch; ngày cuối tháng giới hạn theo tháng đích. Nếu hạn trùng Chủ nhật hoặc ngày nghỉ Việt Nam đã thiết lập, dời sang ngày làm việc kế tiếp. Nhắc trước hạn 7 ngày, người gửi là HR. Nộp báo cáo được tính khi người giám sát ký và gửi thành viên ký; sau đó theo dõi chữ ký riêng. Hạn nộp khác hạn kết thúc giám sát.'],
 ['Hạn hoàn thành / kết thúc giám sát','Người giám sát nhập ngày bắt đầu CAR và số tháng giám sát (1–6). Hệ thống cộng tháng lịch; ngày cuối tháng được giới hạn theo tháng đích, rồi dời hạn sang ngày làm việc kế tiếp nếu trùng Chủ nhật hoặc ngày nghỉ công ty. Thứ Bảy vẫn làm việc. Không trừ ngày nghỉ khỏi từng tháng hoặc tính một tháng là 30 ngày.'],
 ['Lịch nghỉ','Mặc định dùng lịch lễ và các đợt nghỉ theo công bố Nhà nước Việt Nam đã nạp cho năm 2026–2027, có nguồn tra cứu trong Quản trị → Lịch nghỉ. Chủ nhật nghỉ, thứ Bảy thông thường làm việc; những thứ Bảy nằm trong đợt nghỉ được công bố cũng được loại. HR chỉ nhập thêm nếu công ty có ngày nghỉ riêng. Các năm tiếp theo cần cập nhật lịch chính thức; không tự phỏng đoán lịch Tết. Hạn đã gửi ký lưu kèm lịch áp dụng, không tự đổi khi sửa lịch nghỉ.'],
 ['Đánh giá hiệu lực','Ngay khi HR ký và gửi biên bản STC-FR-04-09, hệ thống giao đánh giá CAR kết thúc theo dõi. Nếu kết luận có mở CAR mới, hệ thống đồng thời phát hành CAR nhánh. TỔNG GIÁM ĐỐC ký để chốt biên bản.'],
 ['Hạn kết thúc giám sát đã thiết lập','Dùng ngày kết thúc giám sát do người giám sát xác định khi lập STC-FR-04-05 làm căn cứ nhắc và đề nghị chuyển tiếp. Không dùng mốc cố định 6 tháng để kích hoạt chuyển tiếp.'],
 ['Lưu hồ sơ','CAR, FMEA / PFMEA, phiếu đánh giá và kết quả review được lưu theo thời hạn 3 năm trong tài liệu. Không tự xóa khi CAR kết thúc.']])}
 <h3>Nguồn phát sinh</h3>${ruleTable(['Nhóm','Mã tham chiếu'],[['Khách hàng','STC-FR-04-01'],['Bên ngoài: NCC, nhà thầu…','STC-FR-04-02'],['Nội bộ','STC-FR-04-03'],['Sản xuất','STC-FR-04-04'],['Môi trường','STC-FR-04-10']])}
 <p class="hint">Ưu tiên xử lý theo mức rủi ro RPN. Không mặc định mọi vấn đề đều phải phát hành CAR; sự KPH nhẹ hoặc điểm nhận xét ĐGNB có thể do bộ phận tự cải thiện theo quy trình.</p>`},
 {id:'carSigning',title:'Lập CAR & ký thành viên',summary:'Chọn nhiều người tham gia, gửi ký đồng thời và HR chỉ định khảo hạch.',body:()=>`
 ${ruleTable(['Bước','Quy tắc đã thống nhất'],[
 ['Chọn thành viên','Người giám sát tích chọn nhiều người tham gia từ danh mục người dùng đang hoạt động có họ tên, bộ phận và email. Danh sách thành viên, người cần ký và vai trò hưởng thưởng cần phân biệt rõ.'],
 ['Lưu nháp','Cho phép người lập lưu nhiều lần và nhập tiếp, chưa gửi yêu cầu ký.'],
 ['Gửi ký cùng đợt','Bấm Ký & gửi người tham gia: ghi nhận người giám sát ký, thông báo tất cả người được tích chọn cùng một đợt. Không có nút gửi HR trực tiếp để bỏ qua thành viên. Các thành viên xem cùng phiên bản và ký song song, không phải chờ nhau.'],
 ['Theo dõi chữ ký','Hiển thị từng người chưa ký / đã ký / yêu cầu chỉnh sửa, kèm thời điểm và tổng tiến độ, ví dụ 3/5 người đã ký.'],
 ['Nhắc ký','Chỉ nhắc người chưa ký, không gửi lại yêu cầu cho người đã hoàn tất.'],
 ['Đủ chữ ký mới thông báo HR','Sau chữ ký cuối cùng, hệ thống xếp một thư cho mỗi tài khoản HR đang hoạt động. Gmail HR xác nhận gửi mới ghi đã gửi. Với hồ sơ cũ còn chờ, HR có thể nhận lại thông báo của mình ngay trên phiếu.'],
 ['RPN ban đầu','Người giám sát thiết lập S, P, D trên phiếu CAR. Sau khi đủ chữ ký, HR xem điểm ở chế độ chỉ đọc.'],
 ['HR / ĐDLĐ tiếp nhận','HR chọn người khảo hạch và ký trình TỔNG GIÁM ĐỐC ký duyệt phương án CAR.'],
 ['Thay đổi nội dung','Giữ lịch sử phiên bản và chữ ký cũ; người liên quan xác nhận lại nội dung mới. Không tự gắn chữ ký cũ vào báo cáo đã sửa.']])}
 <p class="hint">Thời gian gửi thực tế được ghi trong Email & lịch sử.</p>`},
 {id:'reviewRules',title:'Review tháng & ký STC-FR-04-09',summary:'Tạo lịch, ghi kết quả, HR ký, thành viên ký và TỔNG GIÁM ĐỐC duyệt.',body:()=>`
 ${reviewHandoffMailGuide()}
 <p>Trong kỳ chưa trình ký, HR chọn CAR đang giám sát hoặc đánh giá. Hệ thống tự bổ sung CAR quá hạn nộp báo cáo, phiếu CAR chờ ký duyệt và phiếu đánh giá đang lập, bị trả hoặc đang chờ ký.</p>
 <h3>Kết luận theo tình trạng CAR</h3>
 ${meetingDecisionGuide()}
 ${ruleTable(["Nội dung","Cách thực hiện"],[
 ["Dọn thông báo trên chuông", "Xóa thông báo hiện có chỉ ẩn các thông báo đang hiển thị của tài khoản đang đăng nhập, được lưu theo tài khoản khi mở lại web. Không xóa hồ sơ, không hoàn tất công việc, không hủy email và không ảnh hưởng người khác. Hồ sơ mới, bước xử lý hoặc phiên bản mới vẫn tạo thông báo mới."],
 ["Bốn lượt mail review và kiểm tra mẫu", "HR gửi lịch cho người giám sát và các vai trò tổ chức, duyệt; HR ký gửi biên bản cho danh sách review; đủ chữ ký mới tạo mail trình TỔNG GIÁM ĐỐC; TỔNG GIÁM ĐỐC ký xong tạo mail báo HR đã ký lập biên bản. Mail gửi TỔNG GIÁM ĐỐC dùng tiếng Trung phồn thể, các mail khác dùng tiếng Việt; trình bày khung bảng, Times New Roman. Link mời review mở phiếu CAR người nhận giám sát, link ký mở màn trình ký đúng phiên bản và tài khoản, link báo HR mở biên bản đã ký. Email mẫu có thể mở biên bản và ký thử trong lần xem hiện tại, không lưu chữ ký thật và không phải bằng chứng tự động gửi thật. Lịch review thực tế do HR tạo hoặc cập nhật và các bước ký xác thực được ghi vào hàng đợi gửi thật. Chỉ ghi Đã gửi khi Gmail trả mã thư; nếu thiếu kết nối đúng Gmail HR, thư vẫn Chờ gửi. HR mở Email & lịch sử hoặc hộp thư chờ gửi để gửi tiếp; lịch gửi nền chỉ hoạt động khi tài khoản HR đã kết nối đúng. Bản mẫu vẫn là mô phỏng và không gửi thư thật."],
 ["Vào xem và ký review từ mail hoặc website", "Không cần link mail để tìm biên bản: vào CAR → Review & Khen thưởng → Review tháng → chọn kỳ → Xem biên bản. Người giám sát chỉ thấy kỳ và dòng CAR được giao; HR và TỔNG GIÁM ĐỐC xem theo quyền hiện có. Link review chọn đúng menu này và mở cùng bảng STC-FR-04-09, không gắn với Tổng quan. Phần chữ ký nằm dưới bảng; chỉ người trong danh sách ký, đúng lượt và chưa ký mới có thao tác của mình. Link cũ hoặc sai tài khoản chỉ xem. Mẫu 2/4 và 3/4 có nút Ký thử ngay dưới bảng và cập nhật trạng thái trong lần mở hiện tại; không ghi chữ ký vào hồ sơ thật. Mail mời lịch chỉ để xem và chuẩn bị, không có nút ký."],
 ["CAR trong mail mời review và link phiếu", "Mail mời người giám sát chỉ liệt kê CAR thuộc lịch review mà chính địa chỉ email đó đang giám sát, kèm số lượng tương ứng; không đưa CAR của giám sát khác vào mail. Nút trong mail mở thẳng bảng STC-FR-04-09 · Biên bản review tháng HR đã lập, chỉ giữ các dòng CAR người nhận giám sát, kể cả khi chỉ có một CAR. Bảng giữ đủ cột số CAR/ngày, thể loại/vấn đề, người giám sát, đánh giá STC-FR-04-07, kết quả họp, ngày đánh giá lại và ghi chú. Bấm số CAR trên bảng để mở phiếu CAR STC-FR-04-05 tương ứng; đóng phiếu hoặc quay lại sẽ về đúng biên bản đã lọc. Không mở lại khung email hoặc trang Tổng quan. Khi mở, máy chủ kiểm tra quyền và giao diện đối chiếu lại người giám sát hiện tại; sai tài khoản, không còn được giao hoặc không còn quyền thì thông báo, không mở thay hồ sơ khác. HR và các vai trò quản lý vẫn xem theo quyền được thiết lập. Menu bên trái được giữ. Link ký biên bản và link báo HR mở riêng đúng bước; các trang mẫu cũng hiển thị phiếu, không hiển thị lại nội dung mail."],
 ["Thành phần lịch review", "Người giám sát CAR tham gia review. Vai trò Người tham gia CAR chỉ phối hợp xử lý và ký hồ sơ CAR, không được chọn vào lịch, nhận thư mời hoặc ký biên bản review chỉ vì tham gia CAR. HR / ĐDLĐ, Ban lãnh đạo và TỔNG GIÁM ĐỐC giữ vai trò tổ chức, xem xét và duyệt. Người có nhiều vai trò được chọn theo vai trò đủ điều kiện review đang hoạt động. Lịch mới lấy họ tên và email từ danh mục; trước khi gửi ký, hệ thống kiểm tra lại vai trò. Bản review đã trình ký hoặc đã chốt giữ nguyên lịch sử."],
 ["Lập lịch và ghi kết quả", "HR lập một kỳ theo tháng. Vào Review & Khen thưởng → Xem biên bản → Vào họp / Ghi kết quả. Mỗi CAR có một dòng để ghi kết luận, việc cần làm, người phụ trách, ngày đánh giá lại và ghi chú nếu có."],
 ["Hạn nộp và hạn giám sát", "Đối chiếu với ngày họp. Hạn nộp phiếu CAR là một tháng lịch từ ngày phát hành, có điều chỉnh ngày nghỉ. Hạn giám sát lấy từ phiếu CAR. Ngày đánh giá lại trong biên bản là mốc theo dõi riêng."],
 ["Lần review của từng CAR", "Dưới số CAR là thứ tự lần review và ngày họp của chính hồ sơ đó. Cùng một kỳ có thể là lần 1 của CAR này và lần 2 của CAR khác. Trả về rồi gửi lại cùng biên bản vẫn tính là một lần."],
 ["Tra cứu phiếu trong cuộc họp", "Người có quyền xem có thể mở phiếu đã lập ngay tại dòng CAR, kể cả khi đang chờ ký. Phiếu CAR có bốn mục Thông tin, Phân tích nguyên nhân, Hành động và Chứng từ. Đóng phiếu để trở lại dòng đang ghi kết quả."],
 ["Trình ký và hiệu lực", "Ngay khi HR ký và gửi biên bản STC-FR-04-09, hệ thống giao đánh giá CAR kết thúc theo dõi. Nếu kết luận có mở CAR mới, hệ thống đồng thời phát hành CAR nhánh. TỔNG GIÁM ĐỐC ký để chốt biên bản."],
 ["Kết quả kỳ họp và tiến độ hiện tại", "Kết quả cuộc họp lưu nội dung tại kỳ đã ký. Bảng tiến độ hiển thị trạng thái mới nhất từ hồ sơ CAR và phiếu đánh giá, kèm lần đã chốt gần nhất của từng CAR. Kỳ đang họp có thể chưa được duyệt."]
 ])}`},
 {id:'monitoringLimits',title:'Hạn giám sát & CAR kế tiếp',summary:'Nhắc review trước hạn 1 tháng; xem xét chuyển tiếp CAR chưa hoàn thành khi tới hạn giám sát đã thiết lập.',body:()=>`
 <div class="note">Quy định bổ sung theo thống nhất thiết kế ngày 19/11/2026. Căn cứ ngày kết thúc giám sát người giám sát đã thiết lập khi lập STC-FR-04-05, không dùng mốc cố định 6 tháng. Không tự kết thúc CAR chỉ vì đã tới hạn.</div>
 ${ruleTable(['Mốc / bước','Cách hoạt động đã thống nhất'],[
 ['Hạn giám sát ban đầu','Lưu hạn kết thúc giám sát tự tính từ ngày bắt đầu và số tháng giám sát trong STC-FR-04-05. Giữ riêng hạn ban đầu và mọi mốc được duyệt sau này; không thay hạn ban đầu bằng ngày review kế tiếp.'],
 ['Nhắc trước 1 tháng và 7 ngày','Trước hạn giám sát 1 tháng lịch: gửi mail từ HR và đánh dấu cần xem xét trong review. Trước hạn 7 ngày: nhắc lại, ghi rõ hạn và việc cần hoàn thành. Mỗi CAR/hạn/mốc chỉ ghi một thông báo; quá hạn tiếp tục được theo dõi trong review.'],
 ['Ví dụ giám sát 3 tháng','Bắt đầu 01/09/2026, kết thúc 01/12/2026: từ 01/11/2026, CAR được nhắc trong review tháng 11 để xem xét kết quả và chuẩn bị đánh giá.'],
 ['Tới hạn giám sát đã thiết lập, chưa hoàn thành','Tự đánh dấu cần xem xét trong review STC-FR-04-09; không tự chọn kết luận hoặc bắt buộc mở CAR mới. HR thấy việc còn thiếu, người giám sát, ngày kết thúc giám sát đã thiết lập và lý do chuyển tiếp.'],
 ['Thông tin phát hành và ngày tiếp nhận CAR nhánh','Ngày tiếp nhận vấn đề và ngày phát hành CAR nhánh đều là ngày HR ký và gửi biên bản. Hạn lập CAR nhánh tính từ ngày phát hành theo quy định một tháng hiện hành.'],
 ['Thông tin CAR mới','CAR nhánh lấy nội dung vấn đề, mô tả, phân loại, bộ phận, người giám sát, email và thông tin liên quan ĐGNB hoặc mục tiêu từ CAR gốc. Mô tả ghi thêm số CAR liền trước và nội dung cần xử lý từ biên bản. Người giám sát nhận phiếu mới để lập kế hoạch và trình ký. CAR nhánh dùng cùng luồng với CAR gốc: lập phiếu → người tham gia ký → HR chọn người khảo hạch và trình TỔNG GIÁM ĐỐC → TỔNG GIÁM ĐỐC ký duyệt → tự chuyển sang giám sát và review → đánh giá STC-FR-04-07 → HR tổng kết. CAR nhánh không kế thừa chữ ký, cấp độ hoặc kết quả đánh giá cũ; không xét khen thưởng. Nếu tiếp tục mở nhánh, tăng hậu tố -01, -02 và không tạo trùng.'],
 ['Review kỳ tiếp theo','CAR tiếp theo áp dụng cùng hạn lập và điều kiện review như CAR gốc.']])}`},
 {id:'assessment',title:'Phiếu đánh giá STC-FR-04-07',summary:'Lập phiếu, khảo hạch, BLĐ ký, lưu hồ sơ và hai lối tra cứu.',body:()=>`
 ${ruleTable(['Bước','Quy tắc đã thống nhất'],[
 ['Tạo phiếu và thông báo','Người giám sát nhận email giao lập STC-FR-04-07 khi HR ký và gửi biên bản. Trong 7 ngày lịch kể từ ngày tiếp theo, người giám sát phải lập, ký và gửi phiếu tới người khảo hạch.'],
 ['Gửi email giao lập phiếu','Với hồ sơ thực tế, hệ thống gửi từ Gmail HR đã cấu hình tới người giám sát của CAR. Nếu Gmail chưa kết nối đúng tài khoản, thư được lưu chờ gửi. Hồ sơ giả lập dùng thông báo mô phỏng.'],
 ['Thông tin điền sẵn','Lấy số CAR, ngày CAR, người giám sát, nội dung và RPN ban đầu từ hồ sơ hiện có; không yêu cầu nhập lại.'],
 ['Hạn trình TỔNG GIÁM ĐỐC','Người khảo hạch phải ký và trình TỔNG GIÁM ĐỐC trong 7 ngày lịch, tính từ ngày sau khi nhận phiếu do người giám sát ký gửi.'],
 ['Người giám sát đánh giá','Ghi nhận thời gian và kết quả khắc phục. Có thể thêm nhiều ảnh/PDF và liên kết bằng chứng. Khi người giám sát ký, phiếu chuyển đến người khảo hạch đã được HR chỉ định.'],
 ['Người khảo hạch','Lấy sẵn người HR đã chỉ định khi tiếp nhận CAR. Đối chiếu RPN ban đầu với bằng chứng, chấm lại S/P/D từ 1 đến 10, ghi căn cứ và chọn kết luận theo mẫu STC-FR-04-07, ký hoặc yêu cầu bổ sung kèm ý kiến.'],
 ['BLĐ ký','TGĐ xem điểm trước và sau, căn cứ và kết luận của người khảo hạch để ký hoặc trả bổ sung.'],
 ['HR tổng kết','Sau khi BLĐ ký, hồ sơ chuyển Chờ HR xác nhận tổng kết thưởng. Tính đề xuất theo quy tắc, HR kiểm tra và xác nhận; không tự gắn chữ ký của HR vào phần đánh giá đã ký.'],
 ['Thông báo sau khi lập phiếu','Các bước chuyển người khảo hạch, TGĐ và HR tổng kết hiện ghi thông báo trong web. Email giao lập từ HR được theo dõi riêng trong lịch sử gửi.'],
 ['Nơi lưu','Phiếu và bằng chứng gắn với hồ sơ CAR, dùng cùng số CAR. Một phiếu có thể mở từ nhiều lối tra cứu nhưng không tạo các bản dữ liệu độc lập.'],
 ['Lối xem từ CAR','Danh sách CAR → chọn số CAR → Phiếu đánh giá STC-FR-04-07.'],
 ['CAR & Phiếu đánh giá','Báo cáo CAR và phiếu đánh giá STC-FR-04-07 cùng một menu. Chọn CAR để mở báo cáo, lập hoặc ký đánh giá khi đến bước; phiếu đã ký đủ có thể xem lại.'],
 ['Trạng thái phiếu','Chờ lập / đang lập → chờ khảo hạch → yêu cầu bổ sung (nếu có) → chờ BLĐ ký → chờ HR xác nhận tổng kết → hoàn tất.']])}
 <p class="hint">Phiếu STC-FR-04-07 và bằng chứng lưu cùng CAR trong trình duyệt. Tra cứu tại CAR & Phiếu đánh giá và dùng luồng ký giả lập; chưa có lưu trữ tập trung hoặc chữ ký đã xác thực.</p>`},
 {id:'tracking',title:'Việc còn thiếu & email',summary:'HR theo dõi việc còn thiếu theo trạng thái CAR.',body:()=>`
 ${ruleTable(['Việc còn thiếu','Người / bước đang chờ','Review và mail mời kỳ sau'],[
 ['CAR đã duyệt và đang giám sát','Người giám sát báo cáo tại kỳ review','Vẫn có'],
 ['Chưa lập / chưa nộp STC-FR-04-07 hoặc thiếu bằng chứng','Người giám sát','Vẫn có'],
 ['Chờ khảo hạch xem xét ký hoặc yêu cầu bổ sung','Người khảo hạch hoặc người giám sát được trả hồ sơ','Vẫn có'],
 ['Chờ BLĐ ký phiếu đánh giá','BLĐ','Vẫn có'],
 ['Chờ xác nhận điều kiện, tiền thưởng và tổng kết','HR / ĐDLĐ','CAR đã đóng chuyển sang mục Khen thưởng để HR tổng kết.'],
 ['Đánh giá, ký duyệt và tổng kết đã hoàn tất; đã đóng hồ sơ','Không còn việc mở','Không tự đưa vào kỳ mới; lịch sử review cũ vẫn giữ']])}
 <h3>Thông tin HR cần nhìn thấy</h3><ul class="rule-list"><li>Số CAR, vấn đề và trạng thái khắc phục chuyên môn.</li><li>Việc cụ thể còn thiếu, người / vai trò đang phụ trách, thời điểm chuyển bước và thời gian chờ.</li><li>Hạn xử lý hoặc số ngày quá hạn khi bước đó có thời hạn được đặt.</li><li>Ví dụ: “Đã khắc phục — chờ khảo hạch ký”, tránh yêu cầu làm lại phần khắc phục đã hoàn thành.</li><li>Người giám sát vẫn được đưa vào danh sách nhận email mời họp để báo cáo phần việc còn chờ.</li></ul>
 ${reviewHandoffMailGuide()}
 <h3>Thông báo theo sự kiện</h3>${ruleTable(['Sự kiện','Người nhận / nội dung'],[
 ['HR phát hành CAR','Người giám sát: số CAR, nội dung vấn đề, hạn nộp và link lập STC-FR-04-05.'],
 ['Gửi ký thành viên','Tất cả người được chọn nhận yêu cầu cùng đợt; từng người ký độc lập. Nhắc lại chỉ gửi người chưa ký.'],
 ['STC-FR-04-05 đủ chữ ký','Sau chữ ký cuối cùng, hệ thống xếp thư báo HR chọn người khảo hạch. HR mở phiếu, chọn người khảo hạch rồi bấm “Trình TỔNG GIÁM ĐỐC ký duyệt”. RPN ban đầu đã được lưu theo phiên bản người giám sát ký.'],
 ['Tạo lịch review','Người giám sát CAR và các vai trò HR / lãnh đạo / TỔNG GIÁM ĐỐC được mời nhận lịch. Người chỉ có vai trò Người tham gia CAR không nhận lịch review. Người giám sát không có CAR trong kỳ không được đưa vào danh sách bắt buộc ký; mail chờ gửi kiểm tra lại phân công hiện tại trước khi gửi. Người giám sát chỉ thấy các CAR mình giám sát.'],
 ['HR ký kết quả STC-FR-04-09 rồi lưu & gửi mail','Những người tham gia theo lịch review nhận email ký cùng đợt. Đủ chữ ký thành viên mới trình TỔNG GIÁM ĐỐC.'],
 ['TỔNG GIÁM ĐỐC ký STC-FR-04-09','Ghi nhận chữ ký của đúng tài khoản, chốt biên bản và tạo mail báo HR đã ký lập biên bản. Giữ nguyên ngày giao việc, các hạn và số CAR nhánh đã cấp khi HR ký gửi.'],
 ['TỔNG GIÁM ĐỐC duyệt STC-FR-04-05','Ngay khi ký duyệt STC-FR-04-05, CAR tự chuyển sang giám sát. Hệ thống xếp một mail cho người giám sát và từng HR đang hoạt động; nếu trùng email chỉ gửi một lần. Link mở phiếu CAR đã duyệt theo quyền tài khoản. HR có thể đưa CAR vào kỳ review ngay. CAR nhánh áp dụng cùng quy tắc.'],
 ['Người khảo hạch ký STC-FR-04-07','Mail trình TỔNG GIÁM ĐỐC mở trực tiếp phiếu đánh giá để ký.'],
 ['TỔNG GIÁM ĐỐC ký hoàn tất STC-FR-04-07','Mail báo HR kiểm tra và ký tổng kết. CAR nhánh vẫn tổng kết, tiền thưởng là 0đ.'],
 ['Người giám sát ký STC-FR-04-07','Người khảo hạch đã được HR chọn nhận email xem xét và ký.'],
 ['BLĐ ký STC-FR-04-07','Chuyển HR kiểm tra và xác nhận tổng kết thưởng.'],
 ['Sắp đến hạn / quá hạn','Hạn kết thúc giám sát: nhắc trước 1 tháng và trước 7 ngày; quá hạn ghi nhận thông báo để review. Hạn nộp báo cáo nhắc trước 7 ngày và quản lý riêng.'],
 ['Email tổng hợp','Gom CAR cần xử lý theo từng người; dừng nhắc bước đã xong. Gửi thư thành công không được coi là người nhận đã tiếp nhận.'],
 ['Chống trùng phiếu và email','TỔNG GIÁM ĐỐC ký chốt biên bản. Hệ thống giữ ngày giao việc, các hạn và số CAR nhánh đã cấp khi HR ký gửi.']])}
 <p class="hint">Các thông báo ký CAR, giao đánh giá, giao CAR nhánh, ký biên bản review, duyệt phương án và hoàn tất đánh giá có hàng đợi gửi thật theo trạng thái được máy chủ xác nhận. Thư mẫu và các nhắc hạn chưa được nối lịch chạy nền vẫn là mô phỏng. Chỉ đánh dấu Đã gửi khi Gmail trả mã thư; thiếu kết nối Gmail HR thì giữ Chờ gửi. Không tự gửi lại thư Cần xác minh. Giờ hiển thị: Việt Nam (UTC+7).</p>`},
 {id:'rewards',title:'Điều kiện & tính thưởng',summary:'Mức thưởng, điều kiện áp dụng và chia đều nhóm hỗ trợ.',body:()=>`
 <div class="note">Căn cứ STC-WI-26 PB05 và xác nhận của Duyên: nhóm hỗ trợ chia đều phần trăm; chỉ dữ liệu đạt yêu cầu mới xét cộng cấp độ và sửa quy trình.</div>
 <p class="hint">Thực hiện phần Tổng kết sau khi BLĐ ký phiếu STC-FR-04-07. Hệ thống đề xuất điều kiện và số tiền; HR xem xét sai sót, xác nhận kết quả. Dữ liệu tính gồm căn cứ và phiên bản quy tắc; không tự coi là đã chi trả.</p>
 <h3 style="margin-top:22px">Điều kiện trước khi tính</h3><ul class="rule-list"><li>CAR tiếp theo sau kết thúc như STC-FR-04-05-170-01, -02… không thuộc diện khen thưởng, kể cả kết quả đạt; hệ thống tính 0đ, không cộng cấp độ hoặc sửa quy trình.</li><li>Nguyên nhân và hành động khắc phục được xác định rõ.</li><li>Ngày kết thúc thực tế không vượt thời gian ghi trong báo cáo. Không tự lấy ngày HR xác nhận thưởng làm ngày kết thúc khắc phục.</li><li>RPN sau đánh giá không lớn hơn 50% RPN ban đầu.</li><li>Không áp dụng với CAR về mục tiêu; không áp dụng với ĐGNB, trừ ĐGNB có sửa quy trình.</li><li>Cấp độ A/B/C/D do TỔNG GIÁM ĐỐC chọn khi ký phê duyệt CAR STC-FR-04-05; HR chỉ xem cấp độ đã lưu khi tổng kết.</li><li>Chỉ dữ liệu đạt yêu cầu mới xét mức thưởng theo cấp độ và sửa quy trình. Sửa quy trình cần chứng từ STC-FR-05-01.</li><li>Thiếu dữ liệu hoặc chưa đủ căn cứ thì HR cần xem xét bổ sung, không mặc định đủ điều kiện thưởng.</li></ul>
 ${ruleTable(['Kết quả đánh giá','Thưởng cơ bản'],[['Dữ liệu đạt, giải quyết được vấn đề','300.000đ'],['Dữ liệu đạt, chưa giải quyết được vấn đề','150.000đ'],['Dữ liệu không phù hợp','0đ; không cộng cấp độ hoặc sửa quy trình'],['Không có dữ liệu đánh giá','0đ; không cộng cấp độ hoặc sửa quy trình']])}
 ${ruleTable(['Phần cộng khi đủ điều kiện','Số tiền'],[['Cấp A / B / C / D','200.000đ / 150.000đ / 100.000đ / 0đ'],['Có sửa quy trình, kèm STC-FR-05-01','300.000đ']])}
 <div class="formula">Tổng thưởng CAR = Thưởng cơ bản + Thưởng cấp độ + Thưởng sửa quy trình</div>
 ${ruleTable(['Số thành viên','Người trực tiếp làm báo cáo','Nhóm hỗ trợ'],[['1 người','100%','—'],['2 người','70%','30%'],['Từ 3 người','60%','40%, chia đều cho những người hỗ trợ']])}
 <p class="hint">Vai trò hưởng thưởng phải xác định riêng: trực tiếp làm báo cáo hoặc hỗ trợ. Người khảo hạch / BLĐ không tự được thêm vào danh sách thưởng chỉ vì có ký hồ sơ.</p>
 <h3>Ví dụ</h3><p class="subtitle">CAR đủ điều kiện, giải quyết được vấn đề, cấp A, có sửa quy trình và có 3 người: tổng 800.000đ; người làm báo cáo 480.000đ; mỗi người hỗ trợ 160.000đ.</p>
 <button style="margin-top:18px" class="primary" onclick="showRewardCalculator()">Tính thử theo quy tắc</button>
 <p class="hint">Chức năng tính thử minh họa, chưa tạo khoản thưởng được HR xác nhận cho CAR thực tế.</p>`},
 {id:'pdf',title:'PDF, chữ ký & lưu hồ sơ',summary:'Giữ cấu trúc mẫu gốc; hiển thị đúng chữ ký và phiên bản đã ký.',body:()=>`
 ${ruleTable(['Biểu mẫu','Nội dung và chữ ký khi xuất PDF'],[
 ['STC-FR-04-05 — Báo cáo CAR','Giữ các phần thông tin, phân tích 8D & 5M1E, hành động, thời gian, chứng từ, đào tạo. Có người lập, người tham gia, HR / ĐDLĐ tiếp nhận, người phê duyệt và cấp độ theo bố cục mẫu.'],
 ['STC-FR-04-07 — Phiếu đánh giá','Giữ phần đánh giá của người giám sát, người khảo hạch, BLĐ và chữ ký tương ứng. Phần Tổng kết điều kiện thưởng và mức thưởng từng người được ghi nhận sau HR xác nhận.'],
 ['STC-FR-04-09 — Kết quả định kỳ','Giữ bảng số CAR / ngày, thể loại, lỗi phát sinh, người giám sát, kết quả họp, ngày đánh giá lại và ghi chú; phần cuối có Người lập, Người tham gia và TỔNG GIÁM ĐỐC ký.']])}
 <ul class="rule-list"><li>Xuất theo bố cục biểu mẫu đã cung cấp, giữ tiêu đề, mã biểu mẫu, phiên bản, bảng và các phần nội dung; không chỉ in nguyên giao diện web.</li><li>Chỉ hiển thị chữ ký của người thực sự đã ký đúng phiên bản. Chưa ký để trống; bản chưa hoàn tất được nhận diện là BẢN NHÁP.</li><li>Nội dung dài hoặc nhiều người ký cần thêm trang / phụ lục phù hợp để không chồng chữ, mất dữ liệu hoặc cắt chữ ký.</li><li>Lưu liên kết giữa CAR, phiếu đánh giá, bằng chứng, biên bản review và các phiên bản đã ký để tra cứu lại.</li><li>Phiếu STC-FR-04-07 mở từ hồ sơ CAR hoặc menu riêng vẫn là cùng một phiếu, không lưu thành hai bản tách biệt.</li></ul>
 <p class="hint">Demo có PDF theo mẫu gốc và trang theo dõi chữ ký giả lập đã ghi nhận; chưa xác thực chữ ký cá nhân.</p>`},
 {id:'scope',title:'Phạm vi demo & căn cứ',summary:'Chức năng đang có, phần cần triển khai và tài liệu đối chiếu.',body:()=>`
 ${ruleTable(['Nhóm chức năng','Tình trạng'],[
 ['Ghi nhận, cấp số CAR và báo cáo STC-FR-04-05','Đọc và lưu dùng chung sau khi chuyển dữ liệu gốc từ ChatGPT; chữ ký CAR vẫn mô phỏng.'],
 ['Chọn thành viên, ký và chuyển HR','Thành viên ký theo phiên bản. Khi đủ chữ ký, HR nhận thông báo để chọn người khảo hạch và trình Tổng giám đốc.'],
 ['Tự tính hạn giám sát','Có tính theo tháng lịch từ ngày bắt đầu, dời hạn qua Chủ nhật và lịch nghỉ HR khai báo. Không yêu cầu ngày đánh giá khi lập CAR.'],
 ['HR chọn người khảo hạch, STC-FR-04-07 chuyển giám sát → khảo hạch → BLĐ','Demo có phiếu STC-FR-04-07, bằng chứng và chữ ký giả lập theo từng bước. Chưa xác thực chữ ký cá nhân hoặc gửi mail thật.'],
 ['Tạo lịch review và ghi kết quả STC-FR-04-09 riêng','Ngay khi HR ký và gửi biên bản STC-FR-04-09, hệ thống giao đánh giá CAR kết thúc theo dõi. Nếu kết luận có mở CAR mới, hệ thống đồng thời phát hành CAR nhánh. TỔNG GIÁM ĐỐC ký để chốt biên bản.'],
 ['Đóng hoàn toàn và theo dõi việc thiếu ở từng bước','Review kết thúc khi CAR đóng. HR tiếp tục xử lý các khoản thưởng chờ xác nhận trong mục Khen thưởng.'],
 ['Tra cứu STC-FR-04-07 và xuất PDF theo mẫu','Phiếu đánh giá nằm trong CAR & Phiếu đánh giá; bằng chứng lưu tại trình duyệt, chữ ký giả lập và PDF theo mẫu gốc. Chưa đồng bộ tập trung.'],
 ['Nhắc hạn và chuyển tiếp CAR','Có đánh dấu trước hạn giám sát 1 tháng và đề nghị chuyển tiếp khi tới hạn giám sát đã thiết lập trên lịch review. HR ký gửi kết luận để tự cấp số, liên kết và tạo hai mail giao việc khi chọn mở CAR mới. Dữ liệu, chữ ký review xác thực và hàng đợi mail được lưu dùng chung; gửi từ Gmail HR khi có kết nối hợp lệ.'],
 ['Email','Đã nối hàng đợi gửi thật cho các bước ký CAR, giao đánh giá / CAR nhánh và chuỗi review xác thực. Gmail phải kết nối đúng HR đã thiết lập. Bản mẫu, các nhắc hạn chưa nối lịch chạy nền và chữ ký lịch sử chưa xác thực vẫn được ghi rõ là mô phỏng. Trạng thái gửi thật tra cứu tại Email & lịch sử.'],
 ['Khen thưởng và bảng năm','Có menu theo CAR / từng người; HR nhập căn cứ STC-FR-04-07 đã BLĐ ký, tính đề xuất theo STC-WI-26 và xác nhận. Bảng năm chụp số liệu đã xác nhận, HR ký → TỔNG GIÁM ĐỐC ký → HỘI ĐỒNG QUẢN TRỊ ký → email mô phỏng Thủ quỹ; tải PDF có chữ ký giả lập. Chưa xác thực chữ ký hoặc gửi email thật.'],
 ['Quản trị người dùng, bộ phận, vai trò và email','Có menu Quản trị: lưu danh mục, trạng thái hoạt động, nhiều vai trò, ma trận quyền và cấu hình email dự kiến trên trình duyệt. Danh mục dùng khi giao CAR và chọn người dự họp. Ma trận chưa kiểm soát truy cập thực tế.'],
 ['Đăng nhập theo người và dữ liệu dùng chung','Chưa triển khai. Lối vào demo riêng tư của chủ sở hữu không thay cho xác thực và phân quyền nghiệp vụ trên máy chủ.'],
 ['Tệp bằng chứng, chữ ký, bảo quản 3 năm và sao lưu dữ liệu thật','Cần triển khai trước khi sử dụng chính thức.']])}
 <h3>Tài liệu làm căn cứ</h3>${ruleTable(['Tài liệu','Nội dung áp dụng'],[
 ['STC-PR-04 · PB05','Quy trình HĐKP: trách nhiệm, phát hành, thực hiện, đánh giá và lưu hồ sơ.'],
 ['STC-FR-04-05 · PB06','Báo cáo CAR: nội dung 8D & 5M1E, hành động, giám sát, chứng từ và đào tạo.'],
 ['STC-FR-04-07 · PB05','Phiếu đánh giá: người giám sát, khảo hạch, BLĐ và tổng kết thưởng.'],
 ['STC-FR-04-09 · PB01; mẫu review 21/01/2026','Biên bản kết quả review và cách ghi tiếp tục theo dõi / làm đánh giá lại.'],
 ['STC-WI-26 · PB05','Điều kiện, mức thưởng và tỷ lệ phân bổ.'],
 ['Xác nhận trong quá trình thiết kế','HR chính là ĐDLĐ; số CAR liên tục; ký song song; chọn khảo hạch sẵn; HR ký gửi STC-FR-04-09 để giao đánh giá và phát hành CAR nhánh theo kết luận; review từ khắc phục đến đánh giá, theo dõi thưởng riêng sau khi CAR đóng; STC-FR-04-07 gắn CAR; nhóm hỗ trợ chia đều; điều kiện cộng thưởng.']])}
 <div class="note">Trang này để mọi người đọc và hiểu quy tắc, không phải màn hình cho mọi người tự sửa quy định. Khi làm phần quản trị, thay đổi quy tắc cần có quyền, ngày hiệu lực và lịch sử phiên bản; không tự tính lại hồ sơ thưởng đã chốt theo quy tắc mới.</div>`}
];
function ruleTable(headers,rows){return `<div class="tablewrap rule-table"><table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((v,i)=>`<td>${i===0?'<b>':''}${esc(v)}${i===0?'</b>':''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function ruleGroups(){
 const groups=[
  {id:'overview',title:'Lưu trình & trách nhiệm',ids:['flow','roles','records','scope','returnWorkflow']},
  {id:'report',title:'Lập CAR & thời hạn',ids:['carSigning','monitoringLimits','overdueContinuation','causeRecognition']},
  {id:'review',title:'Review & đánh giá',ids:['reviewRules','monthlyPeriod','monthlyResultSigning','assessment','tracking','assessmentAndMonthlyArchive','reviewExecutionFollowup','assessmentWorkEntry']},
  {id:'reward',title:'Khen thưởng',ids:['rewards','rewardSummary','auditRewardOrigin','causeRecognition']},
  {id:'documents',title:'Email & hồ sơ',ids:['mailNotificationPolicy','pdf','emailPresentation','directorEmailLanguage']}
 ];
 const known=new Set(groups.flatMap(g=>g.ids));groups.at(-1).ids.push(...rulePages.filter(p=>!known.has(p.id)).map(p=>p.id));
 return groups.map(g=>({...g,pages:g.ids.map(id=>rulePages.find(p=>p.id===id)).filter(Boolean)}));
}
function rules(){
 const groups=ruleGroups();let active=groups[0].id;
 $('#content').innerHTML=head('Quy định & cách hoạt động','Tra cứu theo nhóm hoặc tìm từ khóa trong toàn bộ quy định. Từ khóa khớp được tô vàng; xóa từ khóa để bỏ màu tô.',`<button onclick="window.print()">In hướng dẫn</button>`)+`<div class="rules-tools"><label for="ruleSearch">Tìm quy định</label><div class="rules-search-row"><input id="ruleSearch" aria-label="Tìm quy định" placeholder="Nhập mã form, nội dung hoặc vai trò cần tìm…"><button id="ruleSearchClear" hidden>Xóa tìm kiếm</button></div></div><nav class="rule-group-nav" aria-label="Nhóm quy định">${groups.map(g=>`<button data-rule-group="${g.id}" aria-pressed="${g.id===active}"><b>${esc(g.title)}</b><small>${g.pages.length} chủ đề</small></button>`).join('')}</nav><p class="rule-search-status" id="ruleSearchStatus"></p><div id="rulesList">${groups.map(g=>`<div class="rule-group-section" data-rule-section="${g.id}"><h2 class="rule-group-title">${esc(g.title)}</h2>${g.pages.map(p=>`<details class="panel rule-section" id="rule-${p.id}${groups.find(group=>group.ids.includes(p.id)).id===g.id?'':'-'+g.id}" data-rule-page="${p.id}"><summary><span><b>${esc(p.title)}</b><small>${esc(p.summary)}</small></span><span class="rule-chevron" aria-hidden="true">⌄</span></summary><div class="panelbody">${p.body()}</div></details>`).join('')}</div>`).join('')}</div><div id="rulesEmpty" class="empty" hidden>Không có chủ đề phù hợp. Thử từ khóa khác.</div>`;
 function update(){const q=$('#ruleSearch').value.trim().toLocaleLowerCase('vi-VN');let count=0;
  for(const g of groups){let visible=0;for(const p of g.pages){const el=document.querySelector('[data-rule-section="'+g.id+'"] [data-rule-page="'+p.id+'"]'),match=q?el.textContent.toLocaleLowerCase('vi-VN').includes(q):g.id===active;el.hidden=!match;if(match){visible++;count++;}el.open=!!q&&match;}
   document.querySelector('[data-rule-section="'+g.id+'"]').hidden=!visible;
  }
  document.querySelectorAll('[data-rule-group]').forEach(b=>b.setAttribute('aria-pressed',String(!q&&b.dataset.ruleGroup===active)));
  $('#ruleSearchClear').hidden=!q;$('#rulesEmpty').hidden=!!count;$('#ruleSearchStatus').textContent=q?count+' chủ đề phù hợp trong toàn bộ quy định':'Chọn chủ đề bên dưới để xem nội dung chi tiết.';
 }
 document.querySelectorAll('[data-rule-group]').forEach(b=>b.onclick=()=>{active=b.dataset.ruleGroup;$('#ruleSearch').value='';update();});
 $('#ruleSearch').oninput=update;$('#ruleSearchClear').onclick=()=>{$('#ruleSearch').value='';update();$('#ruleSearch').focus();};update();
 if(location.hash.startsWith('#rule-')){const id=location.hash.slice(6),group=groups.find(g=>g.ids.includes(id));if(group){active=group.id;update();const el=$('#rule-'+id);if(el)el.open=true;}}
}
function calculateReward(v){
 if(typeof rewardInputsFromCar==='function'&&v.carId!=null)v=rewardInputsFromCar(state.cars.find(c=>c.id===v.carId),v);
 const reasons=[];
 if(v.causePolicyVersion===1&&!v.causeAccepted)reasons.push(v.causeReason||'Chờ HR xác minh yếu tố nguyên nhân');
 if(v.assessmentPending)reasons.push('Phiếu đánh giá STC-FR-04-07 chưa hoàn tất ký');
 if(v.isContinuation||(typeof isContinuationCar==='function'&&v.carId!=null&&isContinuationCar(state.cars.find(c=>c.id===v.carId))))reasons.push('CAR tiếp theo sau kết thúc quá hạn không thuộc diện khen thưởng, kể cả khi đạt yêu cầu');
 if(!Number.isInteger(v.result)||v.result<0||v.result>3)reasons.push('Kết quả đánh giá chưa hợp lệ');
 if(!Object.hasOwn(rewardRule.grade,v.grade))reasons.push('Chưa xác nhận cấp độ CAR');
 if(!v.clear)reasons.push('Chưa xác nhận rõ nguyên nhân và hành động');
 if(!v.onTime)reasons.push('Kết thúc vượt hạn báo cáo');
 if(v.category==='target')reasons.push('CAR liên quan mục tiêu không thuộc diện thưởng');
 if(v.category==='audit'&&!v.revision)reasons.push('CAR ĐGNB không sửa quy trình');
 if(!Number.isFinite(v.before)||v.before<=0||!Number.isFinite(v.after)||v.after<0)reasons.push('Thiếu hoặc sai dữ liệu RPN');
 else if(v.after>v.before*rewardRule.ratio)reasons.push('RPN mới lớn hơn 50% RPN ban đầu');
 if(v.result>=2)reasons.push(v.result===2?'Dữ liệu không phù hợp':'Không có dữ liệu đánh giá');
 if(!Number.isInteger(v.people)||v.people<1)reasons.push('Số người tham gia chưa hợp lệ');
 if(v.revision&&!v.document)reasons.push('Thiếu chứng từ STC-FR-05-01 cho sửa quy trình');
 if(reasons.length)return {total:0,reasons,base:0,grade:0,revision:0,shares:[]};
 const base=rewardRule.base[v.result],grade=rewardRule.grade[v.grade],revision=v.revision?rewardRule.revision:0,total=base+grade+revision;
 const direct=Math.round(total*(v.people===1?1:v.people===2?.7:.6)),support=total-direct,count=v.people-1,shares=[direct];
 if(count){const each=Math.floor(support/count),remainder=support-each*count;for(let i=0;i<count;i++)shares.push(each+(i<remainder?1:0))}
 return {total,reasons:[],base,grade,revision,shares};
}
function showRewardCalculator(){
 modal('Tính thử thưởng CAR',`<p class="hint">Minh họa theo STC-WI-26 và quy tắc đã thống nhất. Chưa ghi nhận thưởng hoặc thay đổi hồ sơ CAR.</p><form id="rewardExample"><div class="formgrid"><div><label for="rwResult">Kết quả đánh giá</label><select id="rwResult" name="result"><option value="0">Dữ liệu đạt, giải quyết được vấn đề</option><option value="1">Dữ liệu đạt, chưa giải quyết được vấn đề</option><option value="2">Dữ liệu không phù hợp</option><option value="3">Không có dữ liệu đánh giá</option></select></div><div><label for="rwCategory">Loại CAR xét thưởng</label><select id="rwCategory" name="category"><option value="other">CAR khác thuộc phạm vi xét thưởng</option><option value="target">Mục tiêu</option><option value="audit">Đánh giá nội bộ</option></select></div><div><label for="rwBefore">RPN ban đầu</label><input id="rwBefore" name="before" type="number" min="1" value="120" required></div><div><label for="rwAfter">RPN sau đánh giá</label><input id="rwAfter" name="after" type="number" min="0" value="48" required></div><div><label for="rwGrade">Cấp độ CAR</label><select id="rwGrade" name="grade">${['A','B','C','D'].map(g=>`<option>${g}</option>`).join('')}</select></div><div><label for="rwPeople">Tổng số người (gồm 1 người trực tiếp)</label><input id="rwPeople" name="people" type="number" min="1" max="100" step="1" value="3" required></div><div class="full reward-checks"><label><input type="checkbox" name="continuation"> CAR tiếp theo sau kết thúc quá hạn (không được thưởng)</label><label><input type="checkbox" name="clear" checked> Đã xác nhận rõ nguyên nhân và hành động</label><label><input type="checkbox" name="onTime" checked> Kết thúc đúng thời hạn trong báo cáo</label><label><input type="checkbox" name="revision" checked> Có sửa quy trình</label><label><input type="checkbox" name="document" checked> Có chứng từ STC-FR-05-01</label></div></div><button type="submit" class="primary">Tính thử</button></form><div id="rewardAnswer" class="reward-answer" aria-live="polite"></div>`);
 function update(){const f=new FormData($('#rewardExample')),v={isContinuation:f.has('continuation'),result:+f.get('result'),category:f.get('category'),before:f.get('before')===''?NaN:Number(f.get('before')),after:f.get('after')===''?NaN:Number(f.get('after')),grade:f.get('grade'),people:Number(f.get('people')),clear:f.has('clear'),onTime:f.has('onTime'),revision:f.has('revision'),document:f.has('document')},r=calculateReward(v);
 $('#rewardAnswer').innerHTML=r.reasons.length?`<span class="badge amber">Chưa đủ điều kiện / căn cứ</span><h2>Chưa đề xuất tiền thưởng</h2><ul class="rule-list">${r.reasons.map(t=>`<li>${t}</li>`).join('')}</ul>`:`<small>TỔNG THƯỞNG MINH HỌA</small><strong>${currency(r.total)}</strong><p class="hint">Cơ bản ${currency(r.base)} + cấp độ ${currency(r.grade)} + sửa quy trình ${currency(r.revision)}</p>${ruleTable(['Thành viên minh họa','Số tiền'],r.shares.map((n,i)=>[i===0?'Người trực tiếp làm báo cáo':'Người hỗ trợ '+i,currency(n)]))}<p class="hint">Nhóm hỗ trợ chia đều. Khi không chia hết tới đồng, phần dư 1đ được phân bổ lần lượt theo thứ tự danh sách để tổng tiền luôn khớp. Đây là cách làm tròn của công cụ minh họa.</p>`;
 }
 $('#rewardExample').onsubmit=e=>{e.preventDefault();update()};$('#rewardExample').oninput=update;update();
}
let rulePrintState=null;
window.addEventListener('beforeprint',()=>{if(page!=='rules')return;rulePrintState=[...document.querySelectorAll('.rule-section')].map(el=>({el,open:el.open,hidden:el.hidden}));for(let x of rulePrintState){x.el.open=true;x.el.hidden=false;}});
window.addEventListener('afterprint',()=>{if(!rulePrintState)return;for(let x of rulePrintState){x.el.open=x.open;x.el.hidden=x.hidden;}rulePrintState=null;});
