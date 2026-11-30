const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');const ctx=vm.createContext({});vm.runInContext(fs.readFileSync('public/defect-statistics-core.js','utf8'),ctx);
const car=(id,code,name='Phao ONPAS')=>({id,title:'Đóng nhầm hộp',received:'2026-11-06',dept:'SX B',email:'owner@example.com',reportVersion:2,report:{stcItem:code,itemName:name,what:'Lẫn 42 hộp',where:'Khách hàng',rpnFailureCount:'42',rpnOpportunityCount:'15000',rpnScope:'lot',rpnScopeRef:'L01'},reportSigners:[{id:'member',signedAt:'2026-11-07'}],status:4});
const one=car(177,' 00402ct010 '),two=car(178,'00402CT010'),missing=car(179,''),other=car(180,'00402-CT010');
assert.equal(ctx.defectStatisticsRecord({...one,carNumber:'STC-FR-04-05-170-01'}).carCode,'STC-FR-04-05-170-01','preserve continuation number');
const before=JSON.stringify([one,two,missing,other]);const records=[one,two,missing,other].map(ctx.defectStatisticsRecord),groups=ctx.defectGroupRecords(records);
assert.equal(groups.length,3);assert.equal(groups.find(g=>g.productCode==='00402CT010').count,2);assert.equal(groups.at(-1).key,'missing');assert.equal(JSON.stringify([one,two,missing,other]),before,'read and grouping never mutate CAR');
assert.equal(ctx.defectFilterRecords(records,{query:'00402ct010'}).length,2);assert.equal(ctx.defectFilterRecords(records,{query:'177'}).length,1);assert.equal(ctx.defectFilterRecords(records,{missing:true}).length,1);assert.equal(ctx.defectFilterRecords(records,{from:'2026-12-01'}).length,0);assert.equal(ctx.defectFilterRecords(records,{from:'2026-11-06',to:'2026-11-06'}).length,4);assert.equal(ctx.defectFilterRecords(records,{from:'2026-11-07',to:'2026-11-01'}).length,0);
assert.equal(ctx.defectStatisticsRecord({...missing,report:{what:'Mã SP 402CT010, mã lô L01',preventive:'402CT011'}}).key,'missing','never extract SKU from prose/action or lot');
const hr={id:'hr',name:'HR demo',roles:['hr'],active:true},owner={id:'owner',email:'OWNER@example.com',roles:['supervisor'],active:true},member={id:'member',email:'someone@example.com',roles:['participant'],active:true};
assert(ctx.defectCanClassify(one,owner));assert(!ctx.defectCanClassify(one,member));assert(!ctx.defectCanClassify(one,{...hr,active:false}));assert.throws(()=>ctx.defectSaveClassification(one,{productCode:'A'},member));assert.throws(()=>ctx.defectSaveClassification(one,{productCode:'   '},hr));
const reportBefore=JSON.stringify(missing.report),signatureBefore=JSON.stringify(missing.reportSigners),status=missing.status;
ctx.defectSaveClassification(missing,{productCode:'402CT010',productName:'Phao ONPAS mới',defectName:'Đóng nhầm bao bì'},hr,'2026-11-25T02:00:00Z');
assert.equal(ctx.defectStatisticsRecord(missing).productCode,'402CT010');assert.equal(ctx.defectStatisticsRecord(missing).defectName,'Đóng nhầm bao bì');assert.equal(JSON.stringify(missing.report),reportBefore);assert.equal(JSON.stringify(missing.reportSigners),signatureBefore);assert.equal(missing.status,status);
ctx.defectSaveClassification(missing,{productCode:'402CT010',defectName:'Sai bao bì'},hr,'2026-11-25T03:00:00Z');assert.equal(missing.defectClassificationHistory.length,1);assert.equal(missing.defectClassificationHistory[0].defectName,'Đóng nhầm bao bì');
missing.report.what='Nội dung CAR thay đổi';assert(ctx.defectStatisticsRecord(missing).stale);assert.equal(ctx.defectStatisticsRecord(missing).key,'missing','stale classification must not silently group under old SKU');
ctx.defectSaveClassification(missing,{productCode:'402CT010',defectName:'Đóng nhầm bao bì'},owner);assert(!ctx.defectStatisticsRecord(missing).stale);
const csv=ctx.defectStatisticsCsv(records);assert(csv.startsWith('\ufeff'));assert.equal(csv.split('\r\n').length,records.length+1);assert(csv.includes('42'));assert(ctx.defectCsvCell('=HYPERLINK("test")').startsWith('"\''));assert(ctx.defectCsvCell('  +cmd').startsWith('"\''));assert.equal(ctx.defectCsvCell('a,"b"'),'"a,""b"""');assert.equal(ctx.defectStatisticsRecord(one).nameSource,'Theo tiêu đề CAR');
console.log('PASS SKU grouping, exact codes/zeros, filters, missing SKU, no inference, classification permissions/history/staleness, signed CAR preserved, full CSV and formula protection');
const uncoded={...car(999,''),type:'Nội bộ'};
ctx.defectSaveClassification(uncoded,{defectCode:'IN-RL-01'},hr);
const coded=ctx.defectStatisticsRecord(uncoded);
assert.equal(coded.productCode,'');assert.equal(coded.key,'missing');assert.equal(coded.defectCode,'IN-RL-01');
assert.equal(ctx.defectFilterRecords([coded],{defectCode:'NHAN-01'}).length,0);
assert.equal(ctx.defectFilterRecords([coded],{query:'in-rl-01'}).length,1);
const [header,data]=ctx.defectStatisticsCsv([coded]).split('\r\n').map(line=>line.split('","'));
assert.equal(header.length,data.length);assert.equal(data[header.indexOf('Mã lỗi')] ,'IN-RL-01');
assert.throws(()=>ctx.defectSaveClassification(uncoded,{defectCode:'INVALID'},hr));
uncoded.report.what='Đã sửa nội dung';assert.equal(ctx.defectStatisticsRecord(uncoded).defectCode,'');

