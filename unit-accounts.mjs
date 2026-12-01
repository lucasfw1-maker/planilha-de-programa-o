import { createHash } from 'node:crypto';
import { one, query, run, transaction, withUnit } from './storage.mjs';
import { canAccessAllUnits, concresuperMultiUnit, DEFAULT_UNIT, UNITS, unitById } from './unit-scope.mjs';

export const accountTable = concresuperMultiUnit ? 'unit_accounts' : 'users';
export const sessionTable = concresuperMultiUnit ? 'unit_sessions' : 'sessions';
export const photoTable = concresuperMultiUnit ? 'unit_photos' : 'user_photos';

const migrationKey = 'unit_accounts_initialized_v1';
const revisionKey = 'unit_accounts_revision';
const projectionKey = 'unit_accounts_projection_v1';
// A valid hash format keeps legacy authentication from throwing when the feature is switched off.
const shadowPassword = '0'.repeat(32) + ':' + '0'.repeat(128);
let initialization;

export async function initializeUnitAccounts() {
  if (!concresuperMultiUnit) return;
  initialization ??= withUnit(DEFAULT_UNIT, () => transaction(async () => {
    if (await one('SELECT 1 FROM settings WHERE key=?', migrationKey)) return;
    const units = UNITS.map(({id}) => "'" + id + "'").join(', ');
    await run(`CREATE TABLE IF NOT EXISTS unit_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'aprovado',
      must_change INTEGER NOT NULL DEFAULT 0,
      unit_id TEXT NOT NULL DEFAULT '${DEFAULT_UNIT}' CHECK (unit_id IN (${units}))
    )`);
    await run(`CREATE TABLE IF NOT EXISTS unit_sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES unit_accounts(id),
      expires INTEGER NOT NULL
    )`);
    await run(`CREATE TABLE IF NOT EXISTS unit_photos (
      user_id INTEGER PRIMARY KEY REFERENCES unit_accounts(id),
      image TEXT NOT NULL,
      version TEXT NOT NULL
    )`);
    await run(`CREATE TABLE IF NOT EXISTS unit_presence (
      session_token TEXT NOT NULL REFERENCES unit_sessions(token) ON DELETE CASCADE,
      unit_id TEXT NOT NULL CHECK (unit_id IN (${units})),
      client_id TEXT NOT NULL,
      seen_at INTEGER NOT NULL,
      PRIMARY KEY (session_token, unit_id, client_id)
    )`);
    await run(`CREATE TABLE IF NOT EXISTS unit_account_audit (
      id INTEGER PRIMARY KEY,
      user_id INTEGER REFERENCES unit_accounts(id),
      unit_id TEXT NOT NULL CHECK (unit_id IN (${units})),
      action TEXT NOT NULL,
      entity TEXT NOT NULL,
      entity_id INTEGER,
      detail TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )`);
    await run('CREATE INDEX IF NOT EXISTS unit_presence_seen ON unit_presence(unit_id, seen_at)');
    await run('CREATE INDEX IF NOT EXISTS unit_account_audit_unit ON unit_account_audit(unit_id, id)');
    await run(`INSERT INTO unit_accounts (id,name,username,password,role,active,status,must_change,unit_id)
      SELECT id,name,username,password,role,active,status,must_change,? FROM users`, DEFAULT_UNIT);
    await run(`INSERT INTO unit_sessions (token,user_id,expires)
      SELECT s.token,s.user_id,s.expires FROM sessions s JOIN unit_accounts a ON a.id=s.user_id WHERE s.expires>?`, Date.now());
    await run(`INSERT INTO unit_photos (user_id,image,version)
      SELECT p.user_id,p.image,p.version FROM user_photos p JOIN unit_accounts a ON a.id=p.user_id`);
    await run(`INSERT INTO unit_presence (session_token,unit_id,client_id,seen_at)
      SELECT p.session_token,?,p.client_id,p.seen_at FROM presence_clients p
      JOIN unit_sessions s ON s.token=p.session_token`, DEFAULT_UNIT);
    await run('INSERT INTO settings (key,value) VALUES (?,?)', revisionKey, '0');
    // Version the central snapshot so delayed requests cannot overwrite newer projections.
    for (const operation of ['INSERT', 'DELETE', 'UPDATE']) {
      const relevant = operation === 'UPDATE'
        ? ' WHEN ' + ['name','username','role','active','status','must_change','unit_id']
          .map(column => 'OLD.' + column + ' IS NOT NEW.' + column).join(' OR ')
        : '';
      await run(`CREATE TRIGGER unit_accounts_revision_${operation.toLowerCase()}
        AFTER ${operation} ON unit_accounts${relevant} BEGIN
          UPDATE settings SET value=CAST(value AS INTEGER)+1 WHERE key='${revisionKey}';
        END`);
    }
    await run('INSERT INTO settings (key,value) VALUES (?,?)', migrationKey, '1');
  })).catch(error => {
    initialization = undefined;
    throw error;
  });
  await initialization;
}

