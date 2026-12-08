import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';

const password='Apenas-um-teste-2026!';
const personalPassword='Senha-pessoal-de-teste-2026!';
const photo='data:image/jpeg;base64,/9j/2Q==';
const cities=['cascavel','toledo','marechal','guaira','palotina','matelandia'];

async function start(dbPath,multiUnit) {
  const localDatabases=Object.fromEntries(cities.slice(1).map(unit=>[unit.toUpperCase()+'_TURSO_DATABASE_URL','']));
  const child=spawn(process.execPath,['server.mjs'],{
    env:{...process.env,...localDatabases,NODE_ENV:'test',TURSO_DATABASE_URL:'',TURSO_AUTH_TOKEN:'',VERCEL:'',STORAGE_BACKEND:'',ADMIN_SETUP_TOKEN:'',APP_ORIGIN:'',
      DB_PATH:dbPath,PORT:'0',HOST:'127.0.0.1',CONCRESUPER_PRODUCTION:'true',CONCRESUPER_MULTI_UNIT:multiUnit?'true':''},
    stdio:['ignore','pipe','pipe']
  });
  let stderr='';
  child.stderr.on('data',chunk=>stderr+=chunk);
  const stopped=once(child,'exit');
  const port=await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>{child.kill();reject(new Error('Servidor não iniciou. '+stderr));},15000);
    child.once('exit',code=>{clearTimeout(timeout);reject(new Error('Servidor encerrou com '+code+'. '+stderr));});
    child.stdout.on('data',chunk=>{
      const match=String(chunk).match(/iniciada na porta (\d+)/);
      if(match){clearTimeout(timeout);resolve(Number(match[1]));}
    });
  });
  return {
    async request(path,{method='GET',body,cookie,unit}={}){
      const response=await fetch('http://127.0.0.1:'+port+'/api'+path,{
        method,headers:{...(cookie?{Cookie:cookie}:{}),...(unit?{'X-ConcretLog-Unit':unit}:{}),...(body?{'Content-Type':'application/json'}:{})},
        body:body?JSON.stringify(body):undefined
      });
      const data=response.headers.get('content-type')?.includes('application/json')?await response.json():Buffer.from(await response.arrayBuffer());
      return {status:response.status,data,cookie:response.headers.get('set-cookie')?.split(';')[0]};
    },
    async stop(){child.kill();await stopped;}
  };
}

