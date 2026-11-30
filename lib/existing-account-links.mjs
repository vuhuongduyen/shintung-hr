// One-time user-requested reconciliation of the existing directory (2026-11-26).
// Exact names only: do not infer aliases, remove accents, or create accounts.
export const EXISTING_LINK_BATCH='existing-account-links-20261126';
const known={DG01:'Tsai Hung Chiang',DG02:'Chiêng Ngọc Phương',DG03:'Trương Phụng Nhi',DG04:'Đoàn Hữu Tín',DG05:'Vũ Thị Hương Duyên',DG06:'Nguyễn Thị Dung',DG07:'Võ Phong Phú',DG08:'Hà Ái Quyên',DG09:'Hàng Menh',DG10:'Trần Thanh Niên',DG11:'Lê Thanh Phong'};
const name=v=>String(v||'').normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();
export function existingAccountLinks(employees,people,profiles=[]){
 return Object.entries(known).map(([userId,expectedName])=>{
  const p=people.find(p=>p.id===userId&&p.active&&name(p.name)===name(expectedName));
  if(!p)return {userId,name:expectedName,status:'account-unavailable'};
  const matches=employees.filter(e=>name(e.name)===name(p.name)&&e.status==='Đang làm');
  if(matches.length!==1)return {userId,name:p.name,status:matches.length?'ambiguous':'employee-missing'};
  const e=matches[0],other=employees.some(x=>x.id!==e.id&&x.masterUserId===p.id)||profiles.some(x=>x.id!==e.id&&x.userId===p.id),duplicate=people.filter(x=>x.active&&name(x.name)===name(p.name)).length!==1;
  const base={userId,name:p.name,employeeId:e.id};
  if(other||duplicate)return {...base,status:'ambiguous'};
  if(e.masterUserId===p.id)return {...base,status:'already-linked'};
  if(e.masterUserId)return {...base,status:'existing-link-preserved'};
  return {...base,status:'ready'};
 });
}
