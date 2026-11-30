import {env} from 'cloudflare:workers';

const sampleIds=[
 'S20261114|2026-11-10|2026-11-30',
 'TESTVIDEO001|2026-06-01|2026-11-30',
 'UI-SAMPLE-ukMpSPpyNhrCS3JSO8y9qt12D6WN12ZaLWnPbj0xI4rt7c3aTHB6VG',
 'SUMMARY-SAMPLE-ukMpSPpyNhrCS3JSO8y9qt12D6WN12ZaLWnPbj0xI4rt7c3aTHB6VG',
 'WEBTEST-S20261114-8f00f804-7d77-4044-a57a-d6cc32106086',
 'WEBTEST-TESTVIDEO001-4dad8811-ef9e-4f0a-bbb3-659a8d402f7d',
];
const config=()=>env as any;
function owner(r:Request){const email=r.headers.get('oai-authenticated-user-email');return !!r.headers.get('oai-authenticated-user-id')&&!!email&&email.toLowerCase()===String(config().HR_OWNER_EMAIL).toLowerCase();}
function page(body:string,status=200){return new Response('<!doctype html><html lang="vi"><meta charset="utf-8"><title>Dọn hồ sơ đánh giá mẫu</title><main><h1>Dọn hồ sơ đánh giá mẫu</h1>'+body+'</main></html>',{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});}
export function GET(r:Request){if(!owner(r))return page('Chỉ dành cho chủ hệ thống.',403);return page('<p>Dọn sáu hồ sơ cũ của Nguyễn Văn A và Nguyễn Văn Mẫu cùng thông báo liên quan. Giữ hồ sơ của Bùi Thị Hồng Trâm và Nguyễn Thị Kim Lan.</p><form method="post"><button name="confirm" value="yes">Dọn sáu hồ sơ mẫu</button></form>');}
export async function POST(r:Request){
 if(!owner(r)||r.headers.get('origin')!==new URL(r.url).origin||(await r.formData()).get('confirm')!=='yes')return page('Yêu cầu không hợp lệ.',403);
 const db=config().DB;
 const marks=sampleIds.map(()=>'?').join(',');
 const samples="SELECT id FROM hr_records WHERE dataset='cases' AND json_extract(payload,'$.employee.id') IN ('S20261114','TESTVIDEO001') AND id IN ("+marks+")";
 const marker='cleanup-hr-samples-20261130';
 const sql=(s:string)=>db.prepare(s).bind(...sampleIds,marker);
 const once=' AND NOT EXISTS (SELECT 1 FROM hr_audit WHERE id=?)';
 const saved=db.prepare("INSERT OR IGNORE INTO hr_audit(id,dataset,record_id,actor_id,actor_email,operation,before_json,after_json,at) SELECT ?,'maintenance',?,?,?,'Đối chiếu trước khi dọn hồ sơ mẫu',json_object('cases',(SELECT json_group_array(json(payload)) FROM hr_records WHERE dataset='cases' AND id IN ("+samples+")),'mail',(SELECT json_group_array(json_object('id',id,'case_id',case_id,'recipient',recipient,'subject',subject,'body',body,'status',status,'created_at',created_at,'sent_at',sent_at,'provider_id',provider_id,'error',error)) FROM hr_outbox WHERE case_id IN ("+samples+")),'mailmeta',(SELECT json_group_array(json(payload)) FROM hr_records WHERE dataset='mailmeta' AND json_extract(payload,'$.caseId') IN ("+samples+"))),'{}',?").bind(marker+'-before',marker,r.headers.get('oai-authenticated-user-id'),r.headers.get('oai-authenticated-user-email'),...sampleIds,...sampleIds,...sampleIds,new Date().toISOString());
 const outcome=await db.batch([
 saved,
 sql("DELETE FROM hr_records WHERE dataset='mailmeta' AND json_extract(payload,'$.caseId') IN ("+samples+")"+once),
 sql("DELETE FROM hr_outbox WHERE case_id IN ("+samples+")"+once),
 sql("DELETE FROM hr_records WHERE dataset='cases' AND id IN ("+samples+")"+once),
 db.prepare("INSERT OR IGNORE INTO hr_audit(id,dataset,record_id,actor_id,actor_email,operation,before_json,after_json,at) VALUES (?,'maintenance',?,?,?,'Dọn hồ sơ đánh giá mẫu',null,?,?)").bind(marker,marker,r.headers.get('oai-authenticated-user-id'),r.headers.get('oai-authenticated-user-email'),JSON.stringify({sampleIds}),new Date().toISOString())
 ]);
 return page('<p>Đã dọn '+outcome[3].meta.changes+' hồ sơ mẫu và '+outcome[2].meta.changes+' thư liên quan.</p>');
}
