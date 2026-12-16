'use strict';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = n => Number(n || 0).toLocaleString('pt-BR', {maximumFractionDigits: 1});
const customerName=value=>String(value||'').trim().replace(/\s+/g,' ').toLocaleUpperCase('pt-BR');
const today = () => new Intl.DateTimeFormat('en-CA', {timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const shift = (d, days) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + days); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`; };
const fmt = (d, opts = {}) => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', opts);
const endTime = a => { const t = Number(a.start.slice(0,2))*60 + Number(a.start.slice(3)) + Number(a.duration); return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`; };
const hoursValue = minutes => String(Number((Number(minutes) / 60).toFixed(10)));
const hoursLabel = minutes => new Intl.NumberFormat('pt-BR', {maximumFractionDigits:4}).format(Number(minutes)/60) + ' h';
function hoursField(label,minutes=120) {
  return `<div class="duration-field"><label>${esc(label)}<input type="text" inputmode="decimal" name="duration_hours" required value="${esc(hoursValue(minutes))}" placeholder="Ex.: 2 ou 1,5" aria-describedby="duration-hours-hint"></label><small id="duration-hours-hint">Ex.: 1,5 = 1 hora e meia</small></div>`;
}
function hoursToMinutes(value) {
  const input=String(value).trim();
  if(!/^(?:[0-9]+(?:[.,][0-9]+)?|[.,][0-9]+)$/.test(input))throw new Error('Informe a duração em horas. Ex.: 2 ou 1,5.');
  const hours=Number(input.replace(',','.'));
  if(!Number.isFinite(hours)||hours<0.25||hours>24)throw new Error('A duração deve ser entre 0,25 e 24 horas.');
  return Math.round(hours*60);
}
const concresuperRoleNames = {
 supervisor_logistica:'Supervisor de Logística',
 adm_comercial:'Adm Comercial',
 analista_manutencao:'Analista de manutenção',
 gerente_manutencao:'Gerente de manutenção',
 gerente_producao:'Gerente de Produção',
 supervisor_operacional:'Supervisor Operacional',
 balanca_producao:'Balança Produção'
};
const roleNames = {laboratorista:'Laboratorista',auxiliar_laboratorio:'Auxiliar de Laboratório',gerente_concresuper:'Gerente Concresuper',engenharia:'Engenharia',gerente_engenharia:'Gerente Engenharia',manutencao:'Programador de manutenção',programador:'Programador',controlador:'Controlador de logística',gerente:'Gerente',vendedor:'Vendedor',...concresuperRoleNames};
const assignableRoles = () => Object.entries(roleNames).filter(([role]) => role !== 'programador' && (state.availableRoles ? state.availableRoles.includes(role) : !Object.hasOwn(concresuperRoleNames,role)));
const programmerCrown = '<svg class="programmer-crown" viewBox="0 0 24 24" role="img" aria-label="Programador"><path d="m3 6 4 4 5-7 5 7 4-4-3 12H6Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 21h12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const statusNames = {confirmado:'Confirmado',andamento:'Em atendimento',concluido:'Concluído',cancelado:'Cancelado',remarcado:'Remarcado',pendente:'Pendente',aprovada:'Aprovada',recusada:'Recusada',ajuste:'Aguardando ajuste',ocupado:'Ocupado'};
const iconPaths = {
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
 pencil:'<path d="m16 3 5 5M4 20l4-1L21 6l-4-4L4 15v5Z"/>',
 edit:'<path d="m16 3 5 5M4 20l4-1 13-13-4-4L4 15v5ZM13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8"/>',
 trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 cloud:'<path d="M7 19a5 5 0 1 1 .5-10 7 7 0 0 1 13.4 2A4 4 0 0 1 20 19Z"/>',
 rain:'<path d="M6 15a4 4 0 1 1 .7-7.9A6 6 0 0 1 18 8a3.5 3.5 0 0 1 1 7M8 17l-1 3M13 17l-1 3M18 17l-1 3"/>',
 lab:'<path d="M9 3h6M10 3v6l-6 10a1.3 1.3 0 0 0 1 2h14a1.3 1.3 0 0 0 1-2L14 9V3M7 15h10"/>',droplet:'<path d="M12 3c-2 4-7 8-7 12a7 7 0 0 0 14 0c0-4-5-8-7-12Z"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
 home:'<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3Z"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18M8 15h2M14 15h2"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 request:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v4H9zM9 12h6M9 16h4"/>',
 chart:'<path d="M4 3v18h17M8 16v-5M13 16V7M18 16v-8"/>',
 wrench:'<path d="M14.7 6.3a5.5 5.5 0 0 0-7-3.7l3.1 3.1-3 3-3.1-3.1a5.5 5.5 0 0 0 7 7l7.1 7.1a2.1 2.1 0 0 0 3-3l-7.1-7.1a5.5 5.5 0 0 0 0-3.3Z"/>',
 settings:'<path d="m9 3-1 3-3 1-2 4 2 3 1 4 4 2 3-1 4-1 2-4-1-3-1-4-4-2z"/><circle cx="11" cy="12" r="3"/>',
 pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
 truck:'<path d="M2 16h20v-4l-3-4h-4v8M16 9v4h5M3 14l-1-3M2 4l2 1"/><path d="m4 5 4-2 6 3-1 6-4 2-6-4Z"/><path d="m7 4-2 7m6-6-2 8M1 5l2 1"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
 boomTruck:'<path d="M1.5 17.5v-5l2-3h4v8M2 13h5M7.5 14h14.5v3.5h-1.5m-4 0H7m-4 0H1.5M10.5 13.5 8.5 8.5 14 2.5 20 4.5 22 8v3"/><circle cx="5" cy="18.5" r="1.8"/><circle cx="15" cy="18.5" r="1.5"/><circle cx="20" cy="18.5" r="1.5"/>',
 linePumpTruck:'<path d="M14 18V7h4l4 5v6h-1.5M15 8v5h6M14 16H2v-6h12M2 13h3M5 18H2m6 0h8M6 10V7h4v3"/><circle cx="8.5" cy="13" r="2"/><path d="M8.5 11v4M6.5 13h4"/><circle cx="6" cy="18.5" r="1.8"/><circle cx="18.5" cy="18.5" r="2"/>',
 pump:'<path d="M3 17h18M5 17V9l7-5 7 5v8M9 17v-5h6v5M12 4V2"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 cube:'<path d="m12 3 9 5v9l-9 5-9-5V8zM3 8l9 5 9-5M12 13v9M7 5l9 5"/>',
 left:'<path d="m14 6-6 6 6 6"/>',right:'<path d="m10 6 6 6-6 6"/>',
 export:'<path d="M12 3v12m-4-4 4 4 4-4M4 15v6h16v-6"/>',
 logout:'<path d="M9 4H3v16h6M9 12h12m-5-5 5 5-5 5"/>',
 check:'<path d="m5 12 4 4L19 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
 users:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M17 5a3 3 0 0 1 0 6M18 15a5 5 0 0 1 3 4v2"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${iconPaths[name] || iconPaths.grid}</svg>`;
function equipmentPumpIcon(name,fallback='truck'){const kind=String(name||'').match(/^\s*(BL|BM)(?=\d|\s|[-.•]|$)/i)?.[1]?.toLowerCase();return kind?'<span class="pump-equipment-icon" data-pump-kind="'+kind+'">'+icon(kind==='bl'?'boomTruck':'linePumpTruck')+'</span>':fallback?icon(fallback):'';}

const brand = () => '<div class="brand concretlog-brand"><img class="brand-logo" src="/concretlog-symbol.png" alt="Símbolo ConcretLog"><div><strong>Concret<span>Log</span></strong><small>Tecnologia que move o concreto</small></div></div>';
const badge = s => `<span class="badge ${esc(s)}">${esc(statusNames[s] || s)}</span>`;
let state = {user:null,onlineUsers:[],onlineUpdatedAt:0, page:'home',loadingDate:'', mode:'day', date:today(), appointments:[], requests:[],maintenances:[], meta:{pumps:[],sellers:[],buffer:30},fleet:null,production:null,goalMonth:'',productionReport:null,productionFleet:null,management:null,managementDate:today(),managementMonth:today().slice(0,7),productionFilters:{month:today().slice(0,7),reference:today(),basis:'mon_sat'}, from:today().slice(0,8)+'01', to:today(), seller:'', type:'', status:'', report:[], users:[], audit:[], changes:[], customers:[], customerQuery:'', changeFilters:{from:today().slice(0,8)+'01',to:today(),basis:'event',kind:'',customer:'',seller:'',unknown:''}};
const presenceClientId=crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint32Array(4)),value=>value.toString(16).padStart(8,'0')).join('-');
let presenceTimer,presenceRequest,presenceController,presenceGeneration=0;
let poll, seen = new Map(), currentDialog = '', polling = false;
const app = $('#app'), modal = $('#modal');
const apiRequests=createRequestCoalescer();
function applyUnitSession(session) {
  state.unitOptions = session.unitOptions;
  state.units = session.units;
  const wanted = new URLSearchParams(location.search).get('unidade');
  state.unitId = session.units?.some(unit=>unit.id===wanted) ? wanted : session.unitId;
  state.agendaVersion = null;
  invalidatePageMeta();
  apiRequests.clear();
}
function unitLabel(fallback='Cascavel · PR') {
  return state.units?.find(unit=>unit.id===state.unitId)?.label || fallback;
}
const unitName = () => unitLabel('Cascavel').split(/\s+[·–-]\s+/)[0];
const unitFileKey = () => state.unitId || 'cascavel';
const unitQuery = (separator='&') => state.unitId ? `${separator}unit=${encodeURIComponent(state.unitId)}` : '';
function unitOptionsMarkup(units, selected) {
  return units.map(unit=>`<option value="${esc(unit.id)}"${unit.id===selected?' selected':''}>${esc(unit.label)}</option>`).join('');
}
function unitField(units, selected=state.unitId) {
  if (!units?.length) return '';
  const placeholder='<option value=""'+(units.some(unit=>unit.id===selected)?'':' selected')+' disabled>Selecione a filial</option>';
  return `<label>Filial<select name="unitId" required>${placeholder}${unitOptionsMarkup(units,selected)}</select></label>`;
}
function unitSwitcher(className, label) {
  const menuId = className + '-menu';
  const activeLabel = unitLabel();
  const links = state.units.map(unit => {
    const url = new URL(location.href);
    url.searchParams.set('unidade', unit.id);
    const active = unit.id === state.unitId;
    return `<a class="unit-menu-link" href="${esc(url.pathname + url.search + url.hash)}"${active?' aria-current="true" autofocus':''}>${esc(unit.label)}${active?icon('check'):''}</a>`;
  }).join('');
  return `<div class="${className}" data-unit-switcher>
    <button type="button" class="unit-switch-trigger" popovertarget="${menuId}" aria-label="${esc(label + ', ' + activeLabel)}" aria-controls="${menuId}">
      <span>${esc(activeLabel)}</span>${icon('right')}
    </button>
    <div id="${menuId}" class="unit-menu" popover="auto" role="group" aria-label="Unidades">${links}</div>
  </div>`;
}
function positionUnitMenu(menu, trigger) {
  const anchor = trigger.getBoundingClientRect();
  const sidebar = trigger.closest('.sidebar')?.getBoundingClientRect();
  const tag = trigger.closest('.unit-tag')?.getBoundingClientRect();
  const {clientWidth, clientHeight} = document.documentElement;
  const margin = 8;
  const width = Math.min(224, clientWidth - 2 * margin, sidebar ? sidebar.right - anchor.left - 16 : Infinity);
  const top = tag?.top ?? anchor.top;
  const above = top - 2 * margin;
  const below = clientHeight - anchor.bottom - 2 * margin;
  const openUp = below < 270 && above > below;
  menu.style.left = Math.max(margin, Math.min(anchor.left, clientWidth - width - margin)) + 'px';
  menu.style.width = width + 'px';
  menu.style.maxHeight = Math.max(0, openUp ? above : below) + 'px';
  menu.style.top = openUp ? 'auto' : anchor.bottom + margin + 'px';
  menu.style.bottom = openUp ? clientHeight - top + margin + 'px' : 'auto';
}
function bindUnitSwitcher(switcher) {
  const trigger = $('.unit-switch-trigger', switcher);
  const menu = $('.unit-menu', switcher);
  const links = $$('.unit-menu-link', menu);
  menu.addEventListener('beforetoggle', event => {
    if (event.newState === 'open') positionUnitMenu(menu, trigger);
  });
  const current = $('[aria-current="true"]', menu);
  if (current) current.onclick = event => {
    event.preventDefault();
    menu.hidePopover();
    trigger.focus();
  };
  menu.addEventListener('keydown', event => {
    const index = links.indexOf(document.activeElement);
    const target = {ArrowDown:(index+1)%links.length,ArrowUp:(index+links.length-1)%links.length,Home:0,End:links.length-1}[event.key];
    if (target === undefined) return;
    event.preventDefault();
    links[target].focus();
  });
}
function writeInUnit(path, data, method='POST') {
  const {unitId,...body}=data;
  return api(path,{method,body:JSON.stringify(body),...(unitId?{headers:{'X-ConcretLog-Unit':unitId}}:{})});
}
function unitSaveMessage(message, unitId) {
  const locationLabel=state.units?.find(unit=>unit.id===unitId)?.label;
  return locationLabel && unitId!==state.unitId ? `${message} em ${locationLabel}.` : `${message}.`;
}
function unitRequestOptions(unitId) {
  return unitId && unitId!==state.unitId ? {headers:{'X-ConcretLog-Unit':unitId}} : undefined;
}
function managementGoalUnit() {
  return state.units?.find(unit=>unit.id===state.managementGoalUnit)?.id ?? state.unitId;
}
function api(path, options = {}) {
  const method=(options.method||'GET').toUpperCase();
  if(method!=='GET'){invalidatePageMeta();apiRequests.clear();return requestApi(path,options);}
  if(options.signal||Object.keys(options).length)return requestApi(path,options);
  return apiRequests.run(JSON.stringify([state.user?.id??null,state.unitId??null,path]),()=>requestApi(path,options));
}
async function requestApi(path, options = {}) {
  const headers={'Content-Type':'application/json'};
  if(state.unitId)headers['X-ConcretLog-Unit']=state.unitId;
  const response = await fetch('/api' + path, {credentials:'same-origin', ...options, headers:{...headers,...options.headers}});
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401 && state.user) { state.user = null; clearInterval(poll); modal.close(); await boot(); }
    throw new Error(data.error || 'Não foi possível concluir.');
  }
  if(options.method&&options.method.toUpperCase()!=='GET'){invalidatePageMeta();apiRequests.clear();}
  if(options.method&&Array.isArray(data?.warnings))data.warnings.forEach(warning=>toast(warning));
  return data;
}
function toast(message, error = false) {
  const el = document.createElement('div'); el.className = 'toast' + (error ? ' error' : ''); el.textContent = message;
  $('#toasts').append(el); setTimeout(() => el.remove(), 6500);
}
function formError(form, message) { const el = $('.form-error', form); if (el) { el.textContent = message; el.classList.add('visible'); } else toast(message,true); }
function dialog(title, subtitle, html, onSubmit) {
  currentDialog = title;
  modal.innerHTML = `<div class="modal-header"><div><h2>${esc(title)}</h2><p>${esc(subtitle)}</p></div><button type="button" data-close class="icon-only" aria-label="Fechar">${icon('close')}</button></div><div class="modal-body">${html}</div>`;
  $('[data-close]', modal).onclick = () => modal.close();
  if (!modal.open) modal.showModal();
  const form = $('form', modal);
  if (form && onSubmit) form.onsubmit = async e => {
    e.preventDefault(); const submit = $('[type=submit]', form); if (submit) submit.disabled = true;
    try { const data=Object.fromEntries(new FormData(form)); if(data.duration_hours!==undefined){data.duration=hoursToMinutes(data.duration_hours);delete data.duration_hours;} await onSubmit(data, form); }
    catch (error) { formError(form, error.message); }
    finally { if (submit) submit.disabled = false; }
  };
  $$('[data-cancel]', modal).forEach(b => b.onclick = () => modal.close());
  bindVolumeFields(modal);bindTripCalculator();bindContactFields();bindSlumpFields();bindCustomerNameFields();bindPlateFields();bindAddressFields();bindPieceSelectors(modal);
}
modal.addEventListener('close', () => { currentDialog = ''; if(!modal.open)modal.replaceChildren(); });
document.addEventListener('keydown',event=>{if(event.key==='Escape')$$('.month-day[data-day]').forEach(b=>b.classList.add('preview-dismissed'));});
const footer = (submit = 'Salvar') => `<div class="form-error" role="alert"></div><div class="modal-footer"><button type="button" data-cancel>Cancelar</button><button type="submit" class="primary">${esc(submit)}</button></div>`;
function authScreen(setup, register=false) {
  stopPresence();
  modal.close();modal.replaceChildren();state.appointments=[];state.requests=[];state.maintenances=[];state.report=[];state.users=[];state.audit=[];state.changes=[];state.customers=[];state.fleet=null;state.production=null;state.goalMonth='';state.productionReport=null;state.productionFleet=null;state.management=null;state.managementGoalUnit=undefined;delete state.productionFilters.units;seen=new Map();
  app.innerHTML = `<main class="auth auth--${setup?'setup':register?'register':'login'}"><section class="auth-brand"><div class="auth-visual-label">SISTEMA INTEGRADO DE PROGRAMAÇÃO</div><div class="auth-message"><div class="eyebrow">TECNOLOGIA QUE MOVE O CONCRETO</div><h1>Sua operação.<br>Em movimento.</h1><p>Uma visão completa da programação, das bombas e das entregas. Toda a operação, no mesmo lugar.</p></div><div class="auth-footer">CONCRETLOG · PROGRAMAÇÃO E LOGÍSTICA</div></section><section class="auth-form-area"><form class="auth-form" id="auth-form"><img class="auth-concretlog-logo" src="/concretlog-logo.png" alt="ConcretLog — Tecnologia que move o concreto"><div class="auth-unit">${icon('pin')} ${state.unitOptions?.length?'Unidades no Paraná':'Unidade Cascavel · Paraná'}</div><h2>${setup?'Vamos começar':register?'Solicite seu acesso':'Bem-vindo ao ConcretLog'}</h2><p>${setup?'Cadastre sua conta de Programador para configurar a filial e os acessos da equipe.':register?'Seu acesso e perfil dependerão da aprovação do Programador.':'Entre com seu usuário para acessar a central de programação.'}</p>${setup||register?'<label>Nome completo<input name="name" autocomplete="name" required maxlength="200" placeholder="Nome completo"></label>':''}<label class="auth-login-field"><span class="auth-field-label">Nome de usuário</span><span class="auth-field-icon">${icon('users')}</span><input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="32" pattern="(?:[A-Za-z0-9_.]|-){3,32}" placeholder="${setup||register?'Ex.: joao.silva':'Usuário'}"></label><label class="auth-login-field"><span class="auth-field-label">Senha</span><span class="auth-field-icon">${icon('lock')}</span><input name="password" type="password" autocomplete="${setup||register?'new-password':'current-password'}" minlength="8" maxlength="128" required placeholder="${setup||register?'Pelo menos 8 caracteres':'Sua senha'}"></label>${register?unitField(state.unitOptions,new URLSearchParams(location.search).get('unidade')):''}${setup?'<label>Código de configuração da hospedagem<input name="setupToken" type="password" autocomplete="off" placeholder="Opcional apenas no desenvolvimento local"></label>':''}<div class="form-error" role="alert"></div><button type="submit" class="primary" ${!setup&&!register?'aria-label="Entrar na central"':''}>${setup?'Criar conta e configurar':register?'Solicitar cadastro':'Entrar'} ${setup||register?icon('right'):''}</button>${!setup&&!register?'<button type="button" id="recover-access">Esqueceu sua senha?</button>':''}${!setup?`<button type="button" id="switch-auth">${register?'Já tenho acesso — entrar':'Solicitar meu cadastro'}</button>`:''}<div class="auth-footnote">Acesso individual · Contas sujeitas à aprovação.<br>Tecnologia que move o concreto.</div></form></section></main>`;
  if($('#switch-auth'))$('#switch-auth').onclick=()=>authScreen(false,!register);
  if($('#recover-access'))$('#recover-access').onclick=()=>dialog('Recuperar acesso','Redefinição de senha',`<p class="hint">Solicite ao Programador responsável pelo sistema uma nova senha temporária. Depois de entrar, você poderá cadastrar uma nova senha pessoal.</p><div class="modal-footer"><button type="button" data-cancel>Entendi</button></div>`);
  $('#auth-form').onsubmit = async e => {
    e.preventDefault(); const form=e.target, button=$('[type=submit]',form);button.disabled=true;
    try {
      const data=await api(setup?'/bootstrap':register?'/signup':'/login',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(form)))});
      if(register){form.reset();toast(data.message);return;}
      state.user=data.user; applyUnitSession(data); state.page='home';
      if(state.user.mustChangePassword)return passwordChange(true);
      await load(); seen = new Map(state.requests.map(r=>[r.id,r.status])); render(); startPolling();
    } catch(error) {formError(form,error.message);} finally {button.disabled=false;}
  };
}
function passwordChange(required=false) {
  clearInterval(poll);
  app.innerHTML=`<main class="password-page"><section class="panel password-card"><div class="panel-header"><h2>${required?'Crie sua senha pessoal':'Alterar minha senha'}</h2></div><form id="password-form" class="settings-form"><p class="subtitle">${required?'Você entrou com uma senha temporária. Escolha uma nova senha para acessar o sistema.':'A troca encerra as demais sessões da sua conta.'}</p><label>Senha ${required?'temporária':'atual'}<input name="currentPassword" type="password" required minlength="8" maxlength="128" autocomplete="current-password"></label><label>Nova senha<input name="newPassword" type="password" required minlength="8" maxlength="128" autocomplete="new-password"></label><label>Confirme a nova senha<input name="confirmation" type="password" required minlength="8" maxlength="128" autocomplete="new-password"></label><div class="form-error" role="alert"></div><div class="actions"><button type="submit" class="primary">Salvar nova senha</button><button type="button" id="password-back">${required?'Sair':'Cancelar'}</button></div></form></section></main>`;
  $('#password-back').onclick=async()=>{if(required){await api('/logout',{method:'POST',body:'{}'});state.user=null;}await boot();};
  $('#password-form').onsubmit=async e=>{
    e.preventDefault();const form=e.target,data=Object.fromEntries(new FormData(form));
    if(data.newPassword!==data.confirmation)return formError(form,'A confirmação não corresponde à nova senha.');
    const button=$('[type=submit]',form);button.disabled=true;
    try{const result=await api('/change-password',{method:'POST',body:JSON.stringify(data)});state.user=result.user;applyUnitSession(result);state.page='home';await load();render();startPolling();toast('Senha alterada.');}catch(error){formError(form,error.message);}finally{button.disabled=false;}
  };
}
async function boot() {
  try {
    const session = await api('/session'); state.user = session.user; applyUnitSession(session);
    state.concresuperProduction = session.concresuperProduction === true;
    state.availableRoles = session.availableRoles;
    if (!state.user) return authScreen(session.needsSetup);
    if(state.user.mustChangePassword)return passwordChange(true);
    if(state.user.canTestInformationNotifications){const correction=await api('/appointments/normalize-work-codes',{method:'POST',body:JSON.stringify({campaign:'work-codes-by-address-20261110'})});if(!correction.already_applied&&correction.updated)toast(correction.works+' obras com códigos separados por endereço.');}
    if(!state.concresuperProduction&&state.user.role==='programador'&&/\blucas\b/i.test(state.user.name)&&/wiebbelling/i.test(state.user.name)){const demo=await api('/presentation-seed',{method:'POST',body:JSON.stringify({campaign:'presentation-20261030-15'})});if(!demo.already_created)toast('Apresentação: 15 CBs e 15 motoristas fictícios cadastrados.');}
    await load(); seen=new Map(state.requests.map(r=>[r.id,r.status])); render(); startPolling();
  } catch(error) {app.innerHTML=`<div class="empty">Não foi possível carregar a central.<br>${esc(error.message)}<br><button id="retry">Tentar novamente</button></div>`; $('#retry').onclick=boot;}
}
function range() {
  if (state.mode==='day') return [state.date,state.date];
  const d=new Date(state.date+'T12:00:00');
  if (state.mode==='week') { const first=shift(state.date,-((d.getDay()+6)%7)); return [first,shift(first,6)]; }
  return monthRange(state.date);
}
// Month boundaries avoid month 13 when browsing December.
function monthRange(date) {
  const d=new Date(date+'T12:00:00'), last=new Date(d.getFullYear(),d.getMonth()+1,0);
  return [date.slice(0,8)+'01',`${last.getFullYear()}-${String(last.getMonth()+1).padStart(2,'0')}-${String(last.getDate()).padStart(2,'0')}`];
}
let pageLoadGeneration=0,refreshGeneration=0,managementGoalGeneration=0,metaReadAt=0,metaGeneration=0;
function invalidatePageMeta(){metaReadAt=0;metaGeneration++;}
const shiftPages=['shiftRoster','shiftEditor','shiftHistory','shiftReport'];
function permissionRole(){return state.user?.permissionRole||state.user?.role;}
function isProductionWeighbridge(){return state.user?.role==='balanca_producao';}
function isScheduleViewer(){return permissionRole()==='consulta_programacao'||isProductionWeighbridge();}
function backgroundRefreshAllowed(){const resolve=$('#ticket-answer-form [name=resolve]');return !$('#page-content')?.hasAttribute('aria-busy')&&!modal.open&&!document.activeElement?.matches('input,select,textarea')&&!$('#ticket-answer-form textarea')?.value&&!$('#ticket-answer-form [type=file]')?.files.length&&(!resolve||resolve.checked===resolve.defaultChecked);}
function reusePageMeta(options){return options.navigation&&metaReadAt>0&&Date.now()-metaReadAt<15000;}
async function agendaSnapshot(path,options){
 // Anchor polling to a revision observed before the data reads, even if it is older.
 const version=options.agendaVersion??state.agendaVersion??await api('/agenda-version');
 return {version,rows:await api(path)};
}
async function loadScheduleViewer(options) {
 const generation=++pageLoadGeneration,page=state.page,isAgenda=page==='agenda',metadataGeneration=metaGeneration;
 const date=isProductionWeighbridge()?shift(today(),1):loadingReportDate();
 const [from,to]=isAgenda?range():[date,date];
 const path=isAgenda?'/appointments':'/report';
 const reuseMeta=reusePageMeta(options);
 const [meta,{version:agendaVersion,rows}]=await Promise.all([reuseMeta?state.meta:api('/meta'),agendaSnapshot(path+'?'+new URLSearchParams({from,to}),options)]);
 if(generation!==pageLoadGeneration||page!==state.page||(options.canCommit&&!options.canCommit()))return false;
 Object.assign(state,{meta,agendaVersion,requests:[],appointments:isAgenda?rows:[],report:isAgenda?[]:rows,maintenances:[],equipmentCalendar:[],loadingEquipmentMaintenance:[]});
 if(!reuseMeta&&metadataGeneration===metaGeneration)metaReadAt=Date.now();
 if(!isAgenda&&isProductionWeighbridge())state.loadingDate=date;
 return true;
}
async function load(options={}) {
 if(options.canCommit&&!options.canCommit())return false;
 if(isScheduleViewer()&&!(isProductionWeighbridge()&&shiftPages.includes(state.page))){
  if(state.page!=='agenda'&&state.page!=='next')state.page='agenda';
  return loadScheduleViewer(options);
 }
 if(labOperator()&&!['laboratory','labSpecimens','labMoisture','labMoldingSheet'].includes(state.page))state.page='laboratory';
 if(engineeringRole()&&!['tickets','ticketView','ticketReport','ticketLabDocument',...labPages].includes(state.page))state.page='tickets';
 if(state.user.role==='manutencao'&&!['equipmentMaintenance','maintenanceReport'].includes(state.page))state.page='equipmentMaintenance';
 const generation=++pageLoadGeneration,page=state.page,patch={},tasks=[];
 const goalGeneration=managementGoalGeneration,metadataGeneration=metaGeneration;
 const readState=(key,path)=>api(path).then(value=>{patch[key]=value;});
 const fetchState=(key,path)=>tasks.push(readState(key,path));
 if(!reusePageMeta(options))fetchState('meta','/meta');
 if(canAppointmentChanges()){if(page==='requests')fetchState('appointmentChanges','/appointment-change-requests');}else{patch.appointmentChangeSummary=null;patch.appointmentChanges=[];}
 if(engineeringRole()||labOperator()||state.user.role==='manutencao'){patch.requests=[];patch.appointments=[];}
 if(!canTickets()){patch.ticketSummary=null;patch.technicalTickets=[];}
 if(!['manutencao','gerente','programador','controlador','gerente_concresuper'].includes(permissionRole())){patch.maintenanceSummary=null;patch.maintenanceJobs=[];}
 if(!options.navigation&&(canTickets()||canAppointmentChanges()||['manutencao','gerente','programador','controlador','gerente_concresuper'].includes(permissionRole())))tasks.push(api('/notification-summary').then(summary=>Object.assign(patch,summary)));
 if(['pumpPrograms','pumpProgramReport'].includes(page)&&isManager()){
  state.pumpProgramFilters??={from:monthRange(state.date||today())[0],to:monthRange(state.date||today())[1],pump_id:''};
  if(page==='pumpPrograms')fetchState('pumpPrograms','/pump-programs?'+new URLSearchParams(state.pumpProgramFilters));
  if(page==='pumpProgramReport')fetchState('pumpProgramReport','/pump-programs/'+state.selectedPumpProgramId+(state.pumpProgramVersion?'?version='+state.pumpProgramVersion:''));
 }
 if(shiftPages.includes(page)&&canShift()){
  state.shiftDate??=shift(today(),1);state.shiftBranch??='pacaembu';
  const cbOnly=isProductionWeighbridge();
  if(cbOnly)state.shiftKind='cb';
  const kind=state.shiftKind||'cb';
  if(page==='shiftRoster')fetchState('shiftSavedCards','/shifts/cards?'+new URLSearchParams({branch:state.shiftBranch,all:'1',...(cbOnly?{kind}:{})}));
  if(page==='shiftEditor')fetchState('shiftContext','/shifts/context?'+new URLSearchParams({date:state.shiftDate,branch:state.shiftBranch,kind,all:'1'}));
  if(page==='shiftHistory'){
   state.shiftHistoryFilters??={from:monthRange(today())[0],to:monthRange(today())[1],branch:state.shiftBranch,kind};
   fetchState('shiftHistory','/shifts?'+new URLSearchParams({...state.shiftHistoryFilters,...(cbOnly?{kind}:{}),all:'1'}));
  }
  if(page==='shiftReport')fetchState('shiftReport','/shifts/'+state.selectedShiftId+'?'+new URLSearchParams({kind,...(state.shiftReportVersion?{version:state.shiftReportVersion}:{})}));
 }
 if(page==='tickets')fetchState('technicalTickets','/technical-tickets?status=todos');
 if(page==='ticketView')fetchState('ticketDetail','/technical-tickets/'+state.selectedTicketId);
 if(page==='ticketReport')fetchState('ticketReportData','/technical-tickets/report?'+new URLSearchParams(state.ticketReportFilters));
 if(page==='ticketLabDocument')fetchState('labDocument','/technical-tickets/'+state.selectedTicketId+'/lab-documents/'+state.selectedLabDocumentId);
 if(labPages.includes(page)&&canLab()){
  fetchState('labMeta','/laboratory/meta');
  if(page==='laboratory'){state.labSampleFilters??={...labMonth(),all:true};fetchState('labSamples','/laboratory/samples?'+new URLSearchParams(state.labSampleFilters));}
  if(page==='labSpecimens'){state.labSpecimenFilters??={...labMonth(),basis:'planned',status:''};fetchState('labSpecimens','/laboratory/specimens?'+new URLSearchParams(state.labSpecimenFilters));}
  if(page==='labTrials')fetchState('labTrials','/laboratory/trials');
  if(['labTrials','labTrialMaterials','labTrial'].includes(page))fetchState('trialMaterials','/laboratory/trial-materials');
  if(['labTrial','labTrialReport'].includes(page))fetchState('labTrial','/laboratory/trials/'+state.selectedTrialId);
  if(page==='labDocuments')fetchState('labDocuments','/laboratory/documents');
  if(page==='labDocument')fetchState('labDocument','/laboratory/documents/'+state.selectedLabDocumentId);
  if(page==='labReports'){state.labReportFilters??={month:today().slice(0,7),driver:''};fetchState('labReport','/laboratory/report?'+new URLSearchParams(state.labReportFilters));}
  if(page==='labMoisture'){state.labMoistureFilters??={from:shift(today(),-((new Date(today()+'T12:00:00').getDay()+6)%7)),to:today(),weather:'',stock:''};fetchState('labMoisture','/laboratory/moisture?'+new URLSearchParams(state.labMoistureFilters));}
 }

 if(['equipmentMaintenance','maintenanceInbox'].includes(page)&&['manutencao','gerente','programador','controlador','gerente_concresuper'].includes(permissionRole()))fetchState('maintenanceJobs','/equipment-maintenance/requests');
 if(['equipmentMaintenance','maintenanceReport','management'].includes(page)&&['manutencao','gerente','programador','controlador','gerente_concresuper'].includes(permissionRole()))tasks.push(api('/equipment-maintenance/equipment').then(equipment=>{patch.cbs=equipment.cbs;}));
 if(page==='equipmentMaintenance'){const [from,to]=monthRange((state.equipmentMonth||today().slice(0,7))+'-01');fetchState('equipmentCalendar','/equipment-maintenance/calendar?'+new URLSearchParams({from,to}));}
 if(page==='maintenanceReport')fetchState('maintenanceReport','/equipment-maintenance/report?'+new URLSearchParams({...state.maintenanceReportFilters,branch:''}));
 if(['home','agenda'].includes(page)){
  const date=state.date,goalMonth=state.goalMonth||date.slice(0,7),manager=isManager();
  const [from,to]=page==='home'?[today(),shift(today(),6)]:state.mode==='month'?monthRange(date):range();
  const readAgenda=version=>{
   patch.agendaVersion=version;
   const reads=[readState('appointments',`/appointments?from=${from}&to=${to}`)];
   if(page==='agenda'){
    reads.push(readState('maintenances',`/maintenance?from=${from}&to=${to}`),readState('equipmentCalendar','/equipment-maintenance/calendar?'+new URLSearchParams({from,to})));
    if(manager)reads.push(readState('cbUtilization','/cb-utilization?date='+date),readState('fleet',`/fleet?from=${from}&to=${to}`),readState('production','/production?month='+goalMonth));
    else{patch.fleet=null;patch.production=null;}
   }
   return Promise.all(reads);
  };
  const observedVersion=options.agendaVersion??state.agendaVersion;
  tasks.push(observedVersion?readAgenda(observedVersion):api('/agenda-version').then(readAgenda));
 }

 if(['home','agenda','requests'].includes(page))fetchState('requests','/requests');
 if(['reports','next'].includes(page)){
  const selected=loadingReportDate(),from=page==='next'?selected:state.from,to=page==='next'?selected:state.to;
  fetchState('report',`/report?from=${from}&to=${to}&seller=${encodeURIComponent(page==='next'?'':state.seller)}&type=${encodeURIComponent(page==='next'?'':state.type)}&status=${encodeURIComponent(page==='next'?'':state.status)}`);
  if(page==='next')fetchState('loadingEquipmentMaintenance','/equipment-maintenance/calendar?'+new URLSearchParams({from:selected,to:selected}));
 }
 if(page==='production'&&isManager()){
  const filters=new URLSearchParams(state.productionFilters);
  if(state.units?.length>1){
   tasks.push(api('/production/report?'+filters).then(({production,fleet})=>{patch.productionReport=production;patch.productionFleet=fleet;}));
  }else{
   const [from,to]=monthRange(state.productionFilters.month+'-01');
   fetchState('productionReport','/production?'+filters);
   fetchState('productionFleet',`/fleet?from=${from}&to=${to}`);
  }
 }
 if(page==='management'&&canManageProduction()){
  fetchState('shiftRegistries','/shifts/registries');
  const d=state.managementDate,month=state.managementMonth,goalUnit=managementGoalUnit(),goalOptions=unitRequestOptions(goalUnit);
  const overview=state.units?.length>1?api('/production/units?month='+month).catch(error=>({month,error:error.message})):null;
  tasks.push(Promise.all([
   api(`/fleet?from=${d}&to=${d}`),
   api('/production?month='+month,goalOptions),
   api(`/maintenance?from=${d}&to=${d}`),
   api('/production/goals?period='+(state.goalHistoryPeriod||'past'),goalOptions),
   overview
  ]).then(([fleet,production,maintenance,goals,unitOverview])=>{patch.management={fleet,production,goals,goalUnit,unitOverview};patch.maintenances=maintenance;}));
 }
 if(page==='changes')fetchState('changes','/changes?'+new URLSearchParams(state.changeFilters));
 if(page==='contracts'&&isManager())fetchState('contracts','/contracts?status='+(state.contractStatus||'ativo'));
 if(page==='customerContractReport'&&isManager())fetchState('customerContractReport','/contracts/'+state.selectedContractId+'/customer-report');
 if(page==='contractReport'&&isManager())fetchState('contractReport','/contracts/report?date='+(state.contractReportDate||today()));
 if(page==='customers')fetchState('customers','/customers?q='+encodeURIComponent(state.customerQuery));
 if(page==='settings'){fetchState('users','/users');fetchState('audit','/audit');if(canLab())fetchState('labPolicy','/laboratory/policy');}
 await Promise.all(tasks);
 if(generation!==pageLoadGeneration||page!==state.page||(options.canCommit&&!options.canCommit()))return false;
 if(patch.management){
  if(goalGeneration===managementGoalGeneration){
   managementGoalGeneration++;
  }else{
   // A goal filter changed while the other management panels were loading.
   const {production,goals,goalUnit}=state.management;
   Object.assign(patch.management,{production,goals,goalUnit});
  }
 }
 if(patch.ticketSummary)patch.ticketNeedsRefresh=false;if(patch.maintenanceSummary)patch.maintenanceNeedsRefresh=false;
 if(patch.meta&&metadataGeneration===metaGeneration)metaReadAt=Date.now();
 Object.assign(state,patch);const ownProfile=patch.meta?.profiles?.find(p=>p.id===state.user?.id);if(ownProfile)state.user.name=ownProfile.name;return true;
}
async function refresh() {
 const generation=++refreshGeneration;
 const visible=$('#page-content');
 const navigation=Boolean(visible&&(visible.dataset.renderedPage!==state.page||visible.hasAttribute('data-navigation-pending')));
 if(navigation)render({loading:true});
 const content=$('#page-content');
 if(content){content.setAttribute('aria-busy','true');content.classList.add('page-is-loading');if(!$('.page-loading-status',content)){const status=document.createElement('div');status.className='page-loading-status';status.setAttribute('role','status');status.textContent='Carregando…';content.prepend(status);}}
 try{
  if(await load({navigation})&&generation===refreshGeneration)render();
 }catch(e){
  if(generation===refreshGeneration&&state.user){
   if(navigation&&content?.isConnected)render({error:e.message});else toast(e.message,true);
  }
 }finally{
  if(generation===refreshGeneration&&content?.isConnected){content.removeAttribute('aria-busy');content.classList.remove('page-is-loading');$('.page-loading-status',content)?.remove();}
 }
}

