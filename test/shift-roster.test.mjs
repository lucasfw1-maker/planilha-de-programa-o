import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {createClient} from '@libsql/client';
import {migrateShiftRoster} from '../shift-roster-migration.mjs';
import {shiftDay,shiftStepTime} from '../shift-roster.mjs';
const dir=mkdtempSync(join(tmpdir(),'shift-tests-')),password='Escala-Teste-2026!',today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),add=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10),day=add(today,1);let server,base,admin,logistics,manager,director,maintenance,seller,engineering,lab,driver1,driver2,op,helper,extra,crew,crew2,cb1,cb2,cbOther,pump,pump2,work,job,scheduleId;
async function req(path,cookie=admin,method='GET',data){const response=await fetch(base+'/api'+path,{method,headers:{...(cookie?{cookie}:{}),...(data?{'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined});return {status:response.status,body:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};}
async function ok(path,method='GET',data,cookie=admin){const r=await req(path,cookie,method,data);assert.equal(r.status,200,JSON.stringify(r.body));return r.body;}
const scale=(date=day,patch={})=>({date,branch:'pacaembu',expected_revision:0,base_time:'07:00',drivers:[{driver_id:driver1,cb_id:cb1,time:'07:00',manual_time:false,notes:'Retirar concreto'},{driver_id:driver2,cb_id:null,time:'07:10',notes:'Apoio no pátio'}],pumps:[{pump_id:pump,crew_id:crew,time:'07:00',appointment_id:date===day?work:null,notes:'Conferir mangotes'}],notes:'Orientações da unidade',...patch});
before(async()=>{server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0',DB_PATH:join(dir,'db.sqlite')},stdio:['ignore','pipe','pipe']});base=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Servidor não iniciou')),20000);server.stdout.on('data',s=>{const m=String(s).match(/porta (\d+)/);if(m){clearTimeout(timer);resolve('http://127.0.0.1:'+m[1]);}});server.once('error',reject);});admin=(await req('/bootstrap',null,'POST',{name:'Admin Escala',username:'admin.escala',password})).cookie;for(const [username,role] of [['manager','gerente'],['director','gerente_concresuper'],['logistics','controlador'],['maintenance','manutencao'],['seller','vendedor'],['engineering','engenharia'],['lab','laboratorista']]){await ok('/users','POST',{name:username,username,password,role});const login=await req('/login',null,'POST',{username,password}),changed=await req('/change-password',login.cookie,'POST',{currentPassword:password,newPassword:password+'Pessoal'});if(username==='manager')manager=changed.cookie;if(username==='director')director=changed.cookie;if(username==='logistics')logistics=changed.cookie;if(username==='maintenance')maintenance=changed.cookie;if(username==='seller')seller=changed.cookie;if(username==='engineering')engineering=changed.cookie;if(username==='lab')lab=changed.cookie;}
 driver1=(await ok('/shifts/drivers','POST',{name:'Ana Motorista'})).id;driver2=(await ok('/shifts/drivers','POST',{name:'Bruno Motorista'})).id;
 op=(await ok('/shifts/workers','POST',{name:'Carlos Operador',role:'operador'})).id;helper=(await ok('/shifts/workers','POST',{name:'Daniel Ajudante',role:'ajudante'})).id;extra=(await ok('/shifts/workers','POST',{name:'Eduardo Apoio',role:'ambos'})).id;crew=(await ok('/shifts/crews','POST',{name:'Equipe 01',operator_id:op,helper_id:helper,extra_id:extra})).id;crew2=(await ok('/shifts/crews','POST',{name:'Equipe 02',operator_id:extra,helper_id:helper})).id;
 cb1=(await ok('/equipment-maintenance/equipment','POST',{code:'1',capacity_m3:9,branch:'pacaembu'})).id;cb2=(await ok('/equipment-maintenance/equipment','POST',{code:'2',capacity_m3:9,branch:'pacaembu'})).id;cbOther=(await ok('/equipment-maintenance/equipment','POST',{code:'3',capacity_m3:9,branch:'aeroporto'})).id;pump=(await ok('/pumps','POST',{name:'BL 01',branch:'pacaembu'})).id;pump2=(await ok('/pumps','POST',{name:'BL 02',branch:'pacaembu'})).id;
 const user=(await ok('/users')).find(u=>u.username==='seller');work=(await ok('/appointments','POST',{customer:'Cliente da Escala',work_name:'Residencial Teste',work:'Rua Teste, 123',date:day,start:'07:00',duration:60,type:'bomba',pump_id:pump,seller_id:user.id,planned_volume:30,gravel:'Brita 0',resistance:'30 MPa',slump:'12 ± 2',piece:'Laje',contact_name:'Cliente',contact_phone:'45999999999'})).id;
});
after(()=>{server?.kill();rmSync(dir,{recursive:true,force:true});});
test('datas e sequência de dez minutos validam viradas e não ultrapassam meia-noite',()=>{assert.equal(shiftStepTime('07:00'),'07:10');assert.equal(shiftStepTime('07:50'),'08:00');assert.throws(()=>shiftStepTime('23:55'));assert.equal(shiftDay('2028-02-29'),'2028-02-29');assert.throws(()=>shiftDay('2026-02-30'));});
test('logística e gestão consultam escalas; vendedores, manutenção e laboratório não acessam',async()=>{for(const who of [admin,manager,director,logistics])assert.equal((await req('/shifts/context?date='+day+'&branch=pacaembu',who)).status,200);for(const who of [seller,maintenance,engineering,lab]){assert.equal((await req('/shifts/context?date='+day+'&branch=pacaembu',who)).status,403);assert.equal((await req('/shifts',who,'POST',scale())).status,403);}assert.equal((await req('/shifts/workers',logistics,'POST',{name:'Não autorizado',role:'operador'})).status,403);assert.equal((await req('/shifts/drivers',logistics,'POST',{name:'Não autorizado'})).status,403);});
test('Gerência cadastra funções e equipes com terceira pessoa opcional e nomes sem duplicidade',async()=>{const r=await ok('/shifts/registries');assert.equal(r.drivers.length,2);assert.equal(r.crews.find(c=>c.id===crew).extra_name,'Eduardo Apoio');assert.equal(r.crews.find(c=>c.id===crew2).extra_id,null);assert.equal((await req('/shifts/crews',admin,'POST',{name:'Repetida',operator_id:op,helper_id:op})).status,400);assert.equal((await req('/shifts/crews',admin,'POST',{name:'Funções erradas',operator_id:helper,helper_id:op})).status,400);assert.equal((await req('/shifts/drivers',admin,'POST',{name:'ANA MOTORISTA'})).status,409);const meta=await ok('/laboratory/meta');assert(meta.drivers.some(d=>d.id===driver1));});
test('contexto seleciona somente obras da data/filial e equipe habitual permanece salva',async()=>{await ok('/shifts/pump-defaults/'+pump,'POST',{crew_id:crew});const c=await ok('/shifts/context?date='+day+'&branch=pacaembu');assert.equal(c.works.length,1);assert.equal(c.works[0].id,work);assert.equal(c.pump_defaults.find(p=>p.pump_id===pump).crew_id,crew);assert(!c.cbs.some(c=>c.id===cbOther));assert.equal((await ok('/shifts/context?date='+add(day,1)+'&branch=pacaembu')).works.length,0);});
test('salvar resolve nomes/endereço no servidor, aceita Sem CB e mantém versões históricas',async()=>{const created=await ok('/shifts','POST',scale(day,{drivers:scale().drivers.map(d=>({...d,driver_name:'Forjado',cb_code:'Forjado'}))}),logistics);scheduleId=created.id;assert.equal(created.revision,1);assert.equal(created.drivers[0].driver_name,'Ana Motorista');assert.equal(created.drivers[0].cb_code,'CB•01');assert.equal(created.drivers[1].cb_code,'Sem CB');assert.equal(created.pumps[0].customer,'CLIENTE DA ESCALA');assert.equal(created.pumps[0].seller_name,'seller');assert(created.pumps[0].seller_id);assert.equal(created.pumps[0].address,'RUA TESTE, 123');assert.equal(created.pumps[0].extra_name,'Eduardo Apoio');assert.equal((await req('/shifts',logistics,'POST',scale())).status,409);const revised=await ok('/shifts','POST',scale(day,{expected_revision:1,notes:'Versão revisada',drivers:[{...scale().drivers[0],time:'08:00',manual_time:true},scale().drivers[1]]}),logistics);assert.equal(revised.revision,2);const original=await ok('/shifts/'+scheduleId+'?version=1');assert.equal(original.drivers[0].time,'07:00');assert.equal(original.notes,'Orientações da unidade');const latest=await ok('/shifts/'+scheduleId);assert.equal(latest.drivers[0].time,'08:00');assert.equal(latest.versions.length,2);assert.equal((await ok('/shifts?from='+day+'&to='+day+'&branch=pacaembu')).length,1);});
test('CB habitual considera frequência dos dias salvos sem contar revisões como usos extras',async()=>{await ok('/shifts','POST',scale(add(day,1),{pumps:[],drivers:[{driver_id:driver1,cb_id:cb2,time:'07:00'}]}));await ok('/shifts','POST',scale(add(day,2),{pumps:[],drivers:[{driver_id:driver1,cb_id:cb2,time:'07:00'}]}));const c=await ok('/shifts/context?date='+add(day,3)+'&branch=pacaembu');assert.equal(c.driver_defaults[driver1],cb2);assert.equal(c.pump_defaults.find(p=>p.pump_id===pump).crew_id,crew);});
test('impede CB duplicado, equipe duplicada e obra em data/bomba incompatível',async()=>{const target=add(day,4);assert.equal((await req('/shifts',admin,'POST',scale(target,{drivers:[{driver_id:driver1,cb_id:cb1,time:'07:00'},{driver_id:driver2,cb_id:cb1,time:'07:10'}],pumps:[]}))).status,409);assert.equal((await req('/shifts',admin,'POST',scale(target,{pumps:[{pump_id:pump,crew_id:crew,time:'07:00',appointment_id:work}]}))).status,409);assert.equal((await req('/shifts',admin,'POST',scale(target,{pumps:[{pump_id:pump,crew_id:crew,time:'07:00'},{pump_id:pump2,crew_id:crew2,time:'07:10'}]}))).status,409);assert.equal((await req('/shifts',admin,'POST',scale(target,{drivers:[{driver_id:driver1,cb_id:cbOther,time:'07:00'}],pumps:[]}))).status,409);});
test('manutenção confirmada fica indisponível na data e é revalidada ao salvar; negociação não bloqueia',async()=>{const target=add(day,5);job=await ok('/equipment-maintenance/requests','POST',{equipment_type:'cb',cb_id:cb1,starts_at:target+'T08:00',ends_at:target+'T18:00',reason:'Revisão do CB'},maintenance);let a=await ok('/shifts/availability?date='+target+'&branch=pacaembu');assert.equal(a.cbs.find(c=>c.id===cb1).available,true);const approved=await ok('/equipment-maintenance/requests/'+job.id+'/accept','POST',{side:'logistics',expected_revision:job.revision,note:'Aceito'},logistics);assert.equal(approved.status,'confirmado');a=await ok('/shifts/availability?date='+target+'&branch=pacaembu');assert.equal(a.cbs.find(c=>c.id===cb1).available,false);const bad=await req('/shifts',logistics,'POST',scale(target,{pumps:[]}));assert.equal(bad.status,409);assert.match(bad.body.error,/manutenção/);const good=await ok('/shifts','POST',scale(target,{pumps:[],drivers:[{driver_id:driver1,cb_id:null,time:'07:00',notes:'Outra atividade'}]}),logistics);assert.equal(good.drivers[0].cb_code,'Sem CB');const tomorrow=await ok('/shifts/availability?date='+add(target,1)+'&branch=pacaembu');assert.equal(tomorrow.cbs.find(c=>c.id===cb1).available,true);});
test('renomear equipe, cliente ou motorista não altera a versão salva',async()=>{const r=await ok('/shifts/registries'),driver=r.drivers.find(d=>d.id===driver1);await ok('/shifts/drivers/'+driver1,'PATCH',{name:'Ana Motorista Atualizada',active:1,expected_name:driver.name,expected_active:driver.active});const c=r.crews.find(c=>c.id===crew);await ok('/shifts/crews/'+crew,'PATCH',{...c,name:'Equipe Atualizada',expected_revision:c.revision});const saved=await ok('/shifts/'+scheduleId+'?version=1');assert.equal(saved.drivers[0].driver_name,'Ana Motorista');assert.equal(saved.pumps[0].crew_name,'Equipe 01');assert.equal((await req('/shifts/crews/'+crew,admin,'PATCH',{...c,name:'Concorrência',expected_revision:c.revision})).status,409);});

test('editar escala antiga não troca a equipe habitual de uma data mais recente',async()=>{const newer=await ok('/shifts','POST',scale(add(day,12),{drivers:[],pumps:[{pump_id:pump,crew_id:crew2,time:'07:00'}]}));assert.equal((await ok('/shifts/context?date='+add(day,13)+'&branch=pacaembu')).pump_defaults.find(p=>p.pump_id===pump).crew_id,crew2);await ok('/shifts','POST',scale(day,{expected_revision:2,notes:'Somente corrigir observação antiga'}));assert.equal((await ok('/shifts/context?date='+add(day,13)+'&branch=pacaembu')).pump_defaults.find(p=>p.pump_id===pump).crew_id,crew2);assert.equal(newer.pumps[0].crew_id,crew2);});
test('não duplica motorista nem integrantes entre filiais na mesma data',async()=>{const target=add(day,15);await ok('/shifts','POST',scale(target,{branch:'aeroporto',drivers:[{driver_id:driver1,cb_id:cbOther,time:'07:00'}],pumps:[]}));assert.equal((await req('/shifts',admin,'POST',scale(target,{drivers:[{driver_id:driver1,cb_id:null,time:'07:00'}],pumps:[]}))).status,409);const otherPump=(await ok('/pumps','POST',{name:'BL AEROPORTO',branch:'aeroporto'})).id;await ok('/shifts','POST',scale(add(target,1),{branch:'aeroporto',drivers:[],pumps:[{pump_id:otherPump,crew_id:crew2,time:'07:00'}]}));assert.equal((await req('/shifts',admin,'POST',scale(add(target,1),{drivers:[],pumps:[{pump_id:pump,crew_id:crew,time:'07:00'}]}))).status,409);});
test('pessoa inativa invalida equipe para novas escalas, mas histórico continua íntegro',async()=>{const r=await ok('/shifts/registries'),person=r.workers.find(w=>w.id===extra);await ok('/shifts/workers/'+extra,'PATCH',{name:person.name,role:person.role,active:0,expected_revision:person.revision});assert.equal((await req('/shifts',admin,'POST',scale(add(day,20)))).status,400);const team=(await ok('/shifts/registries')).crews.find(c=>c.id===crew);await ok('/shifts/crews/'+crew,'PATCH',{...team,active:0,expected_revision:team.revision});assert.equal((await ok('/shifts/'+scheduleId+'?version=1')).pumps[0].extra_name,'Eduardo Apoio');});


test('CBs e bombas geram documentos, observações e versões independentes na mesma data',async()=>{
 const date=add(day,25),team=(await ok('/shifts/crews','POST',{name:'Equipe Documentos Separados',operator_id:op,helper_id:helper})).id;
 const cb=await ok('/shifts','POST',scale(date,{kind:'cb',pumps:[],notes:'Somente motoristas'}));assert.equal(cb.kind,'cb');assert.equal(cb.revision,1);assert.equal(cb.pumps.length,0);assert.equal(cb.drivers.length,2);
 const bomba=await ok('/shifts','POST',scale(date,{kind:'bomba',drivers:[],pumps:[{pump_id:pump,crew_id:team,time:'07:00'}],notes:'Somente bombas'}));assert.equal(bomba.id,cb.id);assert.equal(bomba.revision,1);assert.equal(bomba.drivers.length,0);assert.equal(bomba.pumps.length,1);
 const savedCb=await ok('/shifts/'+cb.id+'?kind=cb'),savedPump=await ok('/shifts/'+cb.id+'?kind=bomba');assert.equal(savedCb.notes,'Somente motoristas');assert.equal(savedPump.notes,'Somente bombas');assert.equal(savedCb.versions.length,1);assert.equal(savedPump.versions.length,1);
 const edited=await ok('/shifts','POST',scale(date,{kind:'cb',expected_revision:1,pumps:[],notes:'Motoristas revisados'}));assert.equal(edited.revision,2);
 const unchanged=await ok('/shifts/'+cb.id+'?kind=bomba');assert.equal(unchanged.notes,'Somente bombas');assert.equal(unchanged.revision,1);assert.equal(unchanged.versions.length,1);
 await ok('/shifts','POST',scale(date,{kind:'bomba',expected_revision:1,drivers:[],pumps:[{pump_id:pump,crew_id:team,time:'08:00'}],notes:'Bombas revisadas'}));
 assert.equal((await ok('/shifts/'+cb.id+'?kind=cb&version=1')).notes,'Somente motoristas');assert.equal((await ok('/shifts/'+cb.id+'?kind=cb')).notes,'Motoristas revisados');assert.equal((await ok('/shifts/'+cb.id+'?kind=bomba')).revision,2);
 assert.equal((await req('/shifts',admin,'POST',scale(date,{kind:'cb',expected_revision:1,pumps:[]}))).status,409);
 const cards=(await ok('/shifts/cards?branch=pacaembu')).filter(r=>r.date===date);assert.equal(cards.length,2);assert.deepEqual(cards.map(c=>c.kind).sort(),['bomba','cb']);assert.equal(cards.find(c=>c.kind==='cb').count,2);assert.equal(cards.find(c=>c.kind==='bomba').count,1);
 const ctx=await ok('/shifts/context?date='+date+'&branch=pacaembu&kind=cb');assert.equal(ctx.saved_revision,2);assert.equal(ctx.saved.pumps.length,0);assert.equal((await ok('/shifts/availability?date='+date+'&branch=pacaembu&kind=bomba')).saved_revision,2);
});
test('escalas anteriores continuam acessíveis em cards e prévias separados sem reescrever versões',async()=>{
 const cb=await ok('/shifts/'+scheduleId+'?kind=cb&version=1'),pumpDoc=await ok('/shifts/'+scheduleId+'?kind=bomba&version=1');assert.equal(cb.pumps.length,0);assert.equal(cb.drivers[0].driver_name,'Ana Motorista');assert.equal(pumpDoc.drivers.length,0);assert.equal(pumpDoc.pumps[0].crew_name,'Equipe 01');
 const list=await ok('/shifts?from='+day+'&to='+day+'&branch=pacaembu&kind=cb');assert.equal(list.length,1);assert.equal(list[0].kind,'cb');
});

test('seleciona operador e ajudante individualmente sem exigir cadastro manual de equipe',async()=>{
 const people=await ok('/shifts/registries'),person=people.workers.find(w=>w.id===extra);await ok('/shifts/workers/'+extra,'PATCH',{name:person.name,role:'ajudante',active:1,expected_revision:person.revision});
 await ok('/shifts/pump-defaults/'+pump2,'POST',{operator_id:op,helper_id:helper,extra_id:extra});
 const date=add(day,30),ctx=await ok('/shifts/context?date='+date+'&branch=pacaembu&kind=bomba'),habitual=ctx.crews.find(c=>c.id===ctx.pump_defaults.find(v=>v.pump_id===pump2).crew_id);assert.equal(habitual.operator_id,op);assert.equal(habitual.helper_id,helper);assert.equal(habitual.extra_id,extra);
 const saved=await ok('/shifts','POST',scale(date,{kind:'bomba',drivers:[],pumps:[{pump_id:pump2,operator_id:op,helper_id:helper,extra_id:extra,time:'07:00'}]}));assert.equal(saved.pumps[0].operator_name,'Carlos Operador');assert.equal(saved.pumps[0].helper_name,'Daniel Ajudante');assert.equal(saved.pumps[0].extra_name,'Eduardo Apoio');
 const updated=await ok('/shifts','POST',scale(date,{kind:'bomba',expected_revision:1,drivers:[],pumps:[{pump_id:pump2,operator_id:op,helper_id:helper,extra_id:null,time:'07:00'}]}));assert.equal(updated.pumps[0].extra_id,null);assert.equal((await ok('/shifts/'+saved.id+'?kind=bomba&version=1')).pumps[0].extra_name,'Eduardo Apoio');
 assert.equal((await req('/shifts',admin,'POST',scale(add(date,1),{kind:'bomba',drivers:[],pumps:[{pump_id:pump2,operator_id:helper,helper_id:op,time:'07:00'}]}))).status,400);
});

test('BL aceita operador sem ajudante na composição habitual e na escala, inclusive em duas bombas',async()=>{
 const date=add(day,34),secondOperator=(await ok('/shifts/workers','POST',{name:'Operador da segunda lança',role:'operador'})).id;
 const bm=(await ok('/pumps','POST',{name:'BM 34',branch:'pacaembu'})).id;
 const solo={operator_id:op,helper_id:null};
 await ok('/shifts/pump-defaults/'+pump,'POST',solo);
 const registry=await ok('/shifts/registries');
 const crewId=registry.pump_defaults.find(row=>row.pump_id===pump).crew_id;
 const soloCrew=registry.crews.find(row=>row.id===crewId);
 assert.equal(soloCrew.helper_id,null);
 assert.equal(soloCrew.available,true);
 await ok('/shifts/pump-defaults/'+pump,'POST',{crew_id:crewId});
 for(const composition of [solo,{crew_id:crewId}]){
  const result=await req('/shifts/pump-defaults/'+bm,admin,'POST',composition);
  assert.equal(result.status,400);
  assert.match(result.body.error,/ajudante/);
  assert.equal((await req('/shifts',admin,'POST',scale(date,{kind:'bomba',drivers:[],pumps:[{pump_id:bm,time:'07:00',...composition}]}))).status,400);
 }
 const invalidExtra=await req('/shifts/pump-defaults/'+pump,admin,'POST',{...solo,extra_id:op});
 assert.equal(invalidExtra.status,400);
 const saved=await ok('/shifts','POST',scale(date,{kind:'bomba',drivers:[],pumps:[
  {pump_id:pump,crew_id:crewId,time:'07:00'},
  {pump_id:pump2,operator_id:secondOperator,time:'07:10',extra_id:helper}
 ]}));
 const report=await ok('/shifts/'+saved.id+'?kind=bomba');
 assert.deepEqual(report.pumps.map(row=>[row.operator_id,row.helper_id,row.helper_name,row.extra_id]),[[op,null,'',null],[secondOperator,null,'',helper]]);
 const oldReport=await ok('/shifts/'+scheduleId+'?kind=bomba&version=1');
 assert.equal(oldReport.pumps[0].helper_name,'Daniel Ajudante');
});

test('bomba locada entra na escala sem equipe e preserva essa condição no relatório',async()=>{
 const date=add(day,85);
 const rented=(await ok('/pumps','POST',{name:'BM Locada 85',branch:'pacaembu',rented:true})).id;
 const payload=(pump_id,composition={},expected_revision=0)=>scale(date,{
  kind:'bomba',expected_revision,drivers:[],pumps:[{pump_id,time:'07:00',...composition}]
 });
 const context=await ok('/shifts/context?date='+date+'&branch=pacaembu&kind=bomba');
 assert.equal(context.pumps.find(p=>p.id===rented).rented,1);
 assert.equal(context.pumps.find(p=>p.id===pump).rented,0);
 assert.equal((await req('/shifts',admin,'POST',payload(pump,{rented:true}))).status,400);
 assert.equal((await req('/shifts',admin,'POST',payload(rented,{helper_id:helper}))).status,400);

 const saved=await ok('/shifts','POST',payload(rented,{operator_id:null,helper_id:null}),logistics);
 const row=saved.pumps[0];
 assert.equal(row.rented,true);
 assert.deepEqual([row.crew_id,row.operator_id,row.helper_id,row.extra_id],[null,null,null,null]);
 assert(!(await ok('/shifts/registries')).pump_defaults.some(item=>item.pump_id===rented));

 const staffed=await ok('/shifts','POST',payload(rented,{operator_id:op},1));
 assert.equal(staffed.pumps[0].operator_id,op);
 const unstaffed=await ok('/shifts','POST',payload(rented,{},2));
 assert.equal(unstaffed.pumps[0].crew_id,null);
 assert.equal((await ok('/shifts/registries')).pump_defaults.find(item=>item.pump_id===rented).crew_id,staffed.pumps[0].crew_id);

 await ok('/pumps/'+rented,'PATCH',{rented:false});
 assert.equal((await ok('/shifts/availability?date='+date+'&branch=pacaembu&kind=bomba')).pumps.find(p=>p.id===rented).rented,0);
 assert.equal((await req('/shifts',admin,'POST',payload(rented,{},3))).status,400);
 const oldReport=await ok('/shifts/'+saved.id+'?kind=bomba&version=1');
 assert.equal(oldReport.pumps[0].rented,true);
 assert.equal(oldReport.pumps[0].operator_name,'');
});

test('migra composições antigas com ajudante obrigatório preservando IDs e vínculos',async()=>{
 const client=createClient({url:'file::memory:'});
 try{
  await client.executeMultiple(`PRAGMA foreign_keys=ON;
   CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
   INSERT INTO settings VALUES('shift_roster_v1','1');
   CREATE TABLE users(id INTEGER PRIMARY KEY);
   CREATE TABLE pumps(id INTEGER PRIMARY KEY);
   CREATE TABLE shift_workers(id INTEGER PRIMARY KEY);
   CREATE TABLE shift_crews(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,name_key TEXT NOT NULL UNIQUE,
    operator_id INTEGER NOT NULL REFERENCES shift_workers(id),helper_id INTEGER NOT NULL REFERENCES shift_workers(id),
    extra_id INTEGER REFERENCES shift_workers(id),active INTEGER NOT NULL DEFAULT 1,revision INTEGER NOT NULL DEFAULT 0,
    created_by INTEGER NOT NULL REFERENCES users(id));
   CREATE TABLE shift_pump_defaults(pump_id INTEGER PRIMARY KEY REFERENCES pumps(id),crew_id INTEGER NOT NULL REFERENCES shift_crews(id),
    updated_by INTEGER NOT NULL REFERENCES users(id),updated_at TEXT NOT NULL,effective_date TEXT NOT NULL DEFAULT '');
   INSERT INTO users VALUES(1);
   INSERT INTO pumps VALUES(1);
   INSERT INTO shift_workers VALUES(1),(2);
   INSERT INTO shift_crews VALUES(5,'Equipe antiga','equipe antiga',1,2,NULL,1,3,1);
   UPDATE sqlite_sequence SET seq=41 WHERE name='shift_crews';
   INSERT INTO shift_pump_defaults VALUES(1,5,1,'2026-10-01T10:00:00Z','2026-10-01');`);
  await migrateShiftRoster(client);
  await migrateShiftRoster(client);
  assert.deepEqual(Array.from((await client.execute('SELECT id,helper_id,revision FROM shift_crews')).rows[0]),[5,2,3]);
  assert.deepEqual(Array.from((await client.execute('SELECT crew_id,effective_date FROM shift_pump_defaults')).rows[0]),[5,'2026-10-01']);
  assert.equal((await client.execute('PRAGMA foreign_key_check')).rows.length,0);
  const created=await client.execute("INSERT INTO shift_crews(name,name_key,operator_id,created_by) VALUES('Só operador','so operador',1,1)");
  assert.equal(Number(created.lastInsertRowid),42);
  await assert.rejects(client.execute('UPDATE shift_pump_defaults SET crew_id=999'));
 }finally{client.close();}
});


test('salvamentos concorrentes de tipos diferentes não se sobrescrevem',async()=>{
 const date=add(day,35),cb=scale(date,{kind:'cb',pumps:[],notes:'CB concorrente'}),pumpBody=scale(date,{kind:'bomba',drivers:[],pumps:[{pump_id:pump2,operator_id:op,helper_id:helper,time:'07:00'}],notes:'Bomba concorrente'}),responses=await Promise.all([req('/shifts',admin,'POST',cb),req('/shifts',admin,'POST',pumpBody)]);assert.deepEqual(responses.map(r=>r.status),[200,200]);const id=responses[0].body.id;assert.equal((await ok('/shifts/'+id+'?kind=cb')).notes,'CB concorrente');assert.equal((await ok('/shifts/'+id+'?kind=bomba')).notes,'Bomba concorrente');
});
test('gerar motoristas não revalida nem altera o documento de bombas salvo separadamente',async()=>{
 const date=add(day,40),saved=await ok('/shifts','POST',scale(date,{kind:'bomba',drivers:[],pumps:[{pump_id:pump2,operator_id:op,helper_id:helper,time:'07:00'}],notes:'Bombas preservadas'}));const maintenanceJob=await ok('/equipment-maintenance/requests','POST',{equipment_type:'bomba',pump_id:pump2,starts_at:date+'T06:00',ends_at:date+'T18:00',reason:'Manutenção posterior à escala'},maintenance);await ok('/equipment-maintenance/requests/'+maintenanceJob.id+'/accept','POST',{side:'logistics',expected_revision:maintenanceJob.revision},logistics);assert.equal((await ok('/shifts/availability?date='+date+'&branch=pacaembu&kind=bomba')).pumps.find(p=>p.id===pump2).available,false);await ok('/shifts','POST',scale(date,{kind:'cb',pumps:[],notes:'Motoristas livres para gerar'}));const original=await ok('/shifts/'+saved.id+'?kind=bomba');assert.equal(original.revision,1);assert.equal(original.notes,'Bombas preservadas');
});

test('sem filtro mostra equipamentos e obras de todas as filiais, preserva cards antigos e bloqueia manutenção',async()=>{
 const date=add(day,50),remote=(await ok('/pumps','POST',{name:'BL CONSULTA GERAL',branch:'aeroporto'})).id;
 const sellerId=(await ok('/users')).find(u=>u.username==='seller').id;
 const appointment=(await ok('/appointments','POST',{customer:'Cliente de outra filial',work_name:'Obra Geral',work:'Rua Integração, 50',date,start:'07:00',duration:60,type:'bomba',pump_id:remote,seller_id:sellerId,planned_volume:30,gravel:'1+0',resistance:'30',piece:'Laje'})).id;
 const ctx=await ok('/shifts/context?date='+date+'&branch=pacaembu&kind=bomba&all=1');assert(ctx.pumps.some(p=>p.id===remote));assert(ctx.cbs.some(c=>c.id===cbOther));assert(ctx.works.some(w=>w.id===appointment));
 const saved=await ok('/shifts','POST',scale(date,{kind:'bomba',all_equipment:true,drivers:[],pumps:[{pump_id:remote,operator_id:op,helper_id:helper,time:'07:00',appointment_id:appointment}]}));assert.equal(saved.all_equipment,true);assert.equal(saved.pumps[0].address,'RUA INTEGRAÇÃO, 50');
 const historic=await ok('/shifts/cards?all=1');assert(historic.some(c=>c.branch==='aeroporto'));assert(historic.some(c=>c.id===saved.id&&c.all_equipment));
 assert((await ok('/shifts?from='+day+'&to='+add(day,60)+'&kind=cb&all=1')).some(c=>c.branch==='aeroporto'));
 const blockedDate=add(date,1),job=await ok('/equipment-maintenance/requests','POST',{equipment_type:'cb',cb_id:cbOther,starts_at:blockedDate+'T06:00',ends_at:blockedDate+'T18:00',reason:'Revisão em consulta geral'},maintenance);await ok('/equipment-maintenance/requests/'+job.id+'/accept','POST',{side:'logistics',expected_revision:job.revision},logistics);
 assert.equal((await ok('/shifts/availability?date='+blockedDate+'&branch=pacaembu&kind=cb&all=1')).cbs.find(c=>c.id===cbOther).available,false);
 assert.equal((await req('/shifts',admin,'POST',scale(blockedDate,{kind:'cb',all_equipment:true,pumps:[],drivers:[{driver_id:driver1,cb_id:cbOther,time:'07:00'}]}))).status,409);
 const free=await ok('/shifts','POST',scale(add(date,2),{kind:'cb',all_equipment:true,pumps:[],drivers:[{driver_id:driver1,cb_id:cbOther,time:'07:00'}]}));assert.equal(free.drivers[0].cb_id,cbOther);
 const productionDate=add(date,2);let fleet=(await ok('/fleet?from='+productionDate+'&to='+productionDate)).days[0];assert.equal(fleet.trucks,1);assert.equal(fleet.roster_applied,true);const laterJob=await ok('/equipment-maintenance/requests','POST',{equipment_type:'cb',cb_id:cbOther,starts_at:productionDate+'T08:00',ends_at:productionDate+'T18:00',reason:'Revisão após escala salva'},maintenance);await ok('/equipment-maintenance/requests/'+laterJob.id+'/accept','POST',{side:'logistics',expected_revision:laterJob.revision},logistics);fleet=(await ok('/fleet?from='+productionDate+'&to='+productionDate)).days[0];assert.equal(fleet.trucks,0);assert.equal(fleet.scheduled_maintenance_trucks,1);
 assert.equal((await req('/shifts',admin,'POST',scale(add(date,2),{branch:'aeroporto',kind:'cb',all_equipment:true,pumps:[],drivers:[{driver_id:driver2,cb_id:cbOther,time:'07:00'}]}))).status,409);
});

test('escala de bombas considera só inícios antes de 12h e ignora manutenção exclusiva da tarde',async()=>{
 const date=add(day,60),sellerId=(await ok('/users')).find(u=>u.username==='seller').id;
 const create=start=>ok('/appointments','POST',{customer:'Obra '+start,work_name:'Obra manhã',work:'Rua teste',date,start,duration:30,type:'bomba',pump_id:pump,seller_id:sellerId,planned_volume:20,gravel:'1+0',resistance:'30',piece:'Laje'});
 const morning=await create('11:00'),noon=await create('12:00'),afternoon=await create('13:30');
 const proposal=await ok('/equipment-maintenance/requests','POST',{equipment_type:'bomba',pump_id:pump,starts_at:date+'T15:00',ends_at:date+'T17:00',reason:'Revisão da tarde'},maintenance);await ok('/equipment-maintenance/requests/'+proposal.id+'/accept','POST',{side:'logistics',expected_revision:proposal.revision,note:'Conferido'},logistics);
 const context=await ok('/shifts/context?date='+date+'&branch=pacaembu&kind=bomba');assert.deepEqual(context.works.map(w=>w.id),[morning.id]);assert.equal(context.pumps.find(p=>p.id===pump).available,true);
 const morningOperator=(await ok('/shifts/workers','POST',{name:'Operador manhã independente',role:'operador'})).id,morningHelper=(await ok('/shifts/workers','POST',{name:'Ajudante manhã independente',role:'ajudante'})).id,morningCrew=(await ok('/shifts/crews','POST',{name:'Equipe manhã independente',operator_id:morningOperator,helper_id:morningHelper})).id;
 const payload=scale(date,{kind:'bomba',drivers:[],pumps:[{pump_id:pump,crew_id:morningCrew,time:'11:30',appointment_id:morning.id}]});
 for(const id of [noon.id,afternoon.id]){const r=await req('/shifts',logistics,'POST',{...payload,pumps:[{...payload.pumps[0],appointment_id:id}]});assert.equal(r.status,409,JSON.stringify(r.body));assert.match(r.body.error,/12h/);}
 const late=await req('/shifts',logistics,'POST',{...payload,pumps:[{...payload.pumps[0],time:'13:00'}]});assert.equal(late.status,400);assert.match(late.body.error,/manhã/);
 const saved=await ok('/shifts','POST',payload,logistics);assert.equal(saved.pumps[0].appointment_id,morning.id);
});

test('preferências iniciais sugerem equipamento e operador sem criar uma escala',async()=>{
 const date=add(day,80);
 const driver=(await ok('/shifts/drivers','POST',{name:'Motorista da preferência inicial'})).id;
 const second=(await ok('/shifts/drivers','POST',{name:'Motorista da preferência concorrente'})).id;
 const otherBranch=(await ok('/shifts/drivers','POST',{name:'Motorista da preferência fora da filial'})).id;
 const preferred=(await ok('/equipment-maintenance/equipment','POST',{code:'901',capacity_m3:9,branch:'pacaembu'})).id;
 const claimed=(await ok('/equipment-maintenance/equipment','POST',{code:'902',capacity_m3:9,branch:'pacaembu'})).id;
 const bm=(await ok('/pumps','POST',{name:'BM 990',branch:'pacaembu'})).id;
 const key='shift_initial_assignments';
 const prefs={
  driverCbs:{[driver]:preferred,[second]:claimed,[otherBranch]:cbOther},
  pumpOperators:{[bm]:op,[pump2]:helper}
 };
 const client=createClient({url:pathToFileURL(join(dir,'db.sqlite')).href});
 try{
  await client.execute({sql:'INSERT INTO settings(key,value) VALUES(?,?)',args:[key,JSON.stringify(prefs)]});
  const contextPath='/shifts/context?date='+date+'&branch=pacaembu';
  const initial=await ok(contextPath);
  assert.equal(initial.saved,null);
  assert.equal(initial.saved_id,null);
  assert.equal(initial.driver_defaults[driver],preferred);
  assert.equal(initial.driver_defaults[second],claimed);
  assert.equal(initial.driver_defaults[otherBranch]??null,null);
  assert.deepEqual(initial.pump_operator_defaults,{[bm]:op});
  const registry=await ok('/shifts/registries');
  assert.deepEqual(registry.pump_operator_defaults,{[bm]:op});
  assert(!registry.pump_defaults.some(row=>row.pump_id===bm));
  assert.deepEqual(await ok('/shifts?from='+date+'&to='+date+'&branch=pacaembu'),[]);

  await ok('/shifts','POST',scale(add(date,-1),{
   kind:'cb',pumps:[],drivers:[{driver_id:driver,cb_id:claimed,time:'07:00'}]
  }));
  const inferred=await ok(contextPath);
  assert.equal(inferred.driver_defaults[driver],claimed);
  assert.equal(inferred.driver_defaults[second]??null,null);
  assert.equal(inferred.saved,null);

  const incomplete=await req('/shifts/pump-defaults/'+bm,admin,'POST',{operator_id:op});
  assert.equal(incomplete.status,400);
  assert.match(incomplete.body.error,/ajudante/);
  const schedule=await req('/shifts',admin,'POST',scale(date,{
   kind:'bomba',drivers:[],pumps:[{pump_id:bm,operator_id:op,time:'07:00'}]
  }));
  assert.equal(schedule.status,400);
  assert.match(schedule.body.error,/ajudante/);
  assert.deepEqual(await ok('/shifts?from='+date+'&to='+date+'&branch=pacaembu'),[]);
 }finally{
  await client.execute({sql:'DELETE FROM settings WHERE key=?',args:[key]});
  client.close();
 }
});
