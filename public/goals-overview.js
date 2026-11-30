// Guidance only: no goal records, scores or approvals are created here.
let goalsOverviewTab='summary';
const goalsPolicySections=[
  {
    "title": "Phạm vi áp dụng và thiết lập tài khoản",
    "summary": "HR chuẩn bị dữ liệu nhân viên và quyền truy cập tại Quản trị.",
    "rows": [
      [
        "Chủ đề",
        "Tối ưu hóa và tự động hóa công việc. Phân biệt dự án cá nhân, dự án nhóm và chỉ tiêu duy trì chất lượng."
      ],
      [
        "Phạm vi áp dụng",
        "Áp dụng cho Khối văn phòng."
      ],
      [
        "Ý nghĩa trạng thái",
        "Đạt tiêu chí Mục tiêu đúng hạn chỉ xác nhận đã đủ điểm Mục tiêu theo quy định. Chưa đạt tiêu chí Mục tiêu đúng hạn chỉ xác nhận chưa đạt tiêu chí này; không phải kết luận chung về việc tăng bậc."
      ],
      [
        "Quyết định tăng bậc",
        "Công ty xem xét đồng thời các tiêu chí áp dụng, kết quả công việc và khả năng đảm nhận công việc ở bậc tiếp theo. Hệ thống không tự quyết định tăng bậc dựa riêng vào điểm Mục tiêu. HR chỉ ghi nhận đã tăng bậc khi có kết quả được phê duyệt."
      ],
      [
        "Dữ liệu nhân viên dùng chung",
        "HR cập nhật tại Quản trị → Hồ sơ cá nhân. HR quản lý tên và trạng thái tại Quản trị → Bộ phận. Khi thêm hoặc sửa hồ sơ, chọn bộ phận từ danh mục. Người dùng đã liên kết lấy bộ phận từ Hồ sơ cá nhân. Chỉ cập nhật bộ phận tại Quản trị, không nhập lại trong Mục tiêu. Hệ thống tự đối chiếu mã bộ phận và lịch sử đổi tên để cập nhật Hồ sơ cá nhân, Người dùng và Theo dõi mục tiêu. Chỉ khi chưa từng có liên kết hoặc lịch sử xác định được bộ phận, HR chọn một lần tại Hồ sơ cá nhân. Hồ sơ cá nhân, Người dùng và Theo dõi mục tiêu hiển thị tên hiện tại từ danh mục Bộ phận. Nếu thiếu liên kết, danh sách hiển thị “Chưa khớp danh mục bộ phận”. Khi sửa hồ sơ, HR có thể xem tên cũ để chọn đúng bộ phận. Chọn dòng nhân viên rồi bấm Sửa, Hủy hoặc Xóa ở thanh phía trên. Hủy ngừng sử dụng hồ sơ và giữ lịch sử. Xóa loại hồ sơ khỏi danh mục sau khi xác nhận mã và tên nhân viên. Theo dõi mục tiêu lấy nhân viên Khối văn phòng đang làm việc theo mã NV, dùng họ tên, bộ phận, ngày vào làm, kỳ tăng bậc và thời gian nghỉ từ hồ sơ này. Các danh sách đang mở tự cập nhật sau khi HR lưu và người xem đóng biểu mẫu đang sửa."
      ],
      [
        "Bước 1 — Thêm Người dùng",
        "HR vào QUẢN TRỊ → Người dùng, thêm tài khoản bằng email nhân viên dùng để đăng nhập. Nếu đã có tài khoản thì dùng lại, không tạo trùng."
      ],
      [
        "Bước 2 — Liên kết nhân viên",
        "HR vào QUẢN TRỊ → Hồ sơ cá nhân → Sửa, chọn đúng tài khoản tại Tài khoản đăng nhập liên kết rồi lưu. Chưa liên kết thì nhân viên chưa thể đăng ký mục tiêu."
      ],
      [
        "Bước 3 — Đăng nhập",
        "Nhân viên cần được cấp quyền truy cập web và đăng nhập bằng đúng tài khoản đã liên kết để đăng ký, xem mục tiêu và báo cáo theo quyền. Nếu không đăng ký được, HR kiểm tra tài khoản đang hoạt động, quyền truy cập và liên kết đúng mã nhân viên."
      ],
      [
        "Liên kết tài khoản hiện có",
        "Dùng lại tài khoản đã có, đối chiếu đúng mã nhân viên; trường hợp trùng tên hoặc thiếu hồ sơ cần HR kiểm tra. Hệ thống không tự gán lại liên kết sau khi HR sửa hoặc bỏ liên kết."
      ]
    ]
  },
  {
    "title": "Đăng ký mục tiêu",
    "summary": "Đăng ký đầy đủ trước khi bắt đầu thực hiện.",
    "rows": [
      [
        "Thời điểm đăng ký",
        "Đăng ký và gửi mục tiêu trước khi bắt đầu thực hiện. Nêu rõ mục tiêu, cách kiểm tra, thời hạn, người đánh giá và phần việc từng người."
      ],
      [
        "Bước 1 — Xác định dự án",
        "Chọn dự án cá nhân hoặc nhóm và chọn một loại dự án ngay từ đầu theo bảng điểm."
      ],
      [
        "Bước 2 — Nêu mục tiêu",
        "Ghi vấn đề cần cải tiến và kết quả dự kiến đạt được. Nêu chỉ tiêu đủ rõ để đối chiếu lúc nghiệm thu."
      ],
      [
        "Bước 3 — Cách kiểm tra",
        "Ghi cách đo hoặc kiểm chứng kết quả, dữ liệu làm căn cứ và minh chứng dự kiến cung cấp."
      ],
      [
        "Bước 4 — Thời hạn & người đánh giá",
        "Ghi ngày bắt đầu, hạn hoàn thành và tên người đánh giá. Với dự án nhóm, trưởng nhóm ghi rõ phần việc đã đăng ký của từng người."
      ],
      [
        "Lưu nháp và gửi duyệt",
        "Lưu nháp để chuẩn bị; bấm Gửi duyệt để hoàn tất gửi đăng ký và thông báo TỔNG GIÁM ĐỐC Tsai Hung Chiang. Lưu nháp chưa phải đã gửi đăng ký. Nếu chấm theo giai đoạn, khai báo trước các giai đoạn và tỷ trọng tổng 100%."
      ]
    ]
  },
  {
    "title": "Bảng điểm đầy đủ theo loại dự án và vai trò",
    "summary": "Mức gợi ý để trình duyệt; cách phê duyệt và ghi điểm được quy định ở các mục bên dưới.",
    "columns": [
      "Loại dự án",
      "Cá nhân",
      "Trưởng nhóm",
      "Mỗi thành viên hoàn thành phần việc"
    ],
    "rows": [
      [
        "Dùng AI để cải tiến quy trình",
        "1 điểm",
        "2 hoặc 3 điểm",
        "1 hoặc 1,5 điểm"
      ],
      [
        "Cải tiến quy trình thông thường",
        "2 điểm",
        "3 hoặc 4 điểm",
        "1,5 hoặc 2 điểm"
      ],
      [
        "Đạt chỉ tiêu đã thống nhất, ví dụ duy trì chất lượng trong 4 tháng liên tục",
        "2 điểm, có thể được duyệt 3 điểm",
        "3 hoặc 4 điểm",
        "1,5 hoặc 2 điểm"
      ]
    ]
  },
  {
    "title": "Thời hạn và phân công dự án",
    "summary": "Xác định thời hạn theo loại dự án, độ khó và phạm vi thực hiện.",
    "rows": [
      [
        "Thời gian thực hiện",
        "Dự án cá nhân thông thường thực hiện trong 3 tháng. Ghi rõ ngày bắt đầu và hạn hoàn thành khi đăng ký; không áp một hạn chung thay cho thời hạn đã duyệt."
      ],
      [
        "Kiểm chứng và duy trì chất lượng",
        "Với loại dự án đạt chỉ tiêu đã thống nhất, thời gian kiểm chứng theo chỉ tiêu đã đăng ký; duy trì chất lượng 4 tháng liên tục là một ví dụ. Dự án cá nhân cần hơn 3 tháng kiểm chứng có thể đề xuất 3 điểm ngay khi đăng ký; TỔNG GIÁM ĐỐC quyết định, không tự tăng điểm vì chậm tiến độ."
      ],
      [
        "Phân công",
        "Hồ sơ thể hiện trưởng nhóm, thành viên, phần việc và trách nhiệm của từng người để làm căn cứ đánh giá kết quả."
      ],
      [
        "Thời hạn dự án nhóm",
        "Đến 6 tháng: định hướng mức điểm thấp; trên 6 đến 12 tháng: xem xét độ khó và phạm vi; trên 12 tháng: thường xem xét mức cao. Thời gian không tự quyết định mức điểm."
      ],
      [
        "Nguyên tắc điểm thành viên",
        "Thành viên hoàn thành nhận bằng một nửa mức trưởng nhóm theo bảng quy tắc. Đánh giá phần việc của từng người; không chỉ dựa vào việc có tên trong nhóm."
      ],
      [
        "Hoàn thành sớm hoặc chậm tiến độ",
        "Hoàn thành sớm và đạt yêu cầu vẫn được đủ số điểm đã duyệt. Chậm tiến độ không làm tăng điểm."
      ]
    ]
  },
  {
    "title": "Đánh giá và phê duyệt theo tài khoản",
    "summary": "Thao tác tại Mục tiêu → Đánh giá và phê duyệt.",
    "rows": [
      [
        "Người đánh giá",
        "Người được chỉ định xem mục tiêu, phần việc, báo cáo và minh chứng; phản hồi báo cáo tháng trong 5 ngày làm việc. Khi nhận kết quả hoàn thành: đạt thì ghi căn cứ và trình TỔNG GIÁM ĐỐC; chưa đạt hoặc thiếu minh chứng thì yêu cầu bổ sung, nêu rõ nội dung cần cải thiện và hạn nộp. Đánh giá lại sau bổ sung, chỉ trình khi đạt. Bước đánh giá chưa cộng điểm."
      ],
      [
        "Phê duyệt mức điểm",
        "Trước khi có kết luận đánh giá, chỉ hiển thị Phê duyệt điểm. TỔNG GIÁM ĐỐC có thể duyệt lần đầu hoặc điều chỉnh điểm đã duyệt; không bắt buộc duyệt trước khi thực hiện. Nhân viên vẫn thực hiện và báo cáo đúng hạn khi chờ duyệt. Mỗi lần sửa lưu điểm cũ, điểm mới, lý do, tài khoản và thời gian; thay đổi mức điểm phải có lý do."
      ],
      [
        "Phê duyệt kết quả",
        "Chỉ khi người đánh giá kết luận đạt, hồ sơ chuyển Chờ TỔNG GIÁM ĐỐC duyệt kết quả. Khung Phê duyệt kết quả cho xem nhận xét, minh chứng và điều chỉnh mức điểm nếu cần; nếu chưa duyệt điểm thì duyệt cùng lần xác nhận kết quả. TỔNG GIÁM ĐỐC có thể phê duyệt hoặc trả hồ sơ để bổ sung, đánh giá lại."
      ],
      [
        "Trả hồ sơ",
        "Người đánh giá yêu cầu bổ sung phải ghi nội dung thiếu và hạn nộp. TỔNG GIÁM ĐỐC có thể trả cho người đánh giá để đánh giá lại, hoặc người phụ trách để bổ sung kèm hạn nộp. Hồ sơ bổ sung được người đánh giá xem lại trước khi trình duyệt kết quả. Giữ lịch sử các lần trả và nhận xét; không tự thay đổi ngày xét tăng bậc."
      ],
      [
        "Ghi nhận điểm",
        "Chỉ cộng điểm cho người được đánh giá đạt sau khi TỔNG GIÁM ĐỐC phê duyệt kết quả; thời điểm đạt điểm là thời điểm duyệt kết quả, không hồi tố về ngày nộp. Mục tiêu không đạt được 0 điểm. Điểm giai đoạn đã ghi nhận được giữ nguyên khi điều chỉnh điểm các lần sau; không cộng trùng hoặc sửa lại kết quả đã chốt."
      ],
      [
        "Quyền chủ hệ thống",
        "Chủ hệ thống xem và thao tác đầy đủ theo trạng thái; lịch sử ghi đúng tài khoản thực hiện. Không tự duyệt hoặc đánh giá mục tiêu mình tham gia. HR thông thường chỉ theo dõi nếu không được chỉ định. Hồ sơ giả lập mở bản thử tương tác, không lưu điểm thật hoặc gửi mail."
      ],
      [
        "Hồ sơ liên quan",
        "Trong khung Đánh giá hoặc Phê duyệt, mở Mục tiêu đăng ký, Báo cáo và minh chứng, Lịch sử xử lý để xem đủ dữ liệu. Lịch sử có riêng bảng điều chỉnh điểm cũ và mới."
      ],
      [
        "Thông báo phê duyệt",
        "Khi Gửi duyệt (không phải Lưu nháp), hệ thống lưu thư báo TỔNG GIÁM ĐỐC cùng lần gửi đăng ký; thư Việt–Trung phồn thể có link mở hồ sơ. Mỗi lần gửi lại hợp lệ tạo một thông báo, không lặp do bấm lưu trùng. Chỉ gửi bằng đúng Gmail HR đã cấu hình; nếu thiếu kết nối thì giữ hàng đợi và lịch bảo trì tự động thử thư đang chờ. Hiển thị trạng thái gửi trong hồ sơ; chỉ báo Đã gửi khi Gmail trả mã thư. Trạng thái chưa rõ cần HR kiểm tra, không tự gửi lại; hồ sơ giả lập không gửi thư thật. Mail không bắt buộc TỔNG GIÁM ĐỐC duyệt ngay và không chặn thực hiện, báo cáo."
      ]
    ]
  },
  {
    "title": "Báo cáo tháng và nhắc trước hạn",
    "summary": "Hạn báo cáo tính theo ngày bắt đầu mục tiêu; nhắc trước 7 ngày và lưu việc báo cáo trễ.",
    "rows": [
      [
        "Mốc báo cáo tháng",
        "Hạn đầu tiên bằng ngày bắt đầu mục tiêu cộng 1 tháng; các hạn sau cộng lần lượt 2, 3… tháng từ ngày bắt đầu ban đầu. Ví dụ bắt đầu 10/01 thì báo cáo trước hết ngày 10/02, 10/03… theo giờ Việt Nam. Nếu tháng không có ngày tương ứng, lấy ngày cuối tháng; tháng sau quay lại ngày gốc."
      ],
      [
        "Người báo cáo và kỳ báo cáo",
        "Mỗi người tham gia cập nhật phần việc của mình trong Báo cáo → Ghi nhận báo cáo. Kỳ báo cáo tính từ ngày bắt đầu mục tiêu, kể cả đang chờ duyệt điểm; không ghi lỗi cho hạn trước 26/11/2026. Điền đã làm, khó khăn, việc tiếp theo và minh chứng nếu có."
      ],
      [
        "Mail nhắc chuẩn bị báo cáo",
        "Hệ thống kiểm tra hằng ngày lúc 08:30 giờ Việt Nam và gửi tối đa 1 mail nhắc cho mỗi người, mỗi mục tiêu, mỗi kỳ vào trước hạn 7 ngày lịch. Chỉ nhắc người chưa nộp, còn làm việc thuộc Khối văn phòng và có tài khoản/email đang hoạt động. Không gửi cho dữ liệu giả lập. Nếu bỏ lỡ lượt chạy, gửi bù trong khoảng từ ngày nhắc đến hết hạn; đã nộp hoặc quá hạn thì không gửi mail nhắc chuẩn bị nữa."
      ],
      [
        "Cảnh báo và lưu lỗi trễ",
        "Sau hết ngày hạn nộp theo giờ Việt Nam, kỳ chưa nộp hiển thị Quá hạn — chưa nộp. Khi nộp bổ sung, đổi thành Đã nộp trễ và giữ hạn, ngày nộp, số ngày trễ trong Kết quả của từng mục tiêu. Lỗi được lưu khi kiểm tra tự động, báo cáo đã nộp lưu mốc hạn ngay khi gửi. Không tự trừ điểm hoặc tự kết luận tăng bậc; người đánh giá xem xét theo quy định."
      ],
      [
        "Kết thúc và gửi thư lỗi",
        "Báo cáo tiếp tục theo tháng khi mục tiêu đang thực hiện, chờ bổ sung, chờ đánh giá hoặc chờ TỔNG GIÁM ĐỐC duyệt kết quả, kể cả đã qua hạn hoàn thành dự kiến; dừng tạo kỳ sau ngày ghi nhận kết quả cuối cùng. Cảnh báo và lưu lỗi hoạt động độc lập với việc gửi thư; điều kiện gửi và xử lý lỗi theo mục thông báo phê duyệt."
      ],
      [
        "Phản hồi báo cáo",
        "Người phụ trách lưu báo cáo rồi nhấn Gửi đánh giá để gửi mail cho người đánh giá được chỉ định. Lưu báo cáo chưa gửi mail. Hạn phản hồi: ngày báo cáo cộng 5 ngày làm việc, bắt đầu đếm từ ngày tiếp theo theo giờ Việt Nam; bỏ qua Chủ nhật và ngày lễ trong lịch hệ thống, vẫn tính thứ Bảy ngoài ngày lễ. HR không cần thiết lập lịch. Mỗi báo cáo chỉ tạo một mail; nếu kết nối Gmail HR chưa sẵn sàng, mail chờ gửi lại trong lượt kiểm tra hằng ngày. Mail chưa xác minh gửi thành công cần HR kiểm tra trước khi thử lại. Lịch ngày lễ hiện có phạm vi 2026–2027; hệ thống cần cập nhật lịch chính thức cho các năm tiếp theo."
      ],
      [
        "Xử lý phản hồi",
        "Người đăng ký cập nhật, giải trình hoặc bổ sung nội dung còn thiếu; tiếp tục theo dõi công việc cho tới nghiệm thu."
      ]
    ]
  },
  {
    "title": "Minh chứng báo cáo và kết quả",
    "summary": "Có thể bổ sung tài liệu khi gửi hoặc theo yêu cầu của người đánh giá.",
    "rows": [
      [
        "Tệp và đường dẫn",
        "Minh chứng là tùy chọn khi gửi: mô tả, tối đa 10 link HTTP/HTTPS (mỗi dòng một link), hoặc tệp PDF, ảnh, Word, Excel, TXT, CSV. Giới hạn 10 MB/tệp và 40 tệp/dự án. Tệp được lưu và tải theo quyền dự án; báo cáo ghi nhận các tệp đã chọn."
      ],
      [
        "Khi tải hoặc gửi lỗi",
        "Giữ biểu mẫu, xem thông báo và thử lại; các tệp đã tải thành công vẫn được giữ."
      ],
      [
        "Bổ sung minh chứng",
        "Đối với báo cáo tháng, người đánh giá có nút Yêu cầu bổ sung báo cáo, ghi nội dung và hạn nộp. Người đã gửi báo cáo bấm Bổ sung minh chứng ngay tại báo cáo cũ; không phải tạo lại báo cáo cùng tháng. Hệ thống giữ lịch sử bổ sung và mở lại phản hồi để người đánh giá kiểm tra."
      ]
    ]
  },
  {
    "title": "Nghiệm thu và ghi nhận điểm",
    "summary": "Đối chiếu kết quả với mục tiêu và tiêu chí đã đăng ký; trình TỔNG GIÁM ĐỐC duyệt kết quả.",
    "rows": [
      [
        "Người đăng ký nộp",
        "Báo cáo kết quả so với từng mục tiêu, cách kiểm tra đã đăng ký và minh chứng số liệu / hình ảnh / hồ sơ liên quan."
      ],
      [
        "Dự án nhóm",
        "Báo cáo cả kết quả chung và phần việc của trưởng nhóm, từng thành viên làm căn cứ ghi nhận điểm theo vai trò."
      ],
      [
        "Kết luận không đạt",
        "Chưa đạt thì yêu cầu người thực hiện cải thiện hoặc bổ sung kèm hạn nộp, không trình TỔNG GIÁM ĐỐC. Phần chưa đạt không được ghi điểm. Điểm giai đoạn đã được phê duyệt kết quả vẫn giữ nguyên."
      ],
      [
        "Ghi điểm theo giai đoạn",
        "Chỉ áp dụng chấm giai đoạn khi đã đăng ký giai đoạn và tỷ trọng. Sau đánh giá, mỗi giai đoạn cần TỔNG GIÁM ĐỐC duyệt kết quả mới ghi điểm theo mức điểm tại lần duyệt đó × tỷ trọng. Giữ điểm giai đoạn đã chốt; khi duyệt toàn dự án chỉ cộng phần còn lại."
      ]
    ]
  },
  {
    "title": "Ngày tăng bậc theo kế hoạch",
    "summary": "HR quản lý mốc tại Quản trị → Hồ sơ cá nhân.",
    "rows": [
      [
        "Tính theo ngày vào làm",
        "Nhân viên mới: HR nhập ngày vào làm, hệ thống tính ngày tăng bậc đầu tiên là ngày 01 cùng tháng của 2 năm sau, bất kể vào làm ngày nào trong tháng. Ví dụ 01–30/11/2026 → 01/11/2028. Các kỳ sau cách 2 năm; kỳ hợp đồng độc lập. HR có thể sửa ngày khi có xác nhận."
      ],
      [
        "Mốc áp dụng theo danh sách",
        "Danh sách 8 nhân viên dùng mốc 01/01/2027: S2007002 Nguyễn Thị Ngọc Phụng; S2007005 Giam Bỉnh Thành; S2007012 Chiêng Ngọc Phương; S2008006 Đoàn Hữu Tín; S2023007 Trương Tuyết Lai; S2007017 Trương Cẩm Tuyết; T2007003 Dương Ngọc Ngân; S2007016 Hồng A Lân. Kỳ kế tiếp dự kiến: 01/01/2029, 01/01/2031… Nhân viên còn lại trong danh sách HR dùng ngày 01 của tháng vào làm, lặp mỗi 2 năm; kỳ đầu theo dõi là mốc từ 01/01/2027 trở đi. Ví dụ vào làm 24/02/2014 thì mốc theo ngày vào làm là 01/02/2028, trừ khi thuộc nhóm 8 người nêu trên. HR vẫn có thể điều chỉnh khi có xác nhận; không tự ghi nhận đã tăng bậc. Nhóm 8 người chưa áp dụng điểm Mục tiêu cho kỳ 01/01/2027."
      ],
      [
        "Mốc kỳ mới sau xác nhận",
        "Chỉ khi HR ghi nhận đã nâng bậc mới đóng kỳ cũ và mở kỳ điểm mới từ 0. Mốc kế hoạch kế tiếp cộng 2 năm; ngày xác nhận thực tế lưu riêng, không tự dời lịch. Lịch sử kỳ cũ được giữ."
      ]
    ]
  },
  {
    "title": "Yêu cầu điểm và hạn chốt kỳ xét",
    "summary": "Tra cứu ngưỡng điểm, hạn chốt và cách xử lý khi đánh giá lại.",
    "rows": [
      [
        "Kỳ đầy đủ",
        "Mục tiêu 5 điểm/người/năm; kỳ đủ 2 năm cần 10 điểm nghiệm thu đúng hạn (ví dụ năm đầu 4 điểm, năm sau 6 điểm)."
      ],
      [
        "Mục tiêu điểm kỳ đầu",
        "Chương trình bắt đầu 01/01/2027. Kỳ đầu tính theo thời gian còn lại đến ngày tăng bậc theo kế hoạch: 5 × số tháng / 12. Hạn chốt vào ngày 15 tháng trước không làm giảm điểm yêu cầu. Ví dụ đến 01/07/2027 cần 2,5 điểm; đến 01/04/2028 cần 6,25 điểm."
      ],
      [
        "Ngoại lệ ngày 01/01/2027",
        "8 nhân viên trong danh sách HR có kỳ tăng bậc ngày 01/01/2027 chưa áp dụng tiêu chí điểm Mục tiêu. Kỳ tiếp theo 01/01/2027–01/01/2029 yêu cầu 10 điểm. Hệ thống không coi kỳ được miễn là thiếu điểm và không tự xác nhận đã nâng bậc."
      ],
      [
        "Hạn chốt điểm",
        "Hạn chốt là ngày 15 của tháng liền trước tháng tăng bậc theo kế hoạch, kể cả khi ngày 15 rơi vào thứ Bảy, Chủ nhật hoặc ngày lễ. Nhân viên phải đạt đủ điểm đến hết ngày chốt theo giờ Việt Nam. Ví dụ ngày tăng bậc 01/04/2028 thì chốt điểm ngày 15/03/2028."
      ],
      [
        "Điểm tính xét",
        "Chỉ tính điểm kết quả đạt đã được TỔNG GIÁM ĐỐC phê duyệt trong kỳ và không muộn hơn hạn chốt ngày 15 tháng trước tháng tăng bậc. Ngày nộp minh chứng hoặc ngày người đánh giá kết luận chưa phải ngày đạt điểm."
      ],
      [
        "Trước và sau hạn chốt",
        "Trước hoặc trong ngày chốt, nếu còn thiếu điểm thì hiển thị Chưa đủ điểm Mục tiêu — còn thời hạn. Sau ngày chốt, nếu chưa đủ điểm đúng hạn thì hiển thị Chưa đạt tiêu chí Mục tiêu đúng hạn. Nếu đạt đủ điểm trong hạn thì hiển thị Đạt tiêu chí Mục tiêu đúng hạn. Đây là điều kiện về điểm; công ty vẫn xem xét các tiêu chí công việc khác."
      ],
      [
        "Điểm đạt sau hạn",
        "Vẫn lưu đầy đủ điểm đã nghiệm thu, nhưng hiển thị riêng Điểm đạt sau hạn chốt và không cộng vào điều kiện của kỳ tăng bậc theo kế hoạch đã chốt. Tổng điểm kỳ hiện tại và điểm tính xét đúng hạn có thể khác nhau."
      ]
    ]
  },
  {
    "title": "Đánh giá lại khi xét tăng bậc",
    "summary": "Áp dụng khi chưa đạt điều kiện xét tăng bậc; phân biệt với bổ sung minh chứng cho từng mục tiêu.",
    "rows": [
      [
        "Điều kiện áp dụng",
        "Đến kỳ xét nhưng chưa đủ điểm hoặc chưa đạt yêu cầu, người phụ trách vẫn phải báo cáo và người đánh giá phải đánh giá theo quy định. Chỉ sau khi có đánh giá, TỔNG GIÁM ĐỐC mới xem xét cho đánh giá lại; không tự gia hạn vì thiếu điểm hoặc thiếu minh chứng."
      ],
      [
        "Phân biệt bổ sung minh chứng",
        "Người đánh giá trả hồ sơ mục tiêu để bổ sung minh chứng là bước xử lý của mục tiêu đó, không tự dời ngày xét tăng bậc. Chỉ chuyển sang đánh giá lại kỳ xét khi có quyết định gia hạn được phê duyệt."
      ],
      [
        "Phê duyệt và thông báo",
        "TỔNG GIÁM ĐỐC ghi nhận quyết định, lý do, nội dung cần cải thiện và ngày đánh giá lại tại hồ sơ kết quả đã được đánh giá. Không ghi nhận trực tiếp ở danh sách nhân viên. Quản lý thông báo quyết định cho nhân viên; HR theo dõi."
      ],
      [
        "Giữ điểm và ghi nhận bổ sung",
        "Giữ điểm đã đạt của kỳ hiện tại, không đặt lại về 0 khi hẹn đánh giá lại. Điểm được nghiệm thu bổ sung trong thời gian gia hạn được xem xét cho lần đánh giá lại nếu đạt trước hoặc trong hạn chốt mới; chỉ nộp báo cáo hoặc minh chứng chưa được tính là đạt điểm. Kết quả chốt ở mốc ban đầu vẫn được lưu riêng, không sửa thành đạt hồi tố."
      ],
      [
        "Hạn chốt khi đánh giá lại",
        "Giữ cách chốt theo quy định cũ: ngày 15 của tháng liền trước tháng đánh giá lại, đến hết ngày theo giờ Việt Nam, kể cả thứ Bảy, Chủ nhật hoặc ngày lễ. Điểm và minh chứng cần được hoàn tất, kiểm tra và xác nhận trong hạn này. Ví dụ đánh giá lại ngày 01/03/2028 thì hạn chốt là 15/02/2028."
      ],
      [
        "Kết quả và thời điểm tăng bậc",
        "Nếu đánh giá lại đạt đầy đủ các tiêu chí và được TỔNG GIÁM ĐỐC phê duyệt, tăng bậc theo tháng đánh giá lại được duyệt, không truy hồi về mốc ban đầu. Nếu chưa đạt, chưa ghi nhận tăng bậc; việc hẹn tiếp phải có quyết định mới, không tự gia hạn."
      ],
      [
        "Kỳ xét tiếp theo — tạm thời",
        "Tạm thời giữ mốc kế hoạch cũ cho kỳ xét tiếp theo, không lấy ngày tăng bậc bị lùi cộng thêm 2 năm. Ví dụ mốc ban đầu 01/01/2028, đánh giá lại và tăng bậc 01/03/2028 thì mốc kế tiếp vẫn là 01/01/2030. Chỉ khi đã được tăng bậc mới bắt đầu tích lũy điểm kỳ mới từ 0; lưu lịch sử và không cộng trùng điểm kỳ trước."
      ]
    ]
  },
  {
    "title": "Nghỉ thai sản / nghỉ dài hạn — giảm điểm yêu cầu",
    "summary": "HR cập nhật thời gian ngừng làm việc; giảm điểm theo ngày thực tế, giữ nguyên chu kỳ tăng bậc.",
    "rows": [
      [
        "Phạm vi áp dụng",
        "Nhân viên nghỉ thai sản hoặc nghỉ dài hạn được giảm điểm Mục tiêu phải đạt theo thời gian ngừng làm việc do HR xác nhận. Điểm đã nghiệm thu vẫn giữ nguyên."
      ],
      [
        "Ngày tăng bậc và hạn chốt",
        "Thời gian nghỉ không kéo dài chu kỳ tăng bậc 2 năm và không dời ngày tăng bậc theo kế hoạch. Hạn chốt điểm vẫn là ngày 15 của tháng liền trước tháng tăng bậc."
      ],
      [
        "Cách đếm ngày nghỉ",
        "Tính ngày lịch thực tế, gồm cả ngày bắt đầu nghỉ và ngày nghỉ cuối cùng, kể cả cuối tuần và ngày lễ. Chỉ lấy phần nằm từ ngày bắt đầu kỳ đến trước ngày tăng bậc theo kế hoạch. Các khoảng trùng nhau chỉ tính một lần; nghỉ qua hai kỳ được phân bổ vào từng kỳ."
      ],
      [
        "Công thức giảm điểm",
        "Điểm yêu cầu sau giảm = điểm yêu cầu ban đầu × (tổng ngày của kỳ − ngày nghỉ được trừ) / tổng ngày của kỳ. Làm tròn đến 4 chữ số thập phân; không thấp hơn 0. Kỳ đầu vẫn quy đổi điểm ban đầu theo thời gian áp dụng chương trình trước khi giảm cho thời gian nghỉ."
      ],
      [
        "Ví dụ",
        "Kỳ 01/01/2027–01/01/2029 có 731 ngày, yêu cầu ban đầu 10 điểm. Nghỉ từ 01/01/2027 đến hết 30/06/2027 là 181 ngày: điểm yêu cầu còn 7,5239 điểm. Ngày tăng bậc vẫn 01/01/2029; hạn chốt vẫn 15/12/2028."
      ],
      [
        "HR cập nhật thời gian nghỉ",
        "Quản trị → Hồ sơ cá nhân → Thời gian nghỉ: nhập loại nghỉ, ngày bắt đầu, ngày nghỉ cuối cùng và căn cứ. Bấm Sửa để gia hạn hoặc chỉnh ngày. Chỉ nhập thời gian đã xác nhận; chưa rõ ngày kết thúc thì cập nhật tiếp khi có xác nhận. Không cần thông tin bệnh lý."
      ],
      [
        "Tính lại và lưu lịch sử",
        "Sau khi lưu, Mục tiêu tự tính lại điểm yêu cầu từ dữ liệu nghỉ dùng chung. Mỗi lần sửa lưu người cập nhật, thời điểm và dữ liệu trước/sau. Kỳ đã đóng giữ kết quả đã lưu; kỳ được miễn điểm vẫn giữ ngoại lệ."
      ]
    ]
  },
  {
    "title": "Nhắc HR trước kỳ tăng bậc",
    "summary": "Hai lần nhắc cho mỗi kỳ; ngày tăng bậc và hạn chốt điểm là hai mốc riêng.",
    "rows": [
      [
        "Lịch nhắc HR xét tăng bậc",
        "Mỗi nhân viên, mỗi kỳ tăng bậc theo kế hoạch gửi tối đa 2 lần cho từng địa chỉ HR đang hoạt động: lần 1 trước 1 tháng lịch; lần 2 trước 7 ngày lịch. Mốc nhắc căn cứ ngày tăng bậc, không căn cứ hạn chốt điểm. Ví dụ tăng bậc 01/04/2028: nhắc lần 1 ngày 01/03/2028, lần 2 ngày 25/03/2028; điểm vẫn chốt hết ngày 15/03/2028."
      ],
      [
        "Lịch chạy và nội dung thư",
        "Hệ thống kiểm tra mỗi ngày lúc 08:30 giờ Việt Nam kể cả cuối tuần, ngày lễ. Mail nhắc HR trước kỳ tăng bậc chỉ gửi từ 08:00 đến trước 09:00; ngoài khung giờ này, thư giữ ở trạng thái chờ đến lượt chạy tiếp theo và chỉ gửi nếu mốc nhắc còn hiệu lực. Thư Việt–Trung phồn thể gửi HR gồm nhân viên, ngày tăng bậc, hạn chốt điểm và yêu cầu chuẩn bị hồ sơ. Không gửi cho nhân viên hoặc người đánh giá; không tự duyệt hay quyết định nâng bậc."
      ],
      [
        "Chống gửi trùng và thay đổi dữ liệu",
        "Mỗi mốc nhắc chỉ gửi một lần cho mỗi HR, theo mã nhân viên và ngày tăng bậc. Bỏ qua nhân viên đã nghỉ và dữ liệu giả lập. Nếu ngày tăng bậc hoặc người nhận đổi, thư cũ chưa gửi được bỏ qua. Nếu lịch chạy bị gián đoạn, chỉ bù mốc đang còn hiệu lực: lần 1 đến trước mốc lần 2; lần 2 đến trước ngày tăng bậc. Không gửi dồn hai lần hoặc gửi bù kỳ đã qua."
      ],
      [
        "Điều kiện gửi và theo dõi lỗi",
        "Chỉ gửi khi kết nối Gmail khớp tài khoản HR đã cấu hình. Nếu chưa kết nối đúng, thư ở trạng thái chờ; lần kiểm tra sau thử lại trong mốc còn hiệu lực. Chỉ ghi Đã gửi khi Gmail trả mã thư. Nếu kết quả không xác định, không tự gửi lại để tránh trùng; HR kiểm tra thư đã gửi và nhật ký thư. Lưu lần kiểm tra, mốc nhắc và trạng thái gửi trong hệ thống. Thiết lập lịch không đồng nghĩa đã xác minh thư thực tế được nhận."
      ]
    ]
  }
];
goalsPolicySections[0].rows.push(["Điểm Mục tiêu kỳ hiện tại", "Quản trị → Hồ sơ cá nhân hiển thị điểm Mục tiêu đã đạt và còn thiếu trong kỳ, tự lấy từ kết quả nghiệm thu và yêu cầu điểm đã điều chỉnh thời gian nghỉ. Kỳ được miễn hoặc chưa thiết lập được ghi rõ, không hiển thị thành thiếu điểm. Khối chưa áp dụng không tính điểm Mục tiêu."]);
goalsPolicySections.find(s=>s.title==='Đánh giá và phê duyệt theo tài khoản').rows.push(["Thông báo duyệt kết quả", "Khi người đánh giá gửi kết luận đạt, hệ thống tạo thư trình TỔNG GIÁM ĐỐC duyệt kết quả, kèm liên kết hồ sơ. Mỗi lần đánh giá lại hợp lệ tạo thông báo mới; chỉ gửi bằng Gmail HR đã xác minh. Chưa kết nối đúng thì giữ chờ gửi; hồ sơ giả lập không gửi thư thật."],["Hồ sơ đã chốt trước cập nhật", "Quy trình duyệt kết quả áp dụng cho các lần đánh giá mới. Hồ sơ đã chốt theo quy trình cũ được giữ nguyên điểm và lịch sử; hệ thống không tự tạo chữ ký hay quyết định phê duyệt kết quả thay TỔNG GIÁM ĐỐC."]);
goalsPolicySections[0].rows.push(["Tra cứu và quyền xem", "Nhập từ khóa và nhấn Enter để tìm mục tiêu theo tên, mã hoặc người tham gia; chọn trạng thái để lọc ngay. Xóa từ khóa rồi nhấn Enter để xem lại danh sách. Mỗi trang tối đa 5 hồ sơ; thanh chuyển trang ở góc phải dưới bảng, gồm số dòng/tổng số, nút trước–sau và số trang. Nhân viên chỉ xem mục tiêu liên quan theo quyền; HR quản trị và chủ hệ thống xem theo quyền được cấp."]);
goalsPolicySections.find(s=>s.title==='Đánh giá lại khi xét tăng bậc').rows.push(["Không báo cáo khi đến hạn xét", "Đã được nhắc nhưng không thực hiện báo cáo mục tiêu khi đến hạn xét thì chưa đạt yêu cầu và không đủ điều kiện điểm Mục tiêu để xét. Hệ thống kiểm tra các báo cáo đến hạn trong kỳ tại ngày chốt, kể cả khi tổng điểm đã đủ; lưu riêng lỗi thiếu báo cáo, không xóa điểm đã đạt. Người đánh giá vẫn phải đánh giá trước khi TỔNG GIÁM ĐỐC xem xét đánh giá lại. Chưa đạt mục tiêu thì yêu cầu bổ sung, không tự trình duyệt kết quả chưa đạt."]);
goalsPolicySections.find(s=>s.title==='Đánh giá và phê duyệt theo tài khoản').rows.push(["Đánh giá và ghi điểm từng thành viên", "Khi nộp kết quả nhóm, ghi kết quả và minh chứng theo từng thành viên. Người đánh giá nhập nhận xét, kết luận từng người ngay trong khung Đánh giá; người chưa đạt cần nội dung bổ sung và hạn nộp. Chỉ người đạt được trình TỔNG GIÁM ĐỐC duyệt kết quả. Duyệt mức điểm hoặc đánh giá đạt chưa cộng điểm; sau phê duyệt kết quả, điểm từng người tự cập nhật vào Hồ sơ cá nhân và Theo dõi mục tiêu, không cộng trùng. Người cần bổ sung chưa nhận điểm và hồ sơ tiếp tục theo dõi."]);
goalsPolicySections.find(s=>s.title==='Đăng ký mục tiêu').rows.push(["Mục tiêu cá nhân và kết quả cần đạt", "Cá nhân: hệ thống tự ghi nhận người đăng ký là người thực hiện duy nhất, không chọn danh sách thành viên. Nhóm: chọn thành viên, bao gồm trưởng nhóm, và ghi rõ phần việc từng người. Mục tiêu và Kết quả cần đạt nhập ở hai ô riêng; kết quả cần đạt nêu chỉ tiêu hoặc đầu ra để đối chiếu khi đánh giá. Hồ sơ cũ giữ nguyên nội dung đã nhập, không tự tách hoặc suy đoán; bổ sung ô kết quả khi sửa đăng ký."]);
goalsPolicySections.find(s=>s.title==='Đánh giá lại khi xét tăng bậc').rows.push(['Theo dõi và xác nhận nâng bậc',"Khi TỔNG GIÁM ĐỐC duyệt đánh giá lại sau khi đã có đánh giá, hệ thống tự hiển thị ngày xét theo gia hạn và mốc ban đầu trong Theo dõi mục tiêu và Hồ sơ cá nhân. Tiêu chí điểm và báo cáo được xét theo hạn chốt mới: ngày 15 tháng trước tháng đánh giá lại. Giữ nguyên điểm yêu cầu và mốc kỳ tiếp theo; kết quả chốt ban đầu vẫn được lưu để đối chiếu. HR chọn nhân viên tại Hồ sơ cá nhân rồi bấm Xác nhận đã nâng bậc sau khi có quyết định chính thức. Mục tiêu không có nút xác nhận nâng bậc và không tự quyết định nâng bậc khi đủ điểm."]);
goalsPolicySections.find(s=>s.title==='Đánh giá lại khi xét tăng bậc').rows.push(['Xác nhận nâng bậc nhiều nhân viên',"HR tích chọn nhiều nhân viên tại Quản trị → Hồ sơ cá nhân, có thể chọn qua nhiều trang; số người đã chọn luôn hiển thị. Bấm Xác nhận đã nâng bậc để xem lại toàn bộ danh sách, nhập ngày nâng bậc thực tế và nội dung quyết định chung. Ngày xác nhận không được trước mốc xét hoặc ngày gia hạn của bất kỳ người nào, không nhập ngày tương lai. Chỉ xác nhận sau quyết định chính thức; đủ điểm Mục tiêu không tự quyết định nâng bậc. Hệ thống lưu riêng từng hồ sơ và báo kết quả từng dòng; hồ sơ đã thành công không gửi lại khi thử lại. Hồ sơ lỗi vẫn được giữ chọn để HR xử lý; dữ liệu đã thay đổi phải mở lại để kiểm tra. Sửa, Hủy và Xóa chỉ dùng khi chọn một nhân viên."]);
goalsPolicySections.find(s=>s.title==='Đánh giá lại khi xét tăng bậc').rows.push(['Hiển thị gia hạn riêng',"Ngày xét theo kế hoạch giữ nguyên tại Theo dõi mục tiêu và Hồ sơ cá nhân. Quyết định gia hạn hiển thị riêng: Được gia hạn đánh giá lại, ngày đánh giá lại, hạn chốt sau gia hạn và lý do; không thay ngày kế hoạch bằng ngày gia hạn. Mẫu SAMPLE-WALK giữ mốc 01/07/2028, đánh giá lại 01/09/2028, chốt 15/08/2028; mẫu chỉ minh họa, không thay hồ sơ thật hoặc gửi thư."]);
goalsPolicySections.find(s=>s.title==='Đánh giá lại khi xét tăng bậc').rows.push(['Cột đánh giá lại',"Trong Theo dõi mục tiêu và Quản trị → Hồ sơ cá nhân, cột Đánh giá lại hiển thị riêng ngày đánh giá lại và hạn chốt; bấm Nhận xét để xem lý do gia hạn. Nhân viên không có gia hạn hiển thị dấu gạch ngang. Cột ngày theo kế hoạch giữ nguyên, không gộp thông tin gia hạn vào cột này."]);
function goalsPolicyHtml(){return `<div class="note">Quy định Mục tiêu – Khối văn phòng. Chọn chủ đề để tra cứu; các mốc thời gian tính theo giờ Việt Nam.</div>`+goalsPolicySections.map((section,i)=>`<details class="panel rule-section" data-view-key="goal-policy-${i}" ${i===0?'open':''}><summary><div><b>${esc(section.title)}</b><small>${esc(section.summary)}</small></div><span class="rule-chevron" aria-hidden="true">⌄</span></summary><div class="panelbody">${ruleTable(section.columns||['Tiêu chí','Quy định / cách thực hiện'],section.rows)}</div></details>`).join('');}
function openGoalsOverview(tab){goalsOverviewTab=tab==='rules'?'rules':'summary';go('goals');}
goalsPage=function(){
 $('#content').innerHTML=head('Tổng quan mục tiêu','Tối ưu hóa và tự động hóa công việc.')+`<div class="overview-hub-tabs" role="group" aria-label="Các mục Tổng quan mục tiêu"><button type="button" class="${goalsOverviewTab==='summary'?'selected':''}" aria-pressed="${goalsOverviewTab==='summary'}" onclick="openGoalsOverview('summary')">Bảng tổng quan</button><button type="button" class="${goalsOverviewTab==='rules'?'selected':''}" aria-pressed="${goalsOverviewTab==='rules'}" onclick="openGoalsOverview('rules')">Quy định và cách hoạt động</button></div>`+(goalsOverviewTab==='rules'?goalsPolicyHtml():(typeof goalData!=='undefined'&&goalData?gDashboard():`<p role="status">${gt('loading')}</p>`));
};
const renderBeforeGoalsOverview=render;
render=function(){renderBeforeGoalsOverview();if(page==='goals')$('#crumb').textContent='MỤC TIÊU / '+(typeof goalView!=='undefined'&&goalView!=='summary'?gt(goalView):'Tổng quan'+(goalsOverviewTab==='rules'?' / Quy định và cách hoạt động':''));};
if(page==='goals')render();
