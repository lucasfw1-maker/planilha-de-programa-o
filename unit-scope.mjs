export const UNITS = Object.freeze([
  Object.freeze({ id: 'cascavel', label: 'Cascavel - PR' }),
  Object.freeze({ id: 'toledo', label: 'Toledo - PR' }),
  Object.freeze({ id: 'marechal', label: 'Marechal - PR' }),
  Object.freeze({ id: 'guaira', label: 'Guaíra - PR' }),
  Object.freeze({ id: 'palotina', label: 'Palotina - PR' }),
  Object.freeze({ id: 'matelandia', label: 'Matelândia - PR' })
]);

export const DEFAULT_UNIT = 'cascavel';
export const concresuperProduction = process.env.CONCRESUPER_PRODUCTION === 'true';
export const concresuperMultiUnit = concresuperProduction && process.env.CONCRESUPER_MULTI_UNIT === 'true';

// Keep the actual roles in the central registry and use legacy roles in local projections.
const weighingProductionRole='balanca_producao';
const operationalRoles = new Map([
  ['supervisor_logistica', 'gerente'],
  ['adm_comercial', 'gerente'],
  ['gerente_producao', 'gerente'],
  ['analista_manutencao', 'controlador'],
  ['gerente_manutencao', 'controlador'],
  ['supervisor_operacional', 'controlador'],
  [weighingProductionRole, 'controlador']
]);

export const CONCRESUPER_ROLE_IDS = Object.freeze([...operationalRoles.keys()]);
export const GLOBAL_UNIT_ROLES = Object.freeze([
  'programador', 'gerente', 'gerente_concresuper', 'controlador', 'manutencao',
  ...CONCRESUPER_ROLE_IDS.filter(role=>role!==weighingProductionRole)
]);
const globalRoles = new Set(GLOBAL_UNIT_ROLES);

export const unitById = id => UNITS.find(unit => unit.id === id);
export const canAccessAllUnits = role => globalRoles.has(role);
export const operationalRole = role => operationalRoles.get(role) ?? role;
export const isWeighingProduction = role => role === weighingProductionRole;
export const isProgrammingViewer = role => !isWeighingProduction(role) && operationalRoles.get(role) === 'controlador';
