import {query,one,run,transaction} from './storage.mjs';
import {maintenanceCalendar} from './equipment-maintenance.mjs';
import {customerKey,customerName} from './customers.mjs';
import {checkBranch} from './equipment.mjs';
import {createHash} from 'node:crypto';
export const shiftAccess=u=>['programador','gerente','controlador','gerente_concresuper'].includes(u.role);
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const text=(v,label,max=200,optional=false)=>{if(optional&&(v===undefined||v===null||v===''))return '';if(typeof v!=='string'||!v.trim()||v.length>max)fail('Confira '+label+'.');return v.trim();};
export function shiftDay(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v+'T12:00:00Z'))||new Date(v+'T12:00:00Z').toISOString().slice(0,10)!==v||v<'1900-01-01'||v>'9998-12-31')fail('Informe uma data válida para a escala.');return v;}
const localToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const time=v=>{if(typeof v!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))fail('Informe o horário de cada pessoa/equipe escalada.');return v;};
const id=(v,optional=false)=>{if(optional&&(v===null||v===undefined||v===''))return null;const n=Number(v);if(typeof v==='boolean'||!Number.isSafeInteger(n)||n<1)fail('Cadastro inválido.');return n;};
function revision(b,r){if(b.expected_revision===undefined||Number(b.expected_revision)!==r.revision)fail('O registro mudou. Consulte novamente antes de salvar.',409);}
function flag(v){if(v===undefined)return 1;if(![0,1,true,false,'0','1'].includes(v))fail('Situação inválida.');return [1,true,'1'].includes(v)?1:0;}
async function audit(u,action,entityId,data){await run('INSERT INTO audit(user_id,action,entity,entity_id,detail) VALUES(?,?,?,?,?)',u.id,action,'escala',entityId,JSON.stringify(data));}
export function shiftStepTime(previous,minutes=10){const [h,m]=time(previous).split(':').map(Number),total=h*60+m+minutes;if(total>1439)fail('Os horários ultrapassam o fim do dia. Ajuste o início ou os horários.');return String(Math.floor(total/60)).padStart(2,'0')+':'+String(total%60).padStart(2,'0');}
export function shiftKind(value,optional=false){if(optional&&(value===undefined||value===null||value===''))return null;if(!['cb','bomba'].includes(value))fail('Escolha a escala de CBs ou de bombas.');return value;}
export function shiftSection(snapshot,kind,revision){const rows=kind==='cb'?snapshot.drivers:snapshot.pumps;if(!rows?.length)return null;return snapshot.sections?.[kind]||{revision,notes:snapshot.notes||'',base_time:snapshot.base_time||'07:00',generated_at:snapshot.generated_at,generated_by:snapshot.generated_by,generated_by_id:snapshot.generated_by_id,all_equipment:snapshot.all_equipment===true};}
export function projectShift(snapshot,kind,revision){if(!kind)return {...snapshot,revision};const section=shiftSection(snapshot,kind,revision);if(!section)return null;return {...snapshot,...section,kind,drivers:kind==='cb'?snapshot.drivers:[],pumps:kind==='bomba'?snapshot.pumps:[],sections:undefined};}
async function shiftCards(branch,kind=null,from=null,to=null,all=false){const rows=from?await query('SELECT * FROM shift_schedules WHERE (?=1 OR branch=?) AND date BETWEEN ? AND ? ORDER BY date DESC,id DESC',all?1:0,branch,from,to):await query('SELECT * FROM shift_schedules WHERE (?=1 OR branch=?) ORDER BY date DESC,id DESC LIMIT 24',all?1:0,branch);return rows.flatMap(row=>{const snap=JSON.parse(row.snapshot_json);return (kind?[kind]:['cb','bomba']).map(k=>{const section=shiftSection(snap,k,row.revision);if(!section)return null;return {id:row.id,date:row.date,branch:row.branch,kind:k,all_equipment:section.all_equipment===true,revision:section.revision,updated_at:section.generated_at,updated_by_name:section.generated_by,count:k==='cb'?snap.drivers.length:snap.pumps.length};}).filter(Boolean);});}
export async function shiftAvailability(date,branch,kind=null,all=false){
 shiftDay(date);checkBranch(branch);
 const [cbs,pumps,jobs,works,saved]=await Promise.all([
 query('SELECT id,code,plate,active,branch FROM maintenance_cbs WHERE (?=1 OR branch=?) ORDER BY code',all?1:0,branch),
 query('SELECT id,name,plate,active,maintenance,branch,rented FROM pumps WHERE (?=1 OR branch=?) ORDER BY name',all?1:0,branch),
 maintenanceCalendar(date,date),
 query("SELECT a.id,a.customer,a.work,a.work_name,a.start,a.pump_id,a.status,a.seller_id,u.name seller_name,p.branch FROM appointments a LEFT JOIN pumps p ON p.id=a.pump_id JOIN users u ON u.id=a.seller_id WHERE a.date=? AND a.start<'12:00' AND a.status<>'cancelado' AND (?=1 OR p.branch=?) ORDER BY a.start,a.id",date,all?1:0,branch),
 one('SELECT id,revision,snapshot_json FROM shift_schedules WHERE date=? AND branch=?',date,branch)]);
 const decorate=(equipment,kind)=>{const periods=jobs.filter(j=>j.equipment_type===kind&&(kind==='cb'?j.cb_id:j.pump_id)===equipment.id&&(kind!=='bomba'||j.starts_at<date+'T12:00'&&j.ends_at>date+'T00:00'));return {...equipment,available:equipment.active===1&&!periods.length&&!(kind==='bomba'&&equipment.maintenance),maintenance:kind==='bomba'?equipment.maintenance:0,maintenance_periods:periods.map(j=>({id:j.id,starts_at:j.starts_at,ends_at:j.ends_at,reason:j.reason}))};};
 const projected=saved?projectShift(JSON.parse(saved.snapshot_json),kind,saved.revision):null;
 const data={date,branch,kind,cbs:cbs.map(c=>decorate(c,'cb')),pumps:pumps.map(p=>decorate(p,'bomba')),works:works.map(w=>({...w,customer:customerName(w.customer)})),saved_id:projected?saved.id:null,saved_revision:projected?.revision||0};
 return {...data,version:createHash('sha256').update(JSON.stringify(data)).digest('hex')};
}
async function registries(){
 const [drivers,workers,crews,pump_defaults,assignmentSetting]=await Promise.all([
  query('SELECT id,name,active FROM lab_drivers ORDER BY name'),query('SELECT * FROM shift_workers ORDER BY name'),
  query(`SELECT c.*,o.name operator_name,o.active operator_active,o.role operator_role,
   h.name helper_name,h.active helper_active,h.role helper_role,e.name extra_name,e.active extra_active
   FROM shift_crews c JOIN shift_workers o ON o.id=c.operator_id
   LEFT JOIN shift_workers h ON h.id=c.helper_id LEFT JOIN shift_workers e ON e.id=c.extra_id ORDER BY c.name`),
  query('SELECT * FROM shift_pump_defaults'),
  one("SELECT value FROM settings WHERE key='shift_initial_assignments' AND json_valid(value)")
 ]);
 const assignments=JSON.parse(assignmentSetting?.value??'{}')??{};
 const activeOperators=new Set(workers.filter(worker=>worker.active&&['operador','ambos'].includes(worker.role)).map(worker=>worker.id));
 const pump_operator_defaults=Object.fromEntries(Object.entries(assignments.pumpOperators??{}).filter(([,id])=>activeOperators.has(id)));
 return {drivers,workers,pump_defaults,pump_operator_defaults,initial_driver_cbs:assignments.driverCbs??{},crews:crews.map(c=>({...c,available:!!c.active&&!!c.operator_active&&['operador','ambos'].includes(c.operator_role)
  &&(!c.helper_id||!!c.helper_active&&['ajudante','ambos'].includes(c.helper_role))&&(!c.extra_id||!!c.extra_active)}))};
}
async function context(date,branch,kind=null,all=false){
 const [available,registrations,saved,usage,fallback]=await Promise.all([
  shiftAvailability(date,branch,kind,all),registries(),one('SELECT * FROM shift_schedules WHERE date=? AND branch=?',date,branch),
  query('SELECT a.driver_id,a.cb_id,COUNT(*) uses,MAX(s.date) last_used FROM shift_driver_assignments a JOIN shift_schedules s ON s.id=a.schedule_id JOIN maintenance_cbs c ON c.id=a.cb_id WHERE (?=1 OR (s.branch=? AND c.branch=s.branch)) AND s.date<? AND c.active=1 GROUP BY a.driver_id,a.cb_id ORDER BY uses DESC,last_used DESC,a.cb_id',all?1:0,branch,date),
  query('SELECT s.driver_id,s.cb_id,COUNT(*) uses,MAX(s.molded_on) last_used FROM lab_samples s JOIN maintenance_cbs c ON c.id=s.cb_id WHERE (?=1 OR c.branch=?) AND c.active=1 AND s.driver_id IS NOT NULL AND s.molded_on<? GROUP BY s.driver_id,s.cb_id ORDER BY uses DESC,last_used DESC,s.cb_id',all?1:0,branch,date)
 ]);
 const {initial_driver_cbs,...people}=registrations;
 const defaults={};
 for(const row of usage)if(defaults[row.driver_id]===undefined)defaults[row.driver_id]=row.cb_id;
 const activeDrivers=new Set(people.drivers.filter(driver=>driver.active).map(driver=>String(driver.id)));
 const availableCbs=new Set(available.cbs.filter(cb=>cb.available).map(cb=>cb.id));
 const usedCbs=new Set(Object.entries(defaults).filter(([driverId])=>activeDrivers.has(driverId)).map(([,cbId])=>cbId));
 const configuredCbs=new Set();
 for(const [driverId,cbId] of Object.entries(initial_driver_cbs)){
  if(defaults[driverId]!==undefined||!activeDrivers.has(driverId)||!availableCbs.has(cbId)||usedCbs.has(cbId)||configuredCbs.has(cbId))continue;
  defaults[driverId]=cbId;
  configuredCbs.add(cbId);
 }
 for(const row of fallback)if(defaults[row.driver_id]===undefined&&!configuredCbs.has(row.cb_id))defaults[row.driver_id]=row.cb_id;
 const projected=saved?projectShift(JSON.parse(saved.snapshot_json),kind,saved.revision):null;
 return {...available,...people,driver_defaults:defaults,saved:projected?{id:saved.id,...projected}:null};
}
const pumpHelperOptional=pump=>Boolean(pump.rented)||/^\s*BL(?=\d|\s|[-.•]|$)/i.test(pump.name);
async function crewFields(b,helperOptional=false){
 const operator_id=id(b.operator_id),helper_id=id(b.helper_id,true),extra_id=id(b.extra_id,true);
 if(!helper_id&&!helperOptional)fail('Selecione um ajudante de bomba.');
 const people=[operator_id,helper_id,extra_id].filter(Boolean);
 if(new Set(people).size!==people.length)fail('Escolha pessoas diferentes para cada função.');
 const rows=await query('SELECT * FROM shift_workers WHERE id IN (?,?,?)',operator_id,helper_id,extra_id);
 const operator=rows.find(r=>r.id===operator_id),helper=rows.find(r=>r.id===helper_id),extra=rows.find(r=>r.id===extra_id);
 if(!operator?.active||!['operador','ambos'].includes(operator.role))fail('Selecione um operador ativo.');
 if(helper_id&&(!helper?.active||!['ajudante','ambos'].includes(helper.role)))fail('Selecione um ajudante ativo.');
 if(extra_id&&!extra?.active)fail('Selecione uma terceira pessoa ativa.');
 return {operator_id,helper_id,extra_id};
}
async function individualCrew(row,pump,people,u){
 const fields=await crewFields(row,pumpHelperOptional(pump)),existing=people.crews.find(c=>c.available&&c.operator_id===fields.operator_id&&c.helper_id===fields.helper_id&&(c.extra_id||null)===(fields.extra_id||null));
 if(existing)return existing;
 let name='Equipe da '+pump.name,suffix=1;while(await one('SELECT id FROM shift_crews WHERE name_key=?',customerKey(name)))name='Equipe da '+pump.name+' · '+(++suffix);
 const crewId=Number((await run('INSERT INTO shift_crews(name,name_key,operator_id,helper_id,extra_id,active,created_by) VALUES(?,?,?,?,?,1,?)',name,customerKey(name),fields.operator_id,fields.helper_id,fields.extra_id,u.id)).lastInsertRowid);
 const crew={id:crewId,name,...fields,active:1,available:true,operator_name:people.workers.find(w=>w.id===fields.operator_id).name,helper_name:people.workers.find(w=>w.id===fields.helper_id)?.name||'',extra_name:people.workers.find(w=>w.id===fields.extra_id)?.name||''};people.crews.push(crew);return crew;
}
async function buildSnapshot(b,u){
 const date=shiftDay(b.date),branch=checkBranch(b.branch),[availability,people]=await Promise.all([shiftAvailability(date,branch,null,b.all_equipment===true),registries()]);
 if(!Array.isArray(b.drivers)||!Array.isArray(b.pumps)||b.drivers.length>300||b.pumps.length>100)fail('Confira os motoristas e as bombas da escala.');if(!b.drivers.length&&!b.pumps.length)fail('Inclua ao menos um motorista ou uma bomba na escala.');
 const driverIds=new Set(),cbIds=new Set(),pumpIds=new Set(),personIds=new Set();
 const drivers=b.drivers.map(row=>{if(!row||typeof row!=='object')fail('Motorista inválido.');const driverId=id(row.driver_id),driver=people.drivers.find(d=>d.id===driverId&&d.active===1);if(!driver)fail('Selecione motoristas ativos.');if(driverIds.has(driverId))fail('O motorista aparece mais de uma vez na escala.');driverIds.add(driverId);const cbId=id(row.cb_id,true),cb=cbId?availability.cbs.find(c=>c.id===cbId):null;if(cbId&&(!cb||!cb.available))fail((cb?.code||'O CB selecionado')+' está em manutenção, inativo ou fora da filial. Escolha outro CB ou Sem CB.',409);if(cbId&&cbIds.has(cbId))fail('O '+cb.code+' foi escalado para mais de um motorista.',409);if(cbId)cbIds.add(cbId);return {driver_id:driverId,driver_name:driver.name,cb_id:cbId,cb_code:cb?.code||'Sem CB',cb_plate:cb?.plate||'',time:time(row.time),manual_time:row.manual_time===true,notes:text(row.notes,'a observação do motorista',1000,true)};});
 const pumps=[];
 for(const row of b.pumps){
  if(!row||typeof row!=='object')fail('Bomba inválida.');
  const pumpId=id(row.pump_id),pump=availability.pumps.find(p=>p.id===pumpId);
  if(!pump?.available)fail((pump?.name||'A bomba selecionada')+' está em manutenção, inativa ou fora da filial.',409);
  if(pumpIds.has(pumpId))fail('A bomba aparece mais de uma vez na escala.');
  pumpIds.add(pumpId);
  const hasIndividuals=[row.operator_id,row.helper_id,row.extra_id].some(value=>value!=null&&value!=='');
  const crewId=hasIndividuals?null:id(row.crew_id,true);
  const crew=hasIndividuals?await individualCrew(row,pump,people,u):people.crews.find(c=>c.id===crewId&&c.available);
  if(!crew&&(!pump.rented||crewId))fail('Selecione uma equipe ativa para '+pump.name+'.');
  if(crew&&!crew.helper_id&&!pumpHelperOptional(pump))fail('Selecione um ajudante de bomba para '+pump.name+'.');
  for(const person of [crew?.operator_id,crew?.helper_id,crew?.extra_id].filter(Boolean)){
   if(personIds.has(person))fail('Uma pessoa foi escalada em mais de uma equipe de bomba.',409);
   personIds.add(person);
  }
  const workId=id(row.appointment_id,true),work=workId?availability.works.find(w=>w.id===workId&&w.pump_id===pumpId):null;
  if(workId&&!work)fail('A obra de início deve começar antes de 12h e pertencer à bomba e data escolhidas. Atualize a lista.',409);
  const start=time(row.time);
  if(start>='12:00')fail('A escala de bombas considera somente o período da manhã, antes de 12h.');
  pumps.push({pump_id:pumpId,pump_name:pump.name,pump_plate:pump.plate,rented:Boolean(pump.rented),crew_id:crew?.id??null,crew_name:crew?.name||'',
   operator_id:crew?.operator_id??null,operator_name:crew?.operator_name||'',helper_id:crew?.helper_id??null,helper_name:crew?.helper_name||'',
   extra_id:crew?.extra_id??null,extra_name:crew?.extra_name||'',time:start,appointment_id:workId,customer:work?.customer||'',
   seller_id:work?.seller_id||null,seller_name:work?.seller_name||'',work_name:work?.work_name||'',address:work?.work||'',
   appointment_time:work?.start||'',notes:text(row.notes,'a observação da bomba',1000,true)});
 }
 const others=await query('SELECT branch,snapshot_json FROM shift_schedules WHERE date=? AND branch<>?',date,branch);for(const other of others){const saved=JSON.parse(other.snapshot_json);if(saved.drivers.some(r=>r.cb_id&&cbIds.has(r.cb_id)))fail('Um CB já está escalado em outro documento nesta data.',409);if(saved.pumps.some(r=>pumpIds.has(r.pump_id)))fail('Uma bomba já está escalada em outro documento nesta data.',409);if(saved.drivers.some(r=>driverIds.has(r.driver_id)))fail('Um motorista já está escalado na outra filial nesta data.',409);for(const r of saved.pumps)if([r.operator_id,r.helper_id,r.extra_id].filter(Boolean).some(v=>personIds.has(v)))fail('Um integrante já está escalado em bomba da outra filial nesta data.',409);}
 return {date,branch,all_equipment:b.all_equipment===true,base_time:time(b.base_time||'07:00'),drivers,pumps,notes:text(b.notes,'as observações gerais',2000,true),generated_by:u.name,generated_by_id:u.id,generated_at:new Date().toISOString()};
}
async function shiftReportSellers(snapshot){const ids=[...new Set((snapshot.pumps||[]).filter(r=>r.appointment_id&&(!r.seller_id||!r.seller_name)).map(r=>r.appointment_id))];if(!ids.length)return snapshot;const sellers=await query('SELECT a.id,a.seller_id,u.name seller_name FROM appointments a JOIN users u ON u.id=a.seller_id WHERE a.id IN ('+ids.map(()=>'?').join(',')+')',...ids);return {...snapshot,pumps:snapshot.pumps.map(r=>{const current=sellers.find(a=>a.id===r.appointment_id);return current&&(!r.seller_id||!r.seller_name)?{...r,seller_id:current.seller_id,seller_name:current.seller_name}:r;})};}
export async function shiftRosterApi({path,method,url,u,body}){
 if(!shiftAccess(u))fail('Acesso reservado à logística e gestão.',403);const route=path.slice('/api/shifts'.length)||'/';
 if(method!=='GET'&&/^\/(drivers|workers|crews|pump-defaults)(\/|$)/.test(route)&&!['programador','gerente','gerente_concresuper'].includes(u.role))fail('Os cadastros de pessoas e equipes são gerenciados em Gerência.',403);
 if(route==='/context'&&method==='GET')return context(shiftDay(url.searchParams.get('date')),checkBranch(url.searchParams.get('branch')),shiftKind(url.searchParams.get('kind'),true),url.searchParams.get('all')==='1');
 if(route==='/availability'&&method==='GET')return shiftAvailability(shiftDay(url.searchParams.get('date')),checkBranch(url.searchParams.get('branch')),shiftKind(url.searchParams.get('kind'),true),url.searchParams.get('all')==='1');
 if(route==='/registries'&&method==='GET'){
  const {initial_driver_cbs,...people}=await registries();
  return people;
 }
 const driver=route.match(/^\/drivers\/(\d+)$/);
 if((route==='/drivers'&&method==='POST')||(driver&&method==='PATCH')){const b=await body(),name=text(b.name,'o nome do motorista'),key=customerKey(name);return transaction(async()=>{const old=driver?await one('SELECT * FROM lab_drivers WHERE id=?',id(driver[1])):null;if(driver&&!old)fail('Motorista não encontrado.',404);if(old&&(b.expected_name!==old.name||b.expected_active===undefined||Number(b.expected_active)!==old.active))fail('O cadastro mudou. Consulte novamente.',409);if(await one('SELECT id FROM lab_drivers WHERE name_key=? AND id<>?',key,old?.id||0))fail('Motorista já cadastrado.',409);const active=flag(b.active);let driverId=old?.id;if(driverId)await run('UPDATE lab_drivers SET name=?,name_key=?,active=? WHERE id=?',name,key,active,driverId);else driverId=Number((await run('INSERT INTO lab_drivers(name,name_key,active,created_by) VALUES(?,?,?,?)',name,key,active,u.id)).lastInsertRowid);await audit(u,old?'editar motorista':'cadastrar motorista',driverId,{before:old,after:{name,active}});return {id:driverId};});}
 const worker=route.match(/^\/workers\/(\d+)$/);
 if((route==='/workers'&&method==='POST')||(worker&&method==='PATCH')){const b=await body(),name=text(b.name,'o nome da pessoa'),role=text(b.role,'a função'),key=customerKey(name);if(!['operador','ajudante','ambos'].includes(role))fail('Escolha Operador, Ajudante ou Ambas as funções.');return transaction(async()=>{const old=worker?await one('SELECT * FROM shift_workers WHERE id=?',id(worker[1])):null;if(worker&&!old)fail('Pessoa não encontrada.',404);if(old)revision(b,old);if(await one('SELECT id FROM shift_workers WHERE name_key=? AND id<>?',key,old?.id||0))fail('Pessoa já cadastrada.',409);const active=flag(b.active);let workerId=old?.id;if(workerId)await run('UPDATE shift_workers SET name=?,name_key=?,role=?,active=?,revision=revision+1 WHERE id=?',name,key,role,active,workerId);else workerId=Number((await run('INSERT INTO shift_workers(name,name_key,role,active,created_by) VALUES(?,?,?,?,?)',name,key,role,active,u.id)).lastInsertRowid);await audit(u,old?'editar integrante':'cadastrar integrante',workerId,{before:old,after:{name,role,active}});return {id:workerId};});}
 const crew=route.match(/^\/crews\/(\d+)$/);
 if((route==='/crews'&&method==='POST')||(crew&&method==='PATCH')){const b=await body(),name=text(b.name,'o nome da equipe'),key=customerKey(name);return transaction(async()=>{const old=crew?await one('SELECT * FROM shift_crews WHERE id=?',id(crew[1])):null;if(crew&&!old)fail('Equipe não encontrada.',404);if(old)revision(b,old);const active=flag(b.active),fields=!active&&old?{operator_id:old.operator_id,helper_id:old.helper_id,extra_id:old.extra_id}:await crewFields(b,old?.helper_id===null);if(await one('SELECT id FROM shift_crews WHERE name_key=? AND id<>?',key,old?.id||0))fail('Equipe já cadastrada.',409);let crewId=old?.id;if(crewId)await run('UPDATE shift_crews SET name=?,name_key=?,operator_id=?,helper_id=?,extra_id=?,active=?,revision=revision+1 WHERE id=?',name,key,fields.operator_id,fields.helper_id,fields.extra_id,active,crewId);else crewId=Number((await run('INSERT INTO shift_crews(name,name_key,operator_id,helper_id,extra_id,active,created_by) VALUES(?,?,?,?,?,?,?)',name,key,fields.operator_id,fields.helper_id,fields.extra_id,active,u.id)).lastInsertRowid);await audit(u,old?'editar equipe':'cadastrar equipe',crewId,{before:old,after:{name,...fields,active}});return {id:crewId};});}
 const pumpDefault=route.match(/^\/pump-defaults\/(\d+)$/);
 if(pumpDefault&&method==='POST'){
  const b=await body();
  return transaction(async()=>{
   const pump=await one('SELECT * FROM pumps WHERE id=?',id(pumpDefault[1]));
   if(!pump?.active)fail('Selecione uma bomba ativa.');
   const crew=Object.hasOwn(b,'operator_id')||Object.hasOwn(b,'helper_id')
    ?await individualCrew(b,pump,await registries(),u)
    :await one('SELECT * FROM shift_crews WHERE id=? AND active=1',id(b.crew_id));
   if(!crew)fail('Selecione uma equipe ativa.');
   await crewFields(crew,pumpHelperOptional(pump));
   await run('INSERT INTO shift_pump_defaults(pump_id,crew_id,updated_by,updated_at,effective_date) VALUES(?,?,?,?,?) ON CONFLICT(pump_id) DO UPDATE SET crew_id=excluded.crew_id,updated_by=excluded.updated_by,updated_at=excluded.updated_at,effective_date=excluded.effective_date',pump.id,crew.id,u.id,new Date().toISOString(),localToday());
   await audit(u,'definir equipe padrão',pump.id,{crew_id:crew.id});
   return {ok:true};
  });
 }
 if(route==='/cards'&&method==='GET')return shiftCards(checkBranch(url.searchParams.get('branch')||'pacaembu'),shiftKind(url.searchParams.get('kind'),true),null,null,url.searchParams.get('all')==='1');
 if(route==='/'&&method==='GET'){const from=shiftDay(url.searchParams.get('from')),to=shiftDay(url.searchParams.get('to')),branch=checkBranch(url.searchParams.get('branch')||'pacaembu');if(from>to)fail('Confira o período.');if(url.searchParams.has('kind'))return shiftCards(branch,shiftKind(url.searchParams.get('kind')),from,to,url.searchParams.get('all')==='1');return query('SELECT s.id,s.date,s.branch,s.revision,s.updated_at,u.name updated_by_name FROM shift_schedules s JOIN users u ON u.id=s.updated_by WHERE s.date BETWEEN ? AND ? AND s.branch=? ORDER BY s.date DESC,s.id DESC',from,to,branch);}
 if(route==='/'&&method==='POST'){const b=await body();return transaction(async()=>{
  const date=shiftDay(b.date),branch=checkBranch(b.branch),kind=shiftKind(b.kind,true),old=await one('SELECT * FROM shift_schedules WHERE date=? AND branch=?',date,branch),previous=old?JSON.parse(old.snapshot_json):null,section=previous&&kind?shiftSection(previous,kind,old.revision):null;
  const expected=kind?(section?.revision||0):(old?.revision||0);if(b.expected_revision===undefined||Number(b.expected_revision)!==expected)fail('Esta escala foi alterada. Recarregue a escala salva antes de continuar.',409);
  if(kind==='cb'&&b.pumps?.length||kind==='bomba'&&b.drivers?.length)fail('Gere a escala de CBs e a escala de bombas separadamente.');
  if(!kind&&previous?.sections)fail('Gere cada tipo de escala separadamente. Atualize a página.',409);
  const generated=await buildSnapshot(b,u),stamp=generated.generated_at,version=old?old.revision+1:1;
  let snapshot=generated;
  if(kind){const sections={...(previous?.sections||{})};if(previous)for(const k of ['cb','bomba'])if(!sections[k]){const oldSection=shiftSection(previous,k,old.revision);if(oldSection)sections[k]=oldSection;}
   sections[kind]={revision:expected+1,all_equipment:generated.all_equipment,notes:generated.notes,base_time:generated.base_time,generated_at:stamp,generated_by:u.name,generated_by_id:u.id};
   snapshot={...generated,drivers:kind==='cb'?generated.drivers:previous?.drivers||[],pumps:kind==='bomba'?generated.pumps:previous?.pumps||[],base_time:kind==='cb'?generated.base_time:previous?.base_time||'07:00',sections};
  }
  const json=JSON.stringify(snapshot);let scheduleId=old?.id;
  if(scheduleId)await run('UPDATE shift_schedules SET revision=?,snapshot_json=?,updated_by=?,updated_at=? WHERE id=?',version,json,u.id,stamp,scheduleId);else scheduleId=Number((await run('INSERT INTO shift_schedules(date,branch,revision,snapshot_json,created_by,updated_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)',date,branch,version,json,u.id,u.id,stamp,stamp)).lastInsertRowid);
  await run('INSERT INTO shift_versions(schedule_id,version,snapshot_json,created_by,created_at) VALUES(?,?,?,?,?)',scheduleId,version,json,u.id,stamp);
  await run('DELETE FROM shift_driver_assignments WHERE schedule_id=?',scheduleId);for(const d of snapshot.drivers)await run('INSERT INTO shift_driver_assignments(schedule_id,driver_id,cb_id) VALUES(?,?,?)',scheduleId,d.driver_id,d.cb_id);
  for(const p of generated.pumps){
   if(!p.crew_id)continue;
   await run('INSERT INTO shift_pump_defaults(pump_id,crew_id,updated_by,updated_at,effective_date) VALUES(?,?,?,?,?) ON CONFLICT(pump_id) DO UPDATE SET crew_id=excluded.crew_id,updated_by=excluded.updated_by,updated_at=excluded.updated_at,effective_date=excluded.effective_date WHERE excluded.effective_date>=shift_pump_defaults.effective_date',p.pump_id,p.crew_id,u.id,stamp,snapshot.date);
  }
  await audit(u,old?'revisar escala':'gerar escala',scheduleId,{date,branch,kind,version,driver_count:generated.drivers.length,pump_count:generated.pumps.length});return {id:scheduleId,...projectShift(snapshot,kind,version)};
 });}
 const report=route.match(/^\/(\d+)$/);if(report&&method==='GET'){
  const scheduleId=id(report[1]),current=await one('SELECT * FROM shift_schedules WHERE id=?',scheduleId);if(!current)fail('Escala não encontrada.',404);
  const kind=shiftKind(url.searchParams.get('kind'),true),currentSnapshot=JSON.parse(current.snapshot_json),currentProjected=projectShift(currentSnapshot,kind,current.revision);if(!currentProjected)fail('Esta escala ainda não foi gerada.',404);
  if(kind){const stored=await query('SELECT * FROM shift_versions WHERE schedule_id=? ORDER BY version',scheduleId),unique=new Map();for(const row of stored){const projected=projectShift(JSON.parse(row.snapshot_json),kind,row.version);if(projected&&!unique.has(projected.revision))unique.set(projected.revision,projected);}
   const version=url.searchParams.has('version')?id(url.searchParams.get('version')):currentProjected.revision,snapshot=unique.get(version);if(!snapshot)fail('Versão da escala não encontrada.',404);
   return {id:scheduleId,current_revision:currentProjected.revision,...(await shiftReportSellers(snapshot)),versions:[...unique.values()].reverse().map(v=>({version:v.revision,created_at:v.generated_at,author_name:v.generated_by}))};
  }
  let version=current.revision,json=current.snapshot_json;if(url.searchParams.has('version')){version=id(url.searchParams.get('version'));const old=await one('SELECT snapshot_json FROM shift_versions WHERE schedule_id=? AND version=?',scheduleId,version);if(!old)fail('Versão da escala não encontrada.',404);json=old.snapshot_json;}
  const versions=await query('SELECT v.version,v.created_at,u.name author_name FROM shift_versions v JOIN users u ON u.id=v.created_by WHERE v.schedule_id=? ORDER BY v.version DESC',scheduleId);return {id:scheduleId,revision:version,current_revision:current.revision,...(await shiftReportSellers(JSON.parse(json))),versions};
 }
 fail('Recurso de escalas não encontrado.',404);
}
