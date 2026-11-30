# NGUYÊN NHÂN PHÁT SINH VÀ NGUYÊN NHÂN LỌT LỖI TRONG CAR

## 1. Mục đích

Hướng dẫn người lập CAR nhận diện, phân biệt và trình bày nguyên nhân phù hợp; làm căn cứ để hệ thống cảnh báo khi nội dung nhập chưa đầy đủ hoặc chưa đúng loại nguyên nhân.

## 2. Nguyên nhân phát sinh

### Khái niệm

Là yếu tố hoặc cơ chế trực tiếp làm xuất hiện sự không phù hợp trong quá trình thực hiện công việc.

### Cách nhận diện

Trả lời câu hỏi: **“Điều gì khiến lỗi này xảy ra?”**

Nội dung cần thể hiện:

- Yếu tố gây lỗi cụ thể: phương pháp, thiết bị, vật tư, thông tin, điều kiện làm việc hoặc cách tổ chức thực hiện.
- Yếu tố đó tác động như thế nào để tạo ra sự không phù hợp đang phân tích.

**Cấu trúc gợi ý:** [Yếu tố/điều kiện cụ thể] → [cơ chế tác động] → [lỗi phát sinh].

**Ví dụ:** Đồ gá không có cơ cấu giữ gioăng nên gioăng có thể rơi khi chuyển sang bước siết, làm sản phẩm thiếu gioăng.

## 3. Nguyên nhân lọt lỗi

### Khái niệm

Là yếu tố làm cho sự không phù hợp đã phát sinh không được phát hiện, ngăn chặn hoặc xử lý tại điểm kiểm soát cần thiết, dẫn đến được chuyển sang bước tiếp theo, được chấp nhận hoặc đưa vào sử dụng.

### Cách nhận diện

Trả lời câu hỏi: **“Vì sao lỗi đã xảy ra nhưng vẫn vượt qua kiểm soát?”**

Nội dung cần thể hiện:

- Điểm kiểm soát đáng lẽ có thể phát hiện hoặc ngăn lỗi.
- Điểm kiểm soát đó bị thiếu hoặc không hiệu quả như thế nào.

**Cấu trúc gợi ý:** [Điểm kiểm soát] → [thiếu sót/cơ chế không hiệu quả] → [lỗi không được phát hiện hoặc ngăn chặn].

**Ví dụ:** Nội dung kiểm tra sau lắp ráp chưa bao gồm kiểm tra sự hiện diện của gioăng nên sản phẩm thiếu gioăng vẫn được chuyển sang đóng gói.

Nguyên nhân lọt lỗi áp dụng cho cả sản phẩm, hồ sơ, dữ liệu và các quá trình khác. Ví dụ: báo cáo có số liệu sai vẫn được duyệt vì bước duyệt chưa đối chiếu với dữ liệu nguồn.

## 4. Phân biệt hai loại nguyên nhân

| Tiêu chí | Nguyên nhân phát sinh | Nguyên nhân lọt lỗi |
|---|---|---|
| Vai trò | Tạo ra sự không phù hợp | Để sự không phù hợp vượt qua kiểm soát |
| Câu hỏi chính | Vì sao lỗi xảy ra? | Vì sao lỗi không được phát hiện hoặc ngăn chặn? |
| Đối tượng xem xét | Điều kiện và cơ chế thực hiện công việc | Thiết kế và hiệu quả của điểm kiểm soát |
| Hướng xử lý | Ngăn lỗi phát sinh hoặc tái diễn | Ngăn lỗi chuyển tiếp hoặc được chấp nhận |

Phân loại dựa trên vai trò của nguyên nhân trong tình huống cụ thể, không chỉ dựa vào từ khóa.

Ví dụ, “thiếu hướng dẫn” có thể thuộc cả hai loại:

| Tình huống | Phân loại |
|---|---|
| Thiếu hướng dẫn chiều lắp khiến người thao tác lắp ngược chi tiết | Nguyên nhân phát sinh |
| Thiếu hướng dẫn nhận diện chiều lắp tại bước kiểm tra khiến sản phẩm lắp ngược vẫn được chấp nhận | Nguyên nhân lọt lỗi |

## 5. Nguyên tắc chấp nhận nguyên nhân

