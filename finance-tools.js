/* Presentation and reversible record tools. CashFlowCore remains the balance authority. */
(function(root){'use strict';
const copy=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
function monthEnd(month){const [y,m]=month.split('-').map(Number);return new Date(Date.UTC(y,m,0)).toISOString().slice(0,10)}
function compareBillDue(a,b){
 return (a.due||"9999").localeCompare(b.due||"9999") || a.name.localeCompare(b.name);
}
function groups(rows,today,month){const end=monthEnd(month),week=new Date(Date.parse(today+'T00:00:00Z')+7*86400000).toISOString().slice(0,10),out={soon:[],later:[],paid:[],upcoming:[],unknown:[]};for(const x of rows){const paid=x.paid||x.status==='pending'||x.status==='cleared',date=x.due||x.scheduled||x.date;if(paid){if(date?.slice(0,7)===month)out.paid.push(x);continue}if(!x.due){out.unknown.push(x);continue}if(x.due<=week)out.soon.push(x);else if(x.due>=month+'-01'&&x.due<=end)out.later.push(x);else out.upcoming.push(x)}for(const list of Object.values(out))list.sort(compareBillDue);return out}
function billMonthRows(events,month){
 return events.filter(item=>item.kind==='bill'&&item.due?.slice(0,7)===month).sort(compareBillDue);
}
function billTotals(rows){
 const totals={total:0,cleared:0,pending:0,planned:0};
 for(const row of rows){
  totals.total+=row.amount;
  totals[row.status]+=row.amount;
 }
 return totals;
}
function billPayment(model,core,bill,{date,paymentDate=date,status,ledgerId}){
 const account=model.accounts.find(a=>a.id===bill.account&&!a.deleted);
 if(!account)throw Error('Choose an active paying account before recording payment.');
 const matching=ledgerId?(model.ledger||[]).find(row=>row.id===ledgerId&&!row.deleted&&!row.afterDepositId&&row.direction==='out'&&row.status!=='pending'&&row.account===bill.account&&row.amount===bill.amount&&row.date===date):null;
 if(ledgerId&&(!matching||status!=='cleared'))throw Error('Choose a cleared transaction with the same account, amount and date.');
 const afterBalances=matching?matching.afterBalances:{[account.id]:core.balanceKey(account)};
 model.overrides[bill.id]={...bill,paid:true,cleared:status==='cleared',status,posted:date,paymentDate,date,
  preferred:bill.preferred||bill.date,afterBalances,...(matching?{linkedTransactionId:matching.id}:{})};
 if(matching){matching.deleted=true;matching.linkedBillId=bill.id}
}
function splitBillRule(model,core,rule,original,next,newRuleId){
 // Keep the selected occurrence and all existing recorded transactions under their
 // original IDs. Stop generation under the old rule and replace only future dates.
 const boundary=original.scheduled||original.due||original.date;
 const start=next.due||next.preferred||boundary;
 if(!start||!boundary)throw Error('Enter a due date before changing the repeating schedule.');
 const previous=core.occurrences(rule,core.add(boundary,-1)).at(-1);
 if(previous&&start<=previous)throw Error('Choose a date after the previous occurrence, or edit this bill only.');
 if(rule.stop&&start>=rule.stop)throw Error('Choose a date before the next existing schedule revision, or edit this bill only.');
 const offset=core.day(next.preferred||start)-core.day(start);
 if(Math.abs(offset)>366)throw Error('Choose a preferred date within one year of the due date.');
 const replacement={...rule,id:newRuleId,start,offset,account:next.account,name:next.name,amount:next.amount,
  certainty:next.certainty,estimatedAmount:next.estimatedAmount,notes:next.notes};
 delete replacement.revisedFrom;
 replacement.excludedOccurrences=[start]; // selected entry is the original ID, not a duplicate
 const saved=Object.values(model.overrides).filter(o=>o.ruleId===rule.id&&o.id!==original.id&&(o.scheduled||o.due||o.date)>=boundary);
 const oldDates=core.occurrences(rule,[boundary,...saved.map(o=>o.scheduled||o.due||o.date),...(rule.excludedOccurrences||[])].filter(Boolean).sort().at(-1)).filter(d=>d>=boundary);
 const last=oldDates.at(-1)||boundary;
 const limit=core.add(start,Math.max(370,core.day(last)-core.day(boundary)+370));
 const newDates=core.occurrences(replacement,limit);
 const equivalent=d=>{const i=oldDates.indexOf(d);if(i>=0)return newDates[i];if(rule.frequency==='weekly'||rule.frequency==='biweekly'){const step=rule.frequency==='weekly'?7:14;const i=Math.round((core.day(d)-core.day(boundary))/step);return newDates[i];}return newDates.find(n=>n.slice(0,7)===d.slice(0,7));};
 const exclusions=new Set([start]);
 const updates=[];
 for(const d of rule.excludedOccurrences||[]){if(d>=boundary){const mapped=equivalent(d);if(mapped)exclusions.add(mapped);}}
 for(const o of saved){
  const mapped=equivalent(o.scheduled||o.due||o.date);
  if(o.deleted||o.skipped||o.status!=='planned'){if(mapped)exclusions.add(mapped);continue;}
  // Move unrecorded later overrides to their new occurrence; never move a payment.
  if(!mapped||mapped===start||(replacement.stop&&mapped>=replacement.stop)){continue;}
  const id=newRuleId+'|'+mapped;
  updates.push([o.id,{...o,skipped:true}],[id,{...o,id,ruleId:newRuleId,scheduled:mapped,due:replacement.certainty==='unknown'?null:mapped,date:core.add(mapped,offset),preferred:core.add(mapped,offset),account:next.account,name:next.name,amount:next.amount,certainty:next.certainty,estimatedAmount:next.estimatedAmount}]);
 }
 replacement.excludedOccurrences=[...exclusions];
 // A legacy paid marker is still an already-paid month: keep it on the revised rule.
 rule.stop=boundary;
 model.bills.push(replacement);
 model.overrides[original.id]={...next,id:original.id,ruleId:rule.id,scheduled:original.scheduled||boundary};
 for(const [id,record] of updates)model.overrides[id]=record;
}
function financeGroups(model){
 if(Array.isArray(model.groups))return model.groups;
 const legacyIds=new Set(model.accounts.flatMap(account=>[
  account.ownerId,account.id==='crystal'||account.id==='rick'?account.id:null
 ]).filter(Boolean));
 return [...legacyIds].map(id=>{
  const primary=model.accounts.find(account=>account.id===id);
  const label=primary?.name?.replace(/(?:’s|'s)? (?:Checking|Savings)$/i,'')||id.charAt(0).toUpperCase()+id.slice(1);
  return {id,name:label};
 });
}
function financeSetup(model){
 if(Array.isArray(model.groups))return model;
 const groups=financeGroups(model);
 const accounts=model.accounts.map(account=>{
  const label=account.name?.replace(/(?:’s|'s)? (?:Checking|Savings)$/i,'');
  const match=groups.find(group=>group.id===account.id||
   (label!==account.name&&label?.toLowerCase()===group.name.toLowerCase()));
  const ownerId=account.ownerId??match?.id;
  const defaults={crystal:['Crystal','#54ab83'],rick:['Rick','#64a6da']};
  const legacy=defaults[ownerId];
  const name=legacy&&account.id===ownerId&&account.name===legacy[0]
   ?account.name+(account.type==='savings'?' Savings':' Checking'):account.name;
  return {...account,name,...(ownerId?{ownerId}:{}),...(legacy&&!account.accent?{accent:legacy[1]}:{})};
 });
 return {...model,groups,accounts};
}
function paydayPlan(account,today,fallbackEnd){
 const hasPayday=!!account.nextDeposit;
 const cutoff=account.nextDeposit?.date||fallbackEnd;
 const items=account.future.filter(item=>item.date<=cutoff);
 const before=items.filter(item=>!hasPayday||item.date<cutoff);
 const onDay=hasPayday?items.filter(item=>item.date===cutoff):[];
 const bills=onDay.filter(item=>item.kind==='bill'&&item.delta<0);
 const knownBefore=bills.filter(item=>item.paydayTiming==='before');
 const unknown=bills.filter(item=>item.paydayTiming!=='before'&&item.paydayTiming!=='after');
 const knownIds=new Set(knownBefore.map(item=>item.id));
 const orderedPayday=[...knownBefore,...onDay.filter(item=>!knownIds.has(item.id)).sort((a,b)=>b.delta-a.delta)];
 let available=account.current,lowest=account.current,firstShort=account.current<0?today:null,firstShortBalance=account.current<0?account.current:null;
 for(const item of before){
  if(available===null)break;
  available+=item.delta;
  lowest=Math.min(lowest,available);
  if(!firstShort&&available<0){firstShort=item.date;firstShortBalance=available}
 }
 const net=rows=>rows.reduce((sum,item)=>sum+item.delta,0);
 const preDeposit=available===null?null:available+net(knownBefore);
 const after=available===null||!hasPayday?null:available+net(onDay);
 const conditionalShortfall=preDeposit!==null&&preDeposit>=0&&after>=0&&unknown.length
  ?Math.max(0,-(preDeposit+net(unknown))):0;
 return {cutoff,items:[...before,...orderedPayday],before,onDay,bills,unknown,available,after,
  lowest,firstShort,firstShortBalance,preDeposit,conditionalShortfall,hasPayday};
}
const arrays=['groups','accounts','income','bills','transfers','ledger','goals','reconciliations'];
function changes(before,after){const out=[];for(const key of [...arrays,'overrides']){const a=key==='overrides'?before[key]||{}:Object.fromEntries((before[key]||[]).map(x=>[x.id,x])),b=key==='overrides'?after[key]||{}:Object.fromEntries((after[key]||[]).map(x=>[x.id,x]));for(const id of new Set([...Object.keys(a),...Object.keys(b)])){if(JSON.stringify(a[id])===JSON.stringify(b[id]))continue;out.push({key,id,hadBefore:a[id]!==undefined,hadAfter:b[id]!==undefined,before:copy(a[id])??null,after:copy(b[id])??null})}}
 for(const key of ['budgetName']){
  if(before[key]!==after[key])out.push({key,id:key,hadBefore:before[key]!==undefined,hadAfter:after[key]!==undefined,before:before[key]??null,after:after[key]??null});
 }
 for(const id of Object.keys(after.hiddenHistory||{})){
  if(!before.hiddenHistory?.[id])out.push({key:'hiddenHistory',id,before:false,after:true,hadAfter:true,hadBefore:true});
 }
 return out;
}
function undo(model,entry){
 if(entry.undone)throw Error('This change has already been undone.');
 for(const op of entry.changes){
  let now;
  if(op.key==='budgetName')now=model.budgetName;
  else if(op.key==='hiddenHistory')now=model.audit.find(item=>item.id===op.id)?.deleted;
  else if(op.key==='overrides')now=model.overrides?.[op.id];
  else now=(model[op.key]||[]).find(x=>x.id===op.id);
  if(JSON.stringify(now)!==JSON.stringify(op.hadAfter?op.after:undefined))throw Error('This record changed later. Undo its newer change first.');
 }
 for(const op of entry.changes){
  if(op.key==='budgetName'){
   if(op.hadBefore)model.budgetName=op.before;else delete model.budgetName;
  }else if(op.key==='hiddenHistory'){
   delete model.audit.find(item=>item.id===op.id).deleted;
  }else if(op.key==='overrides'){
   if(op.hadBefore)model.overrides[op.id]=copy(op.before);else delete model.overrides[op.id];
  }else{
   model[op.key]??=[];
   const i=model[op.key].findIndex(x=>x.id===op.id);
   if(i>=0)model[op.key].splice(i,1);
   if(op.hadBefore)model[op.key].splice(i<0?model[op.key].length:i,0,copy(op.before));
  }
 }
 entry.undone=true;
}
// Split only independent transaction tombstones. Linked bank/reconciliation changes
// must remain atomic. Do not restore stale records over later changes.
function independentDeletion(op){
 const a=op.after,b=op.before;
 return ['overrides','ledger','transfers'].includes(op.key)&&op.hadAfter&&a?.deleted===true&&
  (!op.hadBefore||b&&!b.deleted)&&![a,b].some(x=>x&&(x.linkedTransactionId||x.linkedBillId||x.reconciliationId));
}
function recoveryCurrent(model,op){return op.key==='overrides'?model.overrides?.[op.id]:(model[op.key]||[]).find(x=>x.id===op.id)}
function recoveryMatches(model,op){return JSON.stringify(recoveryCurrent(model,op))===JSON.stringify(op.hadAfter?op.after:undefined)}
function recoveryParts(model,entry,action){
 if(!action||!action.changes?.length)return [];
 const ops=action.changes;
 const split=ops.every(independentDeletion);
 if(!split)return entry.recoveryPurged?.length?[]:[{id:entry.id,entryId:entry.id,changes:ops,atomic:true,available:ops.every(op=>recoveryMatches(model,op))}];
 return ops.flatMap(op=>{
  const id=op.key+':'+op.id;
  if(entry.recoveryPurged?.includes(id)||!recoveryMatches(model,op))return [];
  return [{id:entry.id+'|'+id,entryId:entry.id,changes:[op],part:id,atomic:false,available:true}];
 });
}
function restoreParts(model,core,parts){
 const trial=copy(model);
 for(const part of parts){
  if(!part.available||!part.changes.every(op=>recoveryMatches(trial,op)))throw Error('A record changed later. Refresh the list before restoring.');
  for(const op of part.changes){
   const x=op.before;
   if(!x||x.deleted)continue;
   const ids=[x.account,x.from,x.to].filter(Boolean);
   if(ids.some(id=>!trial.accounts.some(a=>a.id===id&&!a.deleted))&&!part.atomic)throw Error('Restore the associated account first.');
   if((x.kind==='income'||x.direction==='in')&&(!x.status||x.status==='cleared')&&!x.reconciliationId){
    const date=x.posted||x.date;
    const duplicate=core.events(trial,date,{byExpected:true}).find(r=>r.id!==x.id&&r.status==='cleared'&&['income','money-in'].includes(r.kind)&&r.account===x.account&&r.amount===x.amount&&(r.posted||r.date)===date);
    if(duplicate)throw Error('A received deposit with the same account, amount and bank date already exists. Check it before restoring '+(x.name||'this deposit')+'.');
   }
   const date=x.posted||x.date;
   if(date&&(x.status==='cleared'||x.status==='completed'||(op.key==='ledger'&&!x.afterDepositId&&x.status!=='pending'))&&(trial.reconciliations||[]).some(r=>!r.deleted&&r.applied&&ids.includes(r.account)&&r.date>=date))throw Error('This transaction precedes a recorded reconciliation. Review that adjustment before restoring it.');
  }
  undo(trial,{changes:part.changes});
 }
 return trial;
}
const api={financeSetup,splitBillRule,billMonthRows,billTotals,billPayment,paydayPlan,compareBillDue,monthEnd,groups,changes,undo,copy,recoveryParts,restoreParts};root.FinanceTools=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
