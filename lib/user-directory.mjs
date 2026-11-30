export const USER_ROLES=[['admin','Quản trị hệ thống'],['hr','HR / ĐDLĐ'],['evaluator','Người đánh giá nhân viên'],['supervisor','Người giám sát CAR'],['participant','Người tham gia CAR'],['examiner','Người khảo hạch CAR'],['leadership','Ban lãnh đạo'],['director','TỔNG GIÁM ĐỐC']];
const normalize=s=>String(s??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
const email=s=>String(s??'').trim().toLowerCase();
export function sampleAddress(value){
 return /@(?:example\.(?:org|net|com|invalid)|[^@]+\.(?:invalid|test))$/i.test(email(value));
}
export function isSimulatedUser(user){
 return !!(user.demo||user.testMode||user.uiSample||sampleAddress(user.email)||/^(?:full-practice-|reward-demo-|return-example-|sign-inbox-example-)/i.test(user.id)||/\((?:demo|giả lập|mô phỏng)\)\s*$/i.test(user.name));
}
export function directoryRoles(person,ownerEmail=''){
 if(!person)return [];
 let roles=Array.isArray(person.roles)?[...person.roles]:['participant','evaluator',...(normalize(person.title)==='hr'&&normalize(person.department).includes('nhan su')?['hr']:[]),...(['tong giam doc','tgd','ceo'].includes(normalize(person.title))?['director']:[])];
 roles=roles.filter(r=>USER_ROLES.some(([key])=>key===r));
 if(ownerEmail&&email(person.email)===email(ownerEmail))roles.push('admin');
 return [...new Set(roles)];
}
export function hasDirectoryRole(person,role,ownerEmail=''){return !!person?.active&&directoryRoles(person,ownerEmail).includes(role);}
export function validateDirectoryUser(value,current,users,actor,ownerEmail=''){
 const ensure=(ok,message)=>{if(!ok)throw Error(message);};
 ensure(value&&typeof value.id==='string'&&value.id.trim()&&value.id.length<=100,'Mã người dùng không hợp lệ.');
 ensure(typeof value.name==='string'&&value.name.trim()&&value.name.length<=150,'Nhập họ tên người dùng.');
 ensure(typeof value.active==='boolean'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email),'Trạng thái hoặc email không hợp lệ.');
 const roles=value.roles===undefined?(current?directoryRoles(current,ownerEmail):['participant']):value.roles;
 ensure(Array.isArray(roles)&&roles.length>0&&roles.every(r=>USER_ROLES.some(([key])=>key===r))&&new Set(roles).size===roles.length,'Chọn ít nhất một vai trò hợp lệ, không trùng.');
 ensure(!users.some(p=>p.id!==value.id&&email(p.email)===email(value.email)),'Email này đã có trong danh sách người dùng chung.');
 const before=directoryRoles(current,ownerEmail),sensitive=['admin','hr','director'];
 if(!actor.isOwner&&!actor.isAdmin){
  ensure(sensitive.every(r=>before.includes(r)===roles.includes(r)),'FORBIDDEN: Chỉ quản trị được thay đổi vai trò Quản trị, HR hoặc TỔNG GIÁM ĐỐC.');
  if(before.some(r=>sensitive.includes(r)))ensure(current&&email(current.email)===email(value.email)&&current.active===value.active,'FORBIDDEN: Chỉ quản trị đổi email hoặc trạng thái tài khoản có quyền quản lý.');
 }
 if(current&&email(current.email)===email(ownerEmail))ensure(email(value.email)===email(ownerEmail)&&value.active&&roles.includes('admin'),'Phải giữ tài khoản chủ hệ thống hoạt động với vai trò Quản trị.');
 const result={...current,...value,id:value.id.trim(),name:value.name.trim(),email:email(value.email),roles:[...roles]};
 for(const role of ['hr','director'])if(users.some(p=>hasDirectoryRole(p,role,ownerEmail)))ensure([...users.filter(p=>p.id!==result.id),result].some(p=>hasDirectoryRole(p,role,ownerEmail)),'Cần giữ ít nhất một người đang hoạt động ở vai trò '+USER_ROLES.find(([key])=>key===role)[1]+'.');
 return result;
}
