// Advisory content checks. These rules do not decide semantic correctness or award money.
const causePolicyVersion=1;
const checkCausesOnReportEntry=false;
function causeNormalize(text){return String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();}
function causeNoEscape(report){return report?.causeNoEscape===true||report?.causeNoEscape==='yes';}
// Recognition is advisory: look for relationships, not a compulsory keyword or length.
function causeContentSignals(raw){
 const text=causeNormalize(raw),clauses=String(raw||'').split(/[\n.;!?]+/).filter(v=>v.trim());
 const point=/\b(kiem tra|kiem soat|doi chieu|phe duyet|duyet|soat xet|nghiem thu|cam bien|canh bao|chot chan)\b/;
 const gap=/\b(khong|chua|thieu|bo qua|bo sot|khong co|chua co)\b.*\b(kiem tra|kiem soat|doi chieu|phat hien|ngan|tieu chi|huong dan|quy dinh|xac nhan)\b|\b(kiem tra|kiem soat|doi chieu|duyet|cam bien|canh bao)\b.*\b(chua bao gom|khong bao gom|chua co|khong co|thieu tieu chi|chua doi chieu|khong doi chieu|khong phat hien|chua phat hien|bo sot|khong hieu qua|chua hieu qua|bi hong|bi sai|sai kich thuoc|thieu huong dan|chua thuc hien|khong thuc hien)\b/;
 const escape=/\b(khong phat hien|chua phat hien|khong ngan|khong chan|van duoc|van chuyen|van giao|van xuat|vuot qua|lot qua|lot loi|duoc chap nhan)\b/;
 const causal=/\b(nen|khien|dan den|lam cho|gay ra|keo theo)\b|\blam\b.*\b(sai|thieu|nham|roi|nguoc|vuot|loi|lan)\b/;
 const control=clauses.some(raw=>{const v=causeNormalize(raw);return point.test(v)&&gap.test(v);});
 const escapeEffect=clauses.some(raw=>escape.test(causeNormalize(raw)));
 const occurrence=clauses.some(raw=>{const v=causeNormalize(raw),because=/(^|[\s,])(do|vì|vi)\s/i.test(raw);return (causal.test(v)||because)&&!escape.test(v);});
 const quantity=/\b\d+\s*(cai|hop|thung|bo|lo|san pham|chi tiet|phieu|bao cao|dong|ban ghi|phan tram)\b/;
 const event=/\b(khach hang|cua hang|phat hien|phan anh|khieu nai|co\s+\d+|tong\s+\d+|so lo|bi lan|lan\s+\d+|xuat nham|dong nham|lap nham|lap nguoc|thieu gioang|sai so lieu|sai kich thuoc)\b/;
 return {text,control,escape:escapeEffect,occurrence,narrative:quantity.test(text)||event.test(text)};
}
function causeWarnings(report={}){
 const fields={how:String(report.how||'').trim(),why:String(report.why||'').trim()},warnings=[];
 const add=(field,code,message)=>warnings.push({field,code,message});
 for(const field of ['how','why']){const raw=fields[field],v=causeNormalize(raw);if(!v){add(field,'missing',field==='how'?'HOW: Bổ sung nguyên nhân lọt lỗi hoặc giải thích trường hợp không phát sinh lọt lỗi.':'WHY: Bổ sung yếu tố cụ thể và cơ chế làm lỗi phát sinh.');continue;}
  if(/^(do )?(con nguoi|may|may moc|quy trinh|nhan vien bat can|bat can|chu quan|kiem tra chua ky|quy trinh (khong tot|chua tot|chua phu hop)|nhan vien (khong chu y|thieu y thuc))$/.test(v))add(field,'vague','Nêu rõ thao tác, điều kiện hoặc điểm kiểm soát và cơ chế liên quan; không chỉ nêu nhóm hay quy trách nhiệm chung.');
  if(/^(?:da |can |de nghi |se )?(dao tao lai|tang cuong kiem tra|sua quy trinh|nhac nho)(\s|$)/.test(v)&&!/(vi|do|chua|thieu|khong) /.test(v))add(field,'action','Nội dung có dạng hành động. Cần nêu nguyên nhân làm căn cứ cho hành động.');
  if(v&&(v===causeNormalize(report.what)||/^(san pham thieu gioang|bao cao sai so lieu)$/.test(v)))add(field,'phenomenon','Nội dung trùng mô tả vấn đề. Cần giải thích cơ chế tạo lỗi hoặc vì sao lỗi vượt qua kiểm soát.');
  if(/\b(nhan vien|con nguoi)\b.*\b(bat can|chu quan|thieu y thuc)\b/.test(v)&&!warnings.some(w=>w.field===field&&w.code==='vague'))add(field,'vague','Nội dung có nhận định chung về cá nhân. Bổ sung thao tác, điều kiện làm việc hoặc cơ chế cụ thể đã xác minh; không chỉ quy trách nhiệm.');
  if(/\b(co the do|nghi la|gia thuyet|chua xac minh)\b/.test(v))add(field,'hypothesis','Nguyên nhân còn là giả thuyết. Bổ sung căn cứ xác minh hoặc ghi rõ nội dung cần kiểm chứng.');
 }
 const how=causeNormalize(fields.how),why=causeNormalize(fields.why);
 if(how&&how===why)add('both','duplicate','HOW và WHY trùng nội dung. Phân biệt yếu tố tạo lỗi với lý do lỗi vượt qua kiểm soát.');
 const hs=causeContentSignals(fields.how),ws=causeContentSignals(fields.why);
 const already=(field,...codes)=>warnings.some(w=>w.field===field&&codes.includes(w.code));
 if(how&&!causeNoEscape(report)&&!hs.control){
  if(hs.occurrence)add('how','occurrence-in-escape','HOW có dấu hiệu đang giải thích cơ chế tạo lỗi. Bổ sung khâu kiểm soát và vì sao khâu đó không phát hiện hoặc ngăn được lỗi; hoặc giải trình bối cảnh.');
  else if(hs.escape)add('how','escape-mechanism-missing','HOW đã nêu lỗi không được phát hiện nhưng chưa rõ điểm kiểm soát và thiếu sót cụ thể. Bổ sung khâu kiểm tra, đối chiếu hoặc ngăn chặn và lý do không hiệu quả.');
  else if(hs.narrative&&!already('how','phenomenon'))add('how','narrative-in-escape','HOW đang có dấu hiệu chỉ kể hiện tượng, số lượng hoặc diễn biến lỗi. Chuyển phần mô tả sang WHAT; nêu khâu kiểm soát nào không phát hiện được lỗi và vì sao.');
 }
 if(why&&!ws.occurrence){
  if(ws.control||ws.escape)add('why','escape-in-occurrence','WHY có dấu hiệu chỉ giải thích việc lỗi vượt qua kiểm soát. Đưa cơ chế lọt lỗi sang HOW; bổ sung yếu tố hoặc điều kiện cụ thể đã tạo ra lỗi và cách nó gây lỗi.');
  else if(ws.narrative&&!already('why','phenomenon'))add('why','narrative-in-occurrence','WHY đang có dấu hiệu nhắc lại hiện tượng, số lượng hoặc thao tác sai, chưa rõ vì sao lỗi phát sinh. Nêu yếu tố hoặc điều kiện cụ thể và cơ chế tạo ra lỗi; phần diễn biến để ở WHAT.');
 }
 if(causeNoEscape(report)){if(!/(phat hien|kiem tra|kiem soat)/.test(how)||!/(chan|cach ly|khong chuyen|ngan)/.test(how))add('how','no-escape-context','Đã chọn không phát sinh lọt lỗi: ghi nơi phát hiện, điểm kiểm soát đã chặn lỗi và căn cứ phạm vi được kiểm soát.');}
 return warnings;
}
function causeSnapshot(c){const r=c?.report||{};return {reportVersion:c?.reportVersion||0,what:r.what||'',how:r.how||'',why:r.why||'',noEscape:causeNoEscape(r),explanation:r.causeExplanation||'',temporary:r.temporary||'',preventive:r.preventive||'',documents:Object.keys(r).filter(k=>/^doc[1-9]\d*$/.test(k)).sort((a,b)=>+a.slice(3)-+b.slice(3)).map(k=>[k,String(r[k]||'')])};}
function causeRewardGate(c,review){const warnings=causeWarnings(c?.report);if(!review)return {accepted:false,status:'pending',reason:'Chờ HR xác minh nguyên nhân và căn cứ theo quy định CAR',warnings};if(JSON.stringify(review.snapshot)!==JSON.stringify(causeSnapshot(c)))return {accepted:false,status:'stale',reason:'Nguyên nhân, hành động hoặc chứng từ đã thay đổi; HR cần xem xét lại',warnings};if(review.decision==='rejected')return {accepted:false,status:'rejected',reason:'HR xác nhận nguyên nhân / căn cứ chưa phù hợp; cần bổ sung hồ sơ',warnings};const accepted=review.decision==='accepted'&&review.occurrence===true&&review.escape===true&&review.verified===true&&!!String(review.evidence||'').trim()&&!!review.reviewerId&&!!review.at&&(!warnings.length||!!String(review.note||'').trim());return {accepted,status:accepted?'accepted':'pending',reason:accepted?'Đã đạt yếu tố nguyên nhân · HR xác nhận có căn cứ':'Chờ HR kiểm tra cơ chế phát sinh, kiểm soát lọt lỗi và căn cứ xác minh',warnings};}