Nguyên nhân phải liên quan trực tiếp đến sự không phù hợp, mô tả rõ cơ chế gây lỗi hoặc cơ chế để lọt lỗi và có căn cứ xác minh phù hợp.

Không chấp nhận nội dung chỉ lặp lại hiện tượng, quy trách nhiệm chung cho cá nhân hoặc dùng hành động khắc phục thay cho nguyên nhân.

- Không dừng ở tên nhóm như “do con người”, “do máy”, “do quy trình”.
- Không chỉ nhận xét “bất cẩn”, “chủ quan”, “kiểm tra chưa kỹ”; cần làm rõ thao tác, điều kiện hoặc điểm kiểm soát liên quan.
- Không dùng “đào tạo lại”, “tăng cường kiểm tra”, “sửa quy trình” làm nguyên nhân; đây là hành động cần được xây dựng từ nguyên nhân đã xác định.
- Nếu còn là giả thuyết, cần ghi rõ trạng thái chưa xác minh và nội dung cần kiểm chứng.
- Căn cứ xác minh có thể là hồ sơ, dữ liệu, quan sát thực tế, kết quả kiểm tra hoặc thử nghiệm phù hợp với tình huống.
- Một CAR có thể có nhiều nguyên nhân. Không ép người lập rút gọn thành một nguyên nhân nếu có nhiều cơ chế đã được xác minh.

## 6. Quy tắc cảnh báo khi nhập trên hệ thống

| Nội dung người dùng nhập | Vấn đề cần nhận diện | Thông báo gợi ý |
|---|---|---|
| “Sản phẩm thiếu gioăng”, “Báo cáo sai số liệu” | Chỉ mô tả hiện tượng lỗi | Bạn đang mô tả sự không phù hợp. Vui lòng giải thích vì sao sự không phù hợp này xảy ra. |
| “Nhân viên bất cẩn”, “Do chủ quan”, “Kiểm tra chưa kỹ” | Nhận định chung, chưa chỉ rõ cơ chế | Vui lòng nêu thao tác hoặc điều kiện cụ thể dẫn đến lỗi; nếu liên quan kiểm tra, cần nêu điểm kiểm soát và lý do không phát hiện được lỗi. |
| “Do con người”, “Do máy”, “Do quy trình” | Chỉ nêu nhóm nguyên nhân | Vui lòng chỉ rõ yếu tố nào và yếu tố đó gây ra lỗi như thế nào. |
| “Đào tạo lại”, “Tăng cường kiểm tra”, “Sửa quy trình” | Là biện pháp, chưa phải nguyên nhân | Nội dung này là hành động khắc phục. Vui lòng nhập nguyên nhân làm căn cứ cho hành động. |
| Nhập “Không kiểm tra trước khi xuất hàng” vào nguyên nhân phát sinh | Nội dung đang giải thích việc lọt lỗi | Nội dung này giải thích vì sao lỗi không được phát hiện. Vui lòng bổ sung yếu tố tạo ra lỗi tại mục Nguyên nhân phát sinh. |
| Nhập “Máy cài đặt sai thông số làm kích thước vượt dung sai” vào nguyên nhân lọt lỗi | Nội dung đang giải thích việc tạo lỗi | Nội dung này giải thích vì sao lỗi phát sinh. Vui lòng nêu vì sao bước kiểm soát không phát hiện hoặc ngăn được lỗi. |
| Hai mục có nội dung giống nhau | Chưa phân biệt cơ chế tạo lỗi và cơ chế lọt lỗi | Hai nguyên nhân đang trùng nội dung. Vui lòng làm rõ yếu tố tạo ra lỗi và lý do lỗi vượt qua kiểm soát. |
| “Có thể do…”, “Nghi là…” | Nguyên nhân chưa được xác minh | Nguyên nhân đang ở mức giả thuyết. Vui lòng bổ sung căn cứ xác minh hoặc ghi rõ nội dung cần kiểm chứng. |

### Nguyên tắc xử lý cảnh báo