const prefixes={'Khách hàng':'CU','Bên ngoài':'EX','Nội bộ':'IN','Sản xuất':'PR','Môi trường':'EN'};
const originals={'NHAN-01':'LB-01','NHAN-02':'LB-02','BB-01':'PK-01','HS-01':'DC-01','KT-01':'DM-01','NC-NHAN-01':'RL-01'};
const all=new Set();
for(const [origin,prefix] of Object.entries(prefixes)){
  for(const [legacy,suffix] of Object.entries(originals)){
    const c={...car(100,''),type:origin};
    c.defectClassification={source:ctx.defectSourceSnapshot(c),defectCode:legacy};
    const record=ctx.defectStatisticsRecord(c),expected=prefix+'-'+suffix;
    assert.equal(record.defectCode,expected);assert.equal(record.defectCode.length,8);
    assert.equal(ctx.defectFilterRecords([record],{defectCode:expected}).length,1);
    assert(ctx.defectStatisticsCsv([record]).includes(expected));
    assert.equal(ctx.defectSaveClassification(c,{defectCode:expected},hr).defectCode,expected);
    assert.equal(c.defectClassificationHistory[0].defectCode,legacy);all.add(expected);
    c.type=origin==='Nội bộ'?'Khách hàng':'Nội bộ';
    assert.equal(ctx.defectStatisticsRecord(c).defectCode,prefixes[c.type]+'-'+suffix);
    assert.throws(()=>ctx.defectSaveClassification(c,{defectCode:expected},hr));
  }
}
assert.equal(all.size,30);
assert.equal(ctx.defectCodeForCar({},'NHAN-01'),'');
console.log('PASS five CAR sources, fixed width, legacy records, risk group, reassignment, exact filter and CSV');
