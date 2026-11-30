export function carApprovedNotice(car,recipient,url){
 const number=car.carNumber||'STC-FR-04-05-'+car.id;
 return {subject:'Phương án CAR đã được duyệt · '+number,recipient,
  body:['TỔNG GIÁM ĐỐC đã ký duyệt phiếu CAR. Hồ sơ đã tự chuyển sang giám sát và sẽ được theo dõi trong kỳ review.',
   'Số CAR: '+number,'Vấn đề: '+(car.title||number),'Người giám sát: '+(car.owner||car.email),'Hạn giám sát: '+(car.monitoringEnd||car.due||'Theo phiếu CAR'),'Cấp độ: '+car.grade,url].join('\n')};
}
