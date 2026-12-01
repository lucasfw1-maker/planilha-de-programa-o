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

const globalRoles = new Set(['programador', 'gerente', 'gerente_concresuper', 'controlador', 'manutencao']);

export const unitById = id => UNITS.find(unit => unit.id === id);
export const canAccessAllUnits = role => globalRoles.has(role);
