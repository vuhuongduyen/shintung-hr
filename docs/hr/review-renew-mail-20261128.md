# Review kết thúc – đánh giá – mở CAR mới

Ngày kiểm tra: 28/11/2026, giờ Việt Nam (UTC+7).

- HR ký gửi STC-FR-04-09: giao đánh giá CAR cũ (7 ngày lịch), phát hành CAR nhánh (hạn 1 tháng lịch có điều chỉnh ngày nghỉ), tạo 2 thư độc lập. Không chờ chữ ký cuối của TỔNG GIÁM ĐỐC để giao việc; không tạo lại nhánh khi ký chốt.
- CAR nhánh dùng cùng quy trình lập STC-FR-04-05, thành viên ký, HR chọn khảo hạch, TỔNG GIÁM ĐỐC duyệt, thực hiện/review và STC-FR-04-07. Không kế thừa chữ ký, cấp độ và kết quả cũ. Tiếp tục tổng kết nhưng không thưởng.
- Review thực tế: lịch HR tạo/cập nhật → mời review; HR ký gửi → mời ký biên bản; thành viên cuối ký → trình TỔNG GIÁM ĐỐC; TỔNG GIÁM ĐỐC ký → báo đúng HR lập biên bản.
- Người chỉ tham gia CAR không được mời review. Người giám sát chỉ nhận dòng CAR của mình. Tài khoản/phiên bản/thứ tự ký được máy chủ kiểm tra, ảnh chữ ký chụp tại thời điểm ký. Sửa workspace không thay chữ ký của người khác.
- Bổ sung mail sau duyệt STC-FR-04-05, trình ký STC-FR-04-07 và báo HR tổng kết; áp dụng chung CAR gốc/nhánh.
- Link assessment-supervisor/examiner/director/summary mở đúng phiếu; phiên bản cũ hoặc không còn lượt ký chỉ xem. Link review mở menu Review & Khen thưởng và biên bản hiện có.
- Mẫu review và gửi thật dùng cùng hàm dựng khung bảng. Thư TỔNG GIÁM ĐỐC dùng Trung phồn thể; thư khác dùng Việt; Times New Roman.
- Hàng đợi D1 ghi cùng giao dịch với thay đổi nghiệp vụ; khóa sự kiện ngăn trùng. Thư lỗi thời bỏ qua. Chỉ Gmail có mã thư mới ghi Đã gửi. Không tự gửi lại thư không rõ kết quả.
- Giữ nguyên Gmail HR được cấu hình; không thay bằng Gmail người đang thao tác. Gửi tại thao tác khi có đúng kết nối; nếu thiếu, giữ Chờ gửi để HR gửi tiếp từ hộp thư chờ/lịch sử. Lượt lấy thư nền cũng kiểm tra HR và bước hiện tại.
- Không hồi tố gửi thư cho hồ sơ review mô phỏng/cũ chưa có chữ ký HR được xác thực. Không đổi dữ liệu lịch sử hay cấp thêm quyền xem web.

## Xác minh

Kiểm thử SQLite + API xác thực: chuyển bước review, chặn ký sớm/sai tài khoản/phiên bản, một mail trình duyệt và một mail hoàn tất, 2 thư giao việc riêng, không lặp CAR nhánh; CAR nhánh âm ID đi qua thành viên/HR/TỔNG GIÁM ĐỐC.

Kiểm thử đường gửi bằng connector giả: sai Gmail giữ queued, đúng Gmail dựng bảng chỉ CAR người nhận, nhận mã thư, không gửi lần hai, bỏ qua thư lỗi thời. Kiểm tra mẫu và hàm gửi thật giống nhau.

Không ký hồ sơ thực tế và không gửi mail nghiệp vụ thực tế trong QA. Kiểm thử có mã thư giả không phải bằng chứng Gmail HR đã vận hành thực tế. Cần phân biệt kết quả triển khai/kiểm thử với xác nhận gửi thật từng thư trong lịch sử.
