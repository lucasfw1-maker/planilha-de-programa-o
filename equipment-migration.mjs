import {cbCode} from './equipment.mjs';
export async function migrateEquipment(client){
 const tx=await client.transaction('write');
 try{
  for(const table of ['pumps','maintenance_cbs']){
   const columns=(await tx.execute('PRAGMA table_info('+table+')')).rows;
   const fields=[['active','INTEGER NOT NULL DEFAULT 1'],['plate',"TEXT NOT NULL DEFAULT ''"],['branch',"TEXT NOT NULL DEFAULT 'pacaembu'"]];
   if(table==='pumps')fields.push(['rented','INTEGER NOT NULL DEFAULT 0']);
   for(const [name,definition] of fields)if(!columns.some(c=>c.name===name))await tx.execute('ALTER TABLE '+table+' ADD COLUMN '+name+' '+definition);
  }
  const completionColumns=(await tx.execute('PRAGMA table_info(maintenance_completions)')).rows;if(!completionColumns.some(c=>c.name==='performed_by'))await tx.execute("ALTER TABLE maintenance_completions ADD COLUMN performed_by TEXT NOT NULL DEFAULT ''");const jobColumns=(await tx.execute('PRAGMA table_info(maintenance_jobs)')).rows;for(const [name,definition] of [['change_of','INTEGER'],['change_action',"TEXT NOT NULL DEFAULT ''"]])if(!jobColumns.some(c=>c.name===name))await tx.execute('ALTER TABLE maintenance_jobs ADD COLUMN '+name+' '+definition);const cbColumns=(await tx.execute('PRAGMA table_info(maintenance_cbs)')).rows;if(!cbColumns.some(c=>c.name==='capacity_m3'))await tx.execute('ALTER TABLE maintenance_cbs ADD COLUMN capacity_m3 REAL');for(const cb of (await tx.execute('SELECT id,code FROM maintenance_cbs')).rows){let code;try{code=cbCode(cb.code);}catch{continue;}if(code!==cb.code&&!(await tx.execute({sql:'SELECT id FROM maintenance_cbs WHERE code=?',args:[code]})).rows.length)await tx.execute({sql:'UPDATE maintenance_cbs SET code=? WHERE id=?',args:[code,cb.id]});}const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());const since=(await tx.execute("SELECT value FROM settings WHERE key='fleet_registry_since'")).rows[0]?.value||today;await tx.execute({sql:'INSERT INTO cb_fleet_history(cb_id,effective_date,active,branch) SELECT c.id,?,c.active,c.branch FROM maintenance_cbs c WHERE NOT EXISTS(SELECT 1 FROM cb_fleet_history h WHERE h.cb_id=c.id)',args:[since]});await tx.commit();}catch(error){try{await tx.rollback();}catch{}throw error;}finally{tx.close();}
}