function isManager() {return ['programador','gerente','controlador','gerente_concresuper'].includes(permissionRole());}
function canManageProduction(){return ['gerente','programador','gerente_concresuper'].includes(permissionRole());}
function moduleHomeButton(id,label){return `<button type="button" id="${esc(id)}" class="icon-only module-home-button" aria-label="${esc(label)}" title="${esc(label)}">${icon('home')}</button>`;}
function heading(title, subtitle, actions='') {return `<div class="page-heading"><div><div class="eyebrow">CENTRAL DE PROGRAMAÇÃO</div><h1>${title}</h1><p class="subtitle">${subtitle}</p></div><div class="actions">${actions}</div></div>`;}
function nav(page,name,ico,count='') {return `<button class="nav-item ${state.page===page||(page==='pumpPrograms'&&state.page==='pumpProgramReport')||(page==='shiftRoster'&&['shiftEditor','shiftHistory','shiftReport'].includes(state.page))||(page==='contracts'&&['contractReport','customerContractReport'].includes(state.page))||(page==='requests'&&state.page==='maintenanceInbox')||(page==='equipmentMaintenance'&&state.page==='maintenanceReport')||(page==='tickets'&&['ticketView','ticketReport','ticketLabDocument'].includes(state.page))||(page==='laboratory'&&labPages.includes(state.page))?'active':''}" data-page="${page}">${icon(ico)}${name}${count?`<span class="count">${count}</span>`:''}</button>`;}
function navGroup(page,name,ico,children){
 if(!children)return nav(page,name,ico);
 const open=Boolean(state.navGroups?.[page]);
 return `<div class="nav-group" data-nav-group="${page}"><div class="nav-group-row">${nav(page,name,ico)}<button class="nav-expand" data-nav-expand="${page}" aria-label="${open?'Fechar':'Abrir'} menus de ${name}" aria-expanded="${open}" aria-controls="nav-submenu-${page}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${open?'m6 15 6-6 6 6':'m6 9 6 6 6-6'}"/></svg></button></div><div class="nav-submenu" id="nav-submenu-${page}" ${open?'':'hidden'}>${children}</div></div>`;
}
function pageTitle(weighbridge,readOnly) {
  return ({
    shiftRoster:weighbridge?'Escala de motoristas CB':'Escala',
    shiftEditor:'Montar escala',
    shiftHistory:'Escalas salvas',
    shiftReport:'Prévia da escala',
    home:'Início',
    agenda:'Agenda de obras',
    requests:'Solicitações',
    reports:'Relatórios',
    next:readOnly&&!weighbridge?'Agenda de carregamentos':'Agenda de amanhã',
    settings:'Configurações',
    changes:'Cancelamentos e remarcações',
    customers:'Clientes',
    contracts:'Contratos Ativos',
    contractReport:'Relatório de contratos',
    customerContractReport:'Relatório do cliente',
    production:'Produção e metas',
    laboratory:'Laboratório',
    labSpecimens:'CPs e rompimentos',
    labDocuments:'Laudos',
    labDocument:'Laudo laboratorial',
    labReports:'Relatórios do laboratório',
    labMoisture:'Umidade da areia',
    labMoldingSheet:'Ficha de moldagem',
    labTrials:'Ensaios',
    labTrial:'Detalhes do ensaio',
    labTrialMaterials:'Cimentos e aditivos',
    labTrialReport:'Relatório de ensaio',
    ticketLabDocument:'Laudo do chamado',
    tickets:'Chamados Técnico/Comercial',
    ticketView:'Detalhes do chamado',
    ticketReport:'Relatório de chamados',
    equipmentMaintenance:'Manutenção',
    maintenanceInbox:'Negociação de manutenções',
    maintenanceReport:'Relatório de manutenção',
    management:'Gerência',
    pumpPrograms:'Programação Equipamentos',
    pumpProgramReport:'Prévia da programação'
  })[state.page]||'Operação';
}
function render({loading=false,error=null}={}) {
  state.navGroups??={};
  if(state.navPage!==state.page){if(['agenda','requests','next','shiftRoster','shiftEditor','shiftHistory','shiftReport','pumpPrograms','pumpProgramReport'].includes(state.page))state.navGroups.agenda=true;if(['customers','contracts','contractReport','customerContractReport'].includes(state.page))state.navGroups.customers=true;if(labPages.includes(state.page))state.navGroups.laboratory=true;state.navPage=state.page;}
  const weighbridge=isProductionWeighbridge(),readOnly=isScheduleViewer();
  const title=pageTitle(weighbridge,readOnly);
  const pendingPage=loading||error!==null;
  const pageHeading=state.page==='requests'?(isManager()?'Solicitações de reserva':'Minhas solicitações'):title;
  const contents=pendingPage?heading(pageHeading,'')+(error===null?'<div class="page-transition" aria-hidden="true"></div>':`<div class="notice" role="alert">${esc(error)} <button type="button" id="retry-page">Tentar novamente</button></div>`):pageContent();
  const scheduleNav=nav('agenda','Agenda de obras','calendar')+nav('next',weighbridge?'Agenda de amanhã':'Agenda de carregamentos','truck')+(weighbridge?nav('shiftRoster','Escala de motoristas CB','users'):'');
  const pending=readOnly?0:bookingInformationPendingCount()+appointmentChangePendingCount()+(canTickets()?ticketPendingCount():0)+state.requests.filter(r=>r.status==='pendente').length+maintenancePendingCount(state.user.role==='manutencao'?'maintenance':'logistics');
  app.innerHTML=`<div class="shell"><aside class="sidebar">${brand()}<div class="nav-caption">OPERAÇÃO</div><nav>${readOnly?scheduleNav:labOperator()?labNavigation():engineeringRole()?nav('tickets','Chamados Técnico/Comercial','request',ticketPendingCount())+labNavigation():state.user.role==='manutencao'?nav('equipmentMaintenance','Manutenção','wrench'):`${nav('home','Início','home')}${navGroup('agenda','Agenda de obras','calendar',nav('requests',isManager()?'Solicitações':'Minhas solicitações','request',pending)+(isManager()?nav('next','Agenda de amanhã','truck')+nav('shiftRoster','Escala','users')+nav('pumpPrograms','Programação Equipamentos','boomTruck'):''))}${nav(['changes','production'].includes(state.page)?state.page:'reports','Relatórios','chart')}${navGroup('customers','Clientes','users',isManager()?nav('contracts','Contratos Ativos','request'):'')}${canManageProduction()?nav('management','Gerência','pump'):''}${canMaintenance()?nav('equipmentMaintenance','Manutenção','wrench'):''}${canTickets()?nav('tickets','Chamados Técnico/Comercial','request',ticketPendingCount()):''}${canLab()?labNavigation():''}${state.user.role==='programador'?nav('settings','Configurações','settings'):''}`}<button class="nav-item" id="my-password">${icon('settings')} Alterar senha</button></nav><div class="sidebar-bottom"><div class="unit-tag">UNIDADE ATUAL${state.units?.length>1?unitSwitcher('unit-switch-sidebar','Unidade atual'):`<strong>${esc(unitLabel())}</strong>`}</div><div class="user-box">${readOnly?profileAvatar(state.user.id,state.user.name):`<button class="profile-photo-button" id="my-photo" aria-label="Alterar foto de perfil">${profileAvatar(state.user.id,state.user.name)}</button>`}<div><strong>${state.user.role==='programador'?programmerCrown+' ':''}${esc(state.user.name)}</strong><small>${roleNames[state.user.role]}</small></div><button class="logout" data-logout aria-label="Sair">${icon('logout')}</button></div></div></aside><main class="main"><header class="topbar"><div class="breadcrumb">Operação ${icon('right')} <strong>${title}</strong></div><div class="top-actions">${readOnly?'':`<button class="top-profile" id="top-profile" aria-label="Meu perfil">${profileAvatar(state.user.id,state.user.name)}<span>${esc(state.user.name.split(' ')[0])}</span></button>`}<span class="live"><i class="dot"></i> ${esc(unitLabel())}</span>${readOnly?'':`<button class="icon-only" id="notifications" aria-label="Notificações">${icon('bell')}${pending?`<span class="badge pendente">${pending}</span>`:''}</button>`}<button class="icon-only mobile-password" id="mobile-password" aria-label="Alterar minha senha">${icon('settings')}</button><button class="icon-only" data-logout aria-label="Sair">${icon('logout')}</button></div></header><div class="content"><div class="branch-tabs"><button class="branch-tab${state.units?.length>1?' branch-tab-with-switch':''}" type="button">${icon('pin')} ${esc(unitLabel())}</button>${state.units?.length>1?unitSwitcher('unit-switch-mobile','Trocar unidade'):''}<span class="branch-note">Unidade de programação</span>${state.page==='home'?'<div id="online-users" class="online-users" role="group" aria-label="Usuários online"></div>':''}</div><section id="page-content" data-rendered-page="${esc(state.page)}"${pendingPage?' data-navigation-pending':''}>${contents}</section><footer class="footer-note"><span>ConcretLog · Tecnologia que move o concreto</span><span>Horários locais de ${esc(unitName())} · UTC−3</span></footer></div></main></div>`;
  bindShell();
  if(!pendingPage)bindPage();
  if(error!==null)$('#retry-page').onclick=refresh;
  renderOnlineUsers();
}
function pageContent() {return ({pumpPrograms:pumpProgramsPage,pumpProgramReport:pumpProgramReportPage,shiftRoster:shiftRosterPage,shiftEditor:shiftEditorPage,shiftHistory:shiftHistoryPage,shiftReport:shiftReportPage,labTrials:labTrialsPage,labTrial:labTrialPage,labTrialMaterials:labTrialMaterialsPage,labTrialReport:labTrialPage,laboratory:labSamplesPage,labSpecimens:labSpecimensPage,labDocuments:labDocumentsPage,labDocument:labDocumentPage,labReports:labReportPage,labMoisture:labMoisturePage,labMoldingSheet:labMoldingSheetPage,ticketLabDocument:labDocumentPage,tickets:ticketsPage,ticketView:ticketViewPage,ticketReport:ticketReportPage,home:homePage,agenda:agendaPage,requests:requestsPage,reports:reportPage,next:nextPage,settings:settingsPage,changes:changesPage,customers:customersPage,contracts:contractsPage,contractReport:contractReportPage,customerContractReport:customerContractReportPage,production:productionReportPage,equipmentMaintenance:equipmentMaintenancePage,maintenanceInbox:maintenanceInboxPage,maintenanceReport:maintenanceReportPage,management:managementPage})[state.page]();}
function stat(label,value,unit,note,ico) {return `<div class="stat"><div class="stat-top">${label}<span class="stat-icon">${icon(ico)}</span></div><div class="stat-value">${value} <span>${unit}</span></div><small>${note}</small></div>`;}
function agendaPage() {
  const readOnly=isScheduleViewer();
  const rows=state.appointments.filter(a=>a.status!=='cancelado');
  const volume=rows.reduce((n,a)=>n+(a.planned_volume||0),0),trips=rows.reduce((n,a)=>n+(a.trips||0),0);
  const out=state.meta.pumps.filter(p=>p.maintenance||state.maintenances.some(m=>m.pump_id===p.id)).length;
  const stats=isManager()||readOnly?stat('Volume programado',num(volume),'m³','No período selecionado','cube')+stat('Obras agendadas',rows.length,'obras',`${rows.filter(a=>a.type==='convencional').length} entregas convencionais`,'grid')+stat('Viagens previstas',trips,'viagens','Estimativa automática por capacidade','truck')+stat('Bombas da filial',state.meta.pumps.length,'bombas',readOnly?'Na programação da filial':`${out} com bloqueio no período · veja horários abaixo`,'pump'):stat('Bombas da filial',state.meta.pumps.length,'bombas','Consulte os intervalos livres abaixo','pump')+stat('Suas solicitações',state.requests.length,'pedidos','Reservas sujeitas à aprovação','request')+stat('Aguardando resposta',state.requests.filter(r=>r.status==='pendente'||r.status==='ajuste').length,'pedidos','Acompanhe na aba Solicitações','clock')+stat('Pedidos aprovados',state.requests.filter(r=>r.status==='aprovada').length,'pedidos','Confirmações da logística','check');
  const tomorrowButton=`<button id="tomorrow">${icon('export')} Agenda de amanhã</button>`;
  const actions=readOnly?tomorrowButton:`${state.user.canTestInformationNotifications?`<button type="button" id="test-information-notification">${icon('bell')} Testar notificação</button>`:''}${isManager()?`<button id="register-maintenance">${icon('settings')} Bomba em manutenção</button>`:''}<button id="availability">${icon('clock')} Consultar disponibilidade</button>${tomorrowButton}<button class="primary" id="new-booking">${icon('plus')} ${isManager()?'Novo agendamento':'Solicitar reserva'}</button>`;
  return agendaHeader(actions,rows)+`<div class="stats ${isManager()?'agenda-stats':''}">${stats}</div><div${readOnly?'':' class="workspace"'}><div class="panel"><div class="panel-header"><div><h2>${state.mode==='day'?fmt(state.date,{weekday:'long',day:'numeric',month:'long'}):state.mode==='week'?'Programação da semana':fmt(state.date,{month:'long',year:'numeric'})}</h2></div><small>${readOnly?'Entregas programadas':'Disponibilidade por intervalo'}</small></div><div class="toolbar"><div class="date-controls"><button id="previous" aria-label="Período anterior">${icon('left')}</button><input type="date" id="agenda-date" value="${state.date}" aria-label="Data da agenda"><button id="next-date" aria-label="Próximo período">${icon('right')}</button><button id="today">Hoje</button><button type="button" id="agenda-tomorrow">Amanhã</button></div><div class="segmented">${[['day','Dia'],['week','Semana'],['month','Mês']].map(([m,l])=>`<button data-mode="${m}" class="${state.mode===m?'selected':''}">${l}</button>`).join('')}</div></div>${state.mode==='day'?dayGrid(rows):state.mode==='week'?weekGrid(rows):monthGrid(rows)}<div class="legend"><span><i></i> Com bomba</span><span><i class="blue"></i> Convencional</span><span><i class="yellow"></i> Em atendimento</span>${readOnly?'':`<span>${state.meta.buffer} min entre obras da mesma bomba</span>`}</div></div>${readOnly?'':agendaSide(rows)}</div>`;
}
function deliveredVolumeWarning(date) {
  if(!date||date>=today())return '';
  return '<span class="booking-volume-warning" role="img" aria-label="Volume entregue pendente" title="Informe o volume entregue deste atendimento"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3Z"/><path class="warning-mark" d="M12 9v5m0 3h.01"/></svg></span>';
}
function deliveredVolumeButton(a) {
  const confirmed=a.delivered_volume!==null&&a.delivered_volume!==undefined;
  const pendingDate=!confirmed&&a.status!=='cancelado'?a.date:'';
  return `<button type="button" data-confirm-delivered="${a.id}" ${pendingDate?`data-pending-volume-date="${esc(pendingDate)}"`:''} class="${confirmed?'volume-confirmed':''}">${confirmed?`Entregue: ${num(a.delivered_volume)} m³`:`Confirmar volume entregue${deliveredVolumeWarning(pendingDate)}`}</button>`;
}
function updateDeliveredVolumeWarnings() {
  $$('[data-pending-volume-date]').forEach(button=>{
    const warning=$('.booking-volume-warning',button),needed=button.dataset.pendingVolumeDate<today();
    if(needed&&!warning)button.insertAdjacentHTML('beforeend',deliveredVolumeWarning(button.dataset.pendingVolumeDate));
    else if(!needed)warning?.remove();
  });
}
function booking(a) {
  const manager=isManager(),seller=state.user.role==='vendedor',readOnly=isScheduleViewer();
  const foreignBooking=!readOnly&&!manager&&!a.own_booking;
  if(foreignBooking&&!(seller&&state.user.canViewUnitSchedule===true))return `<div class="booking"><div class="booking-time">${a.start} — ${endTime(a)}</div><strong>${esc(a.customer?customerName(a.customer):'Horário ocupado')}</strong><div class="booking-footer"><span>${bookingSellerIdentity(a)}</span><span class="booking-trip-estimate"><span>${a.trips??0} viagens</span><small>${a.required_cbs??0} ${a.required_cbs===1?'CB necessário':'CBs necessários'}</small></span></div></div>`;
  const reference=commercialReference(a),tag=manager?'button':'div',requiredCBs=CBEstimate.requiredCBs(a);
  const identity=foreignBooking?bookingSellerIdentity(a):sellerIdentity(a.seller_id,a.seller_name);
  const canEditInformation=!readOnly&&!foreignBooking,canRequestChange=seller&&a.own_booking;
  const informationComplete=canEditInformation&&BookingInformation.complete(a);
  const customer=esc(customerName(a.customer)),address=esc(addressName(a.work));
  return `<div class="booking-entry ${manager?'has-cb-edit':''}">
    <${tag} class="booking ${a.type==='convencional'?'conventional':''} ${a.status}" ${manager?`data-booking="${a.id}"`:''}>
      <div class="booking-time"><span>${a.start} — ${endTime(a)}</span><span>${num(a.planned_volume)} m³</span></div>
      <strong title="${customer}">${customer}</strong>
      <p>${esc(displayPiece(a.piece))} · ${esc(displayCardResistance(a.resistance))}<span class="booking-address" title="${address}">${address}</span></p>
      ${a.slump?`<p class="booking-slump">${esc(displaySlump(a.slump))}</p>`:''}
      ${reference?`<p class="booking-reference">${esc(reference)}</p>`:''}
      <div class="booking-footer"><span>${identity}</span><span class="booking-trip-estimate"><span>${a.trips} viagens</span><small>${requiredCBs} ${requiredCBs===1?'CB necessário':'CBs necessários'}</small></span></div>
    </${tag}>
    ${manager?`<button type="button" class="booking-volume-edit booking-cb-edit" data-edit-cb-demand="${a.id}" aria-label="Editar CBs necessários" title="Editar CBs necessários">${icon('pencil')}</button><div class="booking-repeat-action">${deliveredVolumeButton(a)}<button type="button" data-repeat-booking="${a.id}">Repetir agendamento</button></div>`:''}
    ${canEditInformation?`<button class="booking-information ${informationComplete?'information-complete':''}" data-information="${a.id}" aria-label="${informationComplete?'Informações completas — abrir e editar':'Adicionar informações'}" title="${informationComplete?'Informações completas — abrir e editar':'Adicionar informações'}">${informationComplete?icon('check'):icon('plus')+' Adicionar informações'}</button>`:''}
    ${canRequestChange?`<button class="booking-information" data-request-appointment-change="${a.id}">${icon('pencil')} Solicitar alteração</button><button class="booking-information" data-appointment-change-history="${a.id}">Histórico de alterações</button>`:''}
  </div>`;
}
function slot(p,period) {return isScheduleViewer()?'':`<button class="slot" data-slot="${p?.id||''}" data-period="${period}" ${p?.maintenance||p?.active===0?'disabled':''}>${p?.maintenance?'Em manutenção':icon('plus')+' Consultar / agendar'}</button>`;}
function dayGrid(rows) {
  const lanes=[...state.meta.pumps.filter(p=>p.active!==0||rows.some(a=>a.pump_id===p.id)),{id:null,name:'Convencional',description:'Entrega sem bomba'}];
  return `<div class="schedule-head"><div>RECURSO</div><div>MANHÃ <span class="muted">· até 12h</span></div><div>TARDE <span class="muted">· a partir de 12h</span></div></div>${!state.meta.pumps.length?'<div class="notice">Nenhuma bomba cadastrada. Gerente ou Programador pode cadastrá-las em Gerência.</div>':''}${lanes.map(p=>{
    const own=rows.filter(a=>a.pump_id===p.id),maintenance=p.id?maintenanceOnDay(state.date,p.id):[];
    const dayStart=state.date+'T00:00',dayEnd=shift(state.date,1)+'T00:00';
    const full=p.maintenance||maintenance.some(m=>m.starts_at<=dayStart&&m.ends_at>=dayEnd),resource={...p,maintenance:full};
    const blocks=period=>maintenance.filter(m=>m.starts_at<(period==='morning'?state.date+'T12:00':dayEnd)&&m.ends_at>(period==='morning'?dayStart:state.date+'T12:00')).map(m=>`<div class="maintenance-block">${icon('settings')}<div><strong>Em manutenção</strong><small>${esc(maintenanceTime(m))}</small>${m.reason?`<p>${esc(m.reason)}</p>`:''}</div></div>`).join('');
    return `<div class="lane ${p.id?'':'lane-conventional'}"><div class="lane-name"><strong>${esc(p.name)}</strong><small>${full?'Em manutenção':maintenance.length?'Bloqueio parcial':p.id?'Bombeamento':'Entrega direta'}</small><small>${own.length} ${p.id?'obra':'entrega'}${own.length===1?'':'s'}</small></div><div class="lane-cell">${blocks('morning')}${own.filter(a=>a.start<'12:00').map(booking).join('')}${slot(resource,'morning')}</div><div class="lane-cell">${blocks('afternoon')}${own.filter(a=>p.id?endTime(a)>'12:00':a.start>='12:00').map(a=>a.start<'12:00'?`<div class="hint">${icon('clock')} Ocupada até ${endTime(a)} · serviço iniciado pela manhã</div>`:booking(a)).join('')}${slot(resource,'afternoon')}</div></div>`;
  }).join('')}`;
}
function weekGrid(rows) {
  const [from]=range();return `<div class="week-grid">${Array.from({length:7},(_,i)=>{const d=shift(from,i), list=rows.filter(a=>a.date===d);return `<div class="week-day"><button class="day-heading" data-day="${d}">${fmt(d,{weekday:'short'})} <strong>${d.slice(8)}</strong></button><small>${list.length} agendamentos${maintenanceOnDay(d).length?' · '+maintenanceOnDay(d).length+' manutenção(ões)':''}</small>${list.map(booking).join('')}${isScheduleViewer()?'':`<button class="slot" data-new-date="${d}">${icon('plus')} Agendar</button>`}</div>`;}).join('')}</div>`;
}
function monthGrid(rows) {
  const [first,last]=monthRange(state.date),offset=(new Date(first+'T12:00:00').getDay()+6)%7;
  return `<div class="month-grid">${['SEG','TER','QUA','QUI','SEX','SÁB','DOM'].map(d=>`<div class="month-weekday">${d}</div>`).join('')}${Array.from({length:offset},()=>'<div class="month-day filler"></div>').join('')}${Array.from({length:Number(last.slice(8))},(_,i)=>{const d=shift(first,i),list=rows.filter(a=>a.date===d);return `<button class="month-day ${d===today()?'today':''}" data-day="${d}" aria-label="${esc(fmt(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}" aria-describedby="month-preview-${d}"><strong>${i+1}</strong>${list.length?`<small>${list.length} obras</small>${isManager()?`<small>${num(list.reduce((s,a)=>s+a.planned_volume,0))} m³</small>`:''}`:'<small>Ver horários</small>'}${maintenanceOnDay(d).length?'<small>Manutenção programada</small>':''}${monthDayPreview(d,list)}</button>`;}).join('')}</div>`;
}
function agendaSide(rows) {
  const pumpVolume=rows.filter(a=>a.type==='bomba').reduce((s,a)=>s+(a.planned_volume||0),0);
  const convVolume=rows.filter(a=>a.type==='convencional').reduce((s,a)=>s+(a.planned_volume||0),0);
  const pending=state.requests.filter(r=>r.status==='pendente'||r.status==='ajuste');
  return `<aside class="side-stack">${isManager()?`<div class="panel side-panel"><h2>Visão da operação</h2><p>Volumes do período selecionado</p><div class="summary-row"><span>Com bombeamento</span><strong>${num(pumpVolume)} m³</strong></div><div class="summary-row"><span>Convencional</span><strong>${num(convVolume)} m³</strong></div><div class="summary-row total"><span>Total programado</span><strong>${num(pumpVolume+convVolume)} m³</strong></div><div class="hint">${icon('info')} Viagens estimadas pelo volume ÷ capacidade escolhida (8, 9 ou 10 m³), arredondadas para cima. A frota disponível pode variar por dia.</div></div>`:''}<div class="panel side-panel"><h2>${isManager()?'Solicitações de reserva':'Seus pedidos'}</h2><p>${pending.length} aguardando análise ou ajuste</p>${pending.slice(0,3).map(r=>`<div class="pending-card"><strong>${esc(customerName(r.customer))}</strong><p>${fmt(r.date)} · ${r.start} · ${num(r.planned_volume)} m³</p><p>${sellerIdentity(r.seller_id,r.seller_name)}</p><button data-request="${r.id}">Ver solicitação ${icon('right')}</button></div>`).join('')||'<div class="empty">Tudo em dia.<br>Nenhuma solicitação pendente.</div>'}<button class="mini-link" data-goto="requests">Ver todas as solicitações ${icon('right')}</button></div><div class="panel side-panel"><h2>Planeje os próximos dias</h2><p>Alterne entre dia, semana e mês para consultar a agenda futura. Uma solicitação só reserva a bomba depois da aprovação.</p></div>${cbUtilizationPanel()}</aside>`;
}
function requestsPage() {
  return appointmentChangesPanel()+(isManager()?`<div class="notice">Manutenções aguardando negociação: ${state.maintenanceSummary?.pending_total??(state.maintenanceJobs||[]).filter(j=>j.status==='negociando').length} <button id="maintenance-inbox">Negociar manutenções</button></div>`:'')+heading(isManager()?'Solicitações de reserva':'Minhas solicitações',isManager()?'Analise os pedidos dos vendedores e confirme a programação.':'Solicite um horário e acompanhe a resposta da logística.',!isManager()?`<button class="primary" id="new-booking">${icon('plus')} Solicitar reserva</button>`:'')+`<div class="notice">${isManager()?'A aprovação verifica conflitos novamente e cria o agendamento. Pedidos pendentes não bloqueiam bombas.':'Você pode consultar os clientes da agenda; somente as suas obras permitem adicionar informações. O vendedor é vinculado automaticamente à solicitação.'}</div><div class="panel"><div class="table-wrap"><table><thead><tr><th>CLIENTE / OBRA</th><th>DATA / HORÁRIO</th><th>VOLUME</th><th>VENDEDOR</th><th>SITUAÇÃO</th><th></th></tr></thead><tbody>${state.requests.map(r=>`<tr><td><strong>${esc(customerName(r.customer))}</strong>${reportWorkName(r)?`<small>${esc(reportWorkName(r))}</small>`:''}<small>${esc(addressName(r.work))}</small></td><td>${fmt(r.date)}<small>${r.start} · ${hoursLabel(r.duration)}</small></td><td>${num(r.planned_volume)} m³<small>${r.type==='bomba'?'Com bomba':'Convencional'}</small></td><td>${sellerIdentity(r.seller_id,r.seller_name)}</td><td>${badge(r.status)}</td><td><button data-request="${r.id}">Detalhes</button></td></tr>`).join('')||'<tr><td colspan="6"><div class="empty">Nenhuma solicitação por aqui ainda.</div></td></tr>'}</tbody></table></div></div>`;
}
async function loadReport() {
  const selected=loadingReportDate(),from=state.page==='next'?selected:state.from,to=state.page==='next'?selected:state.to;
  state.report=await api(`/report?from=${from}&to=${to}&seller=${encodeURIComponent(state.page==='next'?'':state.seller)}&type=${encodeURIComponent(state.page==='next'?'':state.type)}&status=${encodeURIComponent(state.page==='next'?'':state.status)}`);
  if(state.page==='next')state.loadingEquipmentMaintenance=await api('/equipment-maintenance/calendar?'+new URLSearchParams({from:selected,to:selected}));
}
function reportPage() {
  const rows=state.report, groups=new Map();
  for(const a of rows) {if(!groups.has(a.seller_id)) groups.set(a.seller_id,{id:a.seller_id,name:a.seller_name,count:0,planned:0,delivered:0,missing:0}); const g=groups.get(a.seller_id);g.count++;g.planned+=a.planned_volume;if(a.delivered_volume===null)g.missing++;else g.delivered+=a.delivered_volume;}
  return reportTabs('reports')+heading('Relatórios','Volume programado e efetivamente entregue, por vendedor.',`<button id="export">${icon('export')} Exportar CSV</button><button id="print">Imprimir</button>`)+reportHeader('Programação e volumes',`${fmt(state.from)} a ${fmt(state.to)}`)+`<div class="panel"><form class="filters" id="report-filters"><label>Data inicial<input type="date" name="from" value="${state.from}" required></label><label>Data final<input type="date" name="to" value="${state.to}" required></label><label>Vendedor<select name="seller"><option value="">${isManager()?'Todos os vendedores':'Meu resultado'}</option>${state.meta.sellers.map(s=>`<option value="${s.id}" ${String(s.id)===state.seller?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label><label>Entrega<select name="type"><option value="">Todas</option><option value="bomba" ${state.type==='bomba'?'selected':''}>Com bomba</option><option value="convencional" ${state.type==='convencional'?'selected':''}>Convencional</option></select></label><label>Status<select name="status"><option value="">Ativas e concluídas</option>${['confirmado','andamento','concluido','cancelado'].map(s=>`<option value="${s}" ${state.status===s?'selected':''}>${statusNames[s]}</option>`).join('')}</select></label><button type="submit" class="primary">Filtrar</button><div class="actions span-2 no-print"><button type="button" data-shortcut="today">Hoje</button><button type="button" data-shortcut="week">Esta semana</button><button type="button" data-shortcut="month">Este mês</button><button type="button" data-shortcut="next">Próximo mês</button></div></form><div class="panel-header"><h2>${esc(unitLabel())}</h2><small>${fmt(state.from)} a ${fmt(state.to)} · data programada da entrega</small></div>${reportTotals(rows)}<div class="table-wrap"><table><thead><tr><th>VENDEDOR</th><th>OBRAS</th><th>PROGRAMADO</th><th>ENTREGUE INFORMADO</th><th>DIFERENÇA</th></tr></thead><tbody>${[...groups.values()].map(g=>`<tr><td>${sellerIdentity(g.id,g.name)}</td><td>${g.count}</td><td>${num(g.planned)} m³</td><td>${num(g.delivered)} m³${g.missing?`<small>${g.missing} obra(s) sem volume entregue</small>`:''}</td><td>${g.missing?'<span class="muted">Aguardando informações</span>':`${num(g.delivered-g.planned)} m³`}</td></tr>`).join('')||'<tr><td colspan="5"><div class="empty">Nenhuma programação no período selecionado.</div></td></tr>'}</tbody></table></div></div><h2 class="section-title detail-title">Detalhamento por obra</h2><div class="panel">${detailTable(rows)}</div>`;
}
function reportTotals(rows,{showMissing=true}={}) {
  return `<div class="report-summary"><div><small>Programado</small><strong>${num(rows.reduce((s,a)=>s+a.planned_volume,0))} <span>m³</span></strong></div><div><small>Entregue informado</small><strong>${num(rows.reduce((s,a)=>s+(a.delivered_volume??0),0))} <span>m³</span></strong></div>${showMissing?`<div><small>Sem volume entregue</small><strong>${rows.filter(a=>a.delivered_volume===null).length} <span>obras</span></strong></div>`:''}<div><small>Viagens previstas</small><strong>${rows.reduce((s,a)=>s+a.trips,0)} <span>viagens</span></strong></div></div>`;
}
function detailTable(rows) {
  return `<div class="table-wrap"><table><thead><tr><th>DATA / HORA</th><th>CLIENTE / OBRA</th><th>VENDEDOR</th><th>ENTREGA</th><th>PROGRAMADO</th><th>ENTREGUE</th><th>STATUS</th></tr></thead><tbody>${rows.map(a=>`<tr><td>${fmt(a.date)}<small>${a.start} — ${endTime(a)}</small></td><td><strong>${esc(customerName(a.customer))}</strong>${reportWorkName(a)?`<small>${esc(reportWorkName(a))}</small>`:''}<small>${esc(addressName(a.work))}</small>${a.piece?`<small>${esc(displayPiece(a.piece))}</small>`:''}${a.slump?`<small>${esc(displaySlump(a.slump))}</small>`:''}</td><td>${sellerIdentity(a.seller_id,a.seller_name)}</td><td>${esc(a.pump_name||'Convencional')}</td><td>${num(a.planned_volume)} m³</td><td>${a.delivered_volume===null?'<span class="muted">Não informado</span>':num(a.delivered_volume)+' m³'}</td><td>${badge(a.status)}</td></tr>`).join('')||'<tr><td colspan="7"><div class="empty">Nenhuma obra encontrada.</div></td></tr>'}</tbody></table></div>`;
}
function nextPage() {
  const rows=state.report,date=loadingReportDate(),isTomorrow=date===shift(today(),1);
  const weighbridge=isProductionWeighbridge(),readOnly=isScheduleViewer();
  const dateActions=weighbridge?'':`<button id="loading-report-date">${icon('calendar')} Outras datas</button>${!isTomorrow?moduleHomeButton('loading-report-tomorrow','Voltar para amanhã'):''}`;
  const csvAction=readOnly?'':`<button id="export">${icon('export')} Exportar CSV</button>`;
  const printAction=readOnly&&!weighbridge?'':'<button class="primary" id="print">Imprimir programação</button>';
  return heading(weighbridge||isTomorrow&&!readOnly?'Agenda de amanhã':'Agenda de carregamentos',`${fmt(date,{weekday:'long',day:'numeric',month:'long',year:'numeric'})} · ${unitLabel('Cascavel – PR')}`,dateActions+csvAction+printAction)+reportHeader('Programação de carregamentos',fmt(date,{day:'numeric',month:'long',year:'numeric'}))+`${readOnly?'':'<div class="notice no-print">Relatório para preparar os carregamentos. Exportação genérica em CSV; a importação direta depende do formato aceito pelo sistema da concreteira.</div>'}<div class="panel">${reportTotals(rows,{showMissing:false})}<div class="table-wrap"><table><thead><tr><th>HORÁRIO</th><th>CLIENTE / OBRA</th><th>ENTREGA</th><th>CONCRETO</th><th>VOLUME / VIAGENS</th><th>VENDEDOR / OBSERVAÇÕES</th><th>CONTATO</th></tr></thead><tbody>${rows.map(a=>`<tr><td>${a.start}<small>Até ${endTime(a)}</small></td><td><strong>${esc(commercialTitle(a))}</strong>${reportWorkName(a)?`<small>${esc(reportWorkName(a))}</small>`:''}<small>${esc(addressName(a.work))}</small><small>${esc(displayPiece(a.piece))}</small></td><td>${esc(a.pump_name||'Convencional')}</td><td>${esc(displayResistance(a.resistance))}<small>${esc(displayGravel(a.gravel))}</small><small>${esc(displaySlump(a.slump))}</small></td><td>${num(a.planned_volume)} m³<small>${a.trips} viagens previstas</small><small>${CBEstimate.requiredCBs(a)} ${CBEstimate.requiredCBs(a)===1?'CB reservado':'CBs reservados'}</small></td><td>${sellerIdentity(a.seller_id,a.seller_name)}<small>${esc(a.notes||'Sem observações')}</small></td><td class="report-contact">${contactDisplay(a)}</td></tr>`).join('')||'<tr><td colspan="7"><div class="empty">Não há obras programadas para esta data.</div></td></tr>'}</tbody></table></div></div>`+(readOnly?'':loadingMaintenanceTable());
}
function canManageTeamUser(user) {
  return user && state.user?.role==='programador' && user.id!==state.user.id && user.role!=='programador';
}
const teamUserUnit=user=>user.unitId||user.unit_id;
function teamUserAvatar(user) {
  const options=Object.hasOwn(user,'photoVersion') ? {photoVersion:user.photoVersion,central:true} : undefined;
  return profileAvatar(user.id,user.name,options);
}
function teamUserRow(user) {
  const manageable=canManageTeamUser(user);
  const removable=state.concresuperProduction&&manageable;
  const name=esc(user.name);
  const unitId=teamUserUnit(user);
  const unitLabel=state.unitOptions?.find(unit=>unit.id===unitId)?.label;
  const hasPhoto=Object.hasOwn(user,'photoVersion') ? user.photoVersion : state.meta.profiles?.some(profile=>profile.id===user.id&&profile.version);
  return `<div class="list-row${removable?' team-user-removable':''}">
    <div class="team-member">
      <button class="team-photo-button" data-user-photo="${user.id}" aria-label="Alterar foto de ${name}" title="Alterar foto de ${name}">${teamUserAvatar(user)}</button>
      <div><strong>${name}</strong><small>${esc(user.username)}</small>${unitLabel?`<small>${esc(unitLabel)}</small>`:''}<small class="team-photo-status">${hasPhoto?'Com foto':'Sem foto'}</small></div>
    </div>
    <div>
      <span class="badge">${roleNames[user.role]}</span>
      <small>${esc(user.status)}${user.must_change?' · senha temporária':''}</small>
      <div class="actions user-actions">
        <button data-user-edit-name="${user.id}">${icon('edit')} Editar nome</button>
        ${manageable?`<button data-user-access="${user.id}">Acesso</button><button data-user-reset="${user.id}">Redefinir senha</button>`:''}
      </div>
    </div>
    ${removable?`<button type="button" class="team-user-remove" data-user-remove="${user.id}" aria-label="Excluir usuário ${name}" title="Excluir usuário ${name}">${icon('trash')}</button>`:''}
  </div>`;
}
function settingsPage() {
  return heading('Configurações','Cadastros e regras da unidade '+unitLabel('Cascavel – PR')+'.')+`<div class="notice">Perfil Programador · acesso administrativo.${state.unitOptions?.length?'':' Esta primeira versão atende à filial Cascavel. Novas filiais e login compartilhado serão integrados após definir a estrutura do outro sistema.'}</div><div class="settings-grid"><div><div class="panel"><div class="panel-header"><h2>Equipe e acessos</h2><button class="soft" id="new-user">${icon('plus')} Novo usuário</button></div>${state.users.map(teamUserRow).join('')}</div></div><div>${canLab()?`<div class="panel"><div class="panel-header"><h2>Responsável técnico do laboratório</h2></div><form id="lab-responsible-form" class="settings-form"><label>Responsável técnico<input name="responsible_name" required maxlength="200" value="${esc(state.labPolicy?.responsible_name||'')}"></label><label>CREA<input name="crea" required maxlength="100" value="${esc(state.labPolicy?.crea||'')}"></label><p class="subtitle">Usado automaticamente nos novos laudos. Documentos já emitidos mantêm os dados registrados na emissão.</p><button class="primary" type="submit">Salvar responsável técnico</button></form></div>`:''}<div class="panel"><div class="panel-header"><h2>Regras de agendamento</h2></div><form id="settings-form" class="settings-form"><label>Intervalo mínimo entre obras (minutos)<input type="number" min="0" max="240" name="buffer" value="${state.meta.buffer}" required></label><p class="subtitle">Tempo reservado para deslocamento e preparação da mesma bomba. Alterar esta regra não reorganiza reservas existentes.</p><button class="primary" type="submit">Salvar configuração</button></form></div><div class="panel"><div class="panel-header"><h2>Histórico de alterações</h2><small>Últimas 100 ações</small></div>${state.audit.slice(0,12).map(a=>`<div class="audit-item"><strong>${esc(a.user_name)}</strong> · ${esc(a.action)} ${esc(a.entity)} #${a.entity_id}<br><small>${esc(a.created_at)} UTC</small></div>`).join('')||'<div class="empty">Nenhuma alteração registrada.</div>'}</div></div></div>`;
}
function bindShell() {
  $$('[data-unit-switcher]').forEach(bindUnitSwitcher);
  $$('[data-nav-expand]').forEach(button=>button.onclick=()=>{const group=button.dataset.navExpand,open=button.getAttribute('aria-expanded')!=='true';state.navGroups[group]=open;$('#nav-submenu-'+group).hidden=!open;button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',(open?'Fechar':'Abrir')+' menus de '+(group==='agenda'?'Agenda de obras':group==='laboratory'?'Laboratório':'Clientes'));button.querySelector('path').setAttribute('d',open?'m6 15 6-6 6 6':'m6 9 6 6 6-6');});
  $$('[data-page],[data-goto]').forEach(b=>b.onclick=async()=>{state.page=b.dataset.page||b.dataset.goto;if(state.page==='next')state.loadingDate='';await refresh();});
  if($('#my-photo'))$('#my-photo').onclick=()=>openProfilePhoto();
  if($('#top-profile'))$('#top-profile').onclick=()=>openProfilePhoto();
  $$('[data-home-date]').forEach(b=>b.onclick=async()=>{state.page='agenda';state.mode='day';state.date=b.dataset.homeDate;await refresh();});
  $$('[data-logout]').forEach(b=>b.onclick=async()=>{try{stopPresence();await api('/logout',{method:'POST',body:'{}'});clearInterval(poll);state.user=null;await boot();}catch(e){toast(e.message,true);}});
  if($('#notifications'))$('#notifications').onclick=()=>{if(engineeringRole()||state.page==='tickets'||state.page==='ticketView'||state.page==='ticketReport'){state.page='tickets';refresh();}else if(state.user.role==='manutencao'){state.page='equipmentMaintenance';refresh();}else showNotifications();};
  if($('#my-password'))$('#my-password').onclick=()=>passwordChange(false);
  if($('#mobile-password'))$('#mobile-password').onclick=()=>passwordChange(false);
}
function bindPage() {
 bindPumpPrograms();
 bindAppointmentChanges();
 $$('[data-edit-cb-demand]').forEach(b=>b.onclick=()=>editCBDemand(Number(b.dataset.editCbDemand)));
  bindContracts();bindEquipmentMaintenance();bindTickets();bindLaboratory();bindLaboratoryTrials();bindShiftRoster();
  if($('#loading-report-date'))$('#loading-report-date').onclick=loadingDateForm;
  if($('#loading-report-tomorrow'))$('#loading-report-tomorrow').onclick=async()=>{state.loadingDate='';await refresh();};
  $$('[data-user-photo]').forEach(button=>button.onclick=()=>{
    const user=state.users.find(account=>account.id===Number(button.dataset.userPhoto));
    if(user)openProfilePhoto(user,true);
  });
  if($('#test-information-notification'))$('#test-information-notification').onclick=testInformationNotification;
  if($('#new-booking'))$('#new-booking').onclick=()=>bookingForm();
  if($('#availability'))$('#availability').onclick=availabilityForm;
  if($('#register-maintenance'))$('#register-maintenance').onclick=()=>maintenanceForm();
  $$('[data-schedule-maintenance]').forEach(b=>b.onclick=()=>maintenanceForm(Number(b.dataset.scheduleMaintenance)));
  if($('#tomorrow'))$('#tomorrow').onclick=async()=>{if(!isManager()&&!isScheduleViewer()){state.date=shift(today(),1);state.mode='day';}else{state.page='next';state.loadingDate='';}await refresh();};
  if($('#agenda-date'))$('#agenda-date').onchange=async e=>{if(e.target.value){state.date=e.target.value;await refresh();}};
  for(const [id,dir] of [['previous',-1],['next-date',1]])if($('#'+id))$('#'+id).onclick=async()=>{if(state.mode==='month'){const d=new Date(state.date+'T12:00:00');d.setDate(1);d.setMonth(d.getMonth()+dir);state.date=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`;}else state.date=shift(state.date,dir*(state.mode==='week'?7:1));await refresh();};
  if($('#today'))$('#today').onclick=async()=>{state.date=today();await refresh();};
  if($('#agenda-tomorrow'))$('#agenda-tomorrow').onclick=async()=>{state.date=shift(today(),1);await refresh();};
  $$('[data-mode]').forEach(b=>b.onclick=async()=>{state.mode=b.dataset.mode;await refresh();});
  $$('[data-day]').forEach(b=>b.onclick=async()=>{state.date=b.dataset.day;state.mode='day';await refresh();});
  $$('.month-day[data-day]').forEach(b=>{b.onmouseenter=b.onfocus=()=>b.classList.remove('preview-dismissed');});
  $$('[data-new-date]').forEach(b=>b.onclick=()=>bookingForm({date:b.dataset.newDate}));
  $$('[data-slot]').forEach(b=>b.onclick=()=>bookingForm({pump_id:b.dataset.slot,type:b.dataset.slot?'bomba':'convencional',start:b.dataset.period==='morning'?'07:00':'13:00'}));
  $$('[data-confirm-delivered]').forEach(b=>b.onclick=()=>confirmDeliveredVolume(Number(b.dataset.confirmDelivered)));
  $$('[data-repeat-booking]').forEach(b=>b.onclick=async()=>{try{RecurringBookings.open(await api('/appointments/'+b.dataset.repeatBooking));}catch(error){toast(error.message,true);}});
  $$('[data-information]').forEach(b=>b.onclick=()=>openCommercialInformation(Number(b.dataset.information)));
  $$('[data-booking]').forEach(b=>b.onclick=()=>editBooking(state.appointments.find(a=>a.id===Number(b.dataset.booking))));
  $$('[data-request]').forEach(b=>b.onclick=()=>requestDetails(state.requests.find(r=>r.id===Number(b.dataset.request))));
  if($('#print'))$('#print').onclick=async()=>{
   if(weighbridgeReportDateChanged()){
    await refresh();
    if(weighbridgeReportDateChanged())return;
   }
   await printReport();
  };
  if($('#export'))$('#export').onclick=state.page==='changes'?exportChanges:state.page==='production'?exportProduction:exportCsv;
  bindChangesAndCustomers();
  if($('#management-fleet-date'))$('#management-fleet-date').onchange=async e=>{if(e.target.value){state.managementDate=e.target.value;await refresh();}};
  bindManagementGoalCard();
  if($('#management-adjust-fleet'))$('#management-adjust-fleet').onclick=cbForm;
  if($('#production-filters'))bindProductionFilters($('#production-filters'));
  if($('#adjust-fleet'))$('#adjust-fleet').onclick=()=>fleetForm();
  if($('#edit-goal'))$('#edit-goal').onclick=()=>goalForm(state.page==='production'?state.productionReport:state.production);
  if($('#production-month'))$('#production-month').onchange=async e=>{if(e.target.value){state.goalMonth=e.target.value;await refresh();}};
  if($('#report-filters'))$('#report-filters').onsubmit=async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target));if(data.from>data.to)return toast('A data inicial deve ser anterior à final.',true);Object.assign(state,data);await refresh();};
  $$('[data-shortcut]').forEach(b=>b.onclick=async()=>{let from=today(),to=today();const action=b.dataset.shortcut;if(action==='week'){const day=new Date(from+'T12:00:00').getDay();from=shift(from,-((day+6)%7));to=shift(from,6);}if(action==='month')[from,to]=monthRange(today());if(action==='next'){const d=new Date(today()+'T12:00:00');d.setDate(1);d.setMonth(d.getMonth()+1);[from,to]=monthRange(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`);}if(state.page==='changes'){state.changeFilters.from=from;state.changeFilters.to=to;}else{state.from=from;state.to=to;}await refresh();});
  if($('#new-user'))$('#new-user').onclick=userForm;
  $$('[data-user-edit-name]').forEach(b=>b.onclick=()=>editUserName(Number(b.dataset.userEditName)));
  $$('[data-user-access]').forEach(b=>b.onclick=()=>userAccess(Number(b.dataset.userAccess)));
  $$('[data-user-reset]').forEach(b=>b.onclick=()=>resetUserPassword(Number(b.dataset.userReset)));
  $$('[data-user-remove]').forEach(b=>b.onclick=()=>removeTeamUser(Number(b.dataset.userRemove)));
  if($('#new-pump'))$('#new-pump').onclick=pumpForm;
  $$('[data-maintenance]').forEach(b=>b.onclick=async()=>{const p=state.meta.pumps.find(p=>p.id===Number(b.dataset.maintenance));if(!confirm(p.maintenance?'Liberar esta bomba para novos agendamentos?':'Colocar em manutenção? Reservas existentes não serão canceladas; revise a agenda.'))return;try{await api('/pumps/'+p.id,{method:'PATCH',body:JSON.stringify({maintenance:!p.maintenance})});await refresh();}catch(e){toast(e.message,true);}});
  if($('#lab-responsible-form'))$('#lab-responsible-form').onsubmit=async e=>{e.preventDefault();const button=$('[type=submit]',e.target);button.disabled=true;try{await api('/laboratory/policy',{method:'PATCH',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});toast('Responsável técnico salvo.');await refresh();}catch(error){toast(error.message,true);button.disabled=false;}};
  if($('#settings-form'))$('#settings-form').onsubmit=async e=>{e.preventDefault();try{await api('/settings',{method:'PATCH',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});toast('Configuração salva.');await refresh();}catch(error){toast(error.message,true);}};
}
function pumpOptions(selected='') {return '<option value="">Selecione a bomba</option>'+state.meta.pumps.filter(p=>p.active!==0||String(p.id)===String(selected)).map(p=>`<option value="${p.id}" ${String(p.id)===String(selected)?'selected':''} ${p.maintenance||p.active===0?'disabled':''}>${esc(p.name)}${p.maintenance?' · manutenção':''}</option>`).join('');}
function bookingForm(prefill={}) {
  if((!isManager()||prefill.contract)&&!prefill.availabilityChecked)return availabilityCalendar({prefill});
  const request=!isManager();
  dialog(request?'Solicitar reserva':'Novo agendamento',unitLabel('Cascavel – PR')+' · Horários e duração flexíveis',`<form id="booking-form"><div class="form-grid"><label class="span-2">Nome do cliente *<input name="customer" required maxlength="200" placeholder="Nome do cliente"></label><label class="span-2">Nome da obra *<input name="work_name" required maxlength="200" placeholder="Ex.: Residencial Alameda"></label><label class="span-2">Endereço da obra *<input name="work" required maxlength="500" placeholder="Identificação e localização da obra"></label>${contactInputs()}<label>Data *<input type="date" name="date" required value="${prefill.date||state.date}"></label><label>Horário de início *<input type="time" name="start" required value="${prefill.start||'07:00'}"></label>${hoursField('Duração prevista (horas) *',prefill.duration||120)}<label>Tipo de entrega *<select name="type"><option value="bomba">Com bomba</option><option value="convencional" ${prefill.type==='convencional'?'selected':''}>Convencional — sem bomba</option></select></label>${!request?`<label id="pump-field">Bomba *<select name="pump_id">${pumpOptions(prefill.pump_id)}</select></label><label>Vendedor responsável *<select name="seller_id" required><option value="">Selecione o vendedor</option>${state.meta.sellers.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>`:''}<label>Volume programado (m³) *<input type="number" title="Use múltiplos de 0,5 m³" name="planned_volume" min="0.5" step="0.5" required placeholder="Ex.: 32"></label>${tripFields(0,9)}${gravelInput()}${slumpInput()}<label>Resistência / Fck *<input name="resistance" required placeholder="Ex.: 30 MPa"></label><label class="span-2">Peça a concretar *<input name="piece" required placeholder="Ex.: Laje, fundação, pilares"></label><label class="span-2">Observações<textarea name="notes" maxlength="2000" placeholder="Ex.: com fibra, slump máximo 16, cuidados de acesso…"></textarea></label></div><div class="hint">${icon('info')}${request?'O pedido será analisado pela logística. Não há bloqueio de horário até a aprovação.':`A reserva considera a duração e ${state.meta.buffer} minutos entre obras da mesma bomba. O volume programado pode ser ajustado depois na edição do pedido.`}</div>${footer(request?'Enviar solicitação':'Confirmar agendamento')}</form>`,async data=>{
    await api(prefill.contract?'/contracts/'+prefill.contract.id+'/bookings':request?'/requests':'/appointments',{method:'POST',body:JSON.stringify({...data,...(prefill.contract?{expected_version:prefill.contract.version}:{})})});modal.close();toast(request?'Solicitação enviada à logística.':'Agendamento confirmado.');await refresh();
  });
  const type=$('[name=type]',modal);type.onchange=()=>{const el=$('#pump-field',modal);if(el){el.hidden=type.value==='convencional';$('[name=pump_id]',modal).required=type.value==='bomba';}};type.onchange();bindConventionalStart($('#booking-form',modal),{autoSuggest:true});
  if(prefill.contract){
   const c=prefill.contract,form=$('#booking-form',modal);
   for(const [name,value] of Object.entries({customer:c.customer,work_name:c.work_name,work:c.address,seller_id:c.seller_id,contact_name:c.contact_name,contact_phone:c.contact_phone})){const field=$('[name='+name+']',form);field.value=value;field.disabled=true;}
   $('.form-grid',form).insertAdjacentHTML('beforeend',contractFollowup(c));
   $('.form-grid',form).insertAdjacentHTML('afterend','<button type="button" id="contract-availability">Consultar disponibilidade neste intervalo</button><div id="contract-availability-result" aria-live="polite"></div>');
   $('#contract-availability',form).onclick=async()=>{try{const values=Object.fromEntries(new FormData(form));const result=await api('/availability?'+new URLSearchParams({date:values.date,start:values.start,duration:hoursToMinutes(values.duration_hours)}));$('#contract-availability-result',form).innerHTML='<div class="hint">A consulta não reserva o horário. A disponibilidade será conferida novamente ao salvar.</div>'+result.pumps.map(p=>'<div class="list-row"><strong>'+esc(p.name)+'</strong><span class="badge '+(p.available?'concluido':'ocupado')+'">'+(p.available?'Disponível':p.maintenance?'Manutenção':'Ocupada')+'</span></div>').join('');}catch(e){toast(e.message,true);}};
  }else customerPicker(prefill.customerRecord);
}
function bookingPencil(id,label){return `<button type="button" id="${esc(id)}" class="booking-volume-edit" aria-label="${esc(label)}" title="${esc(label)}">${icon('pencil')}</button>`;}
function editBooking(a) {
  if(!a||!isManager())return;
  dialog(customerName(a.customer),'Editar agenda e registrar volume entregue',`<div class="booking-actions"><button type="button" id="reschedule-booking">${icon('calendar')} Remarcar agendamento</button>${a.status!=='cancelado'?'<button type="button" class="danger" id="cancel-booking">Cancelar agendamento</button>':''}<button type="button" id="booking-history">Histórico</button><button type="button" data-appointment-change-history="${a.id}">Alterações solicitadas</button></div><div class="detail-grid"><div><small>Obra</small><span id="booking-work-value">${esc(addressName(a.work))}</span> ${bookingPencil('booking-edit-work','Editar obra')}</div><div><small>Vendedor</small>${sellerIdentity(a.seller_id,a.seller_name)}</div><div><small>Concreto</small><span id="booking-concrete-value">${esc(a.gravel)} · ${esc(a.resistance)}</span> ${bookingPencil('booking-edit-concrete','Editar concreto')}</div><div><small>Peça / programado</small><span id="booking-piece-value">${esc(displayPiece(a.piece))}</span> · <span id="booking-planned-value">${num(a.planned_volume)}</span> m³ ${bookingPencil('booking-edit-volume','Editar peça e volume')}</div></div>${a.notes?`<div class="notes-box">${esc(a.notes)}</div>`:''}<form><div class="form-grid"><fieldset class="span-2 booking-inline-editor booking-planned-edit" hidden disabled><legend>Peça e volume</legend><label>Peça a concretar *<input name="piece" required maxlength="200" value="${esc(a.piece||'')}"></label><label>Volume programado (m³)<input type="number" title="Use múltiplos de 0,5 m³" name="planned_volume" min="0.5" max="100000" step="0.5" value="${a.planned_volume}" required></label></fieldset><fieldset class="span-2 booking-inline-editor booking-work-edit" hidden disabled><legend>Obra</legend><label>Nome da obra *<input name="work_name" maxlength="200" required value="${esc(a.work_name||a.customer)}"></label><label>Endereço da obra *<input name="work" maxlength="500" required value="${esc(a.work||'')}"></label></fieldset><fieldset class="span-2 booking-inline-editor booking-concrete-edit" hidden disabled><legend>Concreto</legend>${gravelInput(a.gravel,true)}<label>Resistência / Fck *<input name="resistance" maxlength="200" required value="${esc(a.resistance||'')}" placeholder="Ex.: 30 MPa"></label></fieldset>${contactInputs(a)}${slumpInput(a.slump)}<label>Data<input type="date" name="date" required value="${a.date}"></label><label>Horário de início<input type="time" name="start" required value="${a.start}"></label>${hoursField('Duração (horas)',a.duration)}<label>Tipo<select name="type"><option value="bomba">Com bomba</option><option value="convencional" ${a.type==='convencional'?'selected':''}>Convencional</option></select></label><label>Bomba<select name="pump_id">${pumpOptions(a.pump_id)}</select></label><label>Situação<select name="status">${['confirmado','andamento','concluido','cancelado'].map(s=>`<option value="${s}" ${a.status===s?'selected':''}>${statusNames[s]}</option>`).join('')}</select></label><label>Volume realmente entregue (m³)<input type="number" title="Use múltiplos de 0,5 m³" name="delivered_volume" min="0" step="0.5" value="${a.delivered_volume??''}" placeholder="Ainda não informado"></label>${tripFields(a.planned_volume,a.load_capacity,a.trips)}</div><label class="change-reason" hidden><span data-booking-reason-label>Motivo da remarcação *</span><textarea name="reason" maxlength="1000" placeholder="Informe o motivo da mudança de data"></textarea></label><div class="hint">${icon('info')} Deixe o volume entregue vazio enquanto não houver informação. Use o lápis ao lado de Peça / programado para ajustar o volume previsto.</div>${footer('Salvar alterações')}</form>`,async data=>{await api('/appointments/'+a.id,{method:'PATCH',body:JSON.stringify({...data,expected:expectedSchedule(a),expected_information_version:a.information_version,expected_planned_volume:a.planned_volume})});modal.close();toast('Agendamento atualizado.');await refresh();});
  const reveal=(selector,name)=>{const panel=$(selector,modal),input=$('[name='+name+']',panel);panel.hidden=false;panel.disabled=false;input.focus();if(input.select)input.select();panel.scrollIntoView({block:'nearest',behavior:'smooth'});};
  $('#booking-edit-volume',modal).onclick=()=>reveal('.booking-planned-edit','piece');
  $('#booking-edit-concrete',modal).onclick=()=>reveal('.booking-concrete-edit','gravel');
  $('#booking-edit-work',modal).onclick=()=>reveal('.booking-work-edit','work_name');
  $('[name=piece]',modal).addEventListener('input',e=>$('#booking-piece-value',modal).textContent=e.target.value);
  $('[name=work]',modal).addEventListener('input',e=>$('#booking-work-value',modal).textContent=e.target.value);
  const updateConcrete=()=>$('#booking-concrete-value',modal).textContent=$('[name=gravel]',modal).value+' · '+$('[name=resistance]',modal).value;for(const name of ['gravel','resistance']){const input=$('[name='+name+']',modal);input.addEventListener('input',updateConcrete);input.addEventListener('change',updateConcrete);}
  $('[name=planned_volume]',modal).addEventListener('input',event=>{$('#booking-planned-value',modal).textContent=event.target.value?num(Number(event.target.value)):'—';const capacity=$('[name=load_capacity]',modal);if(!capacity.value){capacity.value='9';capacity.dispatchEvent(new Event('change',{bubbles:true}));}});
  bindAppointmentChanges(modal);
  bindConventionalStart($('form',modal),{except:a.id});
  bindBookingReason(a);
  $('#reschedule-booking',modal).onclick=()=>changeBooking(a,'remarcar');
  if($('#cancel-booking',modal))$('#cancel-booking',modal).onclick=()=>changeBooking(a,'cancelar');
  $('#booking-history',modal).onclick=()=>bookingHistory(a);
}
function requestDetails(r) {
  if(!r)return;
  const canReview=isManager()&&['pendente','ajuste'].includes(r.status);
  dialog('Solicitação #'+r.id,customerName(r.customer)+' · '+r.seller_name,`<div class="detail-grid"><div><small>Data / horário</small>${fmt(r.date)} · ${r.start}</div><div><small>Duração prevista</small>${hoursLabel(r.duration)}</div><div><small>Cliente</small>${esc(customerName(r.customer))}</div><div><small>Contato</small>${contactDisplay(r)}</div><div><small>Obra</small>${esc(addressName(r.work))}</div><div><small>Volume / viagens</small>${num(r.planned_volume)} m³ · ${r.trips} viagens</div><div><small>Tipo de entrega</small>${r.type==='bomba'?'Com bomba':'Convencional'}</div><div><small>Brita / Fck</small>${esc(r.gravel)} · ${esc(r.resistance)}</div><div><small>Slump</small>${esc(normalizeSlump(r.slump)||'Não informado')}</div><div><small>Peça</small>${esc(displayPiece(r.piece))}</div></div>${r.notes?`<div class="notes-box">${esc(r.notes)}</div>`:''}${r.response?`<div class="notice">Resposta da logística: ${esc(r.response)}</div>`:''}${canReview?`<form><div class="form-grid"><label class="span-2">Decisão<select name="status"><option value="aprovada">Aprovar e criar agendamento</option><option value="ajuste">Propor ajuste</option><option value="recusada">Recusar solicitação</option></select></label>${r.type==='bomba'?`<label class="span-2">Bomba para aprovação<select name="pump_id">${pumpOptions()}</select></label>`:''}<label>Data da confirmação<input type="date" name="date" value="${r.date}" required></label><label>Horário<input type="time" name="start" value="${r.start}" required></label>${hoursField('Duração (horas)',r.duration)}${tripFields(r.planned_volume,r.load_capacity||9)}<label class="span-2">Resposta / motivo<textarea name="response" placeholder="Explique recusas ou propostas de outro horário"></textarea></label></div>${footer('Registrar resposta')}</form>`:`<p>${badge(r.status)}</p>`}`,canReview?async data=>{await api('/requests/'+r.id,{method:'PATCH',body:JSON.stringify(data)});modal.close();toast('Resposta registrada.');await refresh();}:null);
}
function userForm() {
  dialog('Cadastrar usuário','Acesso aprovado com troca de senha no primeiro login',`<form><div class="form-grid"><label class="span-2">Nome completo<input name="name" required maxlength="200"></label><label class="span-2">Nome de usuário<input name="username" required minlength="3" maxlength="32" pattern="(?:[A-Za-z0-9_.]|-){3,32}" autocomplete="off"></label><label>Perfil<select name="role">${assignableRoles().map(([r,n])=>`<option value="${r}" ${r==='vendedor'?'selected':''}>${n}</option>`).join('')}</select></label>${unitField(state.unitOptions)}<label>Senha temporária<input name="password" type="password" minlength="8" maxlength="128" required autocomplete="new-password"></label><label class="span-2">Confirme a senha temporária<input name="confirmation" type="password" minlength="8" maxlength="128" required autocomplete="new-password"></label></div>${footer('Cadastrar usuário')}</form>`,async(data,form)=>{
    if(data.password!==data.confirmation)throw Error('As senhas não conferem.');
    await api('/users',{method:'POST',body:JSON.stringify(data)});form.reset();modal.close();toast('Usuário cadastrado. A troca da senha será obrigatória no primeiro acesso.');await refresh();
  });
}
function updateTeamUser(user,data) {
  return api('/users/'+user.id,{method:'PATCH',...unitRequestOptions(teamUserUnit(user)),body:JSON.stringify(data)});
}
function editUserName(id){
 const user=state.users.find(u=>u.id===id);if(!user)return;
 dialog('Editar nome do usuário','Login: '+user.username,`<form><label>Nome completo *<input name="name" required maxlength="200" autocomplete="off" value="${esc(user.name)}"></label>${footer('Salvar nome')}</form>`,async data=>{const result=await updateTeamUser(user,{action:'rename',name:data.name,expected_name:user.name});if(id===state.user.id)state.user.name=result.name;modal.close();await refresh();toast('Nome atualizado.');});
}
function userAccess(id) {
  const user=state.users.find(u=>u.id===id);
  const roles=assignableRoles();
  dialog('Acesso de '+user.name,'Aprovar, bloquear ou ajustar o perfil',`<form><div class="form-grid"><label>Perfil<select name="role" required>${roles.some(([role])=>role===user.role)?'':'<option value="" disabled selected>Selecione um perfil</option>'}${roles.map(([r,n])=>`<option value="${r}" ${r===user.role?'selected':''}>${n}</option>`).join('')}</select></label>${unitField(state.unitOptions,teamUserUnit(user)||null)}<label>Situação<select name="status"><option value="aprovado">Aprovado</option><option value="bloqueado" ${user.status==='bloqueado'?'selected':''}>Bloqueado</option></select></label></div>${footer('Salvar acesso')}</form>`,async data=>{await updateTeamUser(user,data);modal.close();toast('Acesso atualizado.');await refresh();});
}
function removeTeamUser(id) {
  const user=state.users.find(account=>account.id===id);
  if(!state.concresuperProduction||!canManageTeamUser(user))return;
  dialog('Excluir usuário',user.name+' · '+user.username,
    `<form id="remove-team-user-form"><p>A exclusão encerra o acesso dessa conta ao sistema.</p>${footer('Confirmar exclusão')}</form>`,
    async ()=>{
      await api('/users/'+id,{method:'DELETE',...unitRequestOptions(teamUserUnit(user))});
      state.users=state.users.filter(account=>account.id!==id);
      modal.close();
      if(state.page==='settings')render();
      toast('Usuário excluído.');
      await refresh();
    }
  );
}
function resetUserPassword(id) {
  const user=state.users.find(u=>u.id===id);
  dialog('Redefinir senha','Usuário: '+user.name,`<form><div class="form-grid"><label class="span-2">Nova senha temporária<input name="password" type="password" required minlength="8" maxlength="128" autocomplete="new-password"></label><label class="span-2">Confirme a senha temporária<input name="confirmation" type="password" required minlength="8" maxlength="128" autocomplete="new-password"></label><label class="span-2">Sua senha de Programador<input name="currentPassword" type="password" required maxlength="128" autocomplete="current-password"></label></div><div class="hint">${icon('info')} As sessões desse usuário serão encerradas. Ele deverá criar uma senha pessoal no próximo acesso.</div>${footer('Redefinir senha')}</form>`,async(data,form)=>{if(data.password!==data.confirmation)throw Error('As senhas não conferem.');await updateTeamUser(user,{...data,action:'reset-password'});form.reset();modal.close();toast('Senha redefinida.');await refresh();});
}
function rentedPumpField(rented=false) {
  return `<label class="span-2 shift-pump-toggle"><input type="checkbox" name="rented" value="1"${rented?' checked':''}>Bomba Locada</label>`;
}
function pumpForm() {
  dialog('Cadastrar bomba','Cadastre apenas os recursos reais da filial',`<form><div class="form-grid"><label class="span-2">Código da bomba<input name="name" required maxlength="50" placeholder="Ex.: BL216"></label><label>Placa<input name="plate" maxlength="8" placeholder="ABC1D23"></label>${unitField(state.units)}<input type="hidden" name="branch" value="pacaembu"><label class="span-2">Descrição<input name="description" maxlength="200" placeholder="Tipo, alcance ou identificação"></label>${rentedPumpField()}</div>${footer('Cadastrar bomba')}</form>`,async data=>{await writeInUnit('/pumps',{...data,rented:data.rented==='1'});modal.close();toast(unitSaveMessage('Bomba cadastrada',data.unitId));await refresh();});
}
function showNotifications(changed) {
  const list=changed||state.requests.filter(r=>isManager()?['pendente','ajuste'].includes(r.status):true).slice(0,10);
  dialog('Central de notificações',isManager()?'Pedidos dos vendedores para análise':'Acompanhe as respostas da logística',list.length?list.map(r=>`<div class="notification"><strong>${esc(customerName(r.customer))}</strong> ${badge(r.status)}<small>${fmt(r.date)} · ${r.start} · ${num(r.planned_volume)} m³ · ${sellerIdentity(r.seller_id,r.seller_name)}</small>${r.response?`<p>${esc(r.response)}</p>`:''}<button data-open-request="${r.id}">Ver solicitação</button></div>`).join(''):'<div class="empty">Nenhuma notificação por aqui.</div>',null);
  if(canAppointmentChanges()&&appointmentChangePendingCount()){$('.modal-body',modal).insertAdjacentHTML('afterbegin',`<div class="notice">${appointmentChangePendingCount()} solicitações de alteração de pedidos aguardando análise. <button id="notifications-appointment-changes">Ver alterações de pedidos</button></div>`);$('#notifications-appointment-changes',modal).onclick=()=>{modal.close();state.page='requests';refresh();};}
  if(isManager()&&(state.maintenanceJobs||[]).some(j=>maintenanceAwaiting(j,'logistics'))){$('.modal-body',modal).insertAdjacentHTML('afterbegin','<div class="notice">Há propostas de manutenção aguardando logística. <button id="notification-maintenance">Ver propostas de manutenção</button></div>');$('#notification-maintenance',modal).onclick=()=>{modal.close();state.page='maintenanceInbox';refresh();};}
  addInformationNotifications();
  $$('[data-open-request]',modal).forEach(b=>b.onclick=()=>requestDetails(state.requests.find(r=>r.id===Number(b.dataset.openRequest))));
}
function weighbridgeReportDateChanged(){
 return isProductionWeighbridge()&&state.page==='next'&&state.loadingDate!==shift(today(),1);
}
async function refreshAgendaWhenChanged() {
  const page=state.page,version=await api('/agenda-version');
  if(page!==state.page||(version.version===state.agendaVersion?.version&&!weighbridgeReportDateChanged())||modal.open||document.activeElement?.matches('input,select,textarea')||$('#page-content')?.hasAttribute('aria-busy'))return;
  if(await load({agendaVersion:version,canCommit:backgroundRefreshAllowed}))render();
}
function startPolling() {
  clearInterval(poll);startPresence();
  // Existing pending requests are shown once when the user signs in.
  const pending=state.requests.filter(r=>isManager()&&r.status==='pendente');
  if(pending.length&&!modal.open)showNotifications(pending.slice(0,5));
  maybeShowInformationReminders();
  poll=setInterval(async()=>{
    updateDeliveredVolumeWarnings();
    if(!state.user||labOperator()||polling)return;polling=true;
    try {
      if(isScheduleViewer()){
       if(state.page==='agenda'||state.page==='next')await refreshAgendaWhenChanged();
       return;
      }
      const summaries=await api('/notification-summary');
      state.bookingInformationSummary=summaries.bookingInformationSummary;updateMaintenanceNotifications();maybeShowInformationReminders();
      if(canTickets()){
       const summary=summaries.ticketSummary,received=!!state.ticketSummary&&summary.version!==state.ticketSummary.version,changed=!!state.ticketNeedsRefresh||received;if(changed)state.ticketNeedsRefresh=true;state.ticketSummary=summary;updateMaintenanceNotifications();
       const navButton=$('.sidebar [data-page=tickets]');if(navButton){let badge=$('.count',navButton);if(summary.pending){if(!badge){badge=document.createElement('span');badge.className='count';navButton.append(badge);}badge.textContent=summary.pending;}else badge?.remove();}
       if(changed&&!modal.open){if(['tickets','ticketView','ticketReport'].includes(state.page)&&!$('#ticket-answer-form textarea')?.value&&!$('#ticket-answer-form [type=file]')?.files.length){if(await load({canCommit:backgroundRefreshAllowed}))render();}if(received)toast('Há atualizações nos chamados Técnico/Comercial.');}
       if(engineeringRole())return;
      }
      if(['manutencao','gerente','programador','controlador','gerente_concresuper'].includes(permissionRole())){
       const summary=summaries.maintenanceSummary,changed=!!state.maintenanceNeedsRefresh||(!!state.maintenanceSummary&&summary.version!==state.maintenanceSummary.version);if(changed)state.maintenanceNeedsRefresh=true;state.maintenanceSummary=summary;updateMaintenanceNotifications();
       if(changed&&!modal.open&&['equipmentMaintenance','maintenanceInbox','requests','agenda','management'].includes(state.page)){if(await load({canCommit:backgroundRefreshAllowed}))render();}if(state.user.role==='manutencao')return;
      }
      if(canAppointmentChanges()){const summary=summaries.appointmentChangeSummary,changed=state.appointmentChangeSummary&&summary.version!==state.appointmentChangeSummary.version;state.appointmentChangeSummary=summary;updateMaintenanceNotifications();if(changed){toast('Há atualizações nas alterações solicitadas de pedidos.');if(state.page==='requests'&&!modal.open){if(await load({canCommit:backgroundRefreshAllowed}))render();}}}
      if(['home','agenda'].includes(state.page))await refreshAgendaWhenChanged();
      const requests=await api('/requests');
      const changed=requests.filter(r=>isManager()?(!seen.has(r.id)&&r.status==='pendente'):(seen.has(r.id)&&seen.get(r.id)!==r.status));
      state.requests=requests;
      if(state.page==='contracts'&&backgroundRefreshAllowed()){
       const generation=pageLoadGeneration,status=state.contractStatus||'ativo';
       const rows=await api('/contracts?status='+status);
       if(generation===pageLoadGeneration&&state.page==='contracts'&&backgroundRefreshAllowed()&&(JSON.stringify(rows)!==JSON.stringify(state.contracts)||state.contractDay!==today())){state.contracts=rows;state.contractDay=today();render();}
      }
      // Do not lose popups while another form is being filled out.
      if(changed.length){if(!modal.open){showNotifications(changed);changed.forEach(r=>seen.set(r.id,r.status));}else toast('Há novas atualizações nas solicitações.');}
      requests.filter(r=>!changed.includes(r)).forEach(r=>seen.set(r.id,r.status));
    } catch(e){ if(state.user)console.warn(isScheduleViewer()?'Atualização da programação indisponível.':'Atualização de solicitações indisponível.'); }
    finally{polling=false;}
  },15000);
}
function csvCell(value) {
  let s=String(value??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;
  return '"'+s.replace(/"/g,'""')+'"';
}
function exportCsv() {
  const header=['Filial','Data','Início','Término previsto','Cliente','Código do cliente','Código do pedido','Item do pedido','Obra','Vendedor','Tipo','Bomba','Programado m³','Entregue m³','Viagens previstas','Capacidade estimada (m³/viagem)','Brita','Slump','Fck','Peça','Observações','Status','Nome do contato','Telefone do contato','Nome da obra'];
  const records=state.report.map(a=>[unitLabel('Cascavel PR').replace(/\s+[·–-]\s+/,' '),fmt(a.date),a.start,endTime(a),state.page==='next'?commercialTitle(a):customerName(a.customer),a.customer_code||'',a.order_code||'',a.order_item||'',addressName(a.work),a.seller_name,a.type,a.pump_name||'',String(a.planned_volume).replace('.',','),a.delivered_volume===null?'Não informado':String(a.delivered_volume).replace('.',','),a.trips,a.load_capacity??'Previsão antiga',a.gravel,normalizeSlump(a.slump),a.resistance,displayPiece(a.piece),a.notes,statusNames[a.status],a.contact_name||'',a.contact_phone||'',reportWorkName(a)]);
  const content='\uFEFF'+[header,...records].map(r=>r.map(csvCell).join(';')).join('\r\n');
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));link.download=`programacao-${unitFileKey()}-${state.page==='next'?loadingReportDate():state.from}.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
boot();

function installPasswordFields(root) {
  let nextId = 0;
  const eye = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="eye-slash" d="m3 3 18 18"/></svg>';
  function enhance() {
    root.querySelectorAll('input[type="password"]:not([data-password-enhanced])').forEach(input => {
      input.dataset.passwordEnhanced = 'true';
      input.id ||= `password-field-${++nextId}`;
      const wrapper = document.createElement('span');
      wrapper.className = 'password-field';
      input.before(wrapper);
      wrapper.appendChild(input);
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'password-toggle';
      toggle.setAttribute('aria-label', 'Mostrar senha');
      toggle.setAttribute('aria-pressed', 'false');
      toggle.setAttribute('aria-controls', input.id);
      toggle.innerHTML = eye;
      toggle.onclick = () => {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        toggle.setAttribute('aria-label', show ? 'Ocultar senha' : 'Mostrar senha');
        toggle.setAttribute('aria-pressed', String(show));
      };
      wrapper.appendChild(toggle);
    });
  }
  enhance();
  new MutationObserver(enhance).observe(root, { childList: true, subtree: true });
  root.addEventListener('reset', event => {
    event.target.querySelectorAll('[data-password-enhanced]').forEach(input => { input.type = 'password'; });
    event.target.querySelectorAll('.password-toggle').forEach(button => { button.setAttribute('aria-pressed', 'false'); button.setAttribute('aria-label', 'Mostrar senha'); });
  });
}

installPasswordFields(document.body);

function availabilityForm(options={}) {return availabilityCalendar(options?.prefill?options:{});}

function reportTabs(active) {
  return `<div class="report-tabs no-print"><button data-page="reports" class="${active==='reports'?'selected':''}">${icon('chart')} Programação e volumes</button><button data-page="changes" class="${active==='changes'?'selected':''}">${icon('calendar')} Cancelamentos e remarcações</button>${isManager()?`<button data-page="production" class="${active==='production'?'selected':''}">${icon('cube')} Produção e metas</button>`:''}</div>`;
}
function expectedSchedule(a){return Object.fromEntries(['date','start','duration','pump_id','type','status'].map(k=>[k,a[k]]));}
function scheduleText(a){return `${fmt(a.date)} · ${a.start}–${endTime(a)} · ${a.type==='convencional'?'Convencional':a.pump_name||(a.pump_id?'Bomba #'+a.pump_id:'Bomba não registrada')}`;}
function eventTime(e){return e.created_at?new Date(e.created_at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'Data não registrada';}
function bindBookingReason(a,cancel=false,reactivate=false){const form=$('form',modal),reason=$('[name=reason]',form),label=reason.closest('label'),caption=$('[data-booking-reason-label]',label);const update=()=>{const status=$('[name=status]',form)?.value||(reactivate?'confirmado':a.status),isCancel=cancel||(status==='cancelado'&&a.status!=='cancelado'),isReactivation=a.status==='cancelado'&&status!=='cancelado',changedDate=!!$('[name=date]',form)?.value&&$('[name=date]',form).value!==a.date,required=isCancel||isReactivation||changedDate;label.hidden=!required;reason.required=required;reason.disabled=!required;caption.textContent=isCancel?'Motivo do cancelamento *':isReactivation?'Motivo da reativação *':'Motivo da remarcação *';};form.addEventListener('input',update);form.addEventListener('change',update);update();}
function changeBooking(a,action,onSaved){
  const cancel=action==='cancelar';
  dialog(cancel?'Cancelar agendamento':'Remarcar agendamento',customerName(a.customer)+' · '+a.work,`<div class="notice">Programação atual: ${esc(scheduleText(a))}. ${cancel?'O cancelamento libera a bomba e mantém o histórico.':'A nova programação será conferida quanto a conflitos.'}</div><form><div class="form-grid">${!cancel?`<label>Nova data<input type="date" name="date" required value="${a.date}"></label><label>Novo horário<input type="time" name="start" required value="${a.start}"></label>${hoursField('Duração (horas)',a.duration)}<label>Tipo de entrega<select name="type"><option value="bomba">Com bomba</option><option value="convencional" ${a.type==='convencional'?'selected':''}>Convencional</option></select></label><label class="span-2" id="reschedule-pump">Bomba<select name="pump_id">${pumpOptions(a.pump_id)}</select></label>`:''}<label class="span-2 change-reason"><span data-booking-reason-label>Motivo ${cancel?'do cancelamento':'da remarcação'} *</span><textarea name="reason" required maxlength="1000" placeholder="Ex.: solicitação do cliente, chuva, mudança no andamento da obra…"></textarea></label></div>${footer(cancel?'Confirmar cancelamento':'Confirmar remarcação')}</form>`,async data=>{
    const payload={...data,action,status:cancel?'cancelado':a.status==='cancelado'?'confirmado':a.status,expected:expectedSchedule(a)};
    await api('/appointments/'+a.id,{method:'PATCH',body:JSON.stringify(payload)});
    modal.close();toast(cancel?'Agendamento cancelado. Histórico preservado.':'Agendamento remarcado. Histórico preservado.');await refresh();if(onSaved)await onSaved();
  });
  if(!cancel)bindConventionalStart($('form',modal),{except:a.id});
  bindBookingReason(a,cancel,!cancel&&a.status==='cancelado');
  if(!cancel){const type=$('[name=type]',modal);type.onchange=()=>{$('#reschedule-pump',modal).hidden=type.value==='convencional';};type.onchange();}
}
async function bookingHistory(a){
  try{
    const events=await api('/appointments/'+a.id+'/history');
    dialog('Histórico do agendamento',customerName(a.customer)+' · '+a.work,events.length?events.map(e=>`<article class="history-event"><div class="history-heading">${badge(e.kind)}<small>${esc(eventTime(e))}</small></div><p><strong>Antes:</strong> ${esc(scheduleText(e.before))}</p><p><strong>Depois:</strong> ${e.kind==='cancelado'?'Cancelado — horário liberado':esc(scheduleText(e.after))}</p><p><strong>Motivo:</strong> ${esc(e.reason)}</p><small>Registrado por ${esc(e.actor_name||'Responsável não registrado')}</small></article>`).join(''):'<div class="empty">Nenhum cancelamento ou remarcação registrado para esta obra.</div>');
  }catch(error){toast(error.message,true);}
}
function changeFiltersForm(){
  const f=state.changeFilters;
  return `<form class="filters" id="changes-filters"><label>Data inicial<input name="from" type="date" value="${f.from}" required></label><label>Data final<input name="to" type="date" value="${f.to}" required></label><label>Referência da data<select name="basis">${[['event','Data da alteração'],['before','Data anteriormente agendada'],['after','Nova data agendada']].map(([v,n])=>`<option value="${v}" ${f.basis===v?'selected':''}>${n}</option>`).join('')}</select></label><label>Ocorrência<select name="kind"><option value="">Cancelados e remarcados</option><option value="cancelado" ${f.kind==='cancelado'?'selected':''}>Cancelados</option><option value="remarcado" ${f.kind==='remarcado'?'selected':''}>Remarcados</option></select></label><label>Nome do cliente<input name="customer" value="${esc(f.customer)}" placeholder="Buscar cliente"></label><label>Vendedor<select name="seller"><option value="">${isManager()?'Todos os vendedores':'Meu resultado'}</option>${state.meta.sellers.map(s=>`<option value="${s.id}" ${String(s.id)===f.seller?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label><button type="submit" class="primary">Filtrar ocorrências</button><label class="checkbox-label"><input type="checkbox" name="unknown" value="1" ${f.unknown==='1'?'checked':''}> Incluir registros antigos sem data da alteração</label><div class="actions no-print"><button type="button" data-shortcut="today">Hoje</button><button type="button" data-shortcut="week">Esta semana</button><button type="button" data-shortcut="month">Este mês</button><button type="button" data-shortcut="next">Próximo mês</button></div></form>`;
}
function changesPage(){
  const rows=state.changes,canceled=rows.filter(e=>e.kind==='cancelado'),rescheduled=rows.filter(e=>e.kind==='remarcado');
  const unique=new Set(rows.map(e=>e.appointment_id)).size;
  return reportTabs('changes')+heading('Cancelamentos e remarcações','Acompanhe os motivos, os clientes e o impacto na programação.',`<button id="export">${icon('export')} Exportar CSV</button><button id="print">Imprimir / salvar PDF</button>`)+reportHeader('Cancelamentos e remarcações',`${fmt(state.changeFilters.from)} a ${fmt(state.changeFilters.to)}`)+`<div class="panel">${changeFiltersForm()}<div class="panel-header"><h2>${esc(unitLabel())}</h2><small>${fmt(state.changeFilters.from)} a ${fmt(state.changeFilters.to)} · ${esc({event:'Data da alteração',before:'Data anterior da agenda',after:'Nova data da agenda'}[state.changeFilters.basis])}${state.changeFilters.customer?' · Cliente: '+esc(state.changeFilters.customer):''}</small></div></div><div class="stats changes-stats">${stat('Cancelamentos',canceled.length,'ocorrências',num(canceled.reduce((s,e)=>s+e.planned_volume,0))+' m³ cancelados','close')}${stat('Remarcações',rescheduled.length,'ocorrências',num(rescheduled.reduce((s,e)=>s+e.planned_volume,0))+' m³ remarcados','calendar')}${stat('Obras envolvidas',unique,'obras','Contagem de agendamentos distintos','grid')}${stat('Volume movimentado',num(rows.reduce((s,e)=>s+e.planned_volume,0)),'m³','Soma por ocorrência, não por obra única','cube')}</div><div class="notice">Cada alteração é uma ocorrência. Uma mesma obra pode aparecer várias vezes; isso não representa uma nova venda. Os volumes são os programados no momento da alteração. Datas e responsáveis antigos não disponíveis ficam identificados como não registrados.</div>${changesCharts(rows)}<div class="panel"><div class="panel-header"><h2>Detalhamento das ocorrências</h2><small>${rows.length} registros</small></div><div class="table-wrap"><table><thead><tr><th>ALTERAÇÃO / RESPONSÁVEL</th><th>CLIENTE / VENDEDOR</th><th>TIPO / VOLUME</th><th>PROGRAMAÇÃO ANTERIOR</th><th>NOVA PROGRAMAÇÃO</th><th>MOTIVO</th><th class="no-print"></th></tr></thead><tbody>${rows.map(e=>`<tr><td>${esc(eventTime(e))}<small>${esc(e.actor_name||'Não registrado')}</small></td><td><strong>${esc(customerName(e.customer))}</strong>${reportWorkName(e)?`<small>${esc(reportWorkName(e))}</small>`:''}<small>${esc(addressName(e.work))}</small><small>${sellerIdentity(e.seller_id,e.seller_name)}</small></td><td>${badge(e.kind)}<small>${num(e.planned_volume)} m³</small><small>Atual: ${esc(statusNames[e.current_status]||e.current_status)}</small></td><td>${esc(scheduleText(e.before))}</td><td>${e.kind==='cancelado'?'Cancelado':esc(scheduleText(e.after))}</td><td class="reason-cell">${esc(e.reason)}</td><td class="no-print"><button data-view-appointment="${e.appointment_id}">${isManager()?'Abrir obra':'Histórico'}</button></td></tr>`).join('')||'<tr><td colspan="7"><div class="empty">Nenhuma ocorrência encontrada para estes filtros.</div></td></tr>'}</tbody></table></div></div>`;
}
function changesCharts(rows){
  const days=new Map(),clients=new Map(),sellers=new Map();
  const basis=state.changeFilters.basis;
  const month=(new Date(state.changeFilters.to+'T12:00:00')-new Date(state.changeFilters.from+'T12:00:00'))/86400000>62;
  for(const e of rows){
    const d=basis==='before'?e.before.date:basis==='after'?e.after.date:e.event_date;
    if(d){const key=month?d.slice(0,7):d;const g=days.get(key)||{cancelado:0,remarcado:0};g[e.kind]++;days.set(key,g);}
    clients.set(customerName(e.customer),(clients.get(customerName(e.customer))||0)+1);
    const g=sellers.get(e.seller_id)||{id:e.seller_id,name:e.seller_name,cancelado:0,remarcado:0,count:0};g[e.kind]+=e.planned_volume;g.count++;sellers.set(e.seller_id,g);
  }
  const buckets=[...days].sort(([a],[b])=>a.localeCompare(b));
  return `<div class="analytics-grid"><section class="panel chart-wide"><div class="panel-header"><h2>${month?'Evolução mensal':'Evolução por dia'}</h2><small>Quantidade de ocorrências · referência do filtro</small></div><div class="analytics-chart">${buckets.length?columnChart(buckets,month):'<div class="empty">Sem ocorrências com data para desenhar o gráfico.</div>'}</div><div class="legend"><span><i class="red"></i> Cancelamentos</span><span><i class="purple"></i> Remarcações</span></div></section><section class="panel"><div class="panel-header"><h2>Clientes com mais ocorrências</h2><small>Até 6 clientes</small></div><div class="analytics-chart">${clients.size?rankingChart([...clients].sort((a,b)=>b[1]-a[1]).slice(0,6)):'<div class="empty">Sem clientes para comparar.</div>'}</div></section><section class="panel"><div class="panel-header"><h2>Impacto por vendedor</h2><small>Volumes por ocorrência</small></div><div class="analytics-chart">${sellers.size?sellerImpactChart([...sellers.values()]):'<div class="empty">Sem volumes para comparar.</div>'}</div><div class="table-wrap"><table><thead><tr><th>VENDEDOR</th><th>CANCELADO</th><th>REMARCADO</th><th>OCORRÊNCIAS</th></tr></thead><tbody>${[...sellers.values()].sort((a,b)=>b.count-a.count).map(s=>`<tr><td>${sellerIdentity(s.id,s.name)}</td><td>${num(s.cancelado)} m³</td><td>${num(s.remarcado)} m³</td><td>${s.count}</td></tr>`).join('')||'<tr><td colspan="4"><div class="empty">Sem dados para comparar.</div></td></tr>'}</tbody></table></div></section></div>`;
}
function columnChart(buckets,month){
  const w=Math.max(640,buckets.length*56+80),h=240,base=192,plot=150,max=Math.max(3,Math.ceil(Math.max(1,...buckets.map(([,g])=>Math.max(g.cancelado,g.remarcado)))/3)*3);
  const stride=(w-80)/buckets.length;
  const grid=Array.from({length:4},(_,i)=>{const v=max*i/3,y=base-plot*i/3;return `<line x1="45" y1="${y}" x2="${w-15}" y2="${y}" stroke="#e4ebe7"/><text x="34" y="${y+4}" text-anchor="end" fill="#7b8c83" font-size="10">${num(v)}</text>`;}).join('');
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Gráfico de quantidade de cancelamentos e remarcações por período">${grid}${buckets.map(([d,g],i)=>{const x=50+i*stride;return `<g><title>${esc(d)}: ${g.cancelado} cancelamentos e ${g.remarcado} remarcações</title><rect x="${x}" y="${base-g.cancelado/max*plot}" width="14" height="${g.cancelado/max*plot}" rx="3" fill="#bf6262"/><rect x="${x+18}" y="${base-g.remarcado/max*plot}" width="14" height="${g.remarcado/max*plot}" rx="3" fill="#7775b8"/><text x="${x+16}" y="214" text-anchor="middle" fill="#71877b" font-size="10">${month?d.slice(5)+'/'+d.slice(0,4):fmt(d,{day:'2-digit',month:'2-digit'})}</text></g>`;}).join('')}</svg>`;
}
function rankingChart(items){
  const max=Math.max(1,...items.map(([,n])=>n)),height=Math.max(130,items.length*45+25);
  return `<svg viewBox="0 0 520 ${height}" role="img" aria-label="Gráfico dos clientes com mais cancelamentos e remarcações">${items.map(([name,n],i)=>{const y=12+i*45;return `<g><title>${esc(name)}: ${n} ocorrências</title><text x="20" y="${y+10}" font-size="11" fill="#385a49">${esc(name.length>40?name.slice(0,38)+'…':name)}</text><rect x="20" y="${y+18}" width="${n/max*420}" height="10" rx="4" fill="#378364"/><text x="${Math.min(485,50+n/max*420)}" y="${y+27}" font-size="11" fill="#385a49">${n}</text></g>`;}).join('')}</svg>`;
}
function downloadCsv(name,header,rows){
  const content='\uFEFF'+[header,...rows].map(r=>r.map(csvCell).join(';')).join('\r\n');
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
function exportChanges(){
  downloadCsv('cancelamentos-remarcacoes-'+unitFileKey()+'-'+state.changeFilters.from+'.csv',['Filial','Ocorrência','Data da alteração','Cliente','Obra','Vendedor','Volume m³','Data anterior','Hora anterior','Duração anterior (h)','Recurso anterior','Nova data','Novo horário','Nova duração (h)','Novo recurso','Motivo','Responsável','Situação atual','Nome da obra'],state.changes.map(e=>[unitLabel('Cascavel PR').replace(/\s+[·–-]\s+/,' '),e.kind==='cancelado'?'Cancelamento':'Remarcação',eventTime(e),customerName(e.customer),e.work,e.seller_name,String(e.planned_volume).replace('.',','),fmt(e.before.date),e.before.start,hoursValue(e.before.duration).replace('.',','),e.before.pump_name||(e.before.type==='convencional'?'Convencional':e.before.pump_id),e.kind==='cancelado'?'':fmt(e.after.date),e.kind==='cancelado'?'':e.after.start,e.kind==='cancelado'?'':hoursValue(e.after.duration).replace('.',','),e.kind==='cancelado'?'':e.after.pump_name||e.after.pump_id||'Convencional',e.reason,e.actor_name||'Não registrado',statusNames[e.current_status]||e.current_status,reportWorkName(e)]));
}
function customersPage(){
  return heading('Clientes','Informações recuperadas dos agendamentos e solicitações da sua carteira.')+`<div class="panel"><form class="filters" id="customers-filter"><label>Nome do cliente<input name="q" value="${esc(state.customerQuery)}" placeholder="Buscar por nome"></label><button type="submit" class="primary">Buscar clientes</button></form><div class="notice">Ao criar uma nova agenda, contato e telefone são reutilizados. O código só é reaproveitado para o mesmo cliente no mesmo endereço. Preencha a obra, o volume e as especificações de cada entrega. As agendas anteriores permanecem preservadas.</div><div class="table-wrap"><table><thead><tr><th>CLIENTE / ÚLTIMA OBRA</th><th>VENDEDOR</th><th>ÚLTIMA ESPECIFICAÇÃO</th><th>VOLUME / PEÇA</th><th></th></tr></thead><tbody>${state.customers.map(c=>`<tr><td><strong>${esc(customerName(c.name))}</strong><small>${esc(addressName(c.work))}</small></td><td>${sellerIdentity(c.seller_id,c.seller_name)}</td><td>${esc(c.gravel)} · ${esc(c.resistance)}</td><td>${num(c.planned_volume)} m³<small>${esc(displayPiece(c.piece))}</small></td><td><div class="actions customer-actions"><button data-customer-book="${c.id}">${icon('plus')} ${isManager()?'Nova agenda':'Solicitar reserva'}</button>${state.user.role==='programador'?`<button data-customer-edit="${c.id}">${icon('settings')} Editar cliente</button>`:''}</div></td></tr>`).join('')||'<tr><td colspan="5"><div class="empty">Nenhum cliente encontrado. O cadastro é salvo automaticamente ao criar uma agenda ou solicitação.</div></td></tr>'}</tbody></table></div><div class="legend">Até 100 resultados por busca. Use parte do nome para localizar outros clientes.</div></div>`;
}
function customerPicker(selected){
  const form=$('#booking-form',modal);if(!form)return;
  $('.form-grid',form).insertAdjacentHTML('afterbegin','<label class="span-2">Preencher com cliente cadastrado<select id="customer-choice"><option value="">Novo cliente — preencher manualmente</option></select></label><div id="customer-prefill-note" class="notice span-2" hidden></div>');
  $('[name=work]',form).closest('label').insertAdjacentHTML('beforebegin','<label class="span-2">Obras cadastradas<select id="customer-address-choice" aria-label="Obras cadastradas" disabled><option value="">Selecione um cliente cadastrado para consultar as obras</option></select></label>');
  const addressChoice=$('#customer-address-choice',form),workInput=$('[name=work]',form);
  let customers=[],searchTimer,addressGeneration=0,addresses=[],namedWorks=[];
  const addressKey=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ').trim();
  const loadAddresses=async client=>{
   const generation=++addressGeneration;addressChoice.disabled=true;addressChoice.innerHTML='<option value="">Carregando endereços…</option>';
   try{
    const works=await api('/customers/'+client.id+'/works'),values=works.map(work=>work.address);
    if(!form.isConnected||generation!==addressGeneration)return;
    namedWorks=works;addresses=values;addressChoice.innerHTML='<option value="">Adicionar nova obra — preencher abaixo</option>'+namedWorks.map(work=>`<option value="${esc(addressName(work.address))}" data-work-name="${esc(work.work_name)}">${esc(work.work_name?work.work_name+' · '+work.address:work.address)}</option>`).join('');
    addressChoice.disabled=false;const match=namedWorks.findIndex(work=>addressKey(work.address)===addressKey(workInput.value)&&(!$('[name=work_name]',form).value||addressKey(work.work_name)===addressKey($('[name=work_name]',form).value)));addressChoice.selectedIndex=match+1;const chosen=addressChoice.selectedOptions[0]?.dataset.workName;if(chosen&&!$('[name=work_name]',form).value)$('[name=work_name]',form).value=chosen;
   }catch(error){if(form.isConnected&&generation===addressGeneration){addressChoice.innerHTML='<option value="">Digite o endereço no campo abaixo</option>';toast(error.message,true);}}
  };
  addressChoice.closest('label').insertAdjacentHTML('afterend','<button type="button" class="span-2" id="customer-new-work">'+icon('plus')+' Adicionar nova obra</button>');
  $('#customer-new-work',form).onclick=()=>{addressChoice.value='';workInput.value='';$('[name=work_name]',form).value='';$('[name=work_name]',form).focus();};
  addressChoice.onchange=()=>{workInput.value=addressChoice.value.toLocaleUpperCase('pt-BR');$('[name=work_name]',form).value=addressChoice.selectedOptions[0]?.dataset.workName||'';if(!addressChoice.value)workInput.focus();};
  workInput.addEventListener('input',()=>{addressChoice.value=addresses.find(address=>addressKey(address)===addressKey(workInput.value))||'';});
  const apply=c=>{
    if(!c)return;
    const values={customer:customerName(c.name),seller_id:c.seller_id,contact_name:c.contact_name||'',contact_phone:c.contact_phone||''};
    for(const [name,value]of Object.entries(values)){const field=$(`[name="${name}"]`,form);if(field)field.value=value;}
    $('[name=type]',form).onchange();
    loadAddresses(c);
    form.updateTrips?.();
    const note=$('#customer-prefill-note',form);note.hidden=false;note.textContent='Contato e telefone reutilizados. O código só é reaproveitado para o mesmo cliente no mesmo endereço; em outra obra, informe o código próprio.';
  };
  const load=async(q='')=>{if(!form.isConnected||!modal.open)return;try{
    const list=await api('/customers?q='+encodeURIComponent(q));if(!form.isConnected)return;customers=list;
    $('#customer-choice',form).innerHTML='<option value="">Novo cliente — preencher manualmente</option>'+list.map(c=>`<option value="${c.id}">${esc(customerName(c.name))}${isManager()?' · '+esc(c.seller_name):''}</option>`).join('');
    if(selected){const choice=selected;selected=null;apply(choice);$('#customer-choice',form).value=choice.id;}
  }catch(error){if(form.isConnected)toast(error.message,true);}};
  $('#customer-choice',form).onchange=e=>{
   const client=customers.find(c=>c.id===Number(e.target.value));
   if(client)return apply(client);
   ++addressGeneration;addresses=[];addressChoice.disabled=true;addressChoice.innerHTML='<option value="">Novo cliente — digite o endereço abaixo</option>';
  };
  $('[name=customer]',form).addEventListener('input',e=>{clearTimeout(searchTimer);const q=e.target.value;searchTimer=setTimeout(()=>load(q),300);});
  load();
}
function bindChangesAndCustomers(){
  if($('#changes-filters')){const f=$('#changes-filters');const basis=$('[name=basis]',f),unknown=$('[name=unknown]',f);const toggle=()=>{unknown.disabled=basis.value!=='event';};basis.onchange=toggle;toggle();}
  if($('#changes-filters'))$('#changes-filters').onsubmit=async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target));if(data.from>data.to)return toast('Confira o período informado.',true);state.changeFilters={...state.changeFilters,...data,unknown:data.unknown||''};await refresh();};
  if($('#customers-filter'))$('#customers-filter').onsubmit=async e=>{e.preventDefault();state.customerQuery=new FormData(e.target).get('q');await refresh();};
  $$('[data-customer-edit]').forEach(button=>button.onclick=()=>customerEditForm(Number(button.dataset.customerEdit)));
  $$('[data-customer-book]').forEach(b=>b.onclick=()=>bookingForm({customerRecord:state.customers.find(c=>c.id===Number(b.dataset.customerBook))}));
  $$('[data-view-appointment]').forEach(b=>b.onclick=async()=>{try{const a=await api('/appointments/'+b.dataset.viewAppointment);if(isManager())editBooking(a);else await bookingHistory(a);}catch(error){toast(error.message,true);}});
}

function sellerImpactChart(items){
  const max=Math.max(1,...items.map(s=>s.cancelado+s.remarcado));
  return `<svg viewBox="0 0 520 ${Math.max(130,items.length*64+30)}" role="img" aria-label="Gráfico de volumes cancelados e remarcados por vendedor">${items.map((s,i)=>{const y=12+i*64,red=s.cancelado/max*390,purple=s.remarcado/max*390;return `<g><title>${esc(s.name)}: ${num(s.cancelado)} m³ cancelados, ${num(s.remarcado)} m³ remarcados</title>${sellerChartPhoto({...s,id:s.id},38,y-8)}<text x="65" y="${y+10}" fill="#385a49" font-size="11">${esc(s.name)}</text><rect x="20" y="${y+36}" width="${red}" height="11" rx="3" fill="#bf6262"/><rect x="${20+red}" y="${y+36}" width="${purple}" height="11" rx="3" fill="#7775b8"/><text x="${35+red+purple}" y="${y+45}" fill="#385a49" font-size="10">${num(s.cancelado+s.remarcado)} m³</text></g>`;}).join('')}</svg>`;
}

function tripFields(volume=0,capacity=9,legacyTrips=null){
  const legacy=capacity===null;
  return `<div class="trip-fields span-2" data-volume="${Number(volume)||0}" data-legacy="${legacyTrips??0}"><label>Capacidade para estimativa<select name="load_capacity">${legacy?'<option value="" selected>Manter previsão do registro antigo</option>':''}${[8,9,10].map(n=>`<option value="${n}" ${!legacy&&Number(capacity)===n?'selected':''}>${n===9?'9 m³ — média da frota':n+' m³ por viagem'}</option>`).join('')}</select></label><label>Viagens previstas (automático)<input name="trips" type="text" readonly value="${legacy?legacyTrips??0:Math.ceil((Number(volume)||0)/Number(capacity||9))}" aria-describedby="trip-estimate-hint"></label><small id="trip-estimate-hint">Até 10 m³, a estimativa automática usa uma viagem e ajusta a capacidade quando necessário. Acima de 10 m³, volta para a média de 9 m³ por viagem, arredondando para cima. Você pode ajustar a capacidade; ao alterar o volume, a estimativa volta ao automático.</small></div>`;
}
let volumeMessageId=0;
function bindVolumeFields(root){
 for(const input of $$('input[type="number"][step="0.5"]',root)){
  if(!['planned_volume','delivered_volume','last_volume','volume'].includes(input.name)||input.dataset.volumeValidation)continue;
  input.dataset.volumeValidation='true';
  const message=document.createElement('small');message.className='volume-validation-message';message.id='volume-validation-'+(++volumeMessageId);message.textContent='Use volumes de 0,5 em 0,5 m³. Ex.: 3; 3,5; 4; 4,5.';message.hidden=true;input.insertAdjacentElement('afterend',message);
  input.setAttribute('aria-describedby',[input.getAttribute('aria-describedby'),message.id].filter(Boolean).join(' '));
  const validate=()=>{const invalid=!input.disabled&&(input.validity.badInput||input.value!==''&&!input.validity.valid);input.classList.toggle('volume-invalid',invalid);input.setAttribute('aria-invalid',String(invalid));message.hidden=!invalid;};
  input.addEventListener('input',validate);input.addEventListener('change',validate);validate();
 }
}
function bindTripCalculator(){
  const root=$('.trip-fields',modal);if(!root)return;
  const form=root.closest('form'),volume=$('[name=planned_volume]',form),capacity=$('[name=load_capacity]',root),trips=$('[name=trips]',root);
  let automatic=Number(root.dataset.volume)===0;
  const update=()=>{const v=volume?Number(volume.value):Number(root.dataset.volume);if(automatic&&capacity.value)capacity.value=v>9&&v<=10?'10':'9';trips.value=capacity.value?Math.ceil(Math.max(0,Number.isFinite(v)?v:0)/Number(capacity.value)):root.dataset.legacy;};
  capacity.addEventListener('change',()=>{automatic=false;update();});if(volume)volume.addEventListener('input',()=>{automatic=true;update();});form.updateTrips=update;update();
}
function agendaHeader(actions,rows){
  if(!isManager()||!state.production)return heading('Agenda de obras',isScheduleViewer()?'Consulte as entregas da filial selecionada.':'Planeje cada entrega. Encontre o próximo horário livre.',actions);
  const p=state.production,days=state.fleet?.days||[],truckDays=state.fleet?.truck_days||0;
  const planned=rows.reduce((sum,a)=>sum+a.planned_volume,0),informed=state.appointments.filter(a=>a.delivered_volume!==null),delivered=informed.reduce((sum,a)=>sum+a.delivered_volume,0);
  const count=state.mode==='day'?(days[0]?.trucks??17):truckDays/Math.max(1,days.length);
  const base=state.mode==='day'?(days[0]?.default_trucks??17):days.reduce((sum,d)=>sum+d.default_trucks,0)/Math.max(1,days.length);
  const unit=state.mode==='day'?'m³/CB':'m³/CB/dia',cbPlanned=truckDays?planned/truckDays:null,cbDelivered=truckDays&&informed.length?delivered/truckDays:null;
  const agendaLabel=state.mode==='day'?fmt(state.date,{day:'2-digit',month:'2-digit'}):state.mode==='week'?'semana da agenda':'mês da agenda';
  const cbRatio=truckDays>0&&planned>0&&informed.length?delivered/planned*100:null;
  const rings=[
    metricRing('target',{label:'Meta mensal',value:p.target?num(p.target):'—',unit:'m³',percent:p.target?100:null,reference:true,detail:fmt(p.month+'-01',{month:'short',year:'numeric'}),tone:'reference'}),
    metricRing('programmed',{label:'Programado no mês',value:num(p.programmed),unit:'m³',percent:p.percent,detail:p.target?num(p.percent)+'% da meta':'Meta não definida',tone:'green'}),
    metricRing('delivered',{label:'Entregue no mês',value:num(p.delivered),unit:'m³ informados',percent:p.delivery_percent,detail:p.target?num(p.delivery_percent)+'% da meta':'Meta não definida',tone:'blue'}),
    metricRing('remaining',{label:'Falta programar',value:p.remaining===null?'—':num(p.remaining),unit:'m³',percent:p.remaining_percent,detail:p.target?(p.surplus>0?'Meta superada':num(p.remaining_percent)+'% restante'):'Meta não definida',tone:'amber'}),
    metricRing('cb-production',{label:'Produção por CB',value:cbPlanned===null?'—':num(cbPlanned),unit:unit+' previstos',percent:cbRatio,detail:cbDelivered===null?'Agenda: '+agendaLabel:'Entregue: '+num(cbDelivered)+' '+unit,tone:'teal',description:'Produção prevista por CB da agenda selecionada. O arco indica o entregue informado em relação ao previsto.'}),
    metricRing('fleet',{label:state.mode==='day'?'CBs disponíveis':'CBs/dia · média',value:num(count),unit:'caminhões',percent:base>0?count/base*100:null,detail:state.mode==='day'?num(count)+' caminhões disponíveis':'Agenda: '+agendaLabel,tone:'slate',description:'Frota disponível em relação ao padrão vigente.'})
  ].join('');
  const usesRoster=days.some(d=>d.roster_applied);
  const zero=days.some(d=>d.trucks===0&&rows.some(a=>a.date===d.date));
  return `<section class="agenda-header"><div class="agenda-title"><div class="eyebrow">CENTRAL DE PROGRAMAÇÃO</div><h1>Agenda de obras</h1><p class="subtitle">Planeje cada entrega. Encontre o próximo horário livre.</p></div><div class="agenda-top-metrics"><div class="ring-controls"><label>Mês dos indicadores<input type="month" id="production-month" value="${p.month}"></label>${canManageProduction()?`<button id="edit-goal">${p.target?'Alterar meta':'Definir meta'}</button><button id="adjust-fleet">Ajustar frota</button>`:''}</div><div class="metric-rings" aria-label="Indicadores de metas e produção">${rings}</div>${usesRoster?'<p class="ring-roster-note">Produção por CB calculada pela escala de motoristas salva. Dias sem escala usam a frota disponível.</p>':''}${zero?'<p class="ring-warning">Há obra programada em dia sem caminhões disponíveis.</p>':''}</div><div class="agenda-actions actions">${actions}</div></section>`;
}
function metricRing(key,{label,value,unit,percent,detail,tone,reference=false,description=''}){
  const known=percent!==null&&Number.isFinite(Number(percent)),progress=known?Math.min(100,Math.max(0,Number(percent))):0;
  const accessible=`${label}: ${value} ${unit}. ${detail}. ${description}`;
  const role=known&&!reference?`role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}" aria-valuetext="${esc(accessible)}"`:'role="img"';
  return `<article class="ring-metric ring-${tone}" data-metric="${key}" data-percent="${known?Number(percent):''}"><div class="ring-label">${esc(label)}</div><div class="metric-ring" ${role} aria-label="${esc(accessible)}"><svg viewBox="0 0 88 88" aria-hidden="true"><circle class="metric-track" cx="44" cy="44" r="36"/>${progress>0?`<circle class="metric-arc" cx="44" cy="44" r="36" pathLength="100" stroke-dasharray="${progress} ${100-progress}" transform="rotate(-90 44 44)"/>`:''}</svg><div class="ring-value"><strong class="ring-main-value ${String(value).length>7?'ring-long-value':''}">${esc(value)}</strong><span>${esc(unit)}</span></div></div><small class="ring-detail">${esc(detail)}</small></article>`;
}
function goalForm(p=state.production,unitId=state.unitId){
  const units=state.units?.length>1?state.units:null;
  if(units&&p.units?.length&&!p.units.some(unit=>unit.id===unitId))unitId=p.units[0].id;
  const known=!units||!p.units?.length||p.units.length===1;
  let loaded=known?{month:p.month,unitId}:null;
  dialog('Meta mensal de volume',units?'Gerente e Programador':'Gerente e Programador · '+unitLabel('Cascavel – PR'),
    `<form class="production-goal-form"><div class="form-grid">
      ${unitField(units,unitId)}
      <label>Mês<input name="month" type="month" value="${esc(p.month)}" required></label>
      <label>Meta de volume (m³)<input name="volume" type="number" aria-label="Meta de volume (m³)" min="0.5" max="100000000" step="0.5" value="${known?p.target??'':''}" placeholder="Ex.: 10000" required></label>
    </div>${units?'<div class="muted goal-load-status" role="status"></div>':''}
    <div class="hint">${icon('info')} A meta vale para ${units?'a filial e o mês escolhidos':'o mês escolhido'}. Informe o volume em múltiplos de 0,5 m³.</div>${footer('Salvar meta mensal')}</form>`,
    async (data,form)=>{
      if(units&&(loaded?.month!==data.month||loaded?.unitId!==data.unitId))throw Error('Aguarde a consulta da meta desta filial.');
      const fields=$$('select,input',form);
      for(const field of fields)field.disabled=true;
      try{
        await writeInUnit('/production',data,'PATCH');
        if(!units||data.unitId===state.unitId)state.goalMonth=data.month;
        if(state.page==='production')state.productionFilters.month=data.month;
        if(state.page==='management'){state.managementMonth=data.month;state.managementGoalUnit=data.unitId;}
        modal.close();toast(unitSaveMessage('Meta mensal salva',data.unitId));await refresh();
      }finally{for(const field of fields)field.disabled=false;}
    });
  if(!units)return;
  const form=$('.production-goal-form',modal),branch=form.elements.unitId,month=form.elements.month,volume=form.elements.volume;
  const submit=$('[type=submit]',form),status=$('.goal-load-status',form);
  let request;
  const loadGoal=async()=>{
    request?.abort();
    const controller=new AbortController();
    request=controller;
    loaded=null;
    volume.value='';
    volume.disabled=submit.disabled=true;
    const selection={month:month.value,unitId:branch.value};
    const error=$('.form-error',form);error.textContent='';error.classList.remove('visible');
    if(!selection.month||!selection.unitId){status.textContent='Selecione a filial e o mês.';return;}
    status.textContent='Consultando a meta…';
    try{
      const result=await api('/production?month='+encodeURIComponent(selection.month),{...unitRequestOptions(selection.unitId),signal:controller.signal});
      if(request!==controller||!form.isConnected)return;
      loaded=selection;
      volume.value=result.target??'';
      volume.disabled=submit.disabled=false;
      status.textContent='';
    }catch(error){
      if(request===controller&&form.isConnected&&error.name!=='AbortError'){status.textContent='';formError(form,error.message);}
    }
  };
  branch.onchange=month.onchange=loadGoal;
  modal.addEventListener('close',()=>request?.abort(),{once:true});
  if(!known)loadGoal();
}
function fleetForm(data=state.fleet,selectedDate=state.date){
  const current=data?.days.find(d=>d.date===selectedDate)||data?.days[0];
  if(current?.roster_applied){dialog('Caminhões disponíveis','Frota definida pela escala de motoristas',`<p>${current.scheduled_trucks} CBs escalados · ${current.scheduled_maintenance_trucks} em manutenção · ${current.trucks} disponíveis para produção.</p><p class="hint">Motoristas Sem CB não entram na contagem. Edite e salve a escala desta data para atualizar os indicadores.</p><button data-page="shiftRoster" id="fleet-open-shifts">Abrir escalas</button>`);$('#fleet-open-shifts').onclick=async()=>{modal.close();state.shiftDate=selectedDate;state.page='shiftRoster';await refresh();};return;}
  if(current?.registry){dialog('Caminhões disponíveis','Contagem automática da frota cadastrada',`<p>${current.configured_trucks} CBs ativos · ${current.maintenance_trucks} em manutenção · ${current.trucks} disponíveis.</p><p class="hint">Cadastre ou ative/inative os CBs em Gerência para alterar a frota.</p>`);return;}
  dialog('Caminhões disponíveis','Gerente e Programador · Quantidade usada no indicador de produção',`<form><div class="form-grid"><label>Data<input type="date" name="date" value="${selectedDate}" required></label><label>Caminhões disponíveis<input type="number" name="trucks" min="0" max="1000" step="1" value="${current?.configured_trucks??current?.trucks??17}" required></label><label class="span-2">Aplicar quantidade<select name="scope"><option value="day">Somente nesta data</option><option value="from">Novo padrão a partir desta data</option><option value="clear">Remover ajuste desta data e usar o padrão</option></select></label></div><div class="hint">${icon('info')} O padrão inicial é 17 caminhões. Ajustes específicos do dia têm prioridade sobre o padrão. A alteração não distribui veículos nem cancela obras automaticamente.</div>${footer('Salvar frota')}</form>`,async data=>{await api('/fleet',{method:'PATCH',body:JSON.stringify(data)});modal.close();toast('Frota disponível atualizada.');await refresh();});
  const form=$('form',modal),day=$('[name=date]',form),trucks=$('[name=trucks]',form);
  day.onchange=async()=>{if(!day.value)return;const expected=day.value;try{const result=await api(`/fleet?from=${day.value}&to=${day.value}`);if(form.isConnected&&day.value===expected)trucks.value=result.days[0].trucks;}catch(error){formError(form,error.message);}};
}

function reportHeader(title,period,location=unitLabel(),multi=false){
  return `<header class="report-document-header"><div class="report-brand-banner"><img class="report-official-logo" src="/logo-concresuper.png" alt="Concresuper — Super tecnologia em concreto"><img class="report-platform-logo" src="/concretlog-logo.png" alt="ConcretLog — Tecnologia que move o concreto"></div><div class="report-document-title${multi?' report-document-title-multi':''}"><h2>${esc(title)}</h2><strong>${esc(location)}</strong></div><div class="report-document-period">${esc(period)}</div></header>`;
}
function productionReportScope(report) {
  return report.units?.length?report.units.map(unit=>unit.label).join(' · '):unitLabel();
}
function productionReportFileScope(report) {
  return report.units?.length===state.units?.length&&report.units?.length>1?'todas-as-filiais':report.units?.map(unit=>unit.id).join('-')||unitFileKey();
}
function productionUnitSelectionLabel(selected,units) {
  if(selected.length===units.length)return 'Todas as filiais';
  if(selected.length===1)return units.find(unit=>unit.id===selected[0])?.label||'1 filial';
  return selected.length?selected.length+' filiais selecionadas':'Selecione as filiais';
}
function productionUnitFilter(report) {
  if(!report.units?.length||state.units?.length<2)return '';
  const selected=report.units.map(unit=>unit.id);
  return `<div class="production-unit-field"><span id="production-unit-label">Filiais</span>
    <details class="production-unit-filter"><summary aria-labelledby="production-unit-label production-unit-selection">
      <span id="production-unit-selection">${esc(productionUnitSelectionLabel(selected,state.units))}</span>${icon('right')}
    </summary><fieldset class="production-unit-options" aria-label="Filiais do relatório">
      <label class="production-unit-all"><input type="checkbox" data-all-production-units${selected.length===state.units.length?' checked':''}>Todas as filiais</label>
      ${state.units.map(unit=>`<label><input type="checkbox" name="reportUnit" value="${esc(unit.id)}"${selected.includes(unit.id)?' checked':''}>${esc(unit.label)}</label>`).join('')}
    </fieldset></details></div>`;
}
document.addEventListener('pointerdown',event=>{
  const picker=$('.production-unit-filter[open]');
  if(picker&&!picker.contains(event.target))picker.open=false;
});
function bindProductionFilters(form) {
  const picker=$('.production-unit-filter',form);
  if(picker){
    const all=$('[data-all-production-units]',picker),choices=$$('input[name=reportUnit]',picker),summary=$('summary',picker);
    const update=()=>{
      const selected=choices.filter(choice=>choice.checked).map(choice=>choice.value);
      all.checked=selected.length===choices.length;
      all.indeterminate=selected.length>0&&!all.checked;
      $('#production-unit-selection',picker).textContent=productionUnitSelectionLabel(selected,state.units);
    };
    all.onchange=()=>{for(const choice of choices)choice.checked=all.checked;update();};
    for(const choice of choices)choice.onchange=update;
    picker.onkeydown=event=>{if(event.key==='Escape'&&picker.open){event.preventDefault();picker.open=false;summary.focus();}};
    update();
  }
  form.onsubmit=async event=>{
    event.preventDefault();
    const data=new FormData(form);
    const filters={month:data.get('month'),reference:data.get('reference'),basis:data.get('basis')};
    if(picker){
      const selected=data.getAll('reportUnit');
      if(!selected.length){picker.open=true;$('summary',picker).focus();toast('Selecione pelo menos uma filial.',true);return;}
      filters.units=selected.length===state.units.length?'all':selected.join(',');
    }
    state.productionFilters=filters;
    await refresh();
  };
}
function productionReportPage(){
  const p=state.productionReport;if(!p)return '<div class="empty">Carregando produção…</div>';
  const f=state.productionFilters,fleet=new Map((state.productionFleet?.days||[]).map(d=>[d.date,d.trucks]));
  const unit=daysName(p.basis),daily=p.daily,multi=p.units?.length>1;
  const missingUnits=multi?p.units_without_target||[]:[];
  const targetLabel=p.target?num(p.target)+' m³':p.partial_target?num(p.partial_target)+' m³ (parcial)':'não definida';
  const missingTargets=missingUnits.length&&p.partial_target?`<p class="production-goals-missing">Filiais sem meta: ${esc(missingUnits.map(unit=>unit.label).join(' · '))}</p>`:'';
  const goalAction=multi?'Definir meta por filial':p.target?'Alterar meta':'Definir meta';
  return reportTabs('production')+heading('Produção e metas','Programado, entregue informado e o volume diário necessário para alcançar a meta.',`<button id="export">${icon('export')} Exportar CSV</button><button id="print">Imprimir / salvar PDF</button>${canManageProduction()?`<button class="primary" id="edit-goal">${goalAction}</button>`:''}`)+reportHeader('Relatório de produção e meta mensal',fmt(p.month+'-01',{month:'long',year:'numeric'}),productionReportScope(p),multi)+`<div class="panel production-filter-panel"><form class="filters" id="production-filters"><label>Mês do relatório<input type="month" name="month" value="${f.month}" required></label><label>Data de referência<input type="date" name="reference" value="${f.reference}" required></label><label>Dias para a projeção<select name="basis">${[['mon_sat','Segunda a sábado'],['mon_fri','Segunda a sexta'],['all','Todos os dias']].map(([v,l])=>`<option value="${v}" ${f.basis===v?'selected':''}>${l}</option>`).join('')}</select></label>${productionUnitFilter(p)}<button type="submit" class="primary">Atualizar projeção</button></form><div class="panel-header"><div><h2>Meta mensal${multi?' consolidada':''}: ${targetLabel}</h2>${missingTargets}</div><small>Referência: ${fmt(p.reference)} · ${p.days_remaining} dias restantes · ${unit}</small></div></div><div class="stats production-report-stats">${stat('Volume programado',num(p.programmed),'m³',p.target?num(p.percent)+'% da meta':'Sem meta definida','calendar')}${stat('Entregue informado',num(p.delivered),'m³',p.target?num(p.delivery_percent)+'% da meta':'Preencha os volumes efetivos','cube')}${stat('Falta programar',p.remaining===null?'—':num(p.remaining),'m³',p.target?num(p.remaining_percent)+'% da meta':'Defina a meta mensal','request')}${stat('Falta entregar',p.delivery_remaining===null?'—':num(p.delivery_remaining),'m³',p.target?num(p.delivery_remaining_percent)+'% da meta · com base no informado':'Defina a meta mensal','truck')}</div><div class="projection-grid"><section class="panel projection-card"><div class="eyebrow">RITMO NECESSÁRIO DE ENTREGAS</div><strong>${p.required_delivery_daily===null?'—':num(p.required_delivery_daily)} <span>m³/dia</span></strong><p>${projectionMessage(p,p.required_delivery_daily,'entregar')}</p></section><section class="panel projection-card"><div class="eyebrow">RITMO NECESSÁRIO DE NOVAS PROGRAMAÇÕES</div><strong>${p.required_programming_daily===null?'—':num(p.required_programming_daily)} <span>m³/dia</span></strong><p>${projectionMessage(p,p.required_programming_daily,'programar')}</p></section></div><div class="notice">A projeção considera ${unit.toLowerCase()} a partir de ${fmt(p.reference)} (inclusive), até o fim do mês. Feriados e paralisações não são descontados. Volumes já entregues permanecem na produção mesmo quando a obra é cancelada. Os volumes refletem os registros atuais e a data agendada da obra; a data de referência ajusta a contagem de dias, não reconstrói um histórico de entregas.</div>${p.missing?`<div class="notice warning">${p.missing} obra(s) sem volume entregue informado. Atualize esses registros para melhorar a projeção; o cálculo usa somente as entregas registradas.</div>`:''}<div class="analytics-grid"><section class="panel chart-wide"><div class="panel-header"><h2>Volume diário</h2><small>Por data programada · m³</small></div><div class="analytics-chart">${volumeBars(daily)}</div><div class="legend"><span><i></i> Programado</span><span><i class="blue"></i> Entregue informado</span></div></section><section class="panel chart-wide"><div class="panel-header"><h2>Avanço acumulado no mês</h2><small>Programado, entregue informado e meta mensal · m³</small></div><div class="analytics-chart">${cumulativeProduction(daily,p.target)}</div><div class="legend"><span><i></i> Programado</span><span><i class="blue"></i> Entregue informado</span><span><i class="yellow"></i> Meta mensal</span></div></section></div>${sellerVolumePanel(p.sellers||[],multi)}<div class="panel"><div class="panel-header"><h2>Produção por dia e caminhão</h2><small>CB = caminhão betoneira disponível no dia</small></div><div class="table-wrap"><table><thead><tr><th>DATA</th><th>PROGRAMADO</th><th>ENTREGUE INFORMADO</th><th>CBs DISPONÍVEIS</th><th>PREVISTO / CB</th><th>ENTREGUE / CB</th><th>SEM VOLUME INFORMADO</th></tr></thead><tbody>${daily.map(d=>{const count=fleet.get(d.date)??(p.units?.length?0:17);return `<tr><td>${fmt(d.date)}<small>${fmt(d.date,{weekday:'short'})}</small></td><td>${num(d.programmed)} m³</td><td>${d.works&&!d.informed?'Não informado':num(d.delivered)+' m³'}</td><td>${count}</td><td>${count?num(d.programmed/count)+' m³':'—'}</td><td>${count&&d.informed>0?num(d.delivered/count)+' m³':'—'}</td><td>${d.missing}</td></tr>`;}).join('')}</tbody></table></div></div>`;
}
function daysName(basis){return {mon_sat:'Segunda a sábado',mon_fri:'Segunda a sexta',all:'Todos os dias'}[basis];}
function projectionMessage(p,value,verb){
  if(!p.target)return p.units?.length>1?'Defina a meta de cada filial selecionada para calcular a projeção.':'Defina a meta mensal para calcular a projeção.';
  if(value===0)return `A meta já foi alcançada pelo volume ${verb==='entregar'?'entregue informado':'programado'}.`;
  if(value===null)return 'Não há mais dias considerados disponíveis neste mês. O saldo continua indicado acima.';
  return `Média a ${verb} em cada um dos ${p.days_remaining} dias restantes para alcançar ${num(p.target)} m³.`;
}
function volumeBars(days){
  const w=1100,h=260,base=205,plot=165,step=(w-75)/days.length,max=Math.max(1,...days.map(d=>Math.max(d.programmed,d.delivered)));
  const axes=Array.from({length:5},(_,i)=>{const y=base-i*plot/4;return `<line x1="50" y1="${y}" x2="${w-15}" y2="${y}" stroke="#e4ebe7"/><text x="43" y="${y+4}" text-anchor="end" fill="#829388" font-size="9">${num(max*i/4)}</text>`;}).join('');
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Gráfico dos volumes diários programados e entregues informados">${axes}${days.map((d,i)=>{const x=55+i*step;return `<g><title>${fmt(d.date)}: ${num(d.programmed)} m³ programados, ${num(d.delivered)} m³ entregues informados, ${d.missing} obras sem volume</title><rect x="${x}" y="${base-d.programmed/max*plot}" width="10" height="${d.programmed/max*plot}" fill="#358362" rx="2"/><rect x="${x+12}" y="${base-d.delivered/max*plot}" width="10" height="${d.delivered/max*plot}" fill="#688abf" rx="2"/><text x="${x+11}" y="225" text-anchor="middle" fill="#7a8e80" font-size="9">${d.date.slice(8)}</text></g>`;}).join('')}</svg>`;
}
function cumulativeProduction(days,target){
  const w=1100,h=260,base=205,plot=165,total=days.reduce((s,d)=>s+d.programmed,0),actual=days.reduce((s,d)=>s+d.delivered,0),max=Math.max(1,target||0,total,actual);
  let plan=0,done=0;const planned=[],delivered=[];
  for(let i=0;i<days.length;i++){const x=55+i*(w-80)/Math.max(1,days.length-1);plan+=days[i].programmed;done+=days[i].delivered;planned.push(x+','+(base-plan/max*plot));delivered.push(x+','+(base-done/max*plot));}
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Gráfico acumulado de volumes e meta mensal">${Array.from({length:5},(_,i)=>{const y=base-i*plot/4;return `<line x1="50" y1="${y}" x2="${w-15}" y2="${y}" stroke="#e4ebe7"/><text x="43" y="${y+4}" text-anchor="end" fill="#829388" font-size="9">${num(max*i/4)}</text>`;}).join('')}${target?`<line x1="50" y1="${base-target/max*plot}" x2="${w-15}" y2="${base-target/max*plot}" stroke="#be9a4f" stroke-width="2" stroke-dasharray="6 5"><title>Meta: ${num(target)} m³</title></line>`:''}<polyline points="${planned.join(' ')}" fill="none" stroke="#358362" stroke-width="3"/><polyline points="${delivered.join(' ')}" fill="none" stroke="#688abf" stroke-width="3"/>${days.filter((d,i)=>i%5===0||i===days.length-1).map(d=>{const i=days.indexOf(d),x=55+i*(w-80)/Math.max(1,days.length-1);return `<text x="${x}" y="225" fill="#7a8e80" font-size="10" text-anchor="middle">${d.date.slice(8)}</text>`;}).join('')}</svg>`;
}
function exportProduction(){
  const p=state.productionReport,fleet=new Map((state.productionFleet?.days||[]).map(d=>[d.date,d.trucks]));
  const value=n=>n===null?'Não calculado':String(n).replace('.',',');
  const hasUnits=Boolean(p.units?.length);
  const scope=productionReportScope(p);
  const header=['Seção','Referência','Meta m³','Programado m³','Entregue informado m³','Programado/meta %','Entregue/meta %','Falta programar m³','Falta entregar m³','Dias restantes','Programar m³/dia','Entregar m³/dia','CBs-dia disponíveis','Programado m³/CB','Entregue informado m³/CB','Obras sem volume entregue'];
  const rows=[['Resumo',p.month,value(p.target),value(p.programmed),value(p.delivered),value(p.percent),value(p.delivery_percent),value(p.remaining),value(p.delivery_remaining),p.days_remaining,value(p.required_programming_daily),value(p.required_delivery_daily),state.productionFleet.truck_days,'','',p.missing],['Projeção',`${fmt(p.reference)} · ${daysName(p.basis)}`,...Array(14).fill('')]];
  if(hasUnits){
    header.push('Filiais');
    for(const row of rows)row.push(scope);
    if(p.target===null&&p.partial_target!==null)rows.push(['Metas parciais','Filiais com meta',value(p.partial_target),...Array(13).fill(''),p.units.filter(unit=>!p.units_without_target.some(missing=>missing.id===unit.id)).map(unit=>unit.label).join(' · ')]);
  }
  for(const d of p.daily){
    const count=fleet.get(d.date)??(hasUnits?0:17);
    const row=['Diário',fmt(d.date),'',value(d.programmed),d.works&&!d.informed?'Não informado':value(d.delivered),'','','','','','','',count,count?value(d.programmed/count):'Sem frota',count&&d.informed>0?value(d.delivered/count):'Não informado',d.missing];
    if(hasUnits)row.push(scope);
    rows.push(row);
  }
  for(const seller of p.sellers||[]){
    const row=['Vendedor',seller.name,'',value(seller.programmed),seller.informed?value(seller.delivered):seller.missing?'Não informado':'0','','','','','','','','','','',seller.missing];
    if(hasUnits)row.push(seller.unit_label||scope);
    rows.push(row);
  }
  downloadCsv('producao-e-metas-'+productionReportFileScope(p)+'-'+p.month+'.csv',header,rows);
}

function managementUnitSummary(overview) {
  if(!overview)return '';
  const month=fmt(overview.month+'-01',{month:'long',year:'numeric'});
  if(!overview.units)return `<section class="management-unit-summary"><h2>Produção por filial</h2><p class="muted" role="status">${esc(overview.error||'Não foi possível consultar as filiais.')}</p></section>`;
  const ring=(radius,value,series)=>`<circle class="unit-progress-track" cx="24" cy="24" r="${radius}"/>${value>0?`<circle class="unit-progress-arc ${series}" cx="24" cy="24" r="${radius}" pathLength="100" stroke-dasharray="${Math.min(value,100)} 100" transform="rotate(-90 24 24)"/>`:''}`;
  return `<section class="management-unit-summary" aria-label="Produção por filial">
    <div class="management-unit-summary-head"><h2>Produção por filial</h2><span>${esc(month)} · m³</span></div>
    <div class="management-unit-grid">${overview.units.map(unit=>`<article class="management-unit-card">
      <h3>${esc(unit.label.split(/\s+[·–-]\s+/)[0])}</h3>
      <div class="management-unit-metrics">
        <svg class="unit-progress-rings" viewBox="0 0 48 48" aria-hidden="true">${ring(19,unit.percent,'programmed')}${ring(12,unit.delivery_percent,'delivered')}</svg>
        <dl class="management-unit-values">
          <div><dt>Meta</dt><dd>${unit.target===null?'—':num(unit.target)}</dd></div>
          <div><dt><i class="programmed"></i>Prog.</dt><dd>${num(unit.programmed)}</dd></div>
          <div><dt><i class="delivered"></i>Entregue</dt><dd>${num(unit.delivered)}</dd></div>
        </dl>
      </div>
    </article>`).join('')}</div>
  </section>`;
}
function managementPage(){
  if(!canManageProduction())return '<div class="empty">Acesso reservado ao Gerente e Programador.</div>';
  const m=state.management;if(!m)return '<div class="empty">Carregando gerência…</div>';
  const fleet=m.fleet.days[0];
  return heading('Gerência','Bombas, caminhões disponíveis e metas da unidade '+unitLabel('Cascavel – PR')+'.',managementUnitSummary(m.unitOverview))+`<div class="notice">As alterações ficam registradas com usuário, data e hora. O Gerente e o Programador podem gerenciar esta área; o Controlador consulta os indicadores na agenda.</div><div class="management-grid"><section class="panel management-card"><div class="panel-header"><h2>Caminhões betoneira disponíveis</h2></div><div class="management-card-scroll" tabindex="0" role="region" aria-label="Caminhões betoneira e bombas"><div class="management-body"><label>Consultar frota da data<input type="date" id="management-fleet-date" value="${state.managementDate}"></label><div class="management-value">${fleet.trucks} <span>CBs disponíveis</span></div><p>${fleet.registry?'Contagem automática dos CBs ativos cadastrados.':'Quantidade anterior ao cadastro da frota.'} ${fleet.maintenance_trucks||0} em manutenção nesta data.${fleet.roster_applied?' Produção limitada aos '+fleet.scheduled_trucks+' CBs da escala salva.':''}</p><button class="primary" id="management-adjust-fleet">${icon('truck')} Cadastrar caminhão betoneira</button><small>Cadastre cada CB com número e placa. A disponibilidade desconta automaticamente as manutenções confirmadas.</small></div><section class="management-pumps"><div class="panel-header"><h2>Bombas cadastradas</h2><button class="soft" id="new-pump">${icon('plus')} Cadastrar bomba</button></div>${state.meta.pumps.map(p=>`<div class="list-row"><div><strong>${esc(p.name)}</strong><small>${p.rented?'Bomba Locada · ':''}${esc(p.description||'Bombeamento de concreto')} · ${esc(p.plate||'Sem placa')} · ${p.active?'Ativa':'Inativa'}</small></div><div class="actions">${p.maintenance?`<button data-legacy-pump="${p.id}">Liberar bloqueio antigo</button>`:''}<button data-equipment-edit="bomba:${p.id}">Editar equipamento</button><button data-equipment-active="bomba:${p.id}">${p.active?'Inativar equipamento':'Ativar equipamento'}</button><span class="badge ${p.maintenance||state.maintenances.some(m=>m.pump_id===p.id)?'pendente':'concluido'}">${p.maintenance?'Bloqueio antigo':state.maintenances.some(m=>m.pump_id===p.id)?'Manutenção na data':'Sem bloqueio nesta data'}</span><button data-schedule-maintenance="${p.id}">Programar manutenção</button></div></div>`).join('')||'<div class="empty">Cadastre os códigos e descrições das bombas da filial.</div>'}</section>${managementCbs()}</div></section>${managementGoalCard()}</div>${shiftManagementSection()}`;
}

function maintenanceOnDay(date,pumpId){
  const start=date+'T00:00',end=shift(date,1)+'T00:00';
  return state.maintenances.filter(m=>(!pumpId||m.pump_id===pumpId)&&m.starts_at<end&&m.ends_at>start);
}
function maintenanceTime(m){
  const format=value=>fmt(value.slice(0,10))+' '+value.slice(11,16);
  return format(m.starts_at)+' até '+format(m.ends_at);
}
function maintenanceForm(selectedPump){if(state.user.role==='controlador'){state.page='maintenanceInbox';refresh();}else equipmentProposal(selectedPump);}

function cancelMaintenance(id){
  const m=state.maintenances.find(m=>m.id===id);
  dialog('Cancelar período de manutenção',m?m.pump_name+' · '+maintenanceTime(m):'O registro ficará preservado no histórico',`<form><label>Motivo do cancelamento *<textarea name="reason" required maxlength="1000"></textarea></label>${footer('Confirmar cancelamento do período')}</form>`,async data=>{await api('/maintenance/'+id,{method:'PATCH',body:JSON.stringify(data)});modal.close();toast('Período de manutenção cancelado.');await refresh();});
}

function sellerVolumePanel(sellers,showUnit=false){
  const max=Math.max(1,...sellers.map(s=>Math.max(s.programmed,s.delivered))),charts=[];
  for(let offset=0;offset<sellers.length;offset+=8){
    const group=sellers.slice(offset,offset+8),width=1100,height=410,baseline=245,plotHeight=195,step=1000/group.length;
    const grid=Array.from({length:5},(_,i)=>{const y=baseline-plotHeight*i/4;return `<line x1="55" y1="${y}" x2="1080" y2="${y}" stroke="#e3ebe5"/><text x="45" y="${y+4}" text-anchor="end" fill="#7b8e81" font-size="11">${num(max*i/4)}</text>`;}).join('');
    charts.push(`<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Gráfico vertical de volume programado e entregue informado por vendedor${offset?' — continuação':''}"><text x="20" y="20" fill="#7b8e81" font-size="11">m³</text>${grid}${group.map((s,i)=>{
      const center=65+(i+.5)*step,barWidth=group.length>5?30:40,gap=10;
      const plannedHeight=s.programmed/max*plotHeight,actualHeight=s.delivered/max*plotHeight;
      const plannedX=center-gap/2-barWidth,actualX=center+gap/2;
      const plannedY=baseline-plannedHeight,actualY=baseline-actualHeight;
      const plannedLabelY=plannedY-6,actualLabelY=actualY-6;
      const words=s.name.split(/\s+/),lines=[''];
      for(const word of words){const last=lines.length-1;if((lines[last]+' '+word).trim().length>16&&lines[last])lines.push(word);else lines[last]=(lines[last]+' '+word).trim();}
      const shown=lines.slice(0,2);if(lines.length>2)shown[1]=shown[1].slice(0,14)+'…';
      const unitY=shown.length===2?315:298;
      return `<g data-seller-column="${s.id}"${s.unit_id?` data-seller-unit="${esc(s.unit_id)}"`:''}><title>${esc(s.name)}${showUnit?` · ${esc(s.unit_label)}`:''}: ${num(s.programmed)} m³ programados, ${num(s.delivered)} m³ entregues informados; ${s.missing} obras sem volume entregue</title><rect data-volume-series="programmed" x="${plannedX}" y="${plannedY}" width="${barWidth}" height="${plannedHeight}" rx="3" fill="#358362"/><text data-volume-label="programmed" x="${plannedX+barWidth/2}" y="${plannedLabelY}" text-anchor="middle" fill="#3b6b52" font-size="12">${num(s.programmed)}</text><rect data-volume-series="delivered" x="${actualX}" y="${actualY}" width="${barWidth}" height="${actualHeight}" rx="3" fill="#688abf"/><text data-volume-label="delivered" x="${actualX+barWidth/2}" y="${actualLabelY}" text-anchor="middle" fill="#607ba5" font-size="12">${s.informed?num(s.delivered):s.missing?'Não informado':'0'}</text><text x="${center}" y="277" text-anchor="middle" fill="#345744" font-size="12">${shown.map((line,j)=>`<tspan x="${center}" dy="${j?17:0}">${esc(line)}</tspan>`).join('')}</text>${showUnit?`<text x="${center}" y="${unitY}" text-anchor="middle" fill="#607b70" font-size="11">${esc(s.unit_label)}</text>`:''}${sellerChartPhoto(s,center,showUnit?unitY+9:shown.length===2?315:300,72,true)}</g>`;
    }).join('')}</svg>`);
  }
  return `<section class="panel seller-volume-panel"><div class="panel-header"><h2>Programado × entregue por vendedor</h2><small>Volumes do mês selecionado · m³</small></div><div class="analytics-chart">${charts.join('')||'<div class="empty">Nenhum vendedor ou volume registrado neste mês.</div>'}</div><div class="legend"><span><i></i> Programado</span><span><i class="blue"></i> Entregue informado</span></div><div class="table-wrap"><table><thead><tr><th>VENDEDOR</th>${showUnit?'<th>FILIAL</th>':''}<th>PROGRAMADO</th><th>ENTREGUE INFORMADO</th><th>ENTREGUE / PROGRAMADO</th><th>SEM VOLUME INFORMADO</th></tr></thead><tbody>${sellers.map(s=>`<tr><td>${sellerIdentity(s.id,s.name,{unitId:s.unit_id,photoVersion:s.photo_version})}</td>${showUnit?`<td>${esc(s.unit_label)}</td>`:''}<td>${num(s.programmed)} m³</td><td>${s.informed?num(s.delivered)+' m³':s.missing?'Não informado':'0 m³'}</td><td>${s.programmed&&s.informed?num(s.delivered/s.programmed*100)+'%':'—'}</td><td>${s.missing}</td></tr>`).join('')||`<tr><td colspan="${showUnit?6:5}"><div class="empty">Sem dados para este período.</div></td></tr>`}</tbody></table></div></section>`;
}

async function confirmDeliveredVolume(id){
 try{
  const a=await api('/appointments/'+id);
  dialog('Confirmar volume entregue',customerName(a.customer)+' · '+fmt(a.date)+' · '+a.start,`<form><div class="delivered-volume-summary"><span>Volume programado</span><strong>${num(a.planned_volume)} m³</strong></div><label>Volume realmente entregue (m³)<input name="delivered_volume" type="number" min="0" step="0.5" required value="${a.delivered_volume??a.planned_volume}" inputmode="decimal" autofocus></label><p class="delivered-volume-hint">Informe a quantidade que foi entregue. O volume programado e a situação da obra serão mantidos.</p>${footer('Confirmar volume')}</form>`,async data=>{await api('/appointments/'+id,{method:'PATCH',body:JSON.stringify({delivered_volume:data.delivered_volume,expected_delivered_volume:a.delivered_volume})});modal.close();toast('Volume entregue confirmado.');await refresh();});
  const input=$('[name=delivered_volume]',modal);input.focus();input.select();
 }catch(error){toast(error.message,true);}
}

function bookingInformationPendingCount(){return state.bookingInformationSummary?.date===shift(today(),1)?state.bookingInformationSummary.pending||0:0;}
function informationReminderCards(rows){
 return rows.map(a=>`<div class="information-reminder"><strong>${esc(customerName(a.customer))}</strong><small>${esc(a.work_name||a.work)} · ${esc(a.start)} · ${esc(a.seller_name)}</small><small>Falta preencher: ${a.missing.map(esc).join(', ')}.</small>${a.demo?'<small>Exemplo de teste. Nenhum dado será criado ou enviado.</small>':`<button type="button" data-complete-information="${a.id}">${icon('pencil')} Preencher informações</button>`}</div>`).join('');
}
async function testInformationNotification(){
 try{const result=await api('/appointments/information-notification-test');dialog('Informações das obras de amanhã','Teste de notificação — visível somente para você',informationReminderCards(result.rows),null);bindInformationReminders();}catch(error){toast(error.message,true);}
}
function bindInformationReminders(){
 $$('[data-complete-information]',modal).forEach(button=>button.onclick=()=>openCommercialInformation(Number(button.dataset.completeInformation)));
}
function addInformationNotifications(){
 const summary=state.bookingInformationSummary;
 if(!bookingInformationPendingCount())return;
 $('.modal-body',modal).insertAdjacentHTML('afterbegin',`<h3 class="information-reminder-heading">Informações pendentes nas obras de amanhã</h3>${informationReminderCards(summary.rows)}`);bindInformationReminders();
}
const informationReminderMemory=new Map();
function maybeShowInformationReminders(){
 const summary=state.bookingInformationSummary;
 if(!state.user||!['vendedor','controlador'].includes(state.user.role)||document.hidden||!backgroundRefreshAllowed()||!summary?.pending||summary.slot===null||summary.date!==shift(today(),1)||BookingInformation.clock().slot===null)return;
 const key='concretlog-information-reminders-'+state.user.id,bucket=summary.date+'|'+summary.slot;
 let saved=informationReminderMemory.get(key);
 try{const raw=localStorage.getItem(key);if(raw)saved=JSON.parse(raw);}catch{}
 const already=new Set(saved?.bucket===bucket&&Array.isArray(saved.ids)?saved.ids:[]),rows=summary.rows.filter(a=>!already.has(a.id));
 if(!rows.length)return;
 dialog('Informações das obras de amanhã','Obras de amanhã · lembretes a cada 15 minutos, das 16h às 17h',informationReminderCards(rows),null);bindInformationReminders();
 rows.forEach(a=>already.add(a.id));const record={bucket,ids:[...already]};informationReminderMemory.set(key,record);try{localStorage.setItem(key,JSON.stringify(record));}catch{}
}

function commercialReference(a){
  let text=a.customer_code||'';
  if(a.order_code)text+=(text?'/':'Pedido ')+a.order_code;
  if(a.order_item)text+=(a.order_code?'-':text?' · Item ':'Item ')+a.order_item;
  return text;
}
function commercialTitle(a){const reference=commercialReference(a);return customerName(a.customer)+(reference?' '+reference:'');}
async function openCommercialInformation(id){
  try{
    const a=await api('/appointments/'+id);
    dialog(BookingInformation.complete(a)?'Editar informações':'Adicionar informações',customerName(a.customer)+' · '+fmt(a.date)+' · '+a.start,`<form><div class="form-grid"><label class="span-2">Código do cliente<input name="customer_code" type="text" maxlength="60" value="${esc(a.customer_code||'')}" autocomplete="off" placeholder="Ex.: 5310"></label><label>Código do pedido<input name="order_code" type="text" maxlength="60" value="${esc(a.order_code||'')}" autocomplete="off" placeholder="Ex.: 2020"></label><label>Item do pedido<input name="order_item" type="text" maxlength="60" value="${esc(a.order_item||'')}" autocomplete="off" placeholder="Ex.: 1"></label>${contactInputs(a)}${slumpInput(a.slump)}</div><div class="hint">${icon('info')} O código é reaproveitado somente para o mesmo cliente no mesmo endereço. Contato e telefone podem ser reutilizados. Pedido e item pertencem a este agendamento. Data, volume e bomba não são alterados aqui. O slump também pode ser informado neste formulário.</div><div class="commercial-preview"><small>Referência no relatório</small><strong id="commercial-preview">${esc(commercialTitle(a))}</strong></div>${footer('Salvar informações')}</form>`,async data=>{
      await api('/appointments/'+id+'/information',{method:'PATCH',body:JSON.stringify({...data,expected_version:a.information_version})});modal.close();toast('Informações salvas. Código do cliente disponível para reutilização.');await refresh();
    });
    const form=$('form',modal);const preview=()=>{const values=Object.fromEntries(new FormData(form));$('#commercial-preview',form).textContent=commercialTitle({...a,...values});};
    $$('input',form).forEach(input=>input.addEventListener('input',preview));
  }catch(error){toast(error.message,true);}
}

function profileAvatar(id,name,{unitId,photoVersion,central=false}={}){
 const profile=!central&&(!unitId||unitId===state.unitId)?state.meta?.profiles?.find(p=>p.id===Number(id)):null;
 const version=isScheduleViewer()?null:photoVersion??profile?.version;
 const path=central?'/api/users/'+Number(id)+'/photo':'/api/profile-photo/'+Number(id);
 const scope=central?'':unitId?'&unit='+encodeURIComponent(unitId):unitQuery();
 return id&&version?`<img class="profile-avatar" src="${path}?v=${esc(version)}${scope}" alt="Foto de ${esc(name||profile?.name)}">`:`<span class="avatar profile-avatar" aria-hidden="true">${esc((name||'?').split(/\s+/).filter(Boolean).map(x=>x[0]).slice(0,2).join(''))}</span>`;
}
function bookingSellerIdentity(a){return a.seller_photo_version?`<span class="seller-identity"><img class="profile-avatar" src="/api/appointments/${a.id}/seller-photo?v=${esc(a.seller_photo_version)}${unitQuery()}" alt="Foto de ${esc(a.seller_name)}" loading="lazy" decoding="async"><span>${esc(a.seller_name||'—')}</span></span>`:sellerIdentity(a.seller_id,a.seller_name);}
function sellerIdentity(id,name,options){id ||= state.meta?.profiles?.find(p=>p.name===name)?.id;return `<span class="seller-identity">${profileAvatar(id,name,options)}<span>${esc(name||'—')}</span></span>`;}
function openProfilePhoto(user=state.user,fromTeam=false){
 const own=user.id===state.user.id;
 const endpoint=own?'/profile/photo':'/users/'+user.id+'/photo';
 const avatar=fromTeam?teamUserAvatar(user):profileAvatar(user.id,user.name);
 const requestOptions=fromTeam?unitRequestOptions(teamUserUnit(user)):undefined;
 const updatePhoto=image=>api(endpoint,{method:'PATCH',...requestOptions,body:JSON.stringify({image})});
 dialog('Foto de perfil',own?'Sua foto aparecerá ao lado do seu nome nos relatórios.':'Alterar a foto de '+user.name,`<form><div class="profile-photo-preview" id="photo-preview">${avatar}</div><label>Escolher foto<input id="profile-photo-file" type="file" accept="image/jpeg,image/png,image/webp"></label><p class="hint">A foto será ajustada automaticamente. Utilize uma imagem de até 10 MB.</p><div class="form-error" role="alert"></div><div class="form-footer"><button type="button" id="remove-photo">Remover foto</button><button type="submit" class="primary">Salvar foto</button></div></form>`,async()=>{
   if(!pendingPhoto)throw Error('Escolha uma foto antes de salvar.');
   await updatePhoto(pendingPhoto);modal.close();await refresh();toast('Foto atualizada.');
 });
 let pendingPhoto='';
 $('#profile-photo-file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
   if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error('Escolha uma imagem JPEG, PNG ou WebP de até 10 MB.');
   const bitmap=await createImageBitmap(file),canvas=document.createElement('canvas');canvas.width=canvas.height=192;
   const context=canvas.getContext('2d'),size=Math.min(bitmap.width,bitmap.height);context.fillStyle='#fff';context.fillRect(0,0,192,192);context.drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,192,192);bitmap.close();
   pendingPhoto=canvas.toDataURL('image/jpeg',0.85);$('#photo-preview').innerHTML=`<img class="profile-avatar" src="${pendingPhoto}" alt="Prévia da foto">`;$('.form-error',modal).textContent='';
  }catch(error){pendingPhoto='';$('.form-error',modal).textContent=error.message;}
 };
 $('#remove-photo').onclick=async()=>{try{await updatePhoto(null);modal.close();await refresh();toast('Foto removida.');}catch(error){toast(error.message,true);}};
}

function sellerChartPhoto(s,x,y,size=36,shadow=false){
 const profile=(!s.unit_id||s.unit_id===state.unitId)?state.meta?.profiles?.find(p=>p.id===s.id):null;
 const version=s.photo_version??profile?.version,scope=s.unit_id?'&unit='+encodeURIComponent(s.unit_id):unitQuery();
 const key=esc(s.unit_id?s.unit_id+'-'+s.id:s.id),clip='seller-photo-'+key,radius=size/2,cy=y+radius,filter='seller-photo-shadow-'+key;
 const frame=shadow?`<defs><filter id="${filter}" x="-60%" y="-60%" width="220%" height="240%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#173e31" flood-opacity="0.22"/></filter></defs><circle cx="${x}" cy="${cy}" r="${radius+2}" fill="white" stroke="white" stroke-width="2" filter="url(#${filter})"/>`:'';
 return frame+(version?`<defs><clipPath id="${clip}"><circle cx="${x}" cy="${cy}" r="${radius}"/></clipPath></defs><image data-seller-photo="${s.id}" href="/api/profile-photo/${s.id}?v=${esc(version)}${scope}" x="${x-radius}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clip})"><title>Foto de ${esc(s.name)}</title></image>`:`<g aria-label="${esc(s.name)} sem foto"><circle cx="${x}" cy="${cy}" r="${radius}" fill="#e6eeea"/><text x="${x}" y="${cy+size/9}" text-anchor="middle" fill="#527466" font-size="${size/3}">${esc(s.name.split(/\s+/).map(n=>n[0]).slice(0,2).join(''))}</text></g>`);
}

function homePage(){
 const day=today(),visible=state.appointments.filter(a=>isManager()||a.own_booking),active=visible.filter(a=>a.status!=='cancelado'),daily=active.filter(a=>a.date===day),volume=daily.reduce((sum,a)=>sum+(a.planned_volume||0),0),pending=state.requests.filter(r=>['pendente','ajuste'].includes(r.status)).length;
 const first=state.user.name.trim().split(/\s+/)[0];
 const upcoming=active.slice(0,6);
 const shortcut=(page,title,description,ico)=>`<button class="home-module" data-goto="${page}"><span class="home-module-icon">${icon(ico)}</span><span><strong>${title}</strong><small>${description}</small></span><span class="home-module-arrow">${icon('right')}</span></button>`;
 return `<section class="home-welcome"><div><div class="eyebrow">${esc('CONCRETLOG · '+unitName().toLocaleUpperCase('pt-BR')+', PR')}</div><h1>Olá, ${esc(first)}!</h1><p>Bem-vindo ao ConcretLog.<br>Sua operação conectada, do planejamento à entrega.</p><button data-goto="agenda">${icon('calendar')} Acessar programação ${icon('right')}</button></div></section><section class="stats home-stats">${stat('Concretagens hoje',daily.length,'obras',isManager()?'Programação da filial':'Suas obras agendadas','truck')}${stat('Volume programado',num(volume),'m³','Programação de hoje','cube')}${stat('Viagens previstas',daily.reduce((sum,a)=>sum+(a.trips||0),0),'viagens','Estimativa por capacidade','truck')}${stat('Solicitações',pending,'pendentes',isManager()?'Reservas para analisar':'Acompanhe seus pedidos','request')}</section><section class="home-modules">${shortcut('agenda','Programação','Agenda de obras, bombas e entregas convencionais.','truck')}${shortcut('reports','Relatórios','Volumes programados, entregues e resultados.','chart')}${shortcut('requests',isManager()?'Solicitações':'Minhas solicitações',isManager()?'Analise reservas e acompanhe as solicitações.':'Solicite uma reserva e acompanhe a aprovação.','request')}${canManageProduction()?shortcut('management','Gerência','Bombas, frota disponível e metas mensais.','pump'):shortcut('customers','Clientes','Informações salvas para agilizar a programação.','users')}</section><section class="home-overview"><div class="panel"><div class="panel-header"><h2>Volume programado <span class="muted">(m³)</span></h2><small>Hoje e próximos 6 dias</small></div><div class="home-volume-chart">${homeVolumeChart(active,day)}</div></div><div class="panel"><div class="panel-header"><h2>Próximas concretagens</h2><button class="home-view-all" data-goto="agenda">Ver agenda ${icon('right')}</button></div><div class="home-upcoming">${upcoming.map(a=>`<button class="home-upcoming-item" data-home-date="${a.date}"><span class="home-upcoming-time">${icon('clock')}<strong>${esc(a.start)}</strong><small>${fmt(a.date,{day:'2-digit',month:'2-digit'})}</small></span><span class="home-upcoming-work"><strong>${esc(customerName(a.customer))}</strong><small>${esc(a.pump_name||'Convencional')} · ${esc(displayPiece(a.piece||''))}</small></span><strong class="home-upcoming-volume">${num(a.planned_volume)} m³</strong></button>`).join('')||'<div class="empty">Nenhuma obra agendada neste período.</div>'}</div></div></section>`;
}
function homeVolumeChart(rows,start){
 const days=Array.from({length:7},(_,i)=>{const date=shift(start,i);return {date,volume:rows.filter(a=>a.date===date).reduce((sum,a)=>sum+(a.planned_volume||0),0)};}),max=Math.max(1,...days.map(d=>d.volume));
 return `<svg viewBox="0 0 600 240" role="img" aria-label="Volume programado hoje e nos próximos seis dias"><defs><linearGradient id="home-volume-green" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#47da25"/><stop offset="100%" stop-color="#039329"/></linearGradient></defs>${Array.from({length:5},(_,i)=>{const y=190-i*36;return `<line x1="48" x2="584" y1="${y}" y2="${y}" stroke="#e6edee"/><text x="39" y="${y+4}" text-anchor="end" fill="#718188" font-size="10">${num(max*i/4)}</text>`;}).join('')}${days.map((d,i)=>{const x=61+i*74,height=d.volume/max*144;return `<g><title>${fmt(d.date)}: ${num(d.volume)} m³ programados</title><rect x="${x}" y="${190-height}" width="38" height="${height}" rx="5" fill="url(#home-volume-green)"/><text x="${x+19}" y="${182-height}" text-anchor="middle" fill="#1c5134" font-size="10">${num(d.volume)}</text><text x="${x+19}" y="211" text-anchor="middle" fill="#65777d" font-size="11">${fmt(d.date,{weekday:'short'}).replace('.','')}</text><text x="${x+19}" y="227" text-anchor="middle" fill="#8b999e" font-size="9">${fmt(d.date,{day:'2-digit',month:'2-digit'})}</text></g>`;}).join('')}</svg>`;
}

function monthDayPreview(date,bookings){
 const rows=[...bookings].sort((a,b)=>a.start.localeCompare(b.start)),equipment=(state.equipmentCalendar||[]).filter(j=>j.starts_at<shift(date,1)+'T00:00'&&j.ends_at>date+'T00:00');
 return `<span class="month-preview ${equipment.length?'with-cbs':''}" id="month-preview-${date}" role="tooltip"><span class="month-preview-card"><span class="month-preview-heading">${esc(fmt(date,{weekday:'long',day:'numeric',month:'long'}))}<span>${rows.length} obra${rows.length===1?'':'s'}${equipment.length?' · '+new Set(equipment.map(j=>j.equipment_type+':'+(j.cb_id||j.pump_id))).size+' equipamento(s) em manutenção':''}</span></span><span class="month-preview-columns"><span class="month-preview-items">${rows.map(a=>{
  const customer=a.customer?customerName(a.customer):'Horário ocupado',resource=a.type==='convencional'||!a.pump_id?'Convencional':a.pump_name||state.meta.pumps.find(p=>p.id===a.pump_id)?.name||'Bomba';
  return `<span class="month-preview-work"><span class="month-preview-time">${esc(a.start)}</span><span class="month-preview-client"><strong>${esc(customer)}</strong><small>${esc(resource)}</small>${a.slump?`<small>${esc(displaySlump(a.slump))}</small>`:''}</span></span>`;
 }).join('')||'<span class="month-preview-empty">Nenhuma obra agendada neste dia.</span>'}</span>${equipment.length?`<span class="month-preview-maintenance"><strong>Equipamentos em manutenção</strong>${equipment.map(j=>`<span><b>${esc(jobCode(j))}</b><small>${j.equipment_type==='cb'?'CB':'Bomba'} · ${esc(branchNames[j.branch]||'')} · ${esc(j.equipment_plate||'')}</small><small>${esc(j.reason)}</small></span>`).join('')}</span>`:''}</span><span class="month-preview-footer">Clique no dia para abrir a agenda</span></span></span>`;
}

function contactInputs(data={}){
 return `<label>Nome do contato<input name="contact_name" maxlength="120" value="${esc(data.contact_name||'')}" placeholder="Nome do responsável na obra" autocomplete="off"></label><label>Telefone do contato<input name="contact_phone" type="tel" maxlength="40" value="${esc(data.contact_phone||'')}" placeholder="(45) 9 9999-9999" autocomplete="off"></label>`;
}
function contactDisplay(data){return data.contact_name||data.contact_phone?`<strong class="contact-name">${esc(data.contact_name||'Contato não informado')}</strong><small class="contact-phone">${esc(data.contact_phone?formatContactPhone(data.contact_phone):'Telefone não informado')}</small>`:'<span class="muted">Não informado</span>';}
function displayCardResistance(value){return displayResistance(value).replace(/^FCK /,'').replace(/ Mpa$/i,' MPa');}
function displayResistance(value){
 const raw=String(value||'').trim(),match=raw.match(/^(?:FCK\s*[:=-]?\s*)?(\d+(?:[.,]\d+)?)\s*(?:MPA)?$/i);
 return match?'FCK '+match[1]+' Mpa':raw;
}

function contactPhoneDigits(value){const digits=String(value||'').replace(/\D/g,'');return [12,13].includes(digits.length)&&digits.startsWith('55')?digits.slice(2):digits;}
function formatContactPhone(value){
 const digits=contactPhoneDigits(value);if(!digits)return '';if(digits.length>11)return String(value);
 if(digits.length<=2)return '('+digits;
 const local=digits.slice(2),prefix='('+digits.slice(0,2)+') ';
 return digits.length===11?prefix+local[0]+' '+local.slice(1,5)+'-'+local.slice(5):prefix+local.slice(0,4)+(local.length>4?'-'+local.slice(4):'');
}
function bindContactFields(){
 $$('[name=contact_phone]',modal).forEach(input=>{
  const format=()=>{const digits=contactPhoneDigits(input.value);input.value=formatContactPhone(input.value);input.setCustomValidity(!digits||[10,11].includes(digits.length)?'':'Informe o DDD e um telefone com 10 ou 11 dígitos.');};
  input.addEventListener('input',format);format();
 });
}

const gravelOptions=['1+0','0','2','Massa Preta'];
function normalizedGravel(value){const raw=String(value||'').trim().replace(/^brita\s*/i,'');return gravelOptions.find(option=>option.toLocaleLowerCase('pt-BR')===raw.toLocaleLowerCase('pt-BR'))||raw;}
function gravelInput(value='',legacy=false){
 const selected=normalizedGravel(value),previous=legacy&&selected&&!gravelOptions.includes(selected);
 return `<label>Brita *<select name="gravel" aria-label="Brita *" required><option value="">Selecione a brita</option>${previous?`<option value="${esc(value)}" selected>Cadastro anterior: ${esc(value)}</option>`:''}${gravelOptions.map(option=>`<option value="${option}" ${option===selected?'selected':''}>${option}</option>`).join('')}</select></label>`;
}
function slumpInput(value=''){return `<label>Slump<input name="slump" maxlength="60" value="${esc(normalizeSlump(value))}" placeholder="Ex.: 12 ± 2"></label>`;}
function displayGravel(value){const raw=normalizedGravel(value);return raw==='Massa Preta'?raw:'Brita '+raw;}
function displaySlump(value){const raw=normalizeSlump(value);return raw?'Slump '+raw:'Slump não informado';}

function bindSlumpFields(){
 $$('[name=slump],[name=molding_slump]',modal).forEach(input=>input.addEventListener('blur',()=>{input.value=normalizeSlump(input.value);}));
}

async function customerEditForm(id){
 try{
  let preview=await api('/customers/'+id+'/edit-preview'),generation=0,timer;
  const current=preview.customer,options=[...state.meta.sellers];
  if(!options.some(s=>s.id===current.seller_id))options.unshift({id:current.seller_id,name:current.seller_name+' · atual'});
  dialog('Editar cliente','Alteração exclusiva do Programador',`<form id="customer-edit-form"><div class="form-grid"><label class="span-2">Nome do cliente *<input name="name" required maxlength="200" value="${esc(customerName(current.name))}"></label><label class="span-2">Vendedor responsável *<select name="seller_id" aria-label="Vendedor responsável *" required>${options.map(s=>`<option value="${s.id}" ${s.id===current.seller_id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label></div><div class="notice">A alteração vale para todos os agendamentos e solicitações deste cliente, incluindo obras antigas, futuras e canceladas. Os relatórios e as permissões de edição passam a considerar o vendedor escolhido. Datas, bombas, volumes e informações de cada obra são preservados. A identificação anterior fica registrada na auditoria.</div><div id="customer-edit-preview" class="customer-edit-preview" aria-live="polite"></div>${footer('Salvar alterações')}</form>`,async data=>{
   const name=customerName(data.name);
   if(!preview||preview.proposed.name!==name||preview.proposed.seller_id!==Number(data.seller_id))throw Error('Aguarde a atualização da prévia antes de salvar.');
   try{
    const result=await api('/customers/'+id,{method:'PATCH',body:JSON.stringify({...data,preview_token:preview.preview_token,merge_existing:Boolean(preview.destination)})});
    modal.close();await refresh();toast('Cliente atualizado em '+result.counts.appointments+' agendamento(s) e '+result.counts.requests+' solicitação(ões).');
   }catch(error){await updatePreview();throw error;}
  });
  const form=$('#customer-edit-form',modal),summary=$('#customer-edit-preview',form),submit=$('[type=submit]',form);
  function showPreview(){
   summary.innerHTML=`<strong>Registros que serão atualizados</strong><div class="customer-edit-counts"><span>${preview.counts.appointments} agendamento(s)</span><span>${preview.counts.requests} solicitação(ões)</span><span>${preview.counts.events} ocorrência(s)</span></div>${preview.destination?`<p>Já existe o cliente <strong>${esc(customerName(preview.destination.name))}</strong> para <strong>${esc(preview.destination.seller_name)}</strong>. Ao salvar, os cadastros serão unificados e o cadastro mais recente fornecerá os dados para os próximos agendamentos. Todas as obras serão mantidas.</p>`:''}`;
   submit.textContent=preview.destination?'Unificar e salvar':'Salvar alterações';submit.disabled=!preview.changed;
  }
  async function updatePreview(){
   const request=++generation;preview=null;submit.disabled=true;summary.textContent='Consultando registros…';
   const values=Object.fromEntries(new FormData(form));
   try{
    const result=await api('/customers/'+id+'/edit-preview?'+new URLSearchParams({name:values.name,seller:values.seller_id}));
    if(!form.isConnected||request!==generation)return;
    preview=result;showPreview();
   }catch(error){if(form.isConnected&&request===generation){summary.textContent=error.message;formError(form,error.message);}}
  }
  $('[name=name]',form).addEventListener('input',()=>{clearTimeout(timer);preview=null;submit.disabled=true;summary.textContent='Consultando registros…';timer=setTimeout(()=>{if(form.isConnected)updatePreview();},300);});
  $('[name=seller_id]',form).onchange=()=>{clearTimeout(timer);updatePreview();};
  showPreview();
 }catch(error){toast(error.message,true);}
}

function bindCustomerNameFields(){
 $$('input[name=customer],#customer-edit-form input[name=name]',modal).forEach(input=>{
  input.value=customerName(input.value);
  input.addEventListener('input',()=>{input.value=input.value.toLocaleUpperCase('pt-BR');});
  input.addEventListener('blur',()=>{input.value=customerName(input.value);});
 });
}

function loadingReportDate(){return state.loadingDate||shift(today(),1);}
function loadingDateForm(){
 const readOnly=isScheduleViewer();
 dialog(readOnly?'Programação de outra data':'Relatório de outra data','Consulte a programação de carregamentos de qualquer dia.',`<form><label>Data da programação<input type="date" name="date" required value="${loadingReportDate()}"></label>${readOnly?'':'<div class="hint">O CSV e a impressão/PDF usarão a data escolhida. Para conferir alterações de datas ou cancelamentos, consulte também o relatório de ocorrências.</div>'}${footer(readOnly?'Consultar programação':'Gerar relatório')}</form>`,async data=>{state.loadingDate=data.date;modal.close();await refresh();});
}

function renderOnlineUsers(){
 const host=$('#online-users');if(!host)return;
 const users=state.user&&Date.now()-state.onlineUpdatedAt<90000?state.onlineUsers.filter(user=>user.id!==state.user.id):[];
 host.innerHTML=users.map(user=>`<span class="online-user" tabindex="0" data-online-user="${user.id}" aria-label="${esc(user.name+' · '+(roleNames[user.role]||user.role))}" aria-describedby="online-user-tip-${user.id}">${user.version?`<img class="profile-avatar" src="/api/profile-photo/${user.id}?v=${esc(user.version)}${unitQuery()}" alt="Foto de ${esc(user.name)}">`:`<span class="avatar profile-avatar" aria-hidden="true">${esc(user.name.split(/\s+/).filter(Boolean).map(word=>word[0]).slice(0,2).join(''))}</span>`}<span class="online-user-tooltip" id="online-user-tip-${user.id}" role="tooltip"><strong>${esc(user.name)}</strong><small>${esc(roleNames[user.role]||user.role)}</small></span></span>`).join('');
}
function stopPresence(){
 clearInterval(presenceTimer);presenceTimer=null;++presenceGeneration;presenceController?.abort();presenceController=null;presenceRequest=null;state.onlineUsers=[];state.onlineUpdatedAt=0;renderOnlineUsers();
}
function startPresence(){stopPresence();if(isScheduleViewer())return;refreshPresence();presenceTimer=setInterval(refreshPresence,30000);}
async function refreshPresence(){
 if(!state.user||state.user.mustChangePassword||isScheduleViewer())return;
 if(presenceRequest)return presenceRequest;
 const userId=state.user.id,generation=presenceGeneration,controller=new AbortController();presenceController=controller;
 const request=(async()=>{
  try{
   const response=await fetch('/api/presence'+unitQuery('?'),{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({client_id:presenceClientId,online:true}),signal:controller.signal});
   if(!response.ok)throw Error('Presença indisponível');
   const data=await response.json();
   if(state.user?.id===userId&&generation===presenceGeneration){state.onlineUsers=data.users;state.onlineUpdatedAt=Date.now();renderOnlineUsers();}
  }catch(error){if(error.name!=='AbortError'&&generation===presenceGeneration){state.onlineUsers=[];state.onlineUpdatedAt=0;renderOnlineUsers();}}
  finally{if(presenceRequest===request)presenceRequest=null;if(presenceController===controller)presenceController=null;}
 })();
 presenceRequest=request;return request;
}
window.addEventListener('pagehide',()=>{
 if(state.user&&!state.user.mustChangePassword&&!isScheduleViewer())navigator.sendBeacon('/api/presence'+unitQuery('?'),new Blob([JSON.stringify({client_id:presenceClientId,online:false})],{type:'application/json'}));
 stopPresence();
});
window.addEventListener('pageshow',event=>{if(event.persisted&&state.user)startPresence();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.user){updateDeliveredVolumeWarnings();refreshPresence();}});
window.addEventListener('online',()=>{if(state.user)refreshPresence();});
window.addEventListener('offline',()=>{state.onlineUsers=[];state.onlineUpdatedAt=0;renderOnlineUsers();});

function reportWorkName(row){const name=String(row.work_name||'').trim();return customerName(name)===customerName(row.customer)?'':name;}

function managementGoalCard(){
 const {production:p,goals,goalUnit}=state.management;
 const selectedUnit=managementGoalUnit();
 const busy=selectedUnit!==goalUnit||p.month!==state.managementMonth||goals.period!==(state.goalHistoryPeriod||'past');
 return `<section class="panel management-card" id="management-goal-card"${busy?' aria-busy="true"':''}>
  <div class="panel-header"><h2>Meta mensal de volume</h2></div>
  <div class="management-card-scroll" tabindex="0" role="region" aria-label="Meta mensal e histórico">
   <div class="management-body">
    <div class="management-goal-filters">${state.units?.length>1?`<label>Filial da meta<select id="management-goal-unit">${unitOptionsMarkup(state.units,selectedUnit)}</select></label>`:''}<label>Consultar mês da meta<input type="month" id="management-goal-month" value="${p.month}"${busy?' disabled':''}></label></div>
    <div class="management-value">${p.target?num(p.target):'Não definida'} <span>${p.target?'m³ de meta':''}</span></div>
    <p>${num(p.programmed)} m³ programados${p.target?' · '+num(p.percent)+'% da meta':''}.</p>
    <button class="primary" id="management-adjust-goal"${busy?' disabled':''}>${icon('chart')} ${p.target?'Alterar meta mensal':'Definir meta mensal'}</button>
    <div class="muted" role="status" id="management-goal-status"${busy?'':' hidden'}>Carregando metas…</div>
    <small>O volume programado e os percentuais são calculados automaticamente pelas agendas.</small>
   </div>
   ${goalHistoryTable()}
  </div>
 </section>`;
}
function bindManagementGoalCard(){
 const card=$('#management-goal-card');
 if(!card)return;
 async function changeMonth(month){
  if(!month)return;
  state.managementMonth=month;
  await refresh();
 }
 $$('[data-goals-period]',card).forEach(button=>button.onclick=()=>{
  state.goalHistoryPeriod=button.dataset.goalsPeriod;
  return refreshManagementGoal();
 });
 $$('[data-goal-month]',card).forEach(button=>button.onclick=()=>{
  if(!card.hasAttribute('aria-busy'))return changeMonth(button.dataset.goalMonth);
 });
 $('#management-goal-month',card).onchange=event=>changeMonth(event.target.value);
 const unit=$('#management-goal-unit',card);
 if(unit)unit.onchange=()=>{
  state.managementGoalUnit=unit.value;
  return refreshManagementGoal();
 };
 $('#management-adjust-goal',card).onclick=()=>goalForm(state.management.production,state.management.goalUnit);
}
async function refreshManagementGoal(){
 const {user,unitId,managementMonth:month}=state;
 const goalUnit=managementGoalUnit(),period=state.goalHistoryPeriod||'past';
 const m=state.management,options=unitRequestOptions(goalUnit);
 const unitChanged=m.goalUnit!==goalUnit;
 const reloadGoal=unitChanged||m.production.month!==month;
 const reloadHistory=unitChanged||m.goals.period!==period;
 const card=$('#management-goal-card');
 if(!reloadGoal&&!reloadHistory&&!card.hasAttribute('aria-busy'))return;
 const generation=++managementGoalGeneration;
 const current=()=>generation===managementGoalGeneration&&state.page==='management'&&state.user===user&&state.unitId===unitId&&state.managementMonth===month;
 if(reloadGoal||reloadHistory){
  card.setAttribute('aria-busy','true');
  $('#management-goal-status',card).hidden=false;
  $('#management-goal-month',card).disabled=true;
  $('#management-adjust-goal',card).disabled=true;
  try{
   const [production,goals]=await Promise.all([
    reloadGoal?api('/production?month='+month,options):m.production,
    reloadHistory?api('/production/goals?period='+period,options):m.goals
   ]);
   if(!current())return;
   Object.assign(state.management,{production,goals,goalUnit});
  }catch(error){
   if(!current())return;
   state.managementGoalUnit=m.goalUnit===unitId?undefined:m.goalUnit;
   state.goalHistoryPeriod=state.management.goals.period;
   toast(error.message,true);
  }
 }
 const currentCard=$('#management-goal-card');
 const scroll=$('.management-card-scroll',currentCard).scrollTop;
 const active=document.activeElement;
 let focus;
 if(currentCard.contains(active)){
  if(active.dataset.goalsPeriod)focus=`[data-goals-period="${active.dataset.goalsPeriod}"]`;
  else if(active.id)focus='#'+active.id;
 }
 currentCard.outerHTML=managementGoalCard();
 bindManagementGoalCard();
 const updatedCard=$('#management-goal-card');
 $('.management-card-scroll',updatedCard).scrollTop=scroll;
 if(focus)$(focus,updatedCard)?.focus({preventScroll:true});
}
function goalHistoryTable(){
 const data=state.management.goals,period=data.period;
 return `<div class="goal-history"><div class="goal-history-heading"><h3>Histórico de metas</h3><div class="segmented" aria-label="Período das metas"><button data-goals-period="past" class="${period==='past'?'selected':''}" aria-pressed="${period==='past'}">Metas anteriores</button><button data-goals-period="future" class="${period==='future'?'selected':''}" aria-pressed="${period==='future'}">Metas futuras</button></div></div><p class="muted">${period==='past'?'Meses anteriores':'Meses posteriores'} ao mês atual (${fmt(data.current_month+'-01',{month:'long',year:'numeric'})}). Selecione um mês para consultar ou alterar a meta.</p><div class="table-wrap"><table><thead><tr><th>MÊS</th><th>META</th><th>PROGRAMADO</th><th>ATINGIDO / ENTREGUE</th></tr></thead><tbody>${data.rows.map(goal=>`<tr><td><button class="goal-history-month" data-goal-month="${goal.month}" title="Consultar meta de ${esc(fmt(goal.month+'-01',{month:'long',year:'numeric'}))}">${esc(fmt(goal.month+'-01',{month:'long',year:'numeric'}))}</button></td><td>${num(goal.target)} m³</td><td>${num(goal.programmed)} m³<small>${num(goal.percent)}%</small></td><td>${num(goal.delivered)} m³<small>${num(goal.delivery_percent)}%${goal.missing?' · '+goal.missing+' obra(s) sem entrega informada':''}</small></td></tr>`).join('')||`<tr><td colspan="4"><div class="empty">Nenhuma meta ${period==='past'?'anterior':'futura'} cadastrada.</div></td></tr>`}</tbody></table></div><p class="goal-history-note">O atingido considera o volume entregue informado. Obras canceladas saem do programado; entregas já informadas são preservadas. Os percentuais usam a meta de cada mês.</p></div>`;
}

function bindPlateFields(){
 $$('input[name="plate"],input[name="cb_plate"]',modal).forEach(input=>{
  input.autocapitalize='characters';input.spellcheck=false;
  const uppercase=()=>{const start=input.selectionStart,end=input.selectionEnd;input.value=input.value.toUpperCase();if(start!==null&&end!==null)input.setSelectionRange(start,end);};
  input.addEventListener('input',uppercase);uppercase();
 });
}

function bindAddressFields(){
 $$('input[name="work"],input[name="address"]',modal).forEach(input=>{
  input.autocapitalize='characters';
  const uppercase=()=>{const start=input.selectionStart,end=input.selectionEnd;input.value=input.value.toLocaleUpperCase('pt-BR');if(start!==null&&end!==null)input.setSelectionRange(start,end);};
  input.addEventListener('input',uppercase);input.addEventListener('change',uppercase);uppercase();
 });
}

function addressName(value){return String(value??'').toLocaleUpperCase('pt-BR');}
