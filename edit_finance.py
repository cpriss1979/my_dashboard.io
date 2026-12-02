from pathlib import Path
p=Path('work/source/my_dashboard.io-main/cash-flow.js')
s=p.read_text()
start=s.index('function financeTitleLinks(){')
end=s.index('function financeFooter(root)',start)
s=s[:start]+'''function financeTitleLinks(){
 const nav=e('nav',undefined,'finance-title-links');nav.setAttribute('aria-label','Finance');
 if(tab!=='Overview')nav.append(financeLink('← Finance',()=>navigateFinance('Overview')));
 return nav;
}
function financeMonthControls(section){
 const controls=row(b('←',()=>changeMonth(C.add(billMonth+'-01',-1).slice(0,7))),monthPicker(),b('→',()=>changeMonth(C.add(T.monthEnd(billMonth),1).slice(0,7))),b('This month',()=>changeMonth(today().slice(0,7))));
 controls.classList.add('wb-month-controls');controls.setAttribute('aria-label',section+' month');
 controls.firstChild.setAttribute('aria-label','Previous '+section.toLowerCase()+' month');controls.children[2].setAttribute('aria-label','Next '+section.toLowerCase()+' month');
 return controls;
}
''' +s[end:]
s=s.replace("[['Accounts','Accounts'],['Forecast','Upcoming'],['Activity','Transactions'],['Income','Manage income'],['Bills','Manage Bills'],['Schedules','Recurring schedules'],['Reconcile','Reconcile'],['Archive','History and Archive']]", "[['Schedules','Recurring schedules'],['Reconcile','Reconcile'],['Archive','History & Archive']]")
s=s.replace("const balances=e('div',undefined,'wb-balances');", """const accountPanel=e('section',undefined,'wb-panel finance-account-panel');
 const chooser=select('financeAccount',ownerOptions(),selectedOwner());
 chooser.setAttribute('aria-label','Finance account');
 chooser.onchange=()=>{selectOwner(chooser.value);historyLimit=24;render()};
 const accountHeading=row(field('Account',chooser),b('Manage accounts',()=>navigateFinance('Accounts')));
 accountHeading.classList.add('finance-account-heading');accountPanel.append(accountHeading);
 const balances=e('div',undefined,'wb-balances');""")
s=s.replace('}root.append(balances);','}accountPanel.append(balances);root.append(accountPanel);')
a=s.index(" const monthControls=row(", s.index('function workbook(root'))
z=s.index(' left.append(monthControls);',a)+len(' left.append(monthControls);')
s=s[:a]+" left.append(financeMonthControls('Bills'));"+s[z:]
s=s.replace("inc.append(row(e('h2','Income'),b('＋ Expected paycheck',()=>incomeForm(null,'once'))));", "inc.append(row(e('h2','Income'),b('＋ Expected deposit',()=>incomeForm(null,'once'))),financeMonthControls('Deposits'));")
s=s.replace("x.kind==='income'&&matchesOwner(x.account)&&x.date.slice(0,7)===billMonth", "['income','money-in'].includes(x.kind)&&matchesOwner(x.account)&&x.date?.slice(0,7)===billMonth")
s=s.replace("title.append(b(x.name,()=>occurrenceForm(x),'wb-text'))", "title.append(b(x.name,()=>workbookPopup(x.name,()=>editEvent(x)),'wb-text'))")
s=s.replace("incomeTable.append(ib);if(!incomes.length)","incomeTable.append(ib);if(incomes.length){const incomeScroll=e('div',undefined,'wb-scroll');incomeScroll.append(incomeTable);inc.append(incomeScroll)}if(!incomes.length)")
s=s.replace("inc.append(row(b('Recurring income schedules',()=>navigateFinance('Schedules')),b('Record received deposit',depositForms)))", "inc.append(row(b('Record received deposit',depositForms)))")
s=s.replace("Overview:'Workbook'", "Overview:'Finance'")
p.write_text(s)
p=Path('work/source/my_dashboard.io-main/index.html');s=p.read_text();s=s.replace('cash-flow.js?v=finance-layout-fix-20261130-5','cash-flow.js?v=finance-single-page-20261201');import re
s=re.sub(r'finance-workbook.css\?v=[^"\s]+','finance-workbook.css?v=finance-single-page-20261201',s)
p.write_text(s)
