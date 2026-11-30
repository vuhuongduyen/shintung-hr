const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx={localStorage:{getItem:()=>null},state:{admin:{users:[{name:'Vũ Hương Duyên'}]},cars:[]},hrData:{employees:[{name:'Nguyễn Văn Thành'}],cases:[],reviewers:[]},accountState:null,sharedUsersData:null};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('public/i18n-catalog.js','utf8')+'\n'+fs.readFileSync('public/i18n.js','utf8').split('function carIsRecordText')[0]+';this.translate=carTranslate;this.names=carProtectedNames;this.catalog=CAR_ZH_HANT;',ctx);
const vi=/[ĂÂĐÊÔƠƯăâđêôơưÀÁẢÃẠàáảãạÈÉẺẼẸèéẻẽẹÌÍỈĨỊìíỉĩịÒÓỎÕỌòóỏõọÙÚỦŨỤùúủũụỲÝỶỸỴỳýỷỹỵ\u1ea0-\u1ef9]/;
for(const text of ['AUTH_REQUIRED: Đăng nhập ChatGPT để mở đánh giá nhân viên.','FORBIDDEN: Chỉ HR / quản trị đánh giá được thực hiện.','Quy định và cách hoạt động','Dự án cá nhân','Dự án nhóm','ĐÁNH GIÁ NHÂN VIÊN','Tới hạn hệ thống tự tạo nháp và phân công. HR phân công và duyệt gửi mail ngay trên từng dòng hồ sơ.','Chưa có hồ sơ phù hợp.','Thông báo & email','Kết quả & hợp đồng','Chọn đại diện HỘI ĐỒNG QUẢN TRỊ','Mã SP / tên sản phẩm / tên lỗi / số CAR']){
 const zh=ctx.translate(text);assert.notEqual(zh,text,text);assert.ok(!vi.test(zh),text+' => '+zh);
}
assert.equal(ctx.translate('  Quy định và cách hoạt động  '),'  規定與操作方式  ');
assert.equal(ctx.translate('Nguyễn Văn Thành',ctx.names()),'Nguyễn Văn Thành');
assert.equal(ctx.translate('Vũ Hương Duyên',ctx.names()),'Vũ Hương Duyên');
assert.equal(ctx.translate('https://example.com/Quy-định?x=1'),'https://example.com/Quy-định?x=1');
assert.equal(ctx.translate('hr@example.com'),'hr@example.com');
assert.equal(ctx.translate('Trễ 12 ngày'),'逾期 12 天');
assert.equal(ctx.translate('Đã chọn 3 hồ sơ'),'已選取 3 份案件');
assert.ok(Object.keys(ctx.catalog).length>=3500);
console.log('PASS: bilingual labels, guidance, dynamic counts, whitespace, protected names and links');
// Every Goals label, validation message and policy cell must be in the built catalog.
const goalLabels=JSON.parse(fs.readFileSync('public/goals-i18n.json','utf8'));
for(const [key,[source,translation]] of Object.entries(goalLabels)){
 assert.ok(translation,key+' lacks Traditional Chinese');
 assert.ok(Object.hasOwn(ctx.catalog,source),key+' is missing from built catalog');
}
const policyContext={render(){},page:'test'};vm.createContext(policyContext);
vm.runInContext(fs.readFileSync('public/goals-overview.js','utf8')+';this.sections=goalsPolicySections;',policyContext);
for(const section of policyContext.sections){for(const text of [section.title,section.summary,...(section.columns||[]),...section.rows.flat()]){
 if(typeof text==='string'&&vi.test(text))assert.ok(Object.hasOwn(ctx.catalog,text),'Policy translation missing: '+text);
}}
console.log('PASS: all Goals labels, messages and policy sections are in the built catalog');

assert.equal(ctx.translate('22/03/2027 · Hạn hoàn thành: 25/03/2027'),'22/03/2027 · 完成期限: 25/03/2027');
