export async function migrateShiftRoster(client){
 const tx=await client.transaction('write');try{
 const crewsTable=table=>`CREATE TABLE IF NOT EXISTS ${table}(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,name_key TEXT NOT NULL UNIQUE,operator_id INTEGER NOT NULL REFERENCES shift_workers(id),helper_id INTEGER REFERENCES shift_workers(id),extra_id INTEGER REFERENCES shift_workers(id),active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),revision INTEGER NOT NULL DEFAULT 0,created_by INTEGER NOT NULL REFERENCES users(id),CHECK(operator_id<>helper_id),CHECK(extra_id IS NULL OR (extra_id<>operator_id AND extra_id<>helper_id)))`;
 const defaultsTable=(table,crews)=>`CREATE TABLE IF NOT EXISTS ${table}(pump_id INTEGER PRIMARY KEY REFERENCES pumps(id),crew_id INTEGER NOT NULL REFERENCES ${crews}(id),updated_by INTEGER NOT NULL REFERENCES users(id),updated_at TEXT NOT NULL,effective_date TEXT NOT NULL DEFAULT '')`;
 if((await tx.execute("SELECT value FROM settings WHERE key='shift_roster_v1'")).rows.length){
  const columns=(await tx.execute('PRAGMA table_info(shift_crews)')).rows;
  if(columns.some(column=>column.name==='helper_id'&&column.notnull===1)){
   // Rebuild both tables together so saved pump defaults keep their crew IDs and foreign keys.
   const statements=[
    crewsTable('shift_crews_new'),
    'INSERT INTO shift_crews_new(id,name,name_key,operator_id,helper_id,extra_id,active,revision,created_by) SELECT id,name,name_key,operator_id,helper_id,extra_id,active,revision,created_by FROM shift_crews',
    "DELETE FROM sqlite_sequence WHERE name='shift_crews_new'",
    "INSERT INTO sqlite_sequence(name,seq) SELECT 'shift_crews_new',seq FROM sqlite_sequence WHERE name='shift_crews'",
    defaultsTable('shift_pump_defaults_new','shift_crews_new'),
    'INSERT INTO shift_pump_defaults_new(pump_id,crew_id,updated_by,updated_at,effective_date) SELECT pump_id,crew_id,updated_by,updated_at,effective_date FROM shift_pump_defaults',
    'DROP TABLE shift_pump_defaults',
    'DROP TABLE shift_crews',
    'ALTER TABLE shift_crews_new RENAME TO shift_crews',
    'ALTER TABLE shift_pump_defaults_new RENAME TO shift_pump_defaults'
   ];
   for(const sql of statements)await tx.execute(sql);
   if((await tx.execute('PRAGMA foreign_key_check(shift_pump_defaults)')).rows.length)throw new Error('Vínculos inválidos nas equipes habituais de bombas.');
  }
  await tx.commit();return;
 }
 const statements=[
 `CREATE TABLE IF NOT EXISTS shift_workers(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,name_key TEXT NOT NULL UNIQUE,role TEXT NOT NULL CHECK(role IN ('operador','ajudante','ambos')),active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),revision INTEGER NOT NULL DEFAULT 0,created_by INTEGER NOT NULL REFERENCES users(id))`,
 crewsTable('shift_crews'),
 defaultsTable('shift_pump_defaults','shift_crews'),
 `CREATE TABLE IF NOT EXISTS shift_schedules(id INTEGER PRIMARY KEY AUTOINCREMENT,date TEXT NOT NULL,branch TEXT NOT NULL CHECK(branch IN ('pacaembu','aeroporto')),revision INTEGER NOT NULL DEFAULT 1,snapshot_json TEXT NOT NULL,created_by INTEGER NOT NULL REFERENCES users(id),updated_by INTEGER NOT NULL REFERENCES users(id),created_at TEXT NOT NULL,updated_at TEXT NOT NULL,UNIQUE(date,branch))`,
 `CREATE TABLE IF NOT EXISTS shift_versions(id INTEGER PRIMARY KEY AUTOINCREMENT,schedule_id INTEGER NOT NULL REFERENCES shift_schedules(id),version INTEGER NOT NULL,snapshot_json TEXT NOT NULL,created_by INTEGER NOT NULL REFERENCES users(id),created_at TEXT NOT NULL,UNIQUE(schedule_id,version))`,
 `CREATE TABLE IF NOT EXISTS shift_driver_assignments(schedule_id INTEGER NOT NULL REFERENCES shift_schedules(id),driver_id INTEGER NOT NULL REFERENCES lab_drivers(id),cb_id INTEGER REFERENCES maintenance_cbs(id),PRIMARY KEY(schedule_id,driver_id))`,
 `CREATE INDEX IF NOT EXISTS shift_driver_usage ON shift_driver_assignments(driver_id,cb_id)`,
 `CREATE INDEX IF NOT EXISTS shift_schedule_date ON shift_schedules(date,branch)`];
 for(const sql of statements)await tx.execute(sql);await tx.execute("INSERT INTO settings(key,value) VALUES('shift_roster_v1','1')");await tx.commit();
 }catch(e){try{await tx.rollback();}catch{}throw e;}finally{tx.close();}
}