test('seis unidades mantêm dados e cadastros separados e preservam o acesso do Programador existente',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'concretlog-multi-unit-'));
  const dbPath=join(dir,'cascavel.sqlite');
  let server=await start(dbPath,false);
  try {
    async function ok(path,options) {
      const result=await server.request(path,options);
      assert.equal(result.status,200,JSON.stringify(result.data));
      return result;
    }
    const bootstrap=await ok('/bootstrap',{method:'POST',body:{name:'Programador Teste',username:'programador.teste',password}});
    const admin=bootstrap.cookie;
    await ok('/profile/photo',{method:'PATCH',body:{image:photo},cookie:admin});
    const basePump=await ok('/pumps',{method:'POST',body:{name:'Bomba de Cascavel',branch:'aeroporto'},cookie:admin});
    await server.stop();
    server=await start(dbPath,true);

    const session=(await ok('/session',{cookie:admin,unit:'toledo'})).data;
    assert.equal(session.user.id,bootstrap.data.user.id);
    assert.equal(session.unitId,'toledo');
    assert.deepEqual(session.units.map(({id})=>id),cities);
    const meta=(await ok('/meta',{cookie:admin,unit:'toledo'})).data;
    assert.deepEqual(meta.pumps,[]);
    assert.match(meta.branch,/Toledo/);
    assert(meta.profiles.some(row=>row.id===session.user.id&&row.version));
    const image=await ok('/profile-photo/'+session.user.id+'?unit=toledo',{cookie:admin});
    assert.deepEqual(image.data,Buffer.from('/9j/2Q==','base64'));

    const otherPump=await ok('/pumps',{method:'POST',body:{name:'Bomba de Toledo',branch:'pacaembu'},cookie:admin,unit:'toledo'});
    assert.equal(otherPump.data.id,basePump.data.id);
    assert.deepEqual((await ok('/meta',{cookie:admin,unit:'cascavel'})).data.pumps.map(({name,branch})=>({name,branch})),[{name:'Bomba de Cascavel',branch:'aeroporto'}]);
    assert.deepEqual((await ok('/meta',{cookie:admin,unit:'toledo'})).data.pumps.map(({name})=>name),['Bomba de Toledo']);

    await ok('/shifts/drivers',{method:'POST',body:{name:'Motorista de Guaíra'},cookie:admin,unit:'guaira'});
    await ok('/shifts/workers',{method:'POST',body:{name:'Operador de Guaíra',role:'operador'},cookie:admin,unit:'guaira'});
    const registry=(await ok('/shifts/registries',{cookie:admin,unit:'guaira'})).data;
    assert.deepEqual(registry.drivers.map(row=>row.name),['Motorista de Guaíra']);
    assert.deepEqual(registry.workers.map(row=>row.name),['Operador de Guaíra']);
    assert.deepEqual((await ok('/shifts/registries',{cookie:admin,unit:'toledo'})).data.drivers,[]);

    await ok('/production',{method:'PATCH',body:{month:'2026-12',volume:18},cookie:admin,unit:'palotina'});
    assert.equal((await ok('/production?month=2026-12',{cookie:admin,unit:'palotina'})).data.target,18);
    assert.equal((await ok('/production?month=2026-12',{cookie:admin,unit:'cascavel'})).data.target,null);

    async function addAccount(role,unitId) {
      const username=role+'.teste';
      const created=await ok('/users',{method:'POST',body:{name:role+' teste',username,password,role,unitId},cookie:admin,unit:unitId});
      const signed=await ok('/login',{method:'POST',body:{username,password,unitId}});
      const changed=await ok('/change-password',{method:'POST',cookie:signed.cookie,unit:unitId,body:{currentPassword:password,newPassword:personalPassword}});
      return {id:created.data.id,cookie:changed.cookie};
    }
    const seller=await addAccount('vendedor','toledo');
    assert.deepEqual((await ok('/session',{cookie:seller.cookie})).data.units.map(({id})=>id),['toledo']);
    await ok('/users/'+seller.id+'/photo',{method:'PATCH',body:{image:photo},cookie:admin,unit:'toledo'});
    await ok('/signup',{method:'POST',body:{name:'Acesso pendente',username:'vendedor.pendente',password,unitId:'palotina'}});
    const team=(await ok('/users',{cookie:admin,unit:'cascavel'})).data;
    assert.deepEqual(team,(await ok('/users',{cookie:admin,unit:'toledo'})).data);
    const toledoSeller=team.find(row=>row.id===seller.id);
    assert.equal(toledoSeller.unitId,'toledo');
    assert.match(toledoSeller.photoVersion,/^[a-f0-9]{24}$/);
    assert(team.some(row=>row.unitId==='palotina'&&row.status==='pendente'&&row.photoVersion===null));
    const teamPhoto='/users/'+seller.id+'/photo';
    assert.deepEqual((await ok(teamPhoto,{cookie:admin,unit:'cascavel'})).data,Buffer.from('/9j/2Q==','base64'));
    assert.equal((await server.request('/users',{cookie:seller.cookie,unit:'toledo'})).status,403);
    assert.equal((await server.request(teamPhoto,{cookie:seller.cookie,unit:'toledo'})).status,403);
    assert.equal((await server.request('/profile-photo/'+seller.id+'?unit=cascavel',{cookie:admin})).status,404);
    assert.equal((await server.request('/meta',{cookie:seller.cookie,unit:'cascavel'})).status,403);
    assert.equal((await server.request('/appointments/1/seller-photo?unit=cascavel',{cookie:seller.cookie})).status,403);
    assert.equal((await server.request('/login',{method:'POST',body:{username:'vendedor.teste',password:personalPassword,unitId:'cascavel'}})).status,403);
    assert.equal((await ok('/meta',{cookie:admin,unit:'cascavel'})).data.sellers.some(row=>row.id===seller.id),false);
    assert.equal((await ok('/meta',{cookie:admin,unit:'toledo'})).data.sellers.some(row=>row.id===seller.id),true);
    await ok('/presence?unit=toledo',{method:'POST',body:{client_id:'teste-presenca-1234',online:true},cookie:seller.cookie});
    assert((await ok('/presence',{cookie:admin,unit:'toledo'})).data.users.some(row=>row.id===seller.id));
    assert(!(await ok('/presence',{cookie:admin,unit:'cascavel'})).data.users.some(row=>row.id===seller.id));

    for(const role of ['gerente','gerente_concresuper','controlador','manutencao']){
      const account=await addAccount(role,'cascavel');
      assert.equal((await server.request('/users',{cookie:account.cookie,unit:'cascavel'})).status,403);
      assert.equal((await server.request(teamPhoto,{cookie:account.cookie,unit:'cascavel'})).status,403);
      const selected=(await ok('/session',{cookie:account.cookie,unit:'matelandia'})).data;
      assert.deepEqual(selected.units.map(({id})=>id),cities);
      assert.equal(selected.unitId,'matelandia');
      assert.match((await ok('/meta',{cookie:account.cookie,unit:'matelandia'})).data.branch,/Matelândia/);
    }
    const move=await ok('/users/'+seller.id,{method:'PATCH',body:{role:'vendedor',status:'aprovado',unitId:'marechal'},cookie:admin,unit:'toledo'});
    assert.equal(move.data.ok,true);
    assert.equal((await server.request('/meta',{cookie:seller.cookie,unit:'toledo'})).status,401);
    assert((await ok('/meta',{cookie:admin,unit:'marechal'})).data.sellers.some(row=>row.id===seller.id));
    assert(!(await ok('/meta',{cookie:admin,unit:'toledo'})).data.sellers.some(row=>row.id===seller.id));
  } finally {
    await server.stop();
    await rm(dir,{recursive:true,force:true});
  }
});

