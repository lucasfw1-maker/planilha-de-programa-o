import {one,query,withUnit} from './storage.mjs';
import {fleetRange} from './fleet.mjs';
import {syncUnitAccounts} from './unit-accounts.mjs';

const reportDate=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const volumeTotals=`
  COALESCE(SUM(CASE WHEN status<>'cancelado' THEN planned_volume ELSE 0 END),0) programmed,
  COALESCE(SUM(delivered_volume),0) delivered,
  COUNT(CASE WHEN status<>'cancelado' THEN 1 END) works,
  COUNT(delivered_volume) informed,
  COUNT(CASE WHEN status<>'cancelado' AND delivered_volume IS NULL THEN 1 END) missing`;

function sumVolume(rows){
  const result={programmed:0,delivered:0,works:0,informed:0,missing:0};
  for(const row of rows)for(const key of Object.keys(result))result[key]+=row[key];
  return result;
}
export function checkMonth(value){
  if(typeof value!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(value))throw Object.assign(new Error('Informe um mês válido.'),{status:400});
  return value;
}
export function projectionDays(month,reference,basis='mon_sat'){
  checkMonth(month);
  if(!['mon_sat','mon_fri','all'].includes(basis))throw Object.assign(new Error('Escolha os dias de operação.'),{status:400});
  const start=new Date(month+'-01T12:00:00Z'),end=new Date(start);end.setUTCMonth(end.getUTCMonth()+1);end.setUTCDate(0);
  const days=[];
  for(const d=new Date(start);d<=end;d.setUTCDate(d.getUTCDate()+1)){
    const key=d.toISOString().slice(0,10),w=d.getUTCDay(),operating=basis==='all'||(w!==0&&(basis!=='mon_fri'||w!==6));
    days.push({date:key,operating,remaining:operating&&key>=reference});
  }
  return days;
}
export async function monthlyProduction(month,options={}){
  checkMonth(month);
  const reference=options.reference||reportDate();
  const basis=options.basis||'mon_sat',calendar=projectionDays(month,reference,basis),from=calendar[0].date,to=calendar.at(-1).date;
  const [grouped,goal,sellers]=await Promise.all([
    query(`SELECT date,${volumeTotals} FROM appointments WHERE date BETWEEN ? AND ? GROUP BY date ORDER BY date`,from,to),
    one('SELECT volume FROM monthly_goals WHERE month=?',month),
    query(`SELECT u.id,u.name,COALESCE(SUM(CASE WHEN a.status<>'cancelado' THEN a.planned_volume ELSE 0 END),0) programmed,COALESCE(SUM(a.delivered_volume),0) delivered,COUNT(a.id) works,SUM(CASE WHEN a.delivered_volume IS NOT NULL THEN 1 ELSE 0 END) informed,SUM(CASE WHEN a.status<>'cancelado' AND a.delivered_volume IS NULL THEN 1 ELSE 0 END) missing FROM users u LEFT JOIN appointments a ON a.seller_id=u.id AND a.date BETWEEN ? AND ? WHERE (u.role='vendedor' AND u.active=1 AND u.status='aprovado') OR a.id IS NOT NULL GROUP BY u.id,u.name ORDER BY programmed DESC,delivered DESC,u.name`,from,to)
  ]);
  const target=goal?.volume??null,lookup=new Map(grouped.map(d=>[d.date,d]));
  const daily=calendar.map(d=>({...d,...(lookup.get(d.date)||sumVolume([]))}));
  return summarizeProduction({month,reference,basis,target,daily,sellers});
}

function summarizeProduction({month,reference,basis,target,daily,sellers}){
  const {programmed,delivered,works,missing}=sumVolume(daily);
  const remaining=target?Math.max(0,target-programmed):null;
  const deliveryRemaining=target?Math.max(0,target-delivered):null;
  const daysRemaining=daily.filter(d=>d.remaining).length;
  return {
    month,target,programmed,delivered,works,missing,
    percent:target?programmed/target*100:null,
    remaining,remaining_percent:target?Math.max(0,100-programmed/target*100):null,
    surplus:target?Math.max(0,programmed-target):null,
    delivery_percent:target?delivered/target*100:null,
    delivery_remaining:deliveryRemaining,
    delivery_remaining_percent:target?Math.max(0,100-delivered/target*100):null,
    reference,basis,operating_days:daily.filter(d=>d.operating).length,days_remaining:daysRemaining,
    required_programming_daily:remaining===0?0:remaining===null||!daysRemaining?null:remaining/daysRemaining,
    required_delivery_daily:deliveryRemaining===0?0:deliveryRemaining===null||!daysRemaining?null:deliveryRemaining/daysRemaining,
    daily,sellers
  };
}

