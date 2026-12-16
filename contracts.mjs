import {volumeValue} from './volume.mjs';
import {one,query,run,transaction} from './storage.mjs';
import {customerName,customerKey,customerWorks,saveCustomer} from './customers.mjs';
import {contactFields} from './contacts.mjs';
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
export const contractToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function text(value,label,max=500,optional=false){if(typeof value!=='string'||value.length>max||(!optional&&!value.trim()))fail('Informe '+label+' (até '+max+' caracteres).');return value.trim();}
function day(value,optional=false){if(optional&&!value)return '';if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(Date.parse(value+'T12:00:00Z'))||new Date(value+'T12:00:00Z').toISOString().slice(0,10)!==value)fail('Informe uma data válida.');return value;}
async function log(actor,action,id,detail){await run('INSERT INTO audit(user_id,action,entity,entity_id,detail) VALUES(?,?,?,?,?)',actor.id,action,'contrato',id,JSON.stringify(detail));}
const contractSelect='SELECT k.*,c.name registered_name,c.seller_id registered_seller_id,u.name seller_name FROM active_contracts k LEFT JOIN customers c ON c.id=k.customer_id JOIN users u ON u.id=COALESCE(c.seller_id,k.seller_id)';
const contractView=row=>({...row,customer:row.registered_name||row.customer,seller_id:row.registered_seller_id||row.seller_id});
// The quick delivery confirmation records the volume independently of the scheduling status.
const deliveredFilter="status<>'cancelado' AND date<=? AND delivered_volume>0";
const deliveryOrder='ORDER BY date DESC,start DESC,id DESC';
const deliverySite=(seller,customer,address)=>JSON.stringify([seller,customerKey(customer),customerKey(address)]);
function latestContractDelivery(contract,deliveries,linkedContracts,worksBySite){
 const site=deliverySite(contract.seller_id,contract.customer,contract.address);
 const work=customerKey(contract.work_name);
 // Address matching also supports legacy contracts whose work title differs from the agenda.
 const requireWorkName=(worksBySite.get(site)?.size??0)>1;
 return deliveries.find(row=>linkedContracts.get(row.id)===contract.id||
   deliverySite(row.seller_id,row.customer,row.work)===site&&(!requireWorkName||customerKey(row.work_name)===work));
}
export async function readContract(id){
 const row=await one(contractSelect+' WHERE k.id=?',id);
 if(!row)fail('Contrato não encontrado.',404);return contractView(row);
}
export async function withContractWorkNames(rows){
 if(!rows.length)return rows;
 rows=rows.map(row=>({...row,work_name:row.work_name||row.before?.work_name||(()=>{try{return JSON.parse(row.before_json||'{}').work_name||'';}catch{return '';}})()}));
 const missing=rows.filter(row=>!row.work_name);
 if(!missing.length)return rows;
 const contracts=(await query(contractSelect+" WHERE k.status='ativo'")).map(contractView);
 if(!contracts.length)return rows;
 const byId=new Map(contracts.map(c=>[c.id,c])),key=r=>JSON.stringify([r.seller_id,customerKey(r.customer),customerKey(r.work)]),byWork=new Map();
 for(const c of contracts){const k=key({...c,work:c.address}),names=byWork.get(k)||new Set();names.add(c.work_name);byWork.set(k,names);}
 const ids=[...new Set(missing.map(row=>row.appointment_id??row.id).filter(Number.isSafeInteger))];
 const bookings=ids.length?await query('SELECT contract_id,appointment_id FROM contract_bookings WHERE appointment_id IN (SELECT value FROM json_each(?))',JSON.stringify(ids)):[];
 const linked=new Map(bookings.filter(b=>byId.has(b.contract_id)).map(b=>[b.appointment_id,byId.get(b.contract_id)]));
 return rows.map(row=>{const contract=linked.get(row.appointment_id??row.id),names=byWork.get(key(row));return {...row,work_name:row.work_name||(contract&&contract.seller_id===row.seller_id?contract.work_name:names?.size===1?[...names][0]:'')};});
}
async function editable(id,input){const row=await readContract(id);if(row.status!=='ativo')fail('Este contrato está encerrado.',409);if(Number(input.expected_version)!==row.version||input.expected_version===undefined)fail('O contrato foi atualizado. Abra novamente para conferir os dados.',409);return row;}
async function fields(b){
 let customerId=b.customer_id?Number(b.customer_id):null;if(customerId!==null&&(!Number.isInteger(customerId)||customerId<1))fail('Selecione um cliente válido.');
 let existing=customerId?await one('SELECT * FROM customers WHERE id=?',customerId):null;
 if(customerId&&!existing)fail('Cliente não encontrado.');
 const seller=Number(existing?.seller_id||b.seller_id);
 if(!await one("SELECT id FROM users WHERE id=? AND role='vendedor' AND active=1 AND status='aprovado'",seller))fail('Selecione um vendedor ativo.');
 if(!existing){existing=await one('SELECT * FROM customers WHERE seller_id=? AND name_key=?',seller,customerKey(b.customer));if(existing)customerId=existing.id;}
 const piece=text(b.last_piece||'','a última peça',200,true),lastDate=day(b.last_date,true),volume=b.last_volume===''||b.last_volume===undefined||b.last_volume===null?null:volumeValue(b.last_volume,'Último volume entregue',0,Infinity);
 if(volume!==null&&(!Number.isFinite(volume)||volume<0))fail('Volume inválido.');if(lastDate>contractToday())fail('A última concretagem não pode estar no futuro.');if(Boolean(piece)!==Boolean(lastDate))fail('Preencha a última peça e sua data juntas, ou deixe ambas vazias.');
 return {customer_id:customerId,customer:customerName(existing?.name||text(b.customer,'o nome do cliente',200)),seller_id:seller,work_name:text(b.work_name,'o nome da obra',200),address:text(b.address,'o endereço da obra').toLocaleUpperCase('pt-BR'),...contactFields(b,existing||{}),next_contact:day(b.next_contact),last_piece:piece,last_date:lastDate,last_volume:volume};
}
async function contact(id,b,u){
 const notes=text(b.contact_notes,'a observação da conversa',2000),next=day(b.next_contact),today=contractToday();if(next<today)fail('Escolha hoje ou uma próxima data para o novo contato.');
 const result=await run('INSERT INTO contract_contacts(contract_id,actor_id,contact_date,notes,next_contact,created_at) VALUES(?,?,?,?,?,?)',id,u.id,today,notes,next,new Date().toISOString());
 await run('UPDATE active_contracts SET next_contact=?,version=version+1 WHERE id=?',next,id);await log(u,'registrar contato',id,{contact_id:Number(result.lastInsertRowid),notes,next_contact:next});return Number(result.lastInsertRowid);
}
export async function createContractAppointments(id,b,u,createAppointment,occurrences){
 const old=await editable(id,b),contactId=await contact(id,b,u),ids=[];
 for(const occurrence of occurrences){
  const appointmentId=await createAppointment({...b,...occurrence,customer:old.customer,work:old.address,work_name:old.work_name,seller_id:old.seller_id,contact_name:old.contact_name,contact_phone:old.contact_phone},u),appointment=await one('SELECT * FROM appointments WHERE id=?',appointmentId);
  await run('INSERT INTO contract_bookings(contract_id,contact_id,appointment_id,actor_id,booked_at,snapshot_json) VALUES(?,?,?,?,?,?)',id,contactId,appointmentId,u.id,new Date().toISOString(),JSON.stringify({...appointment,work_name:old.work_name,seller_name:old.seller_name}));await log(u,'agendar contrato',id,{appointment_id:appointmentId,contact_id:contactId});ids.push(appointmentId);
 }
 const customer=await one('SELECT id FROM customers WHERE seller_id=? AND name_key=?',old.seller_id,customerKey(old.customer));if(customer)await run('UPDATE active_contracts SET customer_id=? WHERE id=?',customer.id,id);
 return ids;
}
async function customerReport(id){
 const contract=await readContract(id);
 const appointments=(await query('SELECT a.*,p.name pump_name FROM appointments a LEFT JOIN pumps p ON p.id=a.pump_id WHERE a.seller_id=? ORDER BY a.date,a.start,a.id',contract.seller_id)).filter(a=>customerKey(a.customer)===customerKey(contract.customer));
 const ids=new Set(appointments.map(a=>a.id)),events=(await query('SELECT e.*,u.name actor_name FROM appointment_events e LEFT JOIN users u ON u.id=e.actor_id WHERE e.seller_id=? ORDER BY e.created_at DESC,e.id DESC',contract.seller_id)).filter(e=>ids.has(e.appointment_id));
 return {customer:contract.customer,seller_id:contract.seller_id,seller_name:contract.seller_name,appointments:await withContractWorkNames(appointments),events:await withContractWorkNames(events),totals:{scheduled:appointments.length,rescheduled:events.filter(e=>e.kind==='remarcado').length,cancelled:events.filter(e=>e.kind==='cancelado').length,currently_cancelled:appointments.filter(a=>a.status==='cancelado').length,planned:appointments.reduce((n,a)=>n+a.planned_volume,0),active_planned:appointments.filter(a=>a.status!=='cancelado').reduce((n,a)=>n+a.planned_volume,0),delivered:appointments.reduce((n,a)=>n+(a.delivered_volume||0),0),missing:appointments.filter(a=>a.delivered_volume===null).length}};
}
export async function contractsApi({path,method,url,u,body,createAppointment}){
 if(!['programador','gerente','controlador','gerente_concresuper'].includes(u.role))fail('Sem permissão para contratos ativos.',403);
 if(path==='/api/contracts/customer-info'&&method==='GET'){
  const customer=await one('SELECT * FROM customers WHERE id=?',Number(url.searchParams.get('id')));if(!customer)fail('Cliente não encontrado.',404);
  const [appointments,works]=await Promise.all([
   query(`SELECT * FROM appointments WHERE seller_id=? AND ${deliveredFilter} ${deliveryOrder}`,customer.seller_id,contractToday()),
   customerWorks(customer.id,u)
  ]);
  return {customer,works,addresses:[...new Set(works.map(work=>work.address))],completed:appointments.filter(a=>customerKey(a.customer)===customer.name_key)};
 }
 if(path==='/api/contracts/report'&&method==='GET'){
  const date=day(url.searchParams.get('date'));
  const rows=await query(`SELECT b.*,a.date current_date,a.start current_start,a.status current_status,c.contact_date,c.notes contact_notes,u.name actor_name FROM contract_bookings b JOIN contract_contacts c ON c.id=b.contact_id JOIN appointments a ON a.id=b.appointment_id JOIN users u ON u.id=b.actor_id WHERE c.contact_date=? ORDER BY b.booked_at,b.id`,date);
  return {date,rows:rows.map(row=>({...JSON.parse(row.snapshot_json),...row,snapshot_json:undefined}))};
 }
 if(path==='/api/contracts'&&method==='GET'){
  const status=url.searchParams.get('status')||'ativo';if(!['ativo','encerrado'].includes(status))fail('Filtro inválido.');
  const rows=(await query(contractSelect+' WHERE k.status=? ORDER BY k.next_contact,k.id',status)).map(contractView);
  if(!rows.length)return rows;
  const today=contractToday();
  const sellers=[...new Set(rows.map(row=>row.seller_id))];
  const [delivered,linked,works]=await Promise.all([
   query(`SELECT id,seller_id,customer,work,work_name,date,piece,delivered_volume FROM appointments WHERE ${deliveredFilter} ${deliveryOrder}`,today),
   query('SELECT contract_id,appointment_id FROM contract_bookings'),
   query("SELECT DISTINCT seller_id,customer,work,work_name FROM appointments WHERE work_name<>'' AND seller_id IN (SELECT value FROM json_each(?))",JSON.stringify(sellers))
  ]);
  const linkedContracts=new Map(linked.map(row=>[row.appointment_id,row.contract_id]));
  const worksBySite=new Map();
  for(const row of works){
   const site=deliverySite(row.seller_id,row.customer,row.work),names=worksBySite.get(site)??new Set();
   names.add(customerKey(row.work_name));worksBySite.set(site,names);
  }
  for(const row of rows){
   const last=latestContractDelivery(row,delivered,linkedContracts,worksBySite);
   if(last&&last.date>=row.last_date){row.last_piece=last.piece;row.last_date=last.date;row.last_volume=last.delivered_volume;}
   row.due=row.next_contact<=today&&row.status==='ativo';
  }
  return rows;
 }
 if(path==='/api/contracts'&&method==='POST')return transaction(async()=>{
  const data=await fields(await body());
  if(!data.customer_id){
   await saveCustomer({customer:data.customer,work:data.address,work_name:data.work_name,contact_name:data.contact_name,contact_phone:data.contact_phone,gravel:'',resistance:'',piece:data.last_piece,planned_volume:0,duration:120,type:'bomba'},data.seller_id);
   data.customer_id=(await one('SELECT id FROM customers WHERE seller_id=? AND name_key=?',data.seller_id,customerKey(data.customer))).id;
  }
  const keys=Object.keys(data),result=await run(`INSERT INTO active_contracts(${keys.join(',')},created_by) VALUES(${keys.map(()=>'?').join(',')},?)`,...Object.values(data),u.id),id=Number(result.lastInsertRowid);await log(u,'criar contrato',id,data);return {id};
 });
 const match=path.match(/^\/api\/contracts\/(\d+)(?:\/(contacts|bookings|close|customer-report))?$/);if(!match)fail('Recurso não encontrado.',404);const id=Number(match[1]),action=match[2];
 if(method==='GET'&&action==='customer-report')return customerReport(id);
 if(method==='GET'&&!action){const row=await readContract(id);return {...row,contacts:await query('SELECT c.*,u.name actor_name FROM contract_contacts c JOIN users u ON u.id=c.actor_id WHERE contract_id=? ORDER BY c.id DESC',id),bookings:await query('SELECT a.*,b.booked_at,p.name pump_name FROM contract_bookings b JOIN appointments a ON a.id=b.appointment_id LEFT JOIN pumps p ON p.id=a.pump_id WHERE b.contract_id=? ORDER BY b.id DESC',id)};}
 if(method==='POST'||method==='PATCH')return transaction(async()=>{
  const b=await body(),old=await editable(id,b);
  if(action==='contacts'&&method==='POST')return {id:await contact(id,b,u)};
  if(action==='close'&&method==='POST'){const reason=text(b.reason,'o motivo de encerramento',1000);await run("UPDATE active_contracts SET status='encerrado',closed_at=?,closed_by=?,close_reason=?,version=version+1 WHERE id=?",new Date().toISOString(),u.id,reason,id);await log(u,'encerrar contrato',id,{reason});return {ok:true};}
  if(action==='bookings'&&method==='POST'){
   const contactId=await contact(id,b,u),appointmentId=await createAppointment({...b,customer:old.customer,work:old.address,work_name:old.work_name,seller_id:old.seller_id,contact_name:old.contact_name,contact_phone:old.contact_phone},u),appointment=await one('SELECT * FROM appointments WHERE id=?',appointmentId);
   const customer=await one('SELECT id FROM customers WHERE seller_id=? AND name_key=?',old.seller_id,customerKey(old.customer));if(customer)await run('UPDATE active_contracts SET customer_id=? WHERE id=?',customer.id,id);
   await run('INSERT INTO contract_bookings(contract_id,contact_id,appointment_id,actor_id,booked_at,snapshot_json) VALUES(?,?,?,?,?,?)',id,contactId,appointmentId,u.id,new Date().toISOString(),JSON.stringify({...appointment,work_name:old.work_name,seller_name:old.seller_name}));await log(u,'agendar contrato',id,{appointment_id:appointmentId,contact_id:contactId});return {id:appointmentId};
  }
  if(!action&&method==='PATCH'){const data=await fields(b);await run(`UPDATE active_contracts SET ${Object.keys(data).map(k=>k+'=?').join(',')},version=version+1 WHERE id=?`,...Object.values(data),id);await log(u,'editar contrato',id,{before:old,after:data});return {ok:true};}
  fail('Operação inválida.',405);
 });
 fail('Operação inválida.',405);
}