test('excluir um usuário encerra o acesso e libera o login sem perder o histórico em outra unidade',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'concretlog-remove-account-'));
  const server=await start(join(dir,'cascavel.sqlite'),true);
  try {
    async function ok(path,options) {
      const result=await server.request(path,options);
      assert.equal(result.status,200,JSON.stringify(result.data));
      return result;
    }
    const admin=await ok('/bootstrap',{method:'POST',body:{name:'Programador Teste',username:'programador.teste',password}});
    const cookie=admin.cookie,username='vendedor.teste';
    const account={name:'Vendedor original',username,password,role:'vendedor',unitId:'toledo'};
    const created=await ok('/users',{cookie,unit:'toledo',method:'POST',body:account});
    const id=created.data.id,path='/users/'+id,day='2027-02-03';
    await ok('/appointments',{cookie,unit:'toledo',method:'POST',body:{
      customer:'Concreto Teste',work_name:'Obra Teste',work:'Rua Exemplo, 42',date:day,start:'07:00',duration:60,type:'convencional',
      planned_volume:20,gravel:'1+0',resistance:'30 MPa',piece:'Laje',seller_id:id
    }});
    await ok(path+'/photo',{cookie,unit:'toledo',method:'PATCH',body:{image:photo}});
    assert.equal((await server.request(path,{cookie,unit:'cascavel',method:'DELETE'})).status,404);
    assert.equal((await server.request('/users/'+admin.data.user.id,{cookie,unit:'toledo',method:'DELETE'})).status,403);

    await ok(path,{cookie,unit:'toledo',method:'PATCH',body:{role:'vendedor',status:'aprovado',unitId:'marechal'}});
    const signed=await ok('/login',{method:'POST',body:{username,password,unitId:'marechal'}});
    const seller=await ok('/change-password',{cookie:signed.cookie,unit:'marechal',method:'POST',body:{currentPassword:password,newPassword:personalPassword}});
    await ok('/presence',{cookie:seller.cookie,unit:'marechal',method:'POST',body:{client_id:'teste-presenca-1234',online:true}});
    assert.equal((await server.request(path,{cookie:seller.cookie,unit:'marechal',method:'DELETE'})).status,403);

    const removal={cookie,unit:'marechal',method:'DELETE'};
    await ok(path,removal);
    await ok(path,removal);
    assert.equal((await server.request('/meta',{cookie:seller.cookie,unit:'marechal'})).status,401);
    assert.equal((await server.request('/login',{method:'POST',body:{username,password:personalPassword,unitId:'marechal'}})).status,401);
    assert(!(await ok('/users',{cookie,unit:'marechal'})).data.some(user=>user.id===id));
    assert(!(await ok('/presence',{cookie,unit:'marechal'})).data.users.some(user=>user.id===id));
    assert.equal((await server.request(path+'/photo',{cookie,unit:'marechal',method:'PATCH',body:{image:photo}})).status,404);
    assert.equal((await server.request(path,{cookie,unit:'marechal',method:'PATCH',body:{role:'vendedor',status:'aprovado'}})).status,404);
    const {data:logs}=await ok('/audit',{cookie,unit:'marechal'});
    assert.equal(logs.filter(row=>row.action==='excluir'&&row.entity==='usuario'&&row.entity_id===id).length,1);

    const replacement=await ok('/users',{cookie,unit:'toledo',method:'POST',body:{...account,name:'Novo vendedor'}});
    assert.notEqual(replacement.data.id,id);
    const {data:meta}=await ok('/meta',{cookie,unit:'toledo'});
    assert.deepEqual(meta.sellers.map(({id,name})=>({id,name})),[{id:replacement.data.id,name:'Novo vendedor'}]);
    const {data:report}=await ok('/report?from='+day+'&to='+day,{cookie,unit:'toledo'});
    assert.deepEqual(report.map(({seller_id,seller_name})=>({seller_id,seller_name})),[{seller_id:id,seller_name:account.name}]);
  } finally {
    await server.stop();
    await rm(dir,{recursive:true,force:true});
  }
});

