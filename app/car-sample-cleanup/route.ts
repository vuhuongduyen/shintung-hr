import {preserveDeletedObjects} from "../../lib/system-backup.mjs";
import {env} from 'cloudflare:workers';
import {visibleWorkspace} from '../../lib/car-shared-domain.mjs';

const marker='cleanup-20261128-keep-177';
const e=()=>env as any;
const db=()=>e().DB;
function authorized(req:Request){
 const mail=req.headers.get('oai-authenticated-user-email');
 return !!req.headers.get('oai-authenticated-user-id') && !!mail && mail.toLowerCase()===String(e().HR_OWNER_EMAIL).toLowerCase();
}
function page(content:string,status=200){return new Response('<!doctype html><html lang="vi"><meta charset="utf-8"><title>Dọn dữ liệu mẫu CAR</title><main><h1>Dọn dữ liệu mẫu CAR</h1>'+content+'</main></html>',{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store'}});}
async function read(){return db().prepare("SELECT payload,revision FROM hr_records WHERE dataset='car_workspace' AND id='main'").first();}
function plan(data:any){
 const visible=new Set(visibleWorkspace(data,{isOwner:true}).cars.map((c:any)=>String(c.id)));
 const targets=new Set(data.cars.filter((c:any)=>!visible.has(String(c.id)) || /^(?:STC-FR-04-05-)?(?:17[89]|18[0-9]|19[0-7])(?:-\d+)*$/.test(String(c.carNumber||c.id))).map((c:any)=>String(c.id)));
 if(!data.cars.some((c:any)=>String(c.id)==='177') || targets.has('177'))throw Error('Không tìm thấy đúng CAR 177.');
 const reviews=new Set<string>(),batches=new Set<string>();
 const retainedCars=data.cars.filter((c:any)=>!targets.has(String(c.id)));
 const retainedIds=new Set(retainedCars.map((c:any)=>String(c.id)));
 const touchedReviews=new Set<string>();
 const keepReview=data.reviews.flatMap((r:any)=>{
  const keep=(row:any)=>retainedIds.has(String(row.id));
  const allRows=[...(r.rows||[]),...(r.resultDocument?.snapshot?.rows||[]),...(r.resultDocumentHistory||[]).flatMap((doc:any)=>doc.snapshot?.rows||[])];
  if(!allRows.length && !r.sourceKey && !r.demo)return [r];
  if(!allRows.some(keep)){reviews.add(String(r.id));return [];}
  if(allRows.every(keep))return [r];
  touchedReviews.add(String(r.id));
  const rows=r.rows.filter(keep);
  const filtered={...r,rows};
  for(const key of ['resultDraft','handedOff'])if(r[key])filtered[key]=Object.fromEntries(Object.entries(r[key]).filter(([id])=>retainedIds.has(id)));
  const snapshot=(doc:any)=>({...doc,snapshot:{...doc.snapshot,rows:doc.snapshot.rows.filter(keep)}});
  if(r.resultDocument)filtered.resultDocument=snapshot(r.resultDocument);
  if(r.resultDocumentHistory)filtered.resultDocumentHistory=r.resultDocumentHistory.map(snapshot).filter((doc:any)=>doc.snapshot.rows.length);
  // Keep original signed snapshots in the immutable audit records. The menu shows only the retained rows.
  const remainingOwners=new Set(rows.map((c:any)=>String(c.email||'').toLowerCase()));
  const removedOwners=new Set(allRows.filter((row:any)=>!keep(row)).map((c:any)=>String(c.email||'').toLowerCase()).filter((email:string)=>email&&!remainingOwners.has(email)));
  if(r.recipients)filtered.recipients=r.recipients.filter((email:string)=>!removedOwners.has(String(email).toLowerCase()));
  if(r.resultSigners)filtered.resultSigners=r.resultSigners.filter((s:any)=>s.role!=='Người tham gia'||!removedOwners.has(String(s.email||'').toLowerCase()));
  if(r.people&&removedOwners.size)filtered.people=[...new Set(rows.map((c:any)=>c.owner).filter(Boolean))].join(', ');
  return [filtered];
 });
 const keepBatches=data.rewardBatches.flatMap((b:any)=>{
  const records=b.records.filter((r:any)=>retainedIds.has(String(r.carId)));
  if(!records.length){batches.add(String(b.id));return [];}
  if(records.length===b.records.length)return [b];
  return [{...b,records,total:records.reduce((sum:number,r:any)=>sum+Number(r.total||0),0)}];
 });
 const next={...data,last:Math.max(0,...retainedCars.map((c:any)=>Number(c.id)||0)),cars:retainedCars,reviews:keepReview,rewardBatches:keepBatches};
 for(const key of ['rewards','rewardHistory'])next[key]=data[key].filter((r:any)=>retainedIds.has(String(r.carId)));
 next.mails=data.mails.filter((m:any)=>!targets.has(String(m.car))&&!reviews.has(String(m.meetingId))&&!touchedReviews.has(String(m.meetingId))&&!batches.has(String(m.batchId)));
 if(targets.has(String(data.fullCarPractice?.carId)))next.fullCarPractice=null;
 return {next,targets:[...targets],reviews:[...reviews],mailReviews:[...reviews,...touchedReviews]};
}
async function receipt(){return db().prepare("SELECT payload FROM hr_records WHERE dataset='car_maintenance' AND id=?").bind(marker).first();}
async function finishFiles(done:any){
 const p=JSON.parse(done.payload);
 if(p.files.length){
  await preserveDeletedObjects(e().BUCKET,p.files);
  p.files=[];
  await db().prepare("UPDATE hr_records SET payload=? WHERE dataset='car_maintenance' AND id=?").bind(JSON.stringify(p),marker).run();
 }
 return page('<p>Đã dọn '+p.count+' phiếu mẫu. Đã giữ CAR 177.</p><a href="/">Mở WEB CAR</a>');
}
export async function GET(req:Request){
 if(!authorized(req))return page('Chỉ chủ hệ thống có quyền.',403);
 const done=await receipt();
 if(done&&!JSON.parse(done.payload).files.length){
  const current=await read(),data=JSON.parse(current.payload);
  if(data.cars.length===1&&String(data.cars[0].id)==='177'&&Number(data.last)>177){
   return page('<p>Chỉ còn CAR 177. Số đang dự kiến: '+(Number(data.last)+1)+'.</p><form method="post"><input type="hidden" name="action" value="align-counter"><input type="hidden" name="revision" value="'+Number(current.revision)+'"><button>Cập nhật số CAR tiếp theo thành 178</button></form>');
  }
  return page('<p>Đã dọn dữ liệu mẫu. Số CAR tiếp theo: '+(Number(data.last)+1)+'.</p>');
 }
 const record=await read();
 try{
  const {targets}=plan(JSON.parse(record.payload));
  return page('<p>Dọn '+targets.length+' phiếu mẫu cùng thông tin đánh giá, review, khen thưởng và thư liên quan. Giữ CAR 177.</p><form method="post"><input type="hidden" name="revision" value="'+Number(record.revision)+'"><button>Dọn dữ liệu mẫu, giữ CAR 177</button></form>');
 }catch(err){return page(String((err as Error).message),409);}
}
export async function POST(req:Request){
 if(!authorized(req)||req.headers.get('origin')!==new URL(req.url).origin)return page('Không có quyền.',403);
 const done=await receipt(),form=await req.formData(),old=await read();
 if(done){
  if(form.get('action')!=='align-counter')return finishFiles(done);
  const now=new Date().toISOString();
  const result=await db().prepare(`UPDATE hr_records SET payload=json_set(payload,'$.last',177),revision=revision+1,updated_at=?,mutation=?
   WHERE dataset='car_workspace' AND id='main' AND revision=? AND json_array_length(payload,'$.cars')=1
    AND CAST(json_extract(payload,'$.cars[0].id') AS TEXT)='177' AND json_extract(payload,'$.last')>177`).bind(now,crypto.randomUUID(),Number(form.get('revision'))).run();
  if(!result.meta.changes)return page('Dữ liệu đã thay đổi. Hãy mở lại trang.',409);
  return page('<p>Đã cập nhật. Số CAR tiếp theo: 178.</p><a href="/">Mở WEB CAR</a>');
 }
 if(old.revision!==Number(form.get('revision')))return page('Dữ liệu vừa thay đổi. Hãy mở lại trang.',409);
 const {next,targets,reviews,mailReviews}=plan(JSON.parse(old.payload)),ids=JSON.stringify(targets),reviewIds=JSON.stringify(reviews),mailReviewIds=JSON.stringify(mailReviews);
 const keys=(await db().prepare("SELECT id,payload FROM hr_records WHERE dataset='car_files' AND CAST(json_extract(payload,'$.carId') AS TEXT) IN (SELECT value FROM json_each(?))").bind(ids).all()).results;
 const files=keys.map((r:any)=>JSON.parse(r.payload).key).filter((k:string,i:number)=>k==='car-shared-evidence/'+keys[i].id);
 const guard=" AND EXISTS(SELECT 1 FROM hr_records WHERE dataset='car_workspace' AND id='main' AND mutation=?)";
 const deletion=(table:string,where:string,...args:any[])=>db().prepare('DELETE FROM '+table+' WHERE '+where+guard).bind(...args,marker);
 const mailScope="((substr(case_id,1,instr(case_id,':')-1) IN ('car-stage','car-assessment','car-assessment-step','car-branch','car-sign','car-hr-review','car-director') AND substr(case_id,instr(case_id,':')+1) IN (SELECT value FROM json_each(?))) OR (case_id LIKE 'car-review:%' AND substr(case_id,12) IN (SELECT value FROM json_each(?))))";
 const now=new Date().toISOString();
 const results=await db().batch([
 db().prepare("UPDATE hr_records SET payload=?,revision=revision+1,mutation=?,updated_at=? WHERE dataset='car_workspace' AND id='main' AND revision=?").bind(JSON.stringify(next),marker,now,old.revision),
 deletion('hr_records',"dataset='car_mail_sender' AND id IN (SELECT id FROM hr_outbox WHERE "+mailScope+")",ids,mailReviewIds),
 deletion('hr_records',"dataset='mailjobs' AND json_extract(payload,'$.messageId') IN (SELECT id FROM hr_outbox WHERE "+mailScope+")",ids,mailReviewIds),
 deletion('hr_outbox',mailScope,ids,mailReviewIds),
 deletion('hr_records',"dataset='car_files' AND CAST(json_extract(payload,'$.carId') AS TEXT) IN (SELECT value FROM json_each(?))",ids),
 deletion('hr_records',"dataset IN ('car_signature_attachments','car_director_signatures','car_hr_signatures','car_reward_signatures') AND CAST(json_extract(CASE WHEN json_valid(id) THEN id END,'$[0]') AS TEXT) IN (SELECT value FROM json_each(?))",ids),
 deletion('hr_records',"dataset='car_review_signatures' AND CAST(json_extract(CASE WHEN json_valid(id) THEN id END,'$[0]') AS TEXT) IN (SELECT value FROM json_each(?))",reviewIds),
 db().prepare("INSERT OR IGNORE INTO hr_records(dataset,id,payload,revision,updated_at,mutation) SELECT 'car_maintenance',?,?,1,?,? WHERE EXISTS(SELECT 1 FROM hr_records WHERE dataset='car_workspace' AND id='main' AND revision=? AND mutation=?)").bind(marker,JSON.stringify({count:targets.length,files}),now,marker,old.revision+1,marker)
 ]);
 if(!results[0].meta.changes)return page('Dữ liệu vừa thay đổi. Hãy mở lại trang.',409);
 return finishFiles(await receipt());
}
