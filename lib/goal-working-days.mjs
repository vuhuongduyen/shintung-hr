const ranges=[
 ['2026-01-01','2026-01-04','Tết Dương lịch'],['2026-02-14','2026-02-22','Tết Nguyên đán'],['2026-04-25','2026-04-27','Giỗ Tổ Hùng Vương và nghỉ bù'],['2026-04-30','2026-05-03','30/4 và Quốc tế Lao động'],['2026-08-29','2026-09-02','Quốc khánh và ngày hoán đổi nghỉ'],['2026-11-24','2026-11-24','Ngày Văn hóa Việt Nam'],
 ['2027-01-01','2027-01-03','Tết Dương lịch (đợt nghỉ công bố)'],['2027-02-04','2027-02-10','Tết Nguyên đán (đợt nghỉ công bố)'],['2027-04-16','2027-04-18','Giỗ Tổ Hùng Vương (đợt nghỉ công bố)'],['2027-04-30','2027-05-03','30/4 và Quốc tế Lao động (đợt nghỉ công bố)'],['2027-09-02','2027-09-05','Quốc khánh (đợt nghỉ công bố)'],['2027-11-24','2027-11-24','Ngày Văn hóa Việt Nam']
];
export function isGoalHoliday(day){return ranges.some(([start,end])=>day>=start&&day<=end);}