test('relatório e indicadores consolidam somente as filiais autorizadas e mantêm a meta de cada uma',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'concretlog-multi-production-'));
  const server=await start(join(dir,'cascavel.sqlite'),true);
  try {
    async function ok(path,options) {
      const result=await server.request(path,options);
      assert.equal(result.status,200,JSON.stringify(result.data));
      return result;
    }
    const bootstrap=await ok('/bootstrap',{method:'POST',body:{name:'Programador Teste',username:'programador.teste',password}});
    const cookie=bootstrap.cookie;
    const month='2027-01',day=month+'-08';
    const monthly='/production/report?month='+month+'&reference='+month+'-19&basis=mon_fri';
    const [cascavel,toledo]=await Promise.all(['cascavel','toledo'].map(unit=>ok('/users',{
      cookie,method:'POST',unit,body:{name:'Vendedor Teste',username:'vendedor.'+unit,password,role:'vendedor',unitId:unit}
    })));
    async function booking(unit,seller,customer,start,planned,delivered,status='confirmado'){
      const result=await ok('/appointments',{cookie,unit,method:'POST',body:{
        customer,work_name:'Obra Teste',work:'Rua Exemplo, 42',date:day,start,duration:60,type:'convencional',
        planned_volume:planned,gravel:'1+0',resistance:'30 MPa',piece:'Laje',seller_id:seller.data.id
      }});
      if(delivered!==null)await ok('/appointments/'+result.data.id,{cookie,unit,method:'PATCH',body:{delivered_volume:delivered,status,reason:'Cancelamento de teste'}});
    }
    await booking('cascavel',cascavel,'Concreto Cascavel','07:00',30,20);
    await booking('cascavel',cascavel,'Concreto cancelado','10:00',40,5,'cancelado');
    await booking('toledo',toledo,'Concreto Toledo','07:00',60,null);
    await booking('toledo',toledo,'Concreto entregue','10:00',10,15,'concluido');
    const shiftDate=month+'-15';
    for(const [unit,customer] of [['cascavel','CONCRETO CASCAVEL'],['toledo','CONCRETO TOLEDO']]){
      const agenda=(await ok('/appointments?from='+day+'&to='+day,{cookie,unit})).data;
      assert(agenda.some(row=>row.customer===customer));
      assert(agenda.every(row=>row.seller_id===(unit==='cascavel'?cascavel:toledo).data.id));
      const standardReport=(await ok('/report?from='+day+'&to='+day,{cookie,unit})).data;
      assert(standardReport.some(row=>row.customer===customer));
      assert(standardReport.every(row=>row.seller_id===(unit==='cascavel'?cascavel:toledo).data.id));
      const driver=await ok('/shifts/drivers',{cookie,unit,method:'POST',body:{name:'Motorista '+unit}});
      await ok('/shifts',{cookie,unit,method:'POST',body:{
        date:shiftDate,branch:'pacaembu',expected_revision:0,drivers:[{driver_id:driver.data.id,cb_id:null,time:'07:00'}],pumps:[]
      }});
    }
    for(const unit of ['cascavel','toledo']){
      const shifts=(await ok('/shifts?from='+shiftDate+'&to='+shiftDate+'&branch=pacaembu',{cookie,unit})).data;
      assert.equal(shifts.length,1);
      const saved=(await ok('/shifts/'+shifts[0].id,{cookie,unit})).data;
      assert.equal(saved.drivers[0].driver_name,'Motorista '+unit);
    }
    await ok('/production',{cookie,unit:'cascavel',method:'PATCH',body:{month,volume:100}});
    await ok('/production',{cookie,unit:'toledo',method:'PATCH',body:{month,volume:200}});
    await ok('/fleet',{cookie,unit:'cascavel',method:'PATCH',body:{date:day,trucks:3}});
    await ok('/fleet',{cookie,unit:'toledo',method:'PATCH',body:{date:day,trucks:5}});

    const {production,fleet}=(await ok(monthly+'&units=cascavel,toledo',{cookie,unit:'guaira'})).data;
    assert.deepEqual(production.units.map(unit=>unit.id),['cascavel','toledo']);
    assert.equal(production.target,300);
    assert.equal(production.programmed,100);
    assert.equal(production.delivered,40);
    assert.equal(production.works,3);
    assert.equal(production.missing,1);
    assert.equal(production.days_remaining,9);
    assert.equal(production.required_programming_daily,200/9);
    assert.equal(production.required_delivery_daily,260/9);
    assert.equal(production.daily.find(row=>row.date===day).informed,3);
    assert.equal(fleet.days.find(row=>row.date===day).trucks,8);
    assert.deepEqual(production.sellers.map(row=>[row.name,row.unit_id]),[['Vendedor Teste','toledo'],['Vendedor Teste','cascavel']]);

    const byDefault=(await ok(monthly,{cookie,unit:'toledo'})).data;
    assert.deepEqual(byDefault.production.units.map(unit=>unit.id),['toledo']);
    assert.equal(byDefault.production.target,200);
    assert.equal(byDefault.production.programmed,70);
    const all=(await ok(monthly+'&units=all',{cookie})).data.production;
    assert.deepEqual(all.units.map(unit=>unit.id),cities);
    assert.equal(all.programmed,100);
    assert.equal(all.target,null);
    assert.equal(all.partial_target,300);
    assert.equal(all.required_delivery_daily,null);
    assert.deepEqual(all.units_without_target.map(unit=>unit.id),cities.slice(2));
    assert.equal((await server.request(monthly+'&units=toledo,toledo',{cookie})).status,400);
    assert.equal((await server.request(monthly+'&units=all,toledo',{cookie})).status,400);

    const summary=(await ok('/production/units?month='+month,{cookie})).data.units;
    assert.deepEqual(summary.map(unit=>unit.id),cities);
    assert.deepEqual(summary.slice(0,2).map(({target,programmed,delivered})=>({target,programmed,delivered})),[
      {target:100,programmed:30,delivered:25},
      {target:200,programmed:70,delivered:15}
    ]);
    assert.equal(summary[2].target,null);
    const seller=await ok('/login',{method:'POST',body:{username:'vendedor.toledo',password}});
    const session=await ok('/change-password',{cookie:seller.cookie,method:'POST',body:{currentPassword:password,newPassword:personalPassword}});
    assert.equal((await server.request(monthly+'&units=all',{cookie:session.cookie})).status,403);
    assert.equal((await server.request('/production/units?month='+month,{cookie:session.cookie})).status,403);
  } finally {
    await server.stop();
    await rm(dir,{recursive:true,force:true});
  }
});

