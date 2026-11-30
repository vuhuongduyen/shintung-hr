export const folderId = '1e1RUfAQVcNu_t8Ngcc7HhT8LQXQgw0KS';
export const tables = {
  hr_actors: ['id','email','created_at'],
  hr_audit: ['id','dataset','record_id','actor_id','actor_email','operation','before_json','after_json','at'],
  hr_outbox: ['id','case_id','recipient','subject','body','status','created_at','sent_at','provider_id','error'],
  hr_records: ['dataset','id','payload','revision','updated_at','mutation'],
  hr_requests: ['id','actor_id','digest','response','at']
};
export const journal = 'system_backup_changes';
export function setupStatements() {
  const sql = [`CREATE TABLE IF NOT EXISTS ${journal} (seq INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, source TEXT NOT NULL, operation TEXT NOT NULL, data TEXT NOT NULL)`];
  for (const [table, columns] of Object.entries(tables)) {
    for (const op of ['INSERT','UPDATE','DELETE']) {
      const row = op === 'DELETE' ? 'OLD' : 'NEW';
      const fields = columns.map(c => `'${c}',${row}.${c}`).join(',');
      const guard = op === 'UPDATE' ? ' WHEN ' + columns.map(c => `OLD.${c} IS NOT NEW.${c}`).join(' OR ') : '';
      sql.push(`CREATE TRIGGER IF NOT EXISTS bk_${table}_${op} AFTER ${op} ON ${table}${guard} BEGIN INSERT INTO ${journal}(at,source,operation,data) VALUES(strftime('%Y-%m-%dT%H:%M:%fZ','now'),'${table}','${op}',json_object(${fields})); END`);
    }
  }
  return sql;
}
export async function activate(db) {
  await db.batch(setupStatements().map(s => db.prepare(s)));
}
export async function mark(db) {
  return await db.prepare(`SELECT coalesce(max(seq),0) seq,max(at) at FROM ${journal}`).first();
}
export const archivePrefix = '__hr_backup_v1/';
export async function preserveDeletedObjects(bucket, keys) {
  for (const key of Array.isArray(keys) ? keys : [keys]) {
    const old = await bucket.get(key);
    if (old) await bucket.put(archivePrefix + 'deleted/' + old.etag + '/' + key, old.body, {httpMetadata:old.httpMetadata,customMetadata:old.customMetadata});
  }
  await bucket.delete(keys);
}

// Keep a separate, immutable R2 copy of committed changes. A failed write leaves
// the D1 cursor in place for the next request to retry.
export async function flushCommittedChanges(db,bucket){
  const enabled=await db.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type='table' AND name=?").bind(journal).first();
  if(!enabled)return;
  if(!(await mark(db)).seq)return;
  const cursorExists=await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='system_backup_cursor'").first();
  if(!cursorExists){
  await db.batch([db.prepare("CREATE TABLE IF NOT EXISTS system_backup_cursor(id INTEGER PRIMARY KEY, seq INTEGER NOT NULL)"), db.prepare("INSERT OR IGNORE INTO system_backup_cursor(id,seq) VALUES(1,0)")]);
  }
  for(let batch=0;batch<16;batch++){
    const {seq}=await db.prepare('SELECT seq FROM system_backup_cursor WHERE id=1').first();
    const {results}=await db.prepare('SELECT * FROM '+journal+' WHERE seq>? ORDER BY seq LIMIT 8').bind(seq).all();
    if(!results.length)return;
    const last=results[results.length-1].seq;
    const bytes=new TextEncoder().encode(JSON.stringify({from:seq+1,to:last,changes:results}));
    const compressed=await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    await bucket.put(archivePrefix+'changes/'+String(seq+1)+'-'+String(last)+'.json.gz',compressed);
    const update=await db.prepare('UPDATE system_backup_cursor SET seq=? WHERE id=1 AND seq=?').bind(last,seq).run();
    if(!update.meta.changes)return;
    if(results.length<8)return;
  }
}
