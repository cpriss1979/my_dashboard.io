(function(root){
'use strict';
const dayMs=86400000, day=s=>Date.parse(s+'T00:00:00Z')/dayMs, iso=n=>new Date(n*dayMs).toISOString().slice(0,10), add=(s,n)=>iso(day(s)+n);
const month=(s,n)=>{const d=new Date(s+'T00:00:00Z');return new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+n,1)).toISOString().slice(0,7)};
const monthEnd=m=>add(month(m+'-01',1)+'-01',-1);
const at=(m,n)=>m+'-'+String(Math.min(n,Number(monthEnd(m).slice(-2)))).padStart(2,'0');
function weekdayRule(rule){
 if(rule==='rick')return {ordinal:4,weekday:3,offset:-5};
 const match=/^weekday:([0-4]):([0-6]):(-?[0-6])$/.exec(rule);
 return match?{ordinal:Number(match[1]),weekday:Number(match[2]),offset:Number(match[3])}:null;
}
function payday(m,rule,n){
 if(rule==='last')return monthEnd(m);
 const pattern=weekdayRule(rule);
 if(!pattern)return at(m,n);
 const {ordinal,weekday,offset}=pattern;
 const anchor=ordinal?m+'-01':monthEnd(m);
 const dow=new Date(anchor+'T00:00:00Z').getUTCDay();
 const shift=ordinal?(weekday-dow+7)%7+7*(ordinal-1):-((dow-weekday+7)%7);
 return add(anchor,shift+offset);
}
const steps={monthly:1,bimonthly:2,quarterly:3,annually:12};
function occurrences(r,end){
 if(!r.start||r.start>end)return [];
 if(r.frequency==='once')return [r.start];
 const out=[];
 if(r.frequency==='weekly'||r.frequency==='biweekly'){const step=r.frequency==='weekly'?7:14;for(let d=day(r.start),limit=day(end);d<=limit;d+=step)out.push(iso(d));return out}
 const step=steps[r.frequency]||1;
 const pattern=weekdayRule(r.rule);
 const first=pattern?.offset>0&&step===1?-1:0;
 const through=pattern?.offset<0?add(end,-pattern.offset):end;
 for(let i=first;;i+=step){const m=month(r.start,i);if(m>through.slice(0,7))break;const d=payday(m,r.rule,Number(r.start.slice(-2)));if(d>=r.start&&d<=end)out.push(d)}
 return out
}
function init(){return {schema:1,accounts:[],groups:[],income:[],bills:[],transfers:[],ledger:[],overrides:{}}}
function cashDate(item){
 if(item.status==='cleared')return item.posted||item.date;
 return item.expectedDate||(item.kind==='bill'&&item.status==='planned'?item.preferred||item.date||item.due:item.date);
}
function events(m,end,{byDue=false,byExpected=false}={}){
 const rows=[];
 const deletedAccounts = new Set(m.accounts.filter(a=>a.deleted).map(a=>a.id));
 for(const r of [...m.income,...m.bills]){
  const bill=m.bills.includes(r);
  if(r.deleted||deletedAccounts.has(r.account)||(r.archived&&(!bill||!r.archivedOn)))continue;
  const latest=!byDue&&bill&&r.offset<0?add(end,-r.offset):end;
  for(const scheduled of occurrences(r,latest)){
   if(r.stop&&scheduled>=r.stop||r.archived&&scheduled>r.archivedOn||r.revisedFrom&&scheduled<r.revisedFrom||(r.excludedOccurrences||[]).includes(scheduled))continue;
   const id=r.id+'|'+scheduled;if(m.overrides[id])continue;
   const due=bill&&r.certainty!=='unknown'?scheduled:null;
   const date=bill?add(scheduled,r.offset||0):scheduled;
   // Reviewed monthly/one-time legacy series do not replay previously marked payments.
   if(bill&&r.legacyPaid?.[scheduled.slice(0,7)])continue;
   if((byDue&&bill?scheduled:date)<=end)rows.push({id,ruleId:r.id,scheduled,date,due,amount:r.amount,account:r.account,name:r.name,kind:bill?'bill':'income',status:'planned',certainty:r.certainty,estimatedAmount:!!r.estimatedAmount,notes:r.notes||''});
  }
 }
 for(const o of Object.values(m.overrides)){
  const rule=[...m.bills,...m.income].find(r=>r.id===o.ruleId);
  const cutoffDate=byDue&&o.kind==='bill'?(o.due||o.scheduled||o.date):byExpected?cashDate(o):o.date;
  const archivedFuture=rule?.archived&&(!rule.archivedOn||(o.scheduled||o.due||o.date)>rule.archivedOn);
  if(!byDue&&!cutoffDate)continue;
  if((o.status==='planned'&&deletedAccounts.has(o.account))||o.deleted||o.skipped||cutoffDate>end||((archivedFuture||rule?.deleted)&&o.status==='planned'))continue;
  rows.push(o);
 }
 const linkedTransactions=new Set(rows.filter(item=>item.status==='cleared'&&item.linkedTransactionId).map(item=>item.linkedTransactionId));
 const deposits=new Map(rows.filter(item=>item.kind==='income').map(item=>[item.id,item]));
 for(const entry of m.ledger||[]){
  if(entry.deleted||linkedTransactions.has(entry.id))continue;
  if(entry.afterDepositId){
   const deposit=deposits.get(entry.afterDepositId);
   if(!deposit||deposit.account!==entry.account||deletedAccounts.has(entry.account))continue;
   const expected=deposit.status==='pending'?deposit.expectedDate||deposit.date:deposit.date;
   const date=add(expected,entry.daysAfterDeposit||0);
   if(date<=end)rows.push({...entry,date,kind:'money-out',status:'planned'});
  }else if(entry.date<=end){
   rows.push({...entry,kind:entry.direction==='in'?'money-in':'money-out',status:entry.status==='pending'?'pending':'cleared'});
  }
 }
 for(const t of m.transfers)if(!t.deleted&&t.date<=end)rows.push({...t,kind:'transfer',status:t.status==='completed'?'cleared':t.status});
 return rows;
}
// Revise the active rule in place. Keep recorded entries and older unpaid items,
// regenerate only the editable period, and do not create a second active rule.
function reviseSchedule(model,rule,next,now){
 const changed=Object.keys(next).some(k=>rule[k]!==next[k]);if(!changed)return;
 const timing=['start','frequency','rule'].some(k=>rule[k]!==next[k]);
 const saved=Object.values(model.overrides||{}).filter(o=>o.ruleId===rule.id);
 if(rule.frequency==='once'&&saved.some(o=>!o.deleted&&!o.skipped&&o.status!=='planned')&&timing)throw Error('This one-time entry is already recorded. Edit the recorded transaction instead.');
 // For monthly-style rules, allow correcting this month's unpaid due date, even if it has passed.
 // Older months remain as recorded. Weekly schedules preserve occurrences before today.
 const monthly=Boolean(steps[next.frequency]);
 const cutoff=monthly?now.slice(0,7)+'-01':now;
 const previous=events(model,add(cutoff,-1),{byDue:true}).filter(o=>o.ruleId===rule.id&&o.status==='planned'&&(o.scheduled||o.date)<cutoff);
 for(const o of previous)if(!model.overrides[o.id])model.overrides[o.id]={...o};
 if(timing){
  // Keep actual payments, deleted/skipped exceptions, and earlier outstanding bills.
  // Remove only unrecorded future overrides so the revised rule can generate them anew.
  for(const o of saved)if(!o.deleted&&!o.skipped&&o.status==='planned'&&(o.scheduled||o.date)>=cutoff){delete model.overrides[o.id];}
  const retained=Object.values(model.overrides).filter(o=>o.ruleId===rule.id);
  const candidate={...rule,...next};
  const relevant=retained.map(o=>o.scheduled||o.due||o.date).filter(Boolean);
  const latest=[now,next.start,...relevant].sort().at(-1);
  const candidates=occurrences(candidate,add(latest,370)).filter(d=>!candidate.stop||d<candidate.stop);
  const exclusions=new Set();
  for(const oldDate of relevant){
   let date;
   if(monthly){date=candidates.find(d=>d.slice(0,7)===oldDate.slice(0,7));}
   else if(next.frequency==='weekly'||next.frequency==='biweekly'){
    const span=next.frequency==='weekly'?7:14;
    date=candidates.reduce((best,d)=>Math.abs(day(d)-day(oldDate))<span/2&&(!best||Math.abs(day(d)-day(oldDate))<Math.abs(day(best)-day(oldDate)))?d:best,null);
   }else if(next.frequency==='once'&&oldDate===next.start)date=next.start;
   if(date&&date>=cutoff&&date!==oldDate)exclusions.add(date);
  }
  rule.revisedFrom=cutoff;
  rule.excludedOccurrences=[...exclusions];
 }else{
  // Amount/account/name edits update future planned overrides without altering cleared entries.
  for(const o of saved)if(!o.deleted&&!o.skipped&&o.status==='planned'&&(o.scheduled||o.date)>=cutoff){
   Object.assign(o,{name:next.name??o.name,account:next.account??o.account,amount:next.amount??o.amount,notes:next.notes??o.notes});
  }
  // Materialized earlier entries take precedence over newly edited rule defaults.
 }
 Object.assign(rule,next);
}
// Register rows are a presentation of the same source records, not a new ledger.
function workbookRows(model,monthKey,end){
 const billRows=events(model,end,{byDue:true}).filter(x=>x.kind==='bill'&&(x.due||x.scheduled||x.date||'').slice(0,7)===monthKey);
 const transactionRows=events(model,end,{byExpected:true}).filter(x=>x.kind!=='bill'&&cashDate(x)?.slice(0,7)===monthKey&&!(x.kind==='income'&&x.status==='planned'));
 return [...new Map([...billRows,...transactionRows].map(x=>[x.id,x])).values()];
}
function transferSideApplied(account,transfer){
 return transfer.date>account.asOf||transfer.date===account.asOf&&transfer.afterBalances?.[account.id]===balanceKey(account);
}
// A transfer is one record with two independently signed effects. New completed
// transfers must be after (or explicitly tagged on) BOTH opening balances.
function recordTransfer(model,next,now,{repairSides=[]}={}){
 const from=model.accounts.find(a=>a.id===next.from&&!a.deleted),to=model.accounts.find(a=>a.id===next.to&&!a.deleted);
 if(!from||!to||from.id===to.id)throw Error('Choose two different active accounts.');
 if(!Number.isSafeInteger(next.amount)||next.amount<=0)throw Error('Enter a positive transfer amount.');
 if(!next.date||!/^\d{4}-\d{2}-\d{2}$/.test(next.date))throw Error('Choose a transfer date.');
 if(!['completed','pending','planned'].includes(next.status))throw Error('Choose a transfer status.');
 const previous=model.transfers.find(t=>t.id===next.id&&!t.deleted);
 const sameRoute=previous?.status==='completed'&&previous.date===next.date&&previous.from===next.from&&previous.to===next.to;
 const sameAmount=sameRoute&&previous.amount===next.amount&&next.status==='completed';
 let tags=sameRoute&&next.status==='completed'?{...previous.afterBalances}:Object.fromEntries([from,to].map(a=>[a.id,balanceKey(a)]));
 if(next.status==='completed'){
  if(next.date>now)throw Error('Use today or earlier for a completed move.');
  if([from,to].some(a=>!Number.isInteger(a.opening)||!a.asOf||a.asOf>next.date)&&!sameAmount)throw Error('Choose a transfer date on or after both recorded starting balances.');
  for(const account of [from,to])if(repairSides.includes(account.id)){
   if(account.asOf!==next.date||!Number.isInteger(account.opening))throw Error('This transfer cannot be added to that starting balance automatically.');
   tags[account.id]=balanceKey(account);
  }
  if(!sameAmount&&sameRoute&&[from,to].some(a=>!transferSideApplied(a,{...next,afterBalances:tags})))throw Error('This transfer overlaps a starting balance. Verify whether it was already included before changing the amount.');
  if(from.type==='savings'&&(!sameAmount||repairSides.includes(from.id))){
   const current=forecast(model,now,0).savings.find(a=>a.id===from.id)?.current;
   const old=previous?.status==='completed'&&previous.from===from.id&&transferSideApplied(from,previous)?previous.amount:0;
   if(!Number.isInteger(current)||current+old<next.amount)throw Error('Savings does not have enough cleared money for this move.');
  }
 }
 const entry={...previous,...next,afterBalances:tags};
 if(next.status==='completed'&&!sameRoute&&![from,to].every(a=>transferSideApplied(a,entry)))throw Error('Both accounts must receive the transfer before it can be saved.');
 const index=model.transfers.findIndex(t=>t.id===entry.id);
 if(index<0)model.transfers.push(entry);else model.transfers[index]=entry;
 return entry;
}
function forecast(m,today,horizon){
 const deletedAccounts = new Set(m.accounts.filter(a=>a.deleted).map(a=>a.id));
 const included = row => row.status==='cleared' ||
  ![row.account,row.from,row.to].some(id=>deletedAccounts.has(id));
 const end=add(today,horizon);
 const rows=events(m,end,{byExpected:true}).filter(included);
 const plannerRows=events(m,add(today,366),{byExpected:true}).filter(included);
 const allAccounts=m.accounts.filter(a=>!a.deleted).map(a=>{
  const configured=Number.isInteger(a.opening)&&a.asOf<=today;
  let current=configured?a.opening:null;
  const related=list=>list.flatMap(r=>r.kind==='transfer'?(r.from===a.id?[{...r,delta:-r.amount}]:r.to===a.id?[{...r,delta:a.type!=='savings'&&m.accounts.find(from=>from.id===r.from)?.type==='savings'&&r.status!=='cleared'?0:r.amount,unavailable:a.type!=='savings'&&m.accounts.find(from=>from.id===r.from)?.type==='savings'&&r.status!=='cleared'}]:[]):r.account===a.id?[{...r,delta:['bill','money-out'].includes(r.kind)?-r.amount:r.amount}]:[]);
  const relevant=related(rows);
  const clearedEntries=relevant.filter(r=>configured&&r.status==='cleared'&&(r.kind==='transfer'?transferSideApplied(a,r):cashDate(r)>a.asOf||cashDate(r)===a.asOf&&r.afterBalances?.[a.id]===balanceKey(a))&&cashDate(r)<=today);
  for(const r of clearedEntries)current+=r.delta;
  const upcoming=list=>{
   const pending=list.filter(r=>(r.status!=='cleared'||cashDate(r)>today)&&!(r.kind==='income'&&r.status==='planned'&&(cashDate(r)<today||cashDate(r)<=a.asOf))).map(r=>{
    const expected=cashDate(r);
    return {...r,originalDate:r.date,date:expected<today?today:expected};
   });
   const depositDays=new Set(pending.filter(r=>r.kind==='income').map(r=>r.date));
   const order=r=>r.kind==='bill'&&r.paydayTiming==='before'&&depositDays.has(r.date)?-1:priority(r);
   return pending.sort((x,y)=>x.date.localeCompare(y.date)||order(x)-order(y));
  };
  const future=upcoming(relevant).filter(r=>r.date<=end),planning=upcoming(related(plannerRows)),nextDeposit=planning.find(r=>r.kind==='income'&&(r.expectedDate||r.originalDate||r.date)>=today);
  const dueBeforeDeposit=planning.filter(r=>r.kind==='bill'&&r.status==='planned'&&r.due&&(nextDeposit?r.due<nextDeposit.date:r.due<=end));
  const reserveRows=planning.filter(r=>nextDeposit?r.date<nextDeposit.date:r.date<=end).sort((x,y)=>x.date.localeCompare(y.date)||priority(x)-priority(y));
  let running=current,min=current,firstShort=configured&&current<0?today:null,nextReserve=0,net=0;
  // Same-day deposits are available; transfers fund the recipient before bills are paid.
  for(const r of reserveRows){net+=r.delta;nextReserve=Math.max(nextReserve,-net)}
  for(const r of future){if(configured){running+=r.delta;min=Math.min(min,running);if(!firstShort&&running<0)firstShort=r.date}r.balance=running}
  const pending=future.filter(r=>r.status==='pending').reduce((n,r)=>n+r.delta,0);
  return {...a,configured,current,clearedEntries,pending,projected:running,reserved:nextReserve,safe:configured?Math.max(0,Math.min(current-nextReserve,min)-a.cushion):null,min,firstShort,nextDeposit,billsBeforeDeposit:reserveRows.filter(r=>r.kind==='bill'),dueBeforeDeposit,lowPeriods:periods(today,end,current,a.cushion,future),future};
 });
 const accounts=allAccounts.filter(a=>a.type!=='savings'),savings=allAccounts.filter(a=>a.type==='savings');
 const ready=accounts.every(a=>a.configured),sum=k=>accounts.reduce((n,a)=>n+(a[k]??0),0);
 const timeline=accounts.flatMap(a=>a.future.map(r=>({...r,accountId:a.id}))).sort((a,b)=>a.date.localeCompare(b.date)||priority(a)-priority(b));
 let combined=ready?sum('current'):null;const household=[];
 const seenTransfers=new Set();for(const r of timeline){if(r.kind==='transfer'){if(seenTransfers.has(r.id))continue;seenTransfers.add(r.id);const net=accounts.some(a=>a.id===r.from)&&accounts.some(a=>a.id===r.to)?0:r.delta;if(ready)combined+=net;household.push({...r,delta:net,balance:combined});continue}if(ready)combined+=r.delta;household.push({...r,balance:combined})}
 const uncertain=!ready||m.bills.some(b=>!b.archived&&!b.deleted&&!b.start);
 const recommendations=[];const remaining=new Map(accounts.map(a=>[a.id,a.safe??0]));
 for(const to of uncertain?[]:accounts.filter(a=>a.configured&&a.min<0)){
  let need=-to.min;
  for(const from of accounts.filter(a=>a.id!==to.id&&a.configured)){
   const amount=Math.min(need,remaining.get(from.id));if(amount<=0)continue;
   recommendations.push({from:from.id,to:to.id,amount,needBy:to.firstShort,date:today});remaining.set(from.id,remaining.get(from.id)-amount);need-=amount;
   if(!need)break;
  }
 }
 return {end,accounts,savings,timeline,household,combined:{current:ready?sum('current'):null,projected:ready?sum('projected'):null,reserved:sum('reserved'),safe:ready?sum('safe'):null},recommendations,income:household.filter(r=>['income','money-in'].includes(r.kind)).reduce((n,r)=>n+r.amount,0),expenses:household.filter(r=>['bill','money-out'].includes(r.kind)).reduce((n,r)=>n+r.amount,0)};
}
function periods(today,end,current,cushion,rows){
 if(current===null)return [];const last=new Map(rows.map(r=>[r.date,r.balance])),out=[];let balance=current;
 for(let d=day(today);d<=day(end);d++){const date=iso(d);if(last.has(date))balance=last.get(date);const status=balance<0?'overdraft':balance<cushion?'low balance':null;if(!status)continue;const prev=out.at(-1);if(prev?.status===status&&add(prev.end,1)===date)prev.end=date;else out.push({status,start:date,end:date})}
 return out
}
function priority(r){return ['income','money-in'].includes(r.kind)?0:r.kind==='transfer'?(r.delta<0?1:2):3}
function balanceKey(a){return a.balanceVersion||a.asOf+'|'+a.opening}
function billDate(r,today){if(!r.start||r.certainty==='unknown')return '';const dates=occurrences(r,add(today,370)).filter(d=>(!r.stop||d<r.stop)&&(!r.revisedFrom||d>=r.revisedFrom)&&!(r.excludedOccurrences||[]).includes(d));return dates.find(d=>d>=today)||''}
function skippedScheduleDates(model,rule,monthKey){
 if(!rule||rule.deleted||rule.archived||!rule.start)return [];
 const end=monthEnd(monthKey);
 const dates=new Set(occurrences(rule,end).filter(d=>d.slice(0,7)===monthKey&&(!rule.stop||d<rule.stop)&&(!rule.revisedFrom||d>=rule.revisedFrom)&&!(rule.excludedOccurrences||[]).includes(d)));
 return Object.values(model.overrides||{}).filter(o=>o.ruleId===rule.id&&o.status==='planned'&&(o.deleted||o.skipped)&&dates.has(o.scheduled)&&!o.paid&&!o.cleared&&!o.posted);
}
function enableScheduleDate(model,ruleId,id){
 const rule=[...model.income,...model.bills].find(r=>r.id===ruleId);
 const old=model.overrides?.[id];
 if(!old?.scheduled||!skippedScheduleDates(model,rule,old.scheduled.slice(0,7)).some(o=>o.id===id))throw Error('This date is not an eligible skipped occurrence.');
 // A different override for the same cycle may already be recorded. Never recreate it.
 const monthKey=old.scheduled.slice(0,7),monthly=Boolean(steps[rule.frequency]);
 if(Object.values(model.overrides).some(o=>o.id!==id&&o.ruleId===ruleId&&!o.deleted&&!o.skipped&&(monthly?(o.scheduled||o.date||'').slice(0,7)===monthKey:(o.scheduled||o.date)===old.scheduled)))throw Error('This schedule already has an entry for that period.');
 delete model.overrides[id];
}
const api={balanceKey,billDate,add,day,at,payday,weekdayRule,occurrences,init,events,forecast,cashDate,reviseSchedule,workbookRows,recordTransfer,transferSideApplied,skippedScheduleDates,enableScheduleDate};root.CashFlowCore=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