test('novos perfis trocam de filial com permissões de gestão ou de consulta à programação',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'concretlog-multi-roles-'));
  const server=await start(join(dir,'cascavel.sqlite'),true);
  try {
    async function expect(path,options,status=200) {
      const result=await server.request(path,options);
      assert.equal(result.status,status,(options?.method||'GET')+' '+path+' '+JSON.stringify(result.data));
      return result;
    }
    const bootstrap=await expect('/bootstrap',{method:'POST',body:{name:'Programador Teste',username:'programador.perfis',password}});
    const admin=bootstrap.cookie;
    const unit='toledo',month='2027-03',day=month+'-05',range='?from='+day+'&to='+day;
    const seller=(await expect('/users',{cookie:admin,method:'POST',body:{
      name:'Vendedor dos testes de perfil',username:'vendedor.perfis',password,role:'vendedor',unitId:unit
    }})).data.id;
    const managementRoles=['supervisor_logistica','adm_comercial','gerente_producao'];
    const viewingRoles=['analista_manutencao','gerente_manutencao','supervisor_operacional'];
    const accounts=new Map();
    for(const role of [...managementRoles,...viewingRoles]) {
      const input={name:role,username:role+'.teste',password,role,unitId:'cascavel'};
      const created=await expect('/users',{cookie:admin,method:'POST',body:input});
      const login=await expect('/login',{method:'POST',body:{username:input.username,password,unitId:unit}});
      const {cookie}=await expect('/change-password',{cookie:login.cookie,unit,method:'POST',body:{
        currentPassword:password,newPassword:personalPassword
      }});
      const permissionRole=managementRoles.includes(role)?'gerente':'consulta_programacao';
      for(const selected of [unit,'matelandia']) {
        const {data:session}=await expect('/session',{cookie,unit:selected});
        assert.equal(session.user.id,created.data.id);
        assert.equal(session.user.role,role);
        assert.equal(session.user.permissionRole,permissionRole);
        assert.equal(session.unitId,selected);
        assert.deepEqual(session.units.map(item=>item.id),cities);
      }
      await expect('/users',{cookie,unit},403);
      accounts.set(role,cookie);
    }

    const bookings=[];
    for(const [index,role] of managementRoles.entries()) {
      const cookie=accounts.get(role);
      const {data:pump}=await expect('/pumps',{cookie,unit,method:'POST',body:{name:'BL 90'+index}});
      const {data:booking}=await expect('/appointments',{cookie,unit,method:'POST',body:{
        customer:'Cliente teste '+index,work_name:'Obra Teste',work:'Rua Exemplo, 42',date:day,start:String(7+index).padStart(2,'0')+':00',
        duration:60,type:'bomba',pump_id:pump.id,planned_volume:20,gravel:'1+0',resistance:'30 MPa',piece:'Laje',seller_id:seller
      }});
      bookings.push(booking.id);
      await expect('/shifts/drivers',{cookie,unit,method:'POST',body:{name:'Motorista teste '+index}});
      const volume=50+index;
      await expect('/production',{cookie,unit,method:'PATCH',body:{month,volume}});
      const {data:production}=await expect('/production?month='+month,{cookie,unit});
      assert.equal(production.target,volume);
    }
    const {data:program}=await expect('/pump-programs',{cookie:admin,unit,method:'POST',body:{
      date:day,pump_ids:null,token:'teste-perfis-programacao'
    }});
    assert.equal(program.ids.length,bookings.length);
    const presenceRole='adm_comercial';
    await expect('/presence',{cookie:accounts.get(presenceRole),unit,method:'POST',body:{
      client_id:'teste-presenca-perfis',online:true
    }});
    const {data:presence}=await expect('/presence',{cookie:admin,unit});
    assert(presence.users.some(row=>row.role===presenceRole));

    for(const role of viewingRoles) {
      const cookie=accounts.get(role);
      await expect('/meta',{cookie,unit});
      await expect('/agenda-version',{cookie,unit});
      const {data:appointments}=await expect('/appointments'+range,{cookie,unit});
      assert.deepEqual(appointments.map(row=>row.id),bookings);
      const {data:separate}=await expect('/appointments'+range,{cookie,unit:'cascavel'});
      assert.deepEqual(separate,[]);
      const {data:report}=await expect('/report'+range,{cookie,unit});
      assert.deepEqual(report.map(row=>row.id),bookings);
      for(const endpoint of ['/appointments/'+bookings[0]+'/history','/appointments/'+bookings[0]+'/seller-photo',
        '/presence','/customers','/shifts/registries','/production?month='+month,'/equipment-maintenance/report?all=1',
        '/pump-programs'+range,'/pump-programs/'+program.ids[0]]) {
        await expect(endpoint,{cookie,unit},403);
      }
      await expect('/appointments',{cookie,unit,method:'POST',body:{}},403);
      await expect('/appointments/'+bookings[0],{cookie,unit,method:'PATCH',body:{delivered_volume:20}},403);
      await expect('/production',{cookie,unit,method:'PATCH',body:{month,volume:400}},403);
      await expect('/pump-programs',{cookie,unit,method:'POST',body:{date:day,pump_ids:null,token:'teste-denegado-programacao'}},403);
    }
    const {data:adminSession}=await expect('/session',{cookie:admin,unit});
    assert.equal(adminSession.user.id,bootstrap.data.user.id);
    assert.equal(adminSession.user.role,'programador');
    const {data:allUsers}=await expect('/users',{cookie:admin,unit});
    for(const role of accounts.keys()) assert(allUsers.some(row=>row.username===role+'.teste'&&row.role===role));
  } finally {
    await server.stop();
    await rm(dir,{recursive:true,force:true});
  }
});

