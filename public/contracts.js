'use strict';
function contractsPage(){
 const rows=state.contracts||[],closed=state.contractStatus==='encerrado';
 return heading('Contratos Ativos','Acompanhe os clientes, as conversas e as próximas concretagens.',`<button id="contract-report">${icon('chart')} Relatório das ligações</button><button class="primary" id="new-contract">${icon('plus')} Adicionar contrato ativo</button>`)+`<div class="panel"><div class="toolbar"><label>Situação<select id="contract-status"><option value="ativo">Ativos</option><option value="encerrado" ${closed?'selected':''}>Encerrados</option></select></label><small>Ordenados pela próxima data de contato · verde = hoje · vermelho = atrasado</small></div><div class="table-wrap"><table><thead><tr><th>PRÓXIMO CONTATO</th><th>CLIENTE / OBRA</th><th>CONTATO</th><th>VENDEDOR</th><th>ÚLTIMA CONCRETAGEM</th><th>AÇÕES</th></tr></thead><tbody>${rows.map(c=>`<tr><td><span class="contract-date">${c.due?`<i class="contract-due ${c.next_contact===today()?'contract-today':''}" aria-label="${c.next_contact===today()?'Contato de hoje':'Contato atrasado'}"></i>`:''}${fmt(c.next_contact)}</span>${c.due?`<small>${c.next_contact===today()?'Falar hoje':'Contato atrasado'}</small>`:''}</td><td><strong>${esc(c.customer)}</strong><small>${esc(c.work_name)}</small><small>${esc(addressName(c.address))}</small></td><td><strong>${esc(c.contact_name||'Não informado')}</strong><small>${esc(c.contact_phone||'')}</small></td><td>${sellerIdentity(c.seller_id,c.seller_name)}</td><td>${c.last_piece?`<strong>${esc(displayPiece(c.last_piece))}</strong><small>${fmt(c.last_date)}${c.last_volume!==null?' · '+num(c.last_volume)+' m³':''}</small>`:'<span class="muted">Sem concretagem confirmada</span>'}</td><td><div class="actions contract-actions"><button data-contract-history="${c.id}">Histórico</button><button data-contract-clientreport="${c.id}">Relatório do cliente</button>${!closed?`<button data-contract-edit="${c.id}">Editar</button><button data-contract-add-work="${c.id}">${icon('plus')} Adicionar obra</button><button data-contract-call="${c.id}">Falar / registrar contato</button><button data-contract-book="${c.id}">${icon('calendar')} Agendar</button><button class="danger" data-contract-close="${c.id}">Encerrar</button>`:''}</div></td></tr>`).join('')||'<tr><td colspan="6"><div class="empty">Nenhum contrato nesta situação.</div></td></tr>'}</tbody></table></div></div>`;
}
function contractFollowup(c={}){return `<label class="span-2">Observação da conversa *<textarea name="contact_notes" maxlength="2000" required placeholder="O que foi conversado com o cliente?"></textarea></label><label>Próximo contato *<input type="date" name="next_contact" min="${today()}" value="${c.next_contact>=today()?c.next_contact:shift(today(),7)}" required></label>`;}
function contractWhatsapp(c){const phone=(c.contact_phone||'').replace(/\D/g,'');return phone?`<a class="contract-whatsapp" href="https://wa.me/55${phone}" target="_blank" rel="noopener noreferrer">Abrir conversa no WhatsApp ↗</a>`:'<p class="muted">Cadastre um telefone com DDD para abrir o WhatsApp.</p>';}
async function contractForm(current,seed={}){
 const c=current||seed;
 dialog(current?'Editar contrato':'Adicionar contrato ativo','Um contrato por obra. Você pode cadastrar outras obras do mesmo cliente.',`<form id="contract-form">${current?`<button type="button" id="contract-customer-report">${icon('chart')} Relatório do cliente</button>`:''}<div class="form-grid"><label class="span-2">Buscar cliente cadastrado<input id="contract-search" placeholder="Digite parte do nome"></label><label class="span-2">Cliente já cadastrado<select name="customer_id" id="contract-customer"><option value="">Novo cliente — preencher abaixo</option>${c.customer_id?`<option value="${c.customer_id}" selected>${esc(c.customer)}</option>`:''}</select><small id="contract-customer-status" class="muted" role="status" hidden></small></label><label class="span-2">Nome do cliente *<input name="customer" required maxlength="200" value="${esc(c.customer||'')}"></label><label>Vendedor responsável *<select name="seller_id" aria-label="Vendedor responsável *" required><option value="">Selecione</option>${state.meta.sellers.map(s=>`<option value="${s.id}" ${s.id===c.seller_id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label><label>Nome da obra *<input name="work_name" maxlength="200" required value="${esc(c.work_name||'')}"></label><label class="span-2">Obras cadastradas<select id="contract-address" disabled><option value="">Nova obra — digitar abaixo</option></select></label><label class="span-2">Endereço da obra *<input name="address" maxlength="500" required value="${esc(c.address||'')}"></label>${contactInputs(c)}<label>Última peça concretada<input name="last_piece" maxlength="200" value="${esc(c.last_piece||'')}"></label><label>Data da última concretagem<input type="date" name="last_date" max="${today()}" value="${c.last_date||''}"></label><label>Último volume entregue (m³)<input type="number" title="Use múltiplos de 0,5 m³" min="0" step="0.5" name="last_volume" value="${c.last_volume??''}"></label><label>Próximo contato *<input type="date" name="next_contact" required value="${c.next_contact||today()}"></label></div><div class="hint">Ao escolher um cliente e uma obra, o sistema recupera a última concretagem com volume entregue.</div>${footer('Salvar contrato')}</form>`,async data=>{await api(current?'/contracts/'+c.id:'/contracts',{method:current?'PATCH':'POST',body:JSON.stringify({...data,expected_version:c.version})});modal.close();toast('Contrato salvo.');await refresh();});
 if(current)$('#contract-customer-report',modal).onclick=()=>openContractCustomerReport(c.id);
 bindContractCustomerLookup($('#contract-form',modal));
}
function bindContractCustomerLookup(form){
 const choice=$('#contract-customer',form),search=$('#contract-search',form);
 const workChoice=$('#contract-address',form),status=$('#contract-customer-status',form);
 const fields=form.elements,submit=$('[type=submit]',form);
 const customerPlaceholder='<option value="">Novo cliente — preencher abaixo</option>';
 const workPlaceholder='<option value="">Nova obra — digitar abaixo</option>';
 const key=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ').trim();
 let searchVersion=0,customerVersion=0,timer,info;
 const isOpen=()=>form.isConnected&&modal.open;
 const setStatus=message=>{status.textContent=message;status.hidden=!message;};
 const set=(name,value)=>{fields[name].value=value??'';};
 function updateLastDelivery(preserveStored=false){
  if(!info)return;
  const address=key(fields.address.value),name=key(fields.work_name.value);
  const namesAtAddress=info.works.filter(work=>key(work.address)===address&&work.work_name).map(work=>key(work.work_name));
  const last=info.completed.find(appointment=>{
   const bookedName=key(appointment.work_name);
   if(!address||key(appointment.work)!==address)return false;
   if(!name)return namesAtAddress.length<=1;
   return bookedName?bookedName===name:namesAtAddress.every(known=>known===name);
  });
  if(preserveStored&&(!last||last.date<fields.last_date.value))return;
  set('last_piece',last?.piece);set('last_date',last?.date);set('last_volume',last?.delivered_volume);
  fields.last_piece.dispatchEvent(new Event('change',{bubbles:true}));
 }
 async function loadCustomers(query,version){
  if(!isOpen())return;
  try{
   const rows=await api('/customers?q='+encodeURIComponent(query));
   if(!isOpen()||version!==searchVersion)return;
   const value=choice.value,selected=choice.selectedOptions[0]?.cloneNode(true);
   choice.innerHTML=customerPlaceholder+rows.map(row=>`<option value="${row.id}">${esc(row.name)} · ${esc(row.seller_name)}</option>`).join('');
   if(value&&!rows.some(row=>String(row.id)===value)&&selected)choice.append(selected);
   choice.value=value;
   setStatus(rows.length?'':'Nenhum cliente encontrado.');
  }catch(error){
   if(isOpen()&&version===searchVersion)setStatus(error.message);
  }
 }
 function searchCustomers(delay=0){
  clearTimeout(timer);
  const version=++searchVersion,query=search.value;
  setStatus('Buscando clientes…');
  if(delay)timer=setTimeout(()=>loadCustomers(query,version),delay);
  else loadCustomers(query,version);
 }
 async function loadCustomer(prefill){
  const version=++customerVersion,id=choice.value;
  info=null;
  workChoice.disabled=true;
  workChoice.innerHTML=id?'<option value="">Buscando obras…</option>':workPlaceholder;
  fields.customer.disabled=fields.seller_id.disabled=Boolean(id);
  if(prefill)submit.disabled=Boolean(id);
  if(!id)return;
  try{
   const result=await api('/contracts/customer-info?'+new URLSearchParams({id}));
   if(!isOpen()||version!==customerVersion)return;
   info=result;
   if(prefill){
    const customer=result.customer;
    set('customer',customer.name);set('seller_id',customer.seller_id);
    set('contact_name',customer.contact_name);set('contact_phone',customer.contact_phone);
    set('address',customer.work);set('work_name',customer.work_name);
   }
   workChoice.innerHTML=workPlaceholder+result.works.map((work,index)=>`<option value="${index+1}">${esc(work.work_name?work.work_name+' · '+work.address:work.address)}</option>`).join('');
   workChoice.disabled=false;
   const sameAddress=result.works.filter(work=>key(work.address)===key(fields.address.value));
   const selected=sameAddress.find(work=>key(work.work_name)===key(fields.work_name.value))||(!fields.work_name.value&&sameAddress.length===1?sameAddress[0]:null);
   if(selected){workChoice.selectedIndex=result.works.indexOf(selected)+1;if(prefill)set('work_name',selected.work_name);}
   if(prefill||selected)updateLastDelivery(!prefill);
  }catch(error){
   if(!isOpen()||version!==customerVersion)return;
   workChoice.innerHTML=workPlaceholder;
   if(prefill){choice.value='';fields.customer.disabled=fields.seller_id.disabled=false;}
   toast(error.message,true);
  }finally{
   if(prefill&&isOpen()&&version===customerVersion)submit.disabled=false;
  }
 }
 search.oninput=()=>searchCustomers(250);
 choice.onchange=()=>loadCustomer(true);
 workChoice.onchange=()=>{
  const work=info?.works[workChoice.selectedIndex-1];
  set('address',work?.address);set('work_name',work?.work_name);updateLastDelivery();
 };
 fields.address.onchange=fields.work_name.onchange=()=>{workChoice.value='';updateLastDelivery();};
 searchCustomers();
 if(choice.value)loadCustomer(false);
}
async function contractHistory(id){try{const c=await api('/contracts/'+id);dialog(c.customer,c.work_name+' · '+c.address,`${c.status==='encerrado'?`<div class="notice">Contrato encerrado: ${esc(c.close_reason)}</div>`:''}<h3>Conversas</h3>${c.contacts.map(call=>`<div class="notes-box"><strong>${fmt(call.contact_date)} · ${esc(call.actor_name)}</strong><p>${esc(call.notes)}</p><small>Próximo contato: ${fmt(call.next_contact)}</small></div>`).join('')||'<p class="muted">Nenhuma conversa registrada.</p>'}<h3>Agendamentos do contrato</h3>${c.bookings.map(a=>`<div class="notes-box"><strong>${fmt(a.date)} · ${a.start} · ${esc(a.pump_name||'Convencional')}</strong><p>${esc(displayPiece(a.piece))} · ${num(a.planned_volume)} m³ · ${esc(displayResistance(a.resistance))}</p><small>${esc(statusNames[a.status]||a.status)}</small></div>`).join('')||'<p class="muted">Nenhum agendamento registrado.</p>'}`);}catch(e){toast(e.message,true);}}
function bindContracts(){
 $$('[data-contract-clientreport]').forEach(b=>b.onclick=()=>openContractCustomerReport(Number(b.dataset.contractClientreport)));
 if($('#new-contract'))$('#new-contract').onclick=()=>contractForm();
 if($('#contract-status'))$('#contract-status').onchange=async e=>{state.contractStatus=e.target.value;await refresh();};
 const row=id=>state.contracts.find(c=>c.id===Number(id));
 $$('[data-contract-add-work]').forEach(b=>b.onclick=()=>{const c=row(b.dataset.contractAddWork);contractForm(null,{customer_id:c.customer_id,customer:c.customer,seller_id:c.seller_id,contact_name:c.contact_name,contact_phone:c.contact_phone,next_contact:today()});});
 $$('[data-contract-edit]').forEach(b=>b.onclick=()=>contractForm(row(b.dataset.contractEdit)));
 $$('[data-contract-history]').forEach(b=>b.onclick=()=>contractHistory(b.dataset.contractHistory));
 $$('[data-contract-call]').forEach(b=>b.onclick=()=>{const c=row(b.dataset.contractCall);dialog('Registrar contato',c.customer+' · '+c.work_name,`${contractWhatsapp(c)}<form><div class="form-grid">${contractFollowup(c)}</div>${footer('Salvar conversa e próxima data')}</form>`,async data=>{await api('/contracts/'+c.id+'/contacts',{method:'POST',body:JSON.stringify({...data,expected_version:c.version})});modal.close();await refresh();});});
 $$('[data-contract-close]').forEach(b=>b.onclick=()=>{const c=row(b.dataset.contractClose);dialog('Encerrar contrato',c.customer+' · '+c.work_name,`<form><label>Motivo do encerramento *<textarea name="reason" required maxlength="1000"></textarea></label><p class="hint">O histórico e as obras agendadas serão preservados.</p>${footer('Encerrar contrato')}</form>`,async data=>{await api('/contracts/'+c.id+'/close',{method:'POST',body:JSON.stringify({...data,expected_version:c.version})});modal.close();await refresh();});});
 $$('[data-contract-book]').forEach(b=>b.onclick=()=>bookingForm({contract:row(b.dataset.contractBook),date:today()}));
 if($('#contract-report'))$('#contract-report').onclick=()=>{state.page='contractReport';state.contractReportDate=today();refresh();};
 if($('#contract-report-filter'))$('#contract-report-filter').onsubmit=async e=>{e.preventDefault();state.contractReportDate=new FormData(e.target).get('date');await refresh();};
 if($('#contracts-back'))$('#contracts-back').onclick=()=>{state.page='contracts';refresh();};
}
function contractReportPage(){const date=state.contractReportDate||today(),rows=state.contractReport?.rows||[];return heading('Agendados no dia da ligação','Registro original dos agendamentos realizados a partir dos contratos.',`${moduleHomeButton('contracts-back','Voltar aos contratos')}<button id="print">Imprimir / salvar PDF</button>`)+reportHeader('Contratos · Agendados no dia da ligação',fmt(date))+`<div class="panel"><form id="contract-report-filter" class="filters"><label>Dia da ligação<input type="date" name="date" value="${date}" required></label><button class="primary" type="submit">Gerar relatório</button></form><div class="table-wrap"><table><thead><tr><th>AGENDADO EM</th><th>CLIENTE / OBRA</th><th>DATA DA CONCRETAGEM</th><th>TIPO / PEÇA</th><th>VOLUME / FCK</th><th>RESPONSÁVEL</th></tr></thead><tbody>${rows.map(a=>`<tr><td>${esc(new Date(a.booked_at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}))}</td><td><strong>${esc(a.customer)}</strong>${reportWorkName(a)?`<small>${esc(reportWorkName(a))}</small>`:''}<small>${esc(addressName(a.work))}</small></td><td>${fmt(a.date)} · ${a.start}<small>Agenda atual: ${fmt(a.current_date)} · ${a.current_start}</small><small>${esc(statusNames[a.current_status]||a.current_status)}</small></td><td>${a.type==='bomba'?'Com bomba':'Convencional'}<small>${esc(displayPiece(a.piece))}</small></td><td>${num(a.planned_volume)} m³<small>${esc(displayResistance(a.resistance))}</small></td><td>${sellerIdentity(a.seller_id,a.seller_name||state.meta.sellers.find(s=>s.id===a.seller_id)?.name||'Vendedor')}<small>Ligação/agendamento: ${esc(a.actor_name)}</small><small>${esc(a.contact_notes)}</small></td></tr>`).join('')||'<tr><td colspan="6"><div class="empty">Nenhum contrato agendado no dia selecionado.</div></td></tr>'}</tbody></table></div></div>`;}
async function openContractCustomerReport(id){modal.close();state.page='customerContractReport';state.selectedContractId=id;await refresh();}
function customerContractReportPage(){
 const data=state.customerContractReport;if(!data)return '<div class="empty">Carregando relatório…</div>';const t=data.totals;
 return heading('Relatório do cliente',data.customer,`${moduleHomeButton('contracts-back','Voltar aos contratos')}<button id="print">Imprimir / salvar PDF</button>`)+reportHeader('Histórico do cliente · '+data.customer,'Todas as obras e endereços · '+data.seller_name)+`<div class="stats production-report-stats">${stat('Agendamentos',t.scheduled,'obras','Inclui as obras canceladas','calendar')}${stat('Remarcações',t.rescheduled,'vezes','Ocorrências registradas no histórico','clock')}${stat('Cancelamentos',t.cancelled,'vezes',t.currently_cancelled+' obras atualmente canceladas','request')}${stat('Programado total',num(t.planned),'m³','Inclui o volume das obras canceladas','cube')}${stat('Programado sem canceladas',num(t.active_planned),'m³','Situação atual das obras','cube')}${stat('Entregue informado',num(t.delivered),'m³',t.missing+' obras sem volume entregue informado','truck')}</div><div class="notice">Cada obra conta uma vez em agendamentos. Remarcações e cancelamentos contam as ocorrências: uma obra pode ter mais de uma alteração. Os volumes de cada obra são somados uma única vez, sem duplicar pelas remarcações. Entregas informadas são preservadas, inclusive em obras canceladas. O relatório inclui todas as obras deste cliente e vendedor, mesmo as que não foram agendadas a partir dos contratos.</div><section class="panel"><div class="panel-header"><h2>Agendamentos por obra</h2><span>${sellerIdentity(data.seller_id,data.seller_name)}</span></div>${detailTable(data.appointments.map(a=>({...a,seller_name:data.seller_name})))}</section><section class="panel"><div class="panel-header"><h2>Remarcações e cancelamentos</h2></div><div class="table-wrap"><table><thead><tr><th>ALTERAÇÃO EM</th><th>OCORRÊNCIA / OBRA</th><th>PROGRAMAÇÃO</th><th>RESPONSÁVEL / MOTIVO</th></tr></thead><tbody>${data.events.map(e=>{const before=JSON.parse(e.before_json),after=JSON.parse(e.after_json);return `<tr><td>${e.event_date?fmt(e.event_date):'Data não registrada'}</td><td><strong>${e.kind==='remarcado'?'Remarcação':'Cancelamento'}</strong>${reportWorkName(e)?`<small>${esc(reportWorkName(e))}</small>`:''}<small>${esc(addressName(e.work))}</small></td><td>${fmt(before.date)} · ${esc(before.start)}${e.kind==='remarcado'?`<small>Para ${fmt(after.date)} · ${esc(after.start)}</small>`:''}</td><td><strong>${esc(e.actor_name||'Não registrado')}</strong><small>${esc(e.reason)}</small></td></tr>`;}).join('')||'<tr><td colspan="4"><div class="empty">Nenhuma ocorrência registrada.</div></td></tr>'}</tbody></table></div></section>`;
}
