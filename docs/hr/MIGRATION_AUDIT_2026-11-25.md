# Đối chiếu chuyển quy trình đánh giá nhân viên sang web — 25/11/2026

Nguồn: Sheet đã được chỉ định (QUY_TAC, NHAN_VIEN, LICH_SU_HD), định nghĩa cuối đang dùng trong Mã.gs, HOP_DONG.gs và SONG_NGU_TGD.gs. Chỉ đọc nguồn, không chạy quét/gửi/ký trên Apps Script trong đợt kiểm tra này.

| Hạng mục | Đối chiếu / sửa | Bằng chứng kiểm tra |
|---|---|---|
| Dữ liệu và mốc ngày | 17/17 nhân viên khớp ngày kết thúc và bắt đầu đánh giá giữa Sheet và web | So sánh giá trị hiển thị của từng mã nhân viên |
| Quy tắc | 20 tham số lịch, ngưỡng, tỷ trọng khớp nguồn | Đối chiếu QUY_TAC với các ô thiết lập web |
| Lịch tự tạo | Chạy mỗi ngày 07:00 giờ Việt Nam; không tạo trùng cùng kỳ | Chạy hosted tool và API kiểm thử; lưu thời gian lần chạy |
| Nháp thiếu phân công | Vẫn tạo hồ sơ và các vị trí trống để HR bổ sung; không tự chọn người | API: hồ sơ Văn phòng thiếu 6 vị trí vẫn tạo nháp, bị chặn phát hành |
| Tránh tự đánh giá | Mặc định trùng tên nhân viên được để trống | Kiểm thử miền nghiệp vụ |
| Lịch HĐ đã đổi | Nháp cũ được giữ lịch sử và chặn duyệt; tạo đúng kỳ mới | API với thay đổi tháng HĐ |
| Phân công và duyệt | Hai nút trực tiếp trên dòng; hỗ trợ chọn nhiều hồ sơ | UI và kiểm tra quyền / phiên bản phía máy chủ |
| Email HR tới hạn | Thông báo mới được tạo cùng giao dịch với hồ sơ; chỉ gửi HR, không phát hành đánh giá | API kiểm tra hàng đợi, nhận lượt gửi và ghi nhận kết quả |
| Email người đánh giá | HR duyệt cả hồ sơ và phân công rồi gửi; chống trùng địa chỉ | API kiểm tra 6 người nhận, Gmail giả lập |
| Email TỔNG GIÁM ĐỐC | HR ký tổng hợp rồi gửi đúng người có vai trò; Việt–Trung phồn thể, điểm và link hồ sơ | API đầy đủ với trình/ký lại; kiểm tra nội dung mail |
| Mail trả / ký xong / đủ phiếu | Tạo theo trạng thái, đúng HR ký hoặc người cần bổ sung; gửi tự động từ hàng đợi | API: người đánh giá nộp → HR → TỔNG GIÁM ĐỐC trả → HR ký lại → duyệt |
| Lỗi email | Phân biệt lưu hồ sơ và gửi mail; không báo đã gửi khi provider lỗi; không tự phát lại thư chưa xác định | Kiểm thử lỗi provider, gửi đồng thời và receipt trùng |
| Phiếu 19-04 | Đủ 10 cột, 6/4/4/4 tiêu chí, tính điểm từng tiêu chí, điểm nhóm và gợi ý | Đối chiếu mẫu nguồn; kiểm thử tính điểm |
| Tổng hợp 19-05 | Đủ 8 cột theo nguồn; bản in gồm tổng hợp và toàn bộ phiếu, có nhãn phồn thể; nhận xét giữ nguyên | Nguồn HRA_html_, SONG_NGU_TGD.gs; kiểm tra HTML và bản in |
| Điểm và quyền | Chỉ đúng người được giao được ký; cùng cấp được từ chối nhưng phải còn 1; đủ 4 nhóm mới tổng hợp | Kiểm thử miền và API |
| Chữ ký / trả hồ sơ | Dùng ảnh của tài khoản đăng nhập; trả phiếu giữ bản cũ và yêu cầu ký lại | API kiểm tra ảnh tham chiếu, version và lịch sử |
| Hợp đồng | Chỉ HR xác nhận sau quyết định duyệt, đủ ngưỡng, đúng kỳ và kế hoạch; lưu đúng ngày ký thực tế, chống ghi 2 lần | API kiểm tra đầy đủ và các đầu vào sai |
| Lịch sử nguồn | LICH_SU_HD nguồn chưa có bản ghi; không tự dựng lịch sử quá khứ | Đọc các dòng lịch sử nguồn |
| Danh bạ chung | Người dùng / vai trò / chữ ký dùng chung; giữ quyền độc lập với menu và ID mô phỏng CAR | Các kiểm thử danh bạ, phân quyền và projection |

## Giới hạn cần phân biệt

- Kiểm thử gửi mail trong bộ API dùng Gmail giả lập; không ký hoặc gửi thử hồ sơ nhân viên đang có để tạo kết quả kiểm tra.
- Kết nối Gmail thật của chủ hệ thống đã được đọc xác minh. Chỉ khi provider trả mã thư mới ghi nhận Đã gửi.
- Trước chuyển vận hành cuối cùng phải kiểm tra quyền vào Site của tất cả người đánh giá, rồi dừng lịch HR_kiemTraHangNgay ở Apps Script để không chạy hai nguồn. Việc thêm quyền xem dữ liệu nhân sự cho người mới phải có xác nhận của chủ hệ thống.
- Lịch nguồn được quan sát vẫn có 1 trigger, lần gần nhất 08:24:49 ngày 25/11/2026, tỷ lệ lỗi 0%. Chưa dừng lịch nguồn trong lúc quyền Site còn cần đối chiếu.

Kiểm tra kỹ thuật: node --test docs/hr/test-*.mjs; kiểm tra cú pháp JS và build production; kiểm tra giao diện hosted sau triển khai. Kết quả thực tế của lịch và quyền truy cập được báo riêng, không suy ra từ build.