test('vendedor da Concresuper consulta a programação da própria filial sem acesso à ficha de outro vendedor',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'concretlog-seller-schedule-'));
  const server=await start(join(dir,'cascavel.sqlite'),true);
  try {
    async function expect(path,options,status=200) {
      const result=await server.request(path,options);
      assert.equal(result.status,status,(options?.method||'GET')+' '+path+' '+JSON.stringify(result.data));
      return result;
    }
    const {cookie:admin}=await expect('/bootstrap',{method:'POST',body:{
      name:'Programador Teste',username:'programador.agenda',password
    }});
    const unit='cascavel',otherUnit='toledo',date='2027-03-18',range='?from='+date+'&to='+date;
    async function addSeller(name,username,unitId) {
      const {data}=await expect('/users',{cookie:admin,unit:unitId,method:'POST',body:{name,username,password,role:'vendedor',unitId}});
      return data.id;
    }
    const primary=await addSeller('Vendedor da consulta','vendedor.consulta',unit);
    const colleague=await addSeller('Vendedor da mesma filial','vendedor.colega',unit);
    const remote=await addSeller('Vendedor de Toledo','vendedor.remoto',otherUnit);
    const {data:pump}=await expect('/pumps',{cookie:admin,unit,method:'POST',body:{name:'BM 790'}});
    async function addBooking(sellerId,location,customer,start,pumpId=null) {
      const {data}=await expect('/appointments',{cookie:admin,unit:location,method:'POST',body:{
        customer,work_name:'Obra da consulta',work:'Rua Exemplo, 42',date,start,duration:60,type:pumpId?'bomba':'convencional',
        pump_id:pumpId,planned_volume:24,load_capacity:8,gravel:'1+0',resistance:'30 MPa',piece:'Laje',slump:'12 ± 2',
        notes:'Observação interna',contact_name:'Contato interno',contact_phone:'45999999999',seller_id:sellerId
      }});
      return data.id;
    }
    const ownBooking=await addBooking(primary,unit,'Cliente da própria agenda','07:00');
    const otherBooking=await addBooking(colleague,unit,'Cliente de outro vendedor','09:00',pump.id);
    const canceled=await addBooking(colleague,unit,'Cliente cancelado','12:00');
    await addBooking(remote,otherUnit,'Cliente de Toledo','07:00');
    const otherPath='/appointments/'+otherBooking;
    const {data:information}=await expect(otherPath+'/information',{cookie:admin,unit,method:'PATCH',body:{
      expected_version:0,customer_code:'CLIENTE-TESTE',order_code:'PEDIDO-TESTE',order_item:'1'
    }});
    await expect(otherPath,{cookie:admin,unit,method:'PATCH',body:{status:'concluido',delivered_volume:19.5}});
    await expect('/appointments/'+canceled,{cookie:admin,unit,method:'PATCH',body:{status:'cancelado',reason:'Cancelamento de teste'}});

    const login=await expect('/login',{method:'POST',body:{username:'vendedor.consulta',password,unitId:unit}});
    const {cookie}=await expect('/change-password',{cookie:login.cookie,unit,method:'POST',body:{
      currentPassword:password,newPassword:personalPassword
    }});
    const {data:session}=await expect('/session',{cookie});
    assert.equal(session.user.canViewUnitSchedule,true);
    assert.deepEqual(session.units.map(row=>row.id),[unit]);

    const {data:agenda}=await expect('/appointments'+range,{cookie,unit});
    assert.deepEqual(agenda.map(row=>[row.id,row.own_booking]),[[ownBooking,true],[otherBooking,false]]);
    const [,other]=agenda;
    const displayFields=['customer','work_name','work','date','start','duration','type','pump_id','pump_name','seller_id',
      'seller_name','status','planned_volume','delivered_volume','load_capacity','trips','piece','resistance'];
    assert.deepEqual(displayFields.map(field=>other[field]),[
      'CLIENTE DE OUTRO VENDEDOR','Obra da consulta','RUA EXEMPLO, 42',date,'09:00',60,'bomba',pump.id,'BM 790',colleague,
      'Vendedor da mesma filial','concluido',24,19.5,8,3,'Laje','30 MPa'
    ]);
    for(const field of ['contact_name','contact_phone','customer_code','order_code','order_item','notes']) {
      assert(!Object.hasOwn(other,field),field+' exposto no agendamento de outro vendedor');
    }
    await expect('/appointments/'+ownBooking,{cookie,unit});
    await expect(otherPath,{cookie,unit},404);
    await expect(otherPath+'/history',{cookie,unit},404);
    await expect(otherPath+'/information',{cookie,unit,method:'PATCH',body:{
      expected_version:information.information_version,order_code:'ALTERACAO-NAO-AUTORIZADA'
    }},404);
    await expect(otherPath,{cookie,unit,method:'PATCH',body:{delivered_volume:24}},403);
    const {data:unchanged}=await expect(otherPath,{cookie:admin,unit});
    assert.equal(unchanged.delivered_volume,19.5);
    assert.equal(unchanged.order_code,'PEDIDO-TESTE');
    for(const sellerId of [0,colleague]) {
      const {data:report}=await expect('/report'+range+'&seller='+sellerId,{cookie,unit});
      assert.deepEqual(report.map(row=>row.id),[ownBooking]);
    }
    await expect('/appointments'+range,{cookie,unit:otherUnit},403);
    await expect('/report'+range,{cookie,unit:otherUnit},403);
  } finally {
    await server.stop();
    await rm(dir,{recursive:true,force:true});
  }
});

