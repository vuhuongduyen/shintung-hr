// Published calendar ranges adopted for this demo; no live annual fetch runs in a static site.
const vnHolidaySources=[
 ['Tết Dương lịch 2026','https://baochinhphu.vn/cong-chuc-vien-chuc-duoc-nghi-4-ngay-dip-tet-duong-lich-2026-102251225111845247.htm'],
 ['Lịch nghỉ lễ Việt Nam 2027','https://xaydungchinhsach.chinhphu.vn/lich-nghi-tet-nghi-le-2027-119261115134738791.htm'],
 ['Thông báo Tết và Quốc khánh 2026','https://baochinhphu.vn/bo-noi-vu-thong-bao-lich-nghi-tet-am-lich-va-nghi-le-quoc-khanh-nam-2026-102251017095507785.htm'],
 ['Giỗ Tổ, 30/4–1/5 và Quốc khánh 2026','https://xaydungchinhsach.chinhphu.vn/lich-nghi-le-gio-to-hung-vuong-30-4-1-5-quoc-khanh-2-9-nam-2026-119260222115822151.htm']
];
const vnHolidayRanges=[
 ['2026-01-01','2026-01-04','Tết Dương lịch'],['2026-02-14','2026-02-22','Tết Nguyên đán'],['2026-04-25','2026-04-27','Giỗ Tổ Hùng Vương và nghỉ bù'],['2026-04-30','2026-05-03','30/4 và Quốc tế Lao động'],['2026-08-29','2026-09-02','Quốc khánh và ngày hoán đổi nghỉ'],['2026-11-24','2026-11-24','Ngày Văn hóa Việt Nam'],
 ['2027-01-01','2027-01-03','Tết Dương lịch (đợt nghỉ công bố)'],['2027-02-04','2027-02-10','Tết Nguyên đán (đợt nghỉ công bố)'],['2027-04-16','2027-04-18','Giỗ Tổ Hùng Vương (đợt nghỉ công bố)'],['2027-04-30','2027-05-03','30/4 và Quốc tế Lao động (đợt nghỉ công bố)'],['2027-09-02','2027-09-05','Quốc khánh (đợt nghỉ công bố)'],['2027-11-24','2027-11-24','Ngày Văn hóa Việt Nam']
];
function effectiveCarHolidays(){const days=new Map();for(const [start,end,name] of vnHolidayRanges)for(let date=start;date<=end;date=addDays(date,1))days.set(date,{date,name,source:'Lịch Nhà nước Việt Nam'});for(const h of state.admin?.holidays||[])days.set(h.date,h);return [...days.values()].sort((a,b)=>a.date.localeCompare(b.date));}
function nationalHolidayTable(){return `<h3>Lịch Nhà nước Việt Nam đã nạp · 2026–2027</h3><p class="hint">Đối chiếu ngày 19/11/2026. Thứ Bảy trong các đợt nghỉ công bố được tính là ngày nghỉ; các thứ Bảy khác vẫn làm việc. Không tự thêm đề xuất ngày nghỉ chưa được ban hành. Năm ngoài phạm vi đã nạp cần cập nhật lịch chính thức.</p><div class="tablewrap"><table><thead><tr><th>TỪ NGÀY</th><th>ĐẾN NGÀY</th><th>DỊP NGHỈ</th></tr></thead><tbody>${vnHolidayRanges.map(([a,b,n])=>`<tr><td>${fmt(a)}</td><td>${fmt(b)}</td><td>${n}</td></tr>`).join('')}</tbody></table></div><p class="hint">Nguồn: ${vnHolidaySources.map(([n,url])=>`<a href="${url}" target="_blank" rel="noopener">${n}</a>`).join(' · ')}</p>`;}
