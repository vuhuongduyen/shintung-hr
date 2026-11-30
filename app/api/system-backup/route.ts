import {env} from 'cloudflare:workers';
import {activate,archivePrefix,folderId,journal,mark,tables} from '../../../lib/system-backup.mjs';

const site=()=>env as any;
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const json=(v:unknown,status=200)=>Response.json(v,{status,headers});
function owner(req:Request){
  const email=req.headers.get('oai-authenticated-user-email');
  return !!req.headers.get('oai-authenticated-user-id') && !!email && email.toLowerCase()===String(site().HR_OWNER_EMAIL||'').toLowerCase();
}
async function objects(){
  const bucket=site().BUCKET, items:any[]=[];
  let cursor;
  do {
    const page=await bucket.list({cursor,include:['httpMetadata','customMetadata']});
    for(const o of page.objects)if(!o.key.startsWith(archivePrefix+'exports/') && !o.key.startsWith(archivePrefix+'changes/'))items.push({key:o.key,size:o.size,etag:o.etag,httpMetadata:o.httpMetadata,customMetadata:o.customMetadata});
    cursor=page.truncated?page.cursor:undefined;
  } while(cursor);
  return items;
}
function encode(bytes:Uint8Array){
  let s='';
  for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(s);
}
async function* exportRows(db:any, start:any, files:any[]){
  const schema=(await db.prepare("SELECT type,name,sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY type,name").all()).results;
  yield {format:'HR-SYSTEM-NDJSON',version:1,createdAt:new Date().toISOString(),sequence:start.seq,schema};
  const counts:Record<string,number>={};
  for(const table of [...Object.keys(tables),journal]){
    let last=0,count=0;
    while(true){
      const rows=(await db.prepare('SELECT rowid AS __rowid,* FROM '+table+' WHERE rowid>? ORDER BY rowid LIMIT 8').bind(last).all()).results;
      for(const {__rowid,...data} of rows){yield {table,data};last=__rowid;count++;}
      if(rows.length<8)break;
    }
    counts[table]=count;
  }
  for(const file of files){
    const obj=await site().BUCKET.get(file.key,{onlyIf:{etagMatches:file.etag}});
    if(!obj?.body)throw Error('OBJECT_CHANGED');
    yield {file};
    const reader=obj.body.getReader();
    let bytes=0;
    while(true){const chunk=await reader.read();if(chunk.done)break;bytes+=chunk.value.byteLength;yield {chunk:encode(chunk.value)};}
    if(bytes!==file.size)throw Error('OBJECT_INCOMPLETE');
    yield {endFile:file.key,bytes};
  }
  if((await mark(db)).seq!==start.seq || JSON.stringify(files)!==JSON.stringify(await objects()))throw Error('SOURCE_CHANGED');
  yield {complete:true,sequence:start.seq,counts,files:files.length};
}
export async function GET(req:Request){
  if(!owner(req))return json({error:'FORBIDDEN'},403);
  const db=site().DB;
  const enabled=!!await db.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type='table' AND name=?").bind(journal).first();
  const action=new URL(req.url).searchParams.get('view');
  if(!enabled)return json({enabled:false,folderId},action?409:200);
  const current=await mark(db);
  const bucket=site().BUCKET, prefix=archivePrefix+'exports/';
  const recent=await bucket.get(prefix+'latest.json');
  const latest=recent?await recent.json():null;
  if(!action)return json({enabled:true,...current,folderId,latest});
  if(action==='transfer'){
    const id=new URL(req.url).searchParams.get('snapshot')||'';
    if(!/^[0-9a-f-]{36}$/.test(id))return json({error:'INVALID_SNAPSHOT'},400);
    const obj=await bucket.get(prefix+id+'.gz');
    if(!obj)return json({error:'NOT_FOUND'},404);
    // Fixed-size base64 lines can be reassembled without loading the whole object in the Worker.
    const reader=obj.body.getReader(),te=new TextEncoder();
    const stream=new ReadableStream({async pull(c){try{const part=await reader.read();if(part.done)c.close();else c.enqueue(te.encode(encode(part.value)+'\n'));}catch(e){c.error(e);}},cancel(){return reader.cancel();}});
    return new Response(stream,{headers:{...headers,'Content-Type':'text/plain;charset=utf-8'}});
  }
  if(action==='part'){
    const params=new URL(req.url).searchParams,snapshot=params.get('snapshot')||'', offset=Number(params.get('offset')||0);
    if(!/^[0-9a-f-]{36}$/.test(snapshot)||!Number.isSafeInteger(offset)||offset<0)return json({error:'INVALID_PART'},400);
    const key=prefix+snapshot+'.gz',head=await bucket.head(key);
    if(!head||offset>=head.size)return json({error:'OUT_OF_RANGE'},404);
    const obj=await bucket.get(key,{range:{offset,length:Math.min(8192,head.size-offset)}});
    return json({offset,size:head.size,bytes:encode(new Uint8Array(await obj.arrayBuffer()))});
  }
  const files=await objects();
  if(action==='fingerprint')return json({sequence:current.seq,files:files.map(({key,etag,size})=>({key,etag,size}))});
  if(action!=='export')return json({error:'INVALID_VIEW'},400);
  const iter=exportRows(db,current,files), encoder=new TextEncoder();
  const stream=new ReadableStream({async pull(controller){try{const r=await iter.next();if(r.done)controller.close();else controller.enqueue(encoder.encode(JSON.stringify(r.value)+'\n'));}catch(e){controller.error(e);}},async cancel(){await iter.return(undefined);}});
  return new Response(stream.pipeThrough(new CompressionStream('gzip')),{headers:{...headers,'Content-Type':'application/gzip','Content-Disposition':'attachment; filename="HR-system-'+current.seq+'.ndjson.gz"'}});
}
export async function POST(req:Request){
  if(!owner(req)||req.headers.get('origin')!==new URL(req.url).origin)return json({error:'FORBIDDEN'},403);
  const db=site().DB, bucket=site().BUCKET;
  if(new URL(req.url).searchParams.get('action')==='prepare'){
    const current=await mark(db), files=await objects(), iter=exportRows(db,current,files),encoder=new TextEncoder();
    const stream=new ReadableStream({async pull(controller){try{const r=await iter.next();if(r.done)controller.close();else controller.enqueue(encoder.encode(JSON.stringify(r.value)+'\n'));}catch(e){controller.error(e);}},async cancel(){await iter.return(undefined);}});
    const id=crypto.randomUUID(), prefix=archivePrefix+'exports/';
    // R2 requires a known upload length. Multipart upload bounds memory for large audit trails.
    const upload=await bucket.createMultipartUpload(prefix+id+'.gz');
    const reader=stream.pipeThrough(new CompressionStream('gzip')).getReader();
    const block=new Uint8Array(5*1024*1024), parts=[];
    let used=0,total=0;
    try{
      while(true){
        const item=await reader.read();if(item.done)break;
        for(let pos=0;pos<item.value.length;){
          const n=Math.min(block.length-used,item.value.length-pos);
          block.set(item.value.subarray(pos,pos+n),used);pos+=n;used+=n;total+=n;
          if(used===block.length){parts.push(await upload.uploadPart(parts.length+1,block));used=0;}
        }
      }
      if(used)parts.push(await upload.uploadPart(parts.length+1,block.subarray(0,used)));
      await upload.complete(parts);
    }catch(e){await upload.abort();throw e;}
    const info={id,seq:current.seq,at:new Date().toISOString(),size:total,files:files.length};
    await bucket.put(prefix+'latest.json',JSON.stringify(info));
    return json(info);
  }
  await activate(db);
  return json({enabled:true,...await mark(site().DB),folderId});
}
