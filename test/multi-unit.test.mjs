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
  const child=spawn(process.execPath,['server.mjs'],{
    env:{...process.env,NODE_ENV:'test',TURSO_DATABASE_URL:'',TURSO_AUTH_TOKEN:'',VERCEL:'',STORAGE_BACKEND:'',ADMIN_SETUP_TOKEN:'',APP_ORIGIN:'',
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