test('Balança Produção consulta a agenda da sua filial e gerencia somente escalas de CBs',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'concretlog-multi-balanca-'));
  const server=await start(join(dir,'cascavel.sqlite'),true);
  try {
    async function expect(path,options,status=200) {
      const result=await server.request(path,options);
      assert.equal(result.status,status,(options?.method||'GET')+' '+path+' '+JSON.stringify(result.data));
      return result;
    }
    const {cookie:admin}=await expect('/bootstrap',{method:'POST',body:{
      name:'Programador Teste',username:'programador.balanca',password
    }});
    const unit='toledo',otherUnit='cascavel',role='balanca_producao',username='balanca.teste',branch='pacaembu';
    const today=new Intl.DateTimeFormat('en-CA',{
      timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'
    }).format(new Date());
    const tomorrow=new Date(Date.parse(today+'T12:00:00Z')+86400000).toISOString().slice(0,10);
    const dateRange=(from,to=from)=>'?from='+from+'&to='+to;
    const {data:account}=await expect('/users',{cookie:admin,method:'POST',body:{
      name:'Balança Teste',username,password,role,unitId:unit
    }});
    async function addDelivery(location,day,customer) {
      const {data:seller}=await expect('/users',{cookie:admin,unit:location,method:'POST',body:{
        name:'Vendedor '+customer,username:'vendedor.'+customer.toLowerCase(),password,role:'vendedor',unitId:location
      }});
      const {data:booking}=await expect('/appointments',{cookie:admin,unit:location,method:'POST',body:{
        customer,work_name:'Obra da balança',work:'Rua Exemplo, 42',date:day,start:'07:00',duration:60,type:'convencional',
        planned_volume:24,gravel:'1+0',resistance:'30 MPa',piece:'Laje',seller_id:seller.id
      }});
      return booking.id;
    }
    const todayId=await addDelivery(unit,today,'Hoje');
    const tomorrowId=await addDelivery(unit,tomorrow,'Amanha');
    await addDelivery(otherUnit,tomorrow,'Outra');
    const manager={cookie:admin,unit,method:'POST'};
    const {data:driver}=await expect('/shifts/drivers',{...manager,body:{name:'Motorista dos CBs'}});
    const {data:cb}=await expect('/equipment-maintenance/equipment',{...manager,body:{code:'99',capacity_m3:9,branch}});
    const {data:pump}=await expect('/pumps',{...manager,body:{name:'BL 991',branch}});
    const {data:operator}=await expect('/shifts/workers',{...manager,body:{name:'Operador já escalado',role:'operador'}});
    const pumpRows=[{pump_id:pump.id,operator_id:operator.id,time:'07:00'}];
    const {data:pumpSchedule}=await expect('/shifts',{...manager,body:{
      date:tomorrow,branch,kind:'bomba',expected_revision:0,drivers:[],pumps:pumpRows,notes:'Bombas preservadas'
    }});
    const shiftPath='/shifts/'+pumpSchedule.id;

    const login=await expect('/login',{method:'POST',body:{username,password,unitId:unit}});
    assert.equal(login.data.user.mustChangePassword,true);
    await expect('/appointments'+dateRange(tomorrow),{cookie:login.cookie,unit},403);
    const {cookie}=await expect('/change-password',{cookie:login.cookie,unit,method:'POST',body:{
      currentPassword:password,newPassword:personalPassword
    }});
    await expect('/login',{method:'POST',body:{username,password:personalPassword,unitId:otherUnit}},403);
    const {data:session}=await expect('/session',{cookie});
    assert.equal(session.user.id,account.id);
    assert.equal(session.user.role,role);
    assert.equal(session.unitId,unit);
    assert.deepEqual(session.units.map(row=>row.id),[unit]);
    await expect('/meta',{cookie,unit});
    await expect('/agenda-version',{cookie,unit});
    const {data:agenda}=await expect('/appointments'+dateRange(today,tomorrow),{cookie,unit});
    assert.deepEqual(agenda.map(row=>row.id),[todayId,tomorrowId]);
    const {data:deliveryList}=await expect('/report'+dateRange(tomorrow),{cookie,unit});
    assert.deepEqual(deliveryList.map(row=>row.customer),['AMANHA']);
    assert.equal(deliveryList[0].planned_volume,24);
    for(const range of [dateRange(today),dateRange(today,tomorrow),dateRange(tomorrow,today)]) {
      await expect('/report'+range,{cookie,unit},403);
    }
    for(const route of ['/appointments'+dateRange(tomorrow),'/report'+dateRange(tomorrow)]) {
      await expect(route,{cookie,unit:otherUnit},403);
    }
    for(const route of ['/users','/customers','/shifts/registries','/appointments/'+tomorrowId]) {
      await expect(route,{cookie,unit},403);
    }
    await expect('/pumps',{cookie,unit,method:'POST',body:{name:'Bomba proibida'}},403);
    await expect('/shifts/drivers',{cookie,unit,method:'POST',body:{name:'Motorista proibido'}},403);
    await expect('/appointments/'+tomorrowId,{cookie,unit,method:'PATCH',body:{delivered_volume:24}},403);

    const dateQuery='?date='+tomorrow+'&branch='+branch;
    const context='/shifts/context'+dateQuery;
    const availability='/shifts/availability'+dateQuery;
    const cards='/shifts/cards?branch='+branch;
    const history='/shifts'+dateRange(tomorrow)+'&branch='+branch;
    const reads=[context,availability,cards,history,shiftPath+'?branch='+branch];
    for(const endpoint of reads) {
      await expect(endpoint,{cookie,unit},403);
      await expect(endpoint+'&kind=bomba',{cookie,unit},403);
    }
    await expect(context+'&kind=cb',{cookie,unit:otherUnit},403);
    const {data:draft}=await expect(context+'&kind=cb',{cookie,unit});
    const {data:available}=await expect(availability+'&kind=cb',{cookie,unit});
    assert(draft.drivers.some(row=>row.id===driver.id));
    assert(available.cbs.some(row=>row.id===cb.id&&row.available));
    assert.equal(draft.saved,null);
    for(const view of [draft,available]) {
      for(const field of ['pumps','works','workers','crews','pump_defaults']) assert.deepEqual(view[field]??[],[]);
    }
    const payload={date:tomorrow,branch,kind:'cb',expected_revision:0,
      drivers:[{driver_id:driver.id,cb_id:cb.id,time:'07:00'}],pumps:[],notes:'CB inicial'};
    for(const data of [
      {...payload,kind:undefined},
      {...payload,kind:'bomba',drivers:[],pumps:pumpRows},
      {...payload,kind:undefined,pumps:pumpRows},
      {...payload,pumps:pumpRows}
    ]) {
      await expect('/shifts',{cookie,unit,method:'POST',body:data},403);
    }
    const {data:created}=await expect('/shifts',{cookie,unit,method:'POST',body:payload});
    assert.equal(created.id,pumpSchedule.id);
    assert.equal(created.revision,1);
    assert.deepEqual(created.pumps,[]);
    const {data:revised}=await expect('/shifts',{cookie,unit,method:'POST',body:{
      ...payload,expected_revision:1,drivers:[{...payload.drivers[0],time:'07:20'}],notes:'CB revisado'
    }});
    assert.equal(revised.revision,2);
    for(const endpoint of [cards,history]) {
      const {data:documents}=await expect(endpoint+'&kind=cb',{cookie,unit});
      assert.deepEqual(documents.map(row=>[row.id,row.kind,row.revision]),[[created.id,'cb',2]]);
    }
    const {data:preview}=await expect(shiftPath+'?kind=cb',{cookie,unit});
    assert.equal(preview.notes,'CB revisado');
    assert.equal(preview.drivers[0].time,'07:20');
    assert.deepEqual(preview.versions.map(row=>row.version),[2,1]);
    assert.deepEqual(preview.pumps,[]);
    const {data:previous}=await expect(shiftPath+'?kind=cb&version=1',{cookie,unit});
    assert.equal(previous.notes,'CB inicial');
    assert.equal(previous.drivers[0].time,'07:00');
    const {data:pumps}=await expect(shiftPath+'?kind=bomba',{cookie:admin,unit});
    assert.equal(pumps.revision,1);
    assert.equal(pumps.notes,'Bombas preservadas');
    assert.deepEqual(pumps.pumps,pumpSchedule.pumps);
  } finally {
    await server.stop();
    await rm(dir,{recursive:true,force:true});
  }
});
