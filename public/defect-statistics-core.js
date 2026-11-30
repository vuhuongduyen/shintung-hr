const defectOrigins = new Map([
  ['Khách hàng', 'CU'], ['Bên ngoài', 'EX'], ['Nội bộ', 'IN'],
  ['Sản xuất', 'PR'], ['Môi trường', 'EN']
]);
const defectTypes = [
  {key:'LB-01', legacy:'NHAN-01', name:'Sai nhãn quy cách trên thùng hàng'},
  {key:'LB-02', legacy:'NHAN-02', name:'Dấu nhận diện trên khay nhãn chưa rõ'},
  {key:'RL-01', legacy:'NC-NHAN-01', name:'Nguy cơ cấp nhầm nhãn có hình thức tương tự'},
  {key:'PK-01', legacy:'BB-01', name:'Dùng nhầm hộp của nhãn hiệu khác'},
  {key:'DC-01', legacy:'HS-01', name:'Hồ sơ kiểm tra đầu vào chưa đầy đủ'},
  {key:'DM-01', legacy:'KT-01', name:'Kích thước linh kiện nhà cung cấp không ổn định'}
];
const defectCatalog = Object.fromEntries([...defectOrigins.values()].flatMap(prefix =>
  defectTypes.map(type => [prefix+'-'+type.key, type.name])
));
function defectCodeForCar(car, storedCode){
  const origin=defectOrigins.get(car.type);
  if(!origin || !storedCode) return '';
  const type=defectTypes.find(item=>item.legacy===storedCode ||
    (Object.hasOwn(defectCatalog,storedCode) && storedCode.slice(3)===item.key));
  return type ? origin+'-'+type.key : '';
}
function defectText(value){return String(value??'').trim();}
function defectProductKey(value){return defectText(value).normalize('NFC').toLocaleUpperCase('vi-VN');}
function defectSourceSnapshot(car){const r=car.report||{};return {reportVersion:car.reportVersion||0,productCode:defectText(r.stcItem),productName:defectText(r.itemName),defectName:defectText(r.defectName),title:defectText(car.title),what:defectText(r.what)};}
function defectCanClassify(car,user){return !!user&&user.active!==false&&(user.roles?.some(role=>role==='hr'||role==='admin')||!!car.email&&defectText(car.email).toLowerCase()===defectText(user.email).toLowerCase());}
function defectStatisticsRecord(car){
 const report=car.report||{},saved=car.defectClassification,stale=!!saved&&JSON.stringify(saved.source)!==JSON.stringify(defectSourceSnapshot(car)),annotation=stale?null:saved;
 const defectCode=defectCodeForCar(car,annotation?.defectCode);
 const productCode=defectText(annotation?.productCode||report.stcItem),productName=defectText(annotation?.productName||report.itemName),defectName=defectText(annotation?.defectName||report.defectName),title=defectText(car.title);
 return {id:car.id,carCode:defectText(car.carNumber)||'STC-FR-04-05-'+car.id,key:productCode?'sku:'+defectProductKey(productCode):'missing',productCode,productName,defectCode,defectName:defectName||defectCatalog[defectCode]||title||'Chưa ghi tên lỗi',nameSource:defectName?'Tên lỗi đã ghi':defectCode?'Theo danh mục mã lỗi':'Theo tiêu đề CAR',received:defectText(car.received),department:defectText(car.dept),location:defectText(report.where),occurred:defectText(report.when),what:defectText(report.what||car.description||title),quantity:defectText(report.rpnFailureCount),total:defectText(report.rpnOpportunityCount),scope:defectText(report.rpnScope),scopeRef:defectText(report.rpnScopeRef),stale,source:annotation?'Bổ sung thống kê':productCode?'Từ phiếu CAR':'Chưa có mã SP'};
}
function defectFilterRecords(records,filters={}){
 const q=defectText(filters.query).normalize('NFC').toLocaleLowerCase('vi-VN'),from=filters.from||'',to=filters.to||'';
 return records.filter(r=>(!q||[r.defectCode,defectCatalog[r.defectCode],r.productCode,r.productName,r.defectName,r.carCode,r.department,r.what].join(' ').normalize('NFC').toLocaleLowerCase('vi-VN').includes(q))&&(!from||/^\d{4}-\d{2}-\d{2}$/.test(r.received)&&r.received>=from)&&(!to||/^\d{4}-\d{2}-\d{2}$/.test(r.received)&&r.received<=to)&&(!filters.defectCode||r.defectCode===filters.defectCode)&&(!filters.missing||!r.productCode));
}
function defectGroupRecords(records){
 const groups=new Map();for(const r of records){let group=groups.get(r.key);if(!group){group={key:r.key,productCode:r.productCode?defectProductKey(r.productCode):'',names:new Set(),records:[],lastDate:''};groups.set(r.key,group);}if(r.productName)group.names.add(r.productName);group.records.push(r);if(/^\d{4}-\d{2}-\d{2}$/.test(r.received)&&r.received>group.lastDate)group.lastDate=r.received;}
 return [...groups.values()].map(g=>({...g,names:[...g.names],count:new Set(g.records.map(r=>r.id)).size})).sort((a,b)=>a.key==='missing'?1:b.key==='missing'?-1:a.productCode.localeCompare(b.productCode,'vi',{numeric:true}));
}
function defectSaveClassification(car,input,user,at=new Date().toISOString()){
 if(!defectCanClassify(car,user))throw new Error('Chỉ HR / Quản trị hoặc người giám sát được giao được bổ sung phân loại thống kê.');
 const clean=v=>defectText(v).replace(/\s+/g,' '),productCode=clean(input.productCode),productName=clean(input.productName),defectName=clean(input.defectName);
 const defectCode=defectText(input.defectCode);
 if(defectCode && defectCodeForCar(car,defectCode)!==defectCode)throw new Error('Chọn mã lỗi đúng với nguồn phát sinh trên phiếu CAR.');
 if(!productCode&&!defectCode)throw new Error('Chọn mã lỗi hoặc nhập mã sản phẩm đã xác minh.');
 if(productCode.length>128||productName.length>240||defectName.length>240)throw new Error('Mã SP tối đa 128 ký tự; tên sản phẩm và tên lỗi tối đa 240 ký tự.');
 const value={productCode,productName,defectName,defectCode,source:defectSourceSnapshot(car),updatedBy:{id:user.id,name:user.name},updatedAt:at};
 if(car.defectClassification)(car.defectClassificationHistory??=[]).push(JSON.parse(JSON.stringify(car.defectClassification)));
 car.defectClassification=value;return value;
}
function defectCsvCell(value){let text=String(value??'');if(/^[\s\u0000-\u001f]*[=+\-@]/.test(text)||/^[\t\r\n]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';}
function defectStatisticsCsv(records){
 const headers=['Mã sản phẩm','Tên sản phẩm','Mã lỗi','Tên lỗi theo danh mục','Tên lỗi ghi nhận','Nguồn tên lỗi','Số CAR','Ngày tiếp nhận','Bộ phận','WHERE / Vị trí phát sinh đã ghi','WHEN / Thời điểm phát sinh đã ghi','Mô tả vấn đề','Số lỗi đã ghi trong RPN','Tổng số đã ghi trong RPN','Phạm vi RPN','Mã lô / kỳ thống kê','Nguồn mã sản phẩm','Cần rà soát phân loại'];
 const rows=records.map(r=>[r.productCode,r.productName,r.defectCode,defectCatalog[r.defectCode]||'',r.defectName,r.nameSource,r.carCode,r.received,r.department,r.location,r.occurred,r.what,r.quantity,r.total,r.scope,r.scopeRef,r.source,r.stale?'Có':'']);
 return '\ufeff'+[headers,...rows].map(row=>row.map(defectCsvCell).join(',')).join('\r\n');
}