1. Đánh giá nội dung trong bối cảnh mô tả sự không phù hợp, công đoạn phát sinh, nơi phát hiện và điểm kiểm soát liên quan.
2. Cảnh báo phải chỉ rõ phần chưa phù hợp và hướng dẫn người dùng bổ sung; không chỉ hiển thị “Nguyên nhân không đúng”.
3. Yêu cầu người dùng sửa, bổ sung nội dung hoặc giải trình khi nhận được cảnh báo.
4. Trường hợp phân loại còn phụ thuộc bối cảnh, cho phép người dùng giải trình để người duyệt xem xét.
5. Không tự kết luận nguyên nhân sai chỉ vì có các từ như “nhân viên”, “kiểm tra”, “quy trình”, hoặc chỉ vì độ dài nội dung.
6. Kết quả kiểm tra tự động là hỗ trợ rà soát; người duyệt xem xét tính phù hợp và căn cứ xác minh trước khi chấp nhận nguyên nhân.

### 6.1. Bổ sung nhận diện HOW và WHY — 25/11/2026

**HOW — kiểm tra cơ chế lọt lỗi:** Nội dung cần làm rõ điểm kiểm soát đáng lẽ phát hiện hoặc ngăn được lỗi và thiếu sót của điểm đó. Nơi phát hiện, mã lô, số lượng và diễn biến là dữ liệu mô tả; chỉ có những thông tin này chưa đủ để giải thích nguyên nhân lọt lỗi.

**WHY — kiểm tra cơ chế phát sinh:** Nội dung cần làm rõ yếu tố hoặc điều kiện cụ thể và quan hệ tạo ra lỗi. Không dừng ở thao tác sai, kết quả lỗi, số lượng, nhận xét cá nhân hoặc tên nhóm 5M1E. Việc không kiểm tra để lỗi đã có tiếp tục đi qua thường thuộc HOW; nếu một kiểm tra là điều kiện của thao tác và thiếu kiểm tra thực sự tạo lỗi, phải giải thích cơ chế đó để người duyệt xem xét.

**Ví dụ cách viết có căn cứ:** WHY: “Hai loại hộp được để chung không có dấu phân biệt nên thủ kho lấy nhầm hộp SANPO để đóng phao ONPAS.” HOW: “Khâu kiểm tra trước xuất hàng chưa đối chiếu mã hộp với loại phao nên không phát hiện việc đóng nhầm hộp trước khi giao.” Đây là ví dụ diễn đạt, không phải kết luận thực tế của CAR 177; chỉ dùng khi đã xác minh đúng.

**Giới hạn và cách xử lý:** Hệ thống rà soát dấu hiệu theo câu và quan hệ trong nội dung nhập; chưa phải bộ hiểu ngữ nghĩa đầy đủ. Không yêu cầu người dùng viết một câu mẫu hoặc dùng từ khóa bắt buộc. Không cảnh báo chỉ vì có số lượng, từ “kiểm tra”, “nhân viên”, “quy trình” hoặc vì câu ngắn. Nội dung có cả diễn biến và cơ chế cụ thể vẫn được xem xét theo cơ chế đã giải thích. Không có cảnh báo không đồng nghĩa nguyên nhân đã được xác minh.

**Khi lập và gửi CAR:** Mặc định không hiện khung cảnh báo khi mở phiếu. Sau khi người lập sửa HOW/WHY và rời ô, chỉ hiện khung nếu có dấu hiệu cần xem lại; sửa phù hợp thì khung tự ẩn. Kiểm tra đầy đủ lại trước Ký & gửi, kể cả nội dung chưa được sửa. Người lập sửa, bổ sung hoặc ghi giải trình để người duyệt xem xét; lưu nháp vẫn được phép. Giải trình không xóa cảnh báo và không tự xác nhận nguyên nhân đúng. HR vẫn đối chiếu hồ sơ, căn cứ và quy định khen thưởng; không tự thay đổi nội dung CAR, chữ ký hoặc khoản thưởng đã xác nhận.