export async function monthlyProductionReport(month,{reference=reportDate(),basis='mon_sat'}={},units,session){
  const calendar=projectionDays(month,reference,basis);
  const from=calendar[0].date,to=calendar.at(-1).date;
  const reports=await Promise.all(units.map(async unit=>{
    await syncUnitAccounts(unit.id,session);
    return withUnit(unit.id,async()=>{
      const [production,fleet]=await Promise.all([
        monthlyProduction(month,{reference,basis}),
        fleetRange(from,to)
      ]);
      return {unit,production,fleet};
    });
  }));
  const unitsWithoutTarget=reports.filter(report=>report.production.target===null).map(report=>report.unit);
  const registeredTargets=reports.filter(report=>report.production.target!==null);
  const partialTarget=registeredTargets.length?registeredTargets.reduce((sum,report)=>sum+report.production.target,0):null;
  const target=unitsWithoutTarget.length?null:partialTarget;
  const daily=calendar.map((day,i)=>({...day,...sumVolume(reports.map(report=>report.production.daily[i]))}));
  const sellers=reports.flatMap(({unit,production})=>production.sellers.map(seller=>({...seller,unit_id:unit.id,unit_label:unit.label})));
  sellers.sort((a,b)=>b.programmed-a.programmed||b.delivered-a.delivered||a.name.localeCompare(b.name,'pt-BR')||a.unit_label.localeCompare(b.unit_label,'pt-BR'));
  const days=calendar.map(({date},i)=>({date,trucks:reports.reduce((sum,report)=>sum+report.fleet.days[i].trucks,0)}));
  return {
    production:{...summarizeProduction({month,reference,basis,target,daily,sellers}),units,units_without_target:unitsWithoutTarget,partial_target:partialTarget},
    fleet:{days,truck_days:days.reduce((sum,day)=>sum+day.trucks,0)}
  };
}

export async function monthlyProductionByUnit(month,units){
  const calendar=projectionDays(month,reportDate());
  const from=calendar[0].date,to=calendar.at(-1).date;
  return {month,units:await Promise.all(units.map(unit=>withUnit(unit.id,async()=>{
    const [{programmed,delivered},goal]=await Promise.all([
      one(`SELECT ${volumeTotals} FROM appointments WHERE date BETWEEN ? AND ?`,from,to),
      one('SELECT volume FROM monthly_goals WHERE month=?',month)
    ]);
    const target=goal?.volume??null;
    return {...unit,target,programmed,delivered,percent:target?programmed/target*100:null,delivery_percent:target?delivered/target*100:null};
  })))};
}

export async function monthlyGoalHistory(period='past',currentMonth=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit'}).format(new Date())){
 checkMonth(currentMonth);
 if(!['past','future'].includes(period))throw Object.assign(new Error('Escolha metas anteriores ou futuras.'),{status:400});
 const rows=await query(`SELECT g.month,g.volume target,COALESCE(SUM(CASE WHEN a.status<>'cancelado' THEN a.planned_volume ELSE 0 END),0) programmed,COALESCE(SUM(a.delivered_volume),0) delivered,SUM(CASE WHEN a.id IS NOT NULL AND a.status<>'cancelado' AND a.delivered_volume IS NULL THEN 1 ELSE 0 END) missing FROM monthly_goals g LEFT JOIN appointments a ON substr(a.date,1,7)=g.month WHERE g.month ${period==='past'?'<':'>'} ? GROUP BY g.month,g.volume ORDER BY g.month ${period==='past'?'DESC':'ASC'}`,currentMonth);
 return {period,current_month:currentMonth,rows:rows.map(row=>({...row,percent:row.programmed/row.target*100,delivery_percent:row.delivered/row.target*100}))};
}
