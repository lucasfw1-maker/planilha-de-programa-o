import {migrateAppointmentChanges,migrateCBDemandOverride} from './appointment-changes-migration.mjs';
import {migrateTicketWorkflow} from './ticket-workflow-migration.mjs';
import {migrateShiftRoster} from './shift-roster-migration.mjs';
import { AsyncLocalStorage } from 'node:async_hooks';
import { createClient } from '@libsql/client';
import { mkdirSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { migrateHistory, migrateCustomers } from './history-migration.mjs';
import { migrateTripEstimates } from './fleet-migration.mjs';
import { migrateCommercial } from './commercial-migration.mjs';
import { migrateContacts } from './contact-migration.mjs';
import {migrateEquipment} from './equipment-migration.mjs';
import {migrateMaintenanceRole} from './maintenance-role-migration.mjs';
import {migrateWorkNames} from './work-name-migration.mjs';
import { migrateConcrete } from './concrete-migration.mjs';
import {migrateLabTrials} from './laboratory-trials-migration.mjs';
import {migrateLabStaff} from './laboratory-staff-migration.mjs';
import {migrateLabMolding} from './laboratory-molding-migration.mjs';
import {migrateLabExpiryHours} from './laboratory-expiry-hours-migration.mjs';
import {migrateLabSlump} from './laboratory-slump-migration.mjs';
import {migrateLabExpiry} from './laboratory-expiry-migration.mjs';
import {migrateLabSets} from './laboratory-sets-migration.mjs';
import {migrateLabMoisture} from './laboratory-migration.mjs';
import { SCHEMA } from './schema.mjs';
import {prepareDatabase} from './database-startup.mjs';
import {concresuperMultiUnit,DEFAULT_UNIT,UNITS,unitById} from './unit-scope.mjs';

const context = new AsyncLocalStorage();
const databases = new Map();
const configurationError = message => Object.assign(new Error(message), {status:503});

export const currentUnit = () => context.getStore()?.unitId ?? DEFAULT_UNIT;

export function withUnit(unitId, fn) {
  if (!unitById(unitId)) throw Object.assign(new Error('Unidade inválida.'), {status:400});
  if (unitId !== DEFAULT_UNIT && !concresuperMultiUnit) throw configurationError('A seleção de unidades não está habilitada.');
  const active = context.getStore();
  if (active?.unitId === unitId) return fn();
  if (active?.tx) throw new Error('Não é possível trocar de unidade durante uma transação.');
  return context.run(Object.freeze({unitId}), fn);
}

function databaseFor(unitId) {
  if (!databases.has(unitId)) databases.set(unitId, {queue:Promise.resolve()});
  return databases.get(unitId);
}

async function exclusive(database, fn) {
  const previous=database.queue;
  let release;
  database.queue=new Promise(resolve=>{release=resolve;});
  await previous;
  try{return await fn();}finally{release();}
}
export function initialize() {
  const unitId = currentUnit();
  const database = databaseFor(unitId);
  if (!database.initialization) {
    database.initialization = open(unitId,database).catch(error=>{database.initialization=undefined;throw error;});
  }
  return database.initialization;
}

function credentialName(unitId, key) {
  return unitId === DEFAULT_UNIT ? key : unitId.toUpperCase()+'_'+key;
}

function databaseIdentity(parsed) {
  return parsed.hostname.toLowerCase().replace(/\.$/,'');
}

function checkDistinctDatabase(unitId, parsed) {
  const identity = databaseIdentity(parsed);
  for (const {id} of UNITS) {
    if (id === unitId) continue;
    const peer = process.env[credentialName(id,'TURSO_DATABASE_URL')];
    if (!peer) continue;
    let candidate;
    try { candidate = new URL(peer); } catch { continue; }
    if (databaseIdentity(candidate) === identity) throw configurationError('Cada unidade precisa de um banco remoto distinto.');
  }
}

function localPath(unitId) {
  const configured = process.env.DB_PATH;
  if (configured === ':memory:') return configured;
  if (!configured) return join(dirname(fileURLToPath(import.meta.url)),'.data',unitId+'.sqlite');
  if (unitId === DEFAULT_UNIT) return configured;
  const extension = extname(configured);
  const base = extension ? configured.slice(0,-extension.length) : configured;
  return base+'.'+unitId+(extension||'.sqlite');
}

async function open(unitId, database) {
  const urlKey = credentialName(unitId,'TURSO_DATABASE_URL');
  const tokenKey = credentialName(unitId,'TURSO_AUTH_TOKEN');
  let url = process.env[urlKey];
  const authToken = process.env[tokenKey];
  const localMode = !url;
  if(url) {
    let parsed;
    try { parsed = new URL(url); } catch { throw configurationError('Confira o endereço do banco remoto.'); }
    if(!['https:','libsql:'].includes(parsed.protocol) || parsed.searchParams.get('tls')==='0') throw configurationError('O banco remoto deve usar HTTPS ou libsql com TLS.');
    if(!authToken)throw configurationError('Configure '+tokenKey+' na hospedagem.');
    if (concresuperMultiUnit) checkDistinctDatabase(unitId,parsed);
  } else {
    if(process.env.VERCEL || process.env.STORAGE_BACKEND==='turso' || process.env.TURSO_DATABASE_URL)throw configurationError('Configure '+urlKey+' e '+tokenKey+' na hospedagem. O banco local fica desabilitado para preservar os dados.');
    const path=localPath(unitId);
    if(path!==':memory:')mkdirSync(dirname(resolve(path)),{recursive:true});
    url=path===':memory:'?'file::memory:':pathToFileURL(resolve(path)).href;
  }
  const candidate=createClient({url,authToken,intMode:'number'});
  try {
    if(localMode)await candidate.executeMultiple('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');
    await prepareDatabase(candidate,SCHEMA,[migrateMaintenanceRole,migrateEquipment,migrateContacts,migrateConcrete,migrateTripEstimates,migrateHistory,migrateCustomers,migrateCommercial,migrateWorkNames,migrateLabMoisture,migrateLabSets,migrateLabExpiry,migrateLabSlump,migrateLabExpiryHours,migrateLabMolding,migrateLabStaff,migrateLabTrials,migrateShiftRoster,migrateTicketWorkflow,migrateAppointmentChanges,migrateCBDemandOverride]);
    if(concresuperMultiUnit)await candidate.execute(`UPDATE fleet_defaults SET trucks=0
      WHERE effective_date='1970-01-01' AND updated_by IS NULL AND trucks=17
      AND NOT EXISTS (SELECT 1 FROM fleet_defaults WHERE effective_date<>'1970-01-01')
      AND NOT EXISTS (SELECT 1 FROM fleet_days) AND NOT EXISTS (SELECT 1 FROM maintenance_cbs)`);
    database.client=candidate;
    database.localMode=localMode;
  }catch(error){
    candidate.close();
    if(!localMode)throw configurationError('Não foi possível inicializar o banco remoto. Confira o endereço, a credencial e a rede da hospedagem.');
    throw error;
  }
}
async function execute(sql,args,mode) {
  const database = databaseFor(currentUnit());
  await initialize();
  const tx=context.getStore()?.tx;
  const call=async()=>{
    const result=await (tx||database.client).execute({sql,args});
    if(mode==='run')return {lastInsertRowid:Number(result.lastInsertRowid||0),changes:result.rowsAffected};
    return mode==='one'?result.rows[0]:result.rows;
  };
  return database.localMode&&!tx?exclusive(database,call):call();
}
export const query=(sql,...args)=>execute(sql,args,'query');
export const one=(sql,...args)=>execute(sql,args,'one');
export const run=(sql,...args)=>execute(sql,args,'run');
export async function transaction(fn) {
  const unitId = currentUnit();
  const database = databaseFor(unitId);
  if(context.getStore()?.tx)throw new Error('Transações aninhadas não são permitidas.');
  await initialize();
  const work=async()=>{
    const tx=await database.client.transaction('write');
    try {const value=await context.run(Object.freeze({unitId,tx}),fn);await tx.commit();return value;}
    catch(error){try{await tx.rollback();}catch{}throw error;}
    finally{tx.close();}
  };
  return database.localMode?exclusive(database,work):work();
}