| Dấu hiệu khi nhập | Nội dung cần xem lại | Hướng dẫn bổ sung |
|---|---|---|
| HOW chỉ kể nơi phát hiện, mã lô, số lượng hoặc diễn biến: “Kho có 2 thùng, lẫn 24 cái; mở kiểm tra thấy tổng 42 hộp nhầm.” | Chưa nêu điểm kiểm soát và lý do lọt lỗi. | Chuyển diễn biến sang WHAT; bổ sung khâu kiểm soát đáng lẽ phát hiện lỗi, nội dung kiểm tra bị thiếu hoặc không thực hiện và vì sao lỗi vượt qua. |
| HOW giải thích điều kiện tạo lỗi: “Hai loại hộp để chung không có dấu phân biệt nên lấy nhầm hộp.” | Có dấu hiệu nhập nguyên nhân phát sinh vào HOW. | Đưa cơ chế tạo lỗi sang WHY; HOW cần làm rõ kiểm tra xuất bao bì, đóng gói hoặc trước giao hàng đã bỏ sót điều gì. |
| HOW chỉ ghi “Lỗi không được phát hiện trước khi giao hàng”. | Đã nêu kết quả lọt lỗi nhưng chưa rõ cơ chế kiểm soát. | Nêu khâu kiểm soát, tiêu chí hoặc cách kiểm tra cụ thể bị thiếu, sai hoặc không hiệu quả. |
| WHY chỉ ghi số lượng, hiện tượng hoặc thao tác sai: “Xuất nhầm 42 hộp”, “Khách hàng phát hiện hàng đóng nhầm”. | Chưa giải thích vì sao thao tác sai hoặc lỗi được tạo ra. | Nêu điều kiện hoặc yếu tố cụ thể dẫn đến thao tác sai và cơ chế tạo lỗi. Chuyển phần số lượng, diễn biến sang WHAT. |
| WHY chỉ ghi “Không kiểm tra trước khi xuất hàng” hoặc “Phiếu kiểm tra chưa có tiêu chí đối chiếu nhãn nên không phát hiện hộp sai”. | Có dấu hiệu chỉ giải thích lọt lỗi, chưa giải thích nguồn tạo lỗi. | Đưa điểm kiểm soát bị thiếu sang HOW; bổ sung tại WHY yếu tố, điều kiện hoặc cơ chế đã tạo ra lỗi ban đầu. |
| WHY ghi “Do nhân viên bất cẩn nên xuất nhầm hộp”, “Quy trình chưa phù hợp” hoặc đề nghị đào tạo lại. | Nhận định chung hoặc hành động thay nguyên nhân. | Bổ sung thao tác, thiết bị, vật tư, thông tin, cách bố trí hoặc phương pháp cụ thể đã xác minh; mô tả nó gây lỗi như thế nào. |

## 7. Trường hợp không phát sinh lọt lỗi

Nếu sự không phù hợp được phát hiện ngay tại nơi phát sinh và đã được chặn trước khi chuyển sang bước tiếp theo hoặc được chấp nhận, người lập có thể chọn **“Không phát sinh lọt lỗi”**.

Khi chọn, phải giải thích:

- Lỗi được phát hiện tại đâu.
- Điểm kiểm soát nào đã phát hiện và ngăn chặn.
- Căn cứ xác nhận phạm vi lỗi đã được kiểm soát.

Không buộc người dùng tạo một nguyên nhân lọt lỗi không đúng thực tế. Nếu lỗi đã vượt qua một điểm kiểm soát cần thiết trước khi được phát hiện ở bước sau, vẫn phải phân tích nguyên nhân lọt lỗi tại điểm đã vượt qua.

## 8. Gợi ý trường thông tin hỗ trợ người lập

| Trường thông tin | Nội dung cần nhập |
|---|---|
| Nguyên nhân phát sinh | Yếu tố cụ thể và cơ chế tạo ra lỗi |
| Căn cứ xác minh nguyên nhân phát sinh | Hồ sơ, dữ liệu, quan sát hoặc kết quả kiểm chứng |
| Nguyên nhân lọt lỗi | Điểm kiểm soát và lý do lỗi vượt qua điểm kiểm soát đó |
| Căn cứ xác minh nguyên nhân lọt lỗi | Bằng chứng về việc thiếu hoặc không hiệu quả của kiểm soát |
| Không phát sinh lọt lỗi | Chọn khi phù hợp và giải thích việc phát hiện, ngăn chặn |
| Giải trình cảnh báo | Lý do giữ nội dung khi hệ thống đề nghị xem xét lại |

Các trường hỗ trợ có thể được gom trong từng nhóm nguyên nhân để giao diện gọn và dễ sử dụng.
