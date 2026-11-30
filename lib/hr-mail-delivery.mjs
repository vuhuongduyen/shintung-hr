export {notificationPayload} from './notification-email.mjs';
// Provider envelopes may wrap structuredContent or JSON text more than once.
function providerDocuments(result){
 if(result?.status!=='success'||result.result?.isError===true)return [];
 const queue=[result.result],documents=[],seen=new Set();
 while(queue.length&&documents.length<32){const value=queue.shift();if(!value||typeof value!=='object'||seen.has(value))continue;seen.add(value);if(value.isError===true||value.error)return [];documents.push(value);
  for(const key of ['structuredContent','data','result','profile','message'])if(value[key]&&typeof value[key]==='object')queue.push(value[key]);
  for(const part of value.content||[]){if(part.type==='text'){try{queue.push(JSON.parse(part.text));}catch{}}}
 }return documents;
}
export function providerProfileEmail(result){
 for(const value of providerDocuments(result)){const email=value.email||value.emailAddress;if(typeof email==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))return email.trim().toLowerCase();}
 return null;
}
// A provider acknowledgement without a message ID is not proof of delivery.
export function providerMessageId(result){
 for(const value of providerDocuments(result)){for(const id of [value.id,value.messageId,value.message_id])if(typeof id==='string'&&id.trim()&&id.length<300)return id;}
 return null;
}
// Delivery is invoked only by an authenticated HR click, never by the daily draft job.
export async function deliverQueued(rows,io){
 for(const row of rows){
  if(row.status!=='queued'||!await io.claim(row.id))continue;
  let result;
  try{result=await io.invoke(row);}catch(error){result={status:'uncertain',message:String(error?.message||error)};}
  const receipt=providerMessageId(result);
  await io.settle(row.id,receipt?'sent':'uncertain',result,receipt);
 }
}
export function mailSummary(rows){return {total:rows.length,sent:rows.filter(r=>r.status==='sent').length,queued:rows.filter(r=>r.status==='queued').length,uncertain:rows.filter(r=>['sending','uncertain'].includes(r.status)).length,test:rows.filter(r=>r.status==='test').length};}
