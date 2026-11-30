const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const ctx=vm.createContext({});vm.runInContext(fs.readFileSync('public/cause-policy-core.js','utf8'),ctx);
const valid={what:'Lẫn hộp SANPO với sản phẩm ONPAS mới.',why:'Hai loại hộp được để chung không có dấu phân biệt nên thủ kho lấy nhầm hộp SANPO để đóng phao ONPAS.',how:'Khâu kiểm tra trước xuất hàng chưa đối chiếu mã hộp với loại phao nên không phát hiện việc đóng nhầm hộp trước khi giao.'};
const warnings=r=>ctx.causeWarnings({...valid,...r});
const has=(r,field,code)=>warnings(r).some(w=>w.field===field&&w.code===code);
const narrative='- Kho Kinh Doanh có 2 thùng Phao điện Onpas mới số Lô: D301-20260807008 có lẫn 24 cái hàng Phao điện Sanpo trong 1 thùng.\n- Mở Phao điện Sanpo là ruột Onpas mới là bị lộn hộp Sanpo tổng là 42 cái Hộp Sanpo.';
assert.equal(warnings({}).length,0);
assert(has({how:narrative},'how','narrative-in-escape'),'real CAR177 text must trigger HOW warning');
assert(has({why:narrative},'why','narrative-in-occurrence'),'same text is not a WHY mechanism');
for(const text of ['Phát hiện 42 hộp bị lẫn trong 2 thùng.','Ngày 6/11 khách hàng phản ánh lẫn 42 hộp.','Kiểm tra phát hiện 42 hộp nhầm, hàng chưa giao khách hàng.','Tốc độ 100 bộ trong một giờ; phát hiện 4 sản phẩm sai kích thước.']){
 assert(has({how:text},'how','narrative-in-escape'),text);
 assert(has({why:text},'why','narrative-in-occurrence'),text);
}
for(const text of ['Không kiểm tra trước khi xuất hàng','Phiếu kiểm tra chưa có tiêu chí đối chiếu nhãn nên không phát hiện hộp sai.','Bước duyệt chưa đối chiếu dữ liệu gốc nên báo cáo sai vẫn được chấp nhận.'])assert(has({why:text},'why','escape-in-occurrence'),text);
assert(has({how:valid.why},'how','occurrence-in-escape'));
assert(has({why:'Do nhân viên bất cẩn nên xuất nhầm hộp.'},'why','vague'));
assert(has({why:'Quy trình chưa phù hợp'},'why','vague'));
assert(has({why:'Đề nghị đào tạo lại nhân viên'},'why','action'));
assert(has({why:'Nghi là máy cấp phôi không ổn định'},'why','hypothesis'));
assert(has({how:'Sản phẩm bị thiếu gioăng.',why:'Sản phẩm bị thiếu gioăng.'},'both','duplicate'));
assert(has({how:valid.what},'how','phenomenon'));
assert(has({how:'Lỗi không phát hiện trước giao hàng'},'how','escape-mechanism-missing'));
// Concrete mechanisms and ambiguous terminology must not be rejected by a keyword/length rule.
for(const r of [
 {why:'Do đồ gá không giữ được gioăng, chi tiết trượt ra khi chuyển bước.',how:valid.how},
 {why:'Vì mã hai loại hộp gần giống nhau, nhân viên lấy nhầm loại hộp khi đóng gói.',how:valid.how},
 {why:'Thiếu hướng dẫn chiều lắp khiến người thao tác lắp ngược chi tiết.',how:'Thiếu hướng dẫn nhận diện chiều lắp tại bước kiểm tra khiến sản phẩm lắp ngược vẫn được chấp nhận.'},
 {why:'Bộ cảm biến điều khiển cấp liệu bị lệch nên cấp sai số lượng.',how:valid.how},
 {why:valid.why,how:'Đã kiểm tra 15000 sản phẩm, nhưng tiêu chí kiểm tra chưa đối chiếu mã hộp nên không phát hiện 42 hộp nhầm.'},
 {why:valid.why+'\n'+valid.how,how:valid.how},
 {why:valid.why,causeNoEscape:'yes',how:'Kiểm tra tại khâu lắp ráp phát hiện 42 chi tiết và cách ly toàn bộ trước khi chuyển bước; biên bản cách ly xác nhận phạm vi.'}
])assert.equal(warnings(r).length,0,JSON.stringify(r));
const draft={...valid,how:narrative,causeExplanation:'Đã ghi thêm căn cứ tại biên bản để HR xem xét.'},before=JSON.stringify(draft);
assert(warnings(draft).length,'explanation must not erase the warnings');assert.equal(JSON.stringify(draft),before);
// Real submit wrapper: warnings allow drafts, require correction or explanation for sending.
let saves=[],notices=[],opened=false,focused=false,values={...draft,causeExplanation:''};
const form={refreshCauseWarnings(){},querySelector(s){return s==='[data-cause-explanation]'?{set open(v){opened=v}}:s==='#causeExplanation'?{focus(){focused=true}}:null}};
const ui=fs.readFileSync('public/cause-policy-ui.js','utf8');
const wrapper=ui.slice(ui.indexOf('const saveBeforeCausePolicy'),ui.indexOf('function causeRewardFields'));
Object.assign(ctx,{$:()=>form,reportDraft:{locked:false},FormData:class{constructor(){return Object.entries(values)}},toast:(...v)=>notices.push(v),saveFullReport:(v)=>saves.push(v)});
vm.runInContext(wrapper,ctx);
ctx.saveFullReport(false);ctx.saveFullReport(true);
assert.deepEqual(saves,[false,true]);assert.deepEqual(notices,[]);assert(!opened&&!focused);
console.log('PASS: recognition available to HR; draft and submit accept narrative causes without explanation');