async function readProjectionSnapshot(unitId) {
  const rows = await withUnit(DEFAULT_UNIT, () => query(`
    SELECT CAST(s.value AS INTEGER) AS revision,a.id,a.name,a.username,a.role,a.active,a.status,a.must_change,a.unit_id
    FROM settings s LEFT JOIN unit_accounts a ON 1=1
    WHERE s.key=? ORDER BY a.id`, revisionKey));
  const revision = rows[0]?.revision;
  if (!Number.isSafeInteger(revision) || revision < 0) throw new Error('Revisão de contas indisponível.');
  const accounts = rows
    .filter(row => row.id !== null && (canAccessAllUnits(row.role) || row.unit_id === unitId))
    .map(({id,name,username,role,active,status,must_change}) => [id,name,username,role,active,status,must_change]);
  const fingerprint = createHash('sha256').update(JSON.stringify(accounts)).digest('hex');
  return {revision, accounts, fingerprint};
}

async function readProjectionMarker() {
  const record = await one('SELECT value FROM settings WHERE key=?', projectionKey);
  return record && JSON.parse(record.value);
}

export async function syncUnitAccounts(unitId) {
  if (!unitById(unitId)) throw Object.assign(new Error('Unidade inválida.'), {status:400});
  if (!concresuperMultiUnit) return;
  await initializeUnitAccounts();
  const {revision, accounts, fingerprint} = await readProjectionSnapshot(unitId);
  await withUnit(unitId, async () => {
    if ((await readProjectionMarker())?.revision >= revision) return;
    await transaction(async () => {
      const marker = await readProjectionMarker();
      if (marker?.revision >= revision) return;
      if (marker?.fingerprint !== fingerprint) {
        if (!marker && unitId !== DEFAULT_UNIT && await one('SELECT 1 FROM users LIMIT 1')) {
          throw Object.assign(new Error('A unidade contém contas locais sem vínculo com o cadastro central.'), {status:503});
        }
        // Keep rows referenced by historical operations and remove their access in this unit.
        await run(`UPDATE users SET active=0,status='bloqueado'
          WHERE (active<>0 OR status<>'bloqueado')
          AND id NOT IN (SELECT value FROM json_each(?))`, JSON.stringify(accounts.map(([id]) => id)));
        for (const [id,name,username,role,active,status,mustChange] of accounts) {
          await run(`INSERT INTO users (id,name,username,password,role,active,status,must_change)
            VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
              name=excluded.name,username=excluded.username,role=excluded.role,
              active=excluded.active,status=excluded.status,must_change=excluded.must_change
            WHERE users.name IS NOT excluded.name OR users.username IS NOT excluded.username
              OR users.role IS NOT excluded.role OR users.active IS NOT excluded.active
              OR users.status IS NOT excluded.status OR users.must_change IS NOT excluded.must_change`,
          id,name,username,shadowPassword,role,active,status,mustChange);
        }
      }
      await run(`INSERT INTO settings (key,value) VALUES (?,?)
        ON CONFLICT(key) DO UPDATE SET value=excluded.value`,
      projectionKey, JSON.stringify({revision,fingerprint}));
    });
  });
}

export function unitSessionDetails(user, requestedUnit) {
  if (!concresuperMultiUnit) return {};
  if (!user) return {unitId:DEFAULT_UNIT,units:[],unitOptions:UNITS};
  const assigned = unitById(user.unit_id);
  if (canAccessAllUnits(user.role)) {
    return {unitId:unitById(requestedUnit)?.id ?? assigned?.id ?? DEFAULT_UNIT,units:UNITS,unitOptions:UNITS};
  }
  if (!assigned) throw Object.assign(new Error('Sua conta não tem uma unidade válida.'), {status:403});
  return {unitId:assigned.id,units:[assigned],unitOptions:UNITS};
}
