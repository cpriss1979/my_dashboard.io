(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const body = document.body;
  const sidebar = document.querySelector('body > aside');
  const content = byId('content');
  const regions = ['Header', 'Sidebar', 'Background', 'Containers', 'Text'];
  const themes = {
    spider: ['Spider-Man', '#961e32', '#182c52', '#dfebf7', '#fbfdff', '#21334b'],
    paws: ['PAW Patrol', '#205c99', '#1b426c', '#d7f4f8', '#fffdf3', '#193650'],
    oz: ['The Wizard of Oz', '#104f48', '#103e39', '#dcefdc', '#fffbee', '#243c37'],
    dolphin: ['Dolphin Cove', '#124965', '#103c52', '#c7ebee', '#f2fbfa', '#173646'],
    barbie: ['Barbie Dreamhouse', '#ac195e', '#641342', '#ffe2f1', '#fff8fc', '#4d183a'],
    santa: ['Santa Wrapping Paper', '#78242d', '#184838', '#cee2cf', '#fff8ed', '#382927'],
    snowman: ['Snowman Village', '#304f75', '#223b60', '#d9e9fa', '#f8fbff', '#233957'],
    nutcracker: ['Nutcracker Ballet', '#772746', '#283b55', '#f6dfdb', '#fff9f0', '#422c3b'],
    gingerbread: ['Gingerbread Bakery', '#724032', '#51312e', '#f5dfbe', '#fff8ee', '#482d29'],
    evergreen: ['Christmas Tree Farm', '#2b5648', '#173a33', '#dae8db', '#fffcf3', '#243c31'],
    confetti: ['Birthday Confetti', '#5a4588', '#403360', '#eee2fa', '#fffbff', '#382747']
  };
  const designs = {
    spider: '<g fill="none" stroke="#294462" stroke-width="1.3"><path d="M1 1l31 28M1 1l14 36M1 1l36 12M1 1v36M1 1h36M1 12q5-3 6-1 3-4 4-4 0-4 1-6M1 23q7-5 9-2 4-6 8-6 0-6 4-7 0-5 2-7M1 34q10-6 14-3 6-9 11-9 0-9 7-11 0-6 3-10"/></g><path fill="#ba213a" d="M25 19q8-5 10 3 2 9-5 14-8-2-9-10-1-5 4-7"/><path fill="white" stroke="#1c2a3e" d="m23 24 6 3-3 2zm8 2 3-5-1 6z"/>',
    paws: '<path fill="#cf3545" stroke="#efc452" stroke-width="2" d="M20 3q6 5 14 5v11q-1 9-14 16Q7 28 6 19V8q8 0 14-5z"/><g fill="#fff6dc"><ellipse cx="14" cy="15" rx="2.5" ry="3.5"/><ellipse cx="20" cy="12" rx="2.5" ry="3.5"/><ellipse cx="26" cy="15" rx="2.5" ry="3.5"/><path d="M13 23q1-4 6-7 4-1 7 6 2 6-4 4-2-1-4 0-6 2-5-3z"/></g>',
    oz: '<path fill="#0e7968" d="M7 29V16l4-6 4 6v13zm10 0V10l4-8 4 8v19zm10 0V15l3-5 4 5v14z"/><path fill="#efbd49" d="M18 28h5q-8 4-1 5 10 2 5 6H9q13-5 6-6-6-2 3-5z"/>',
    dolphin: '<path fill="#2384a3" d="M5 24Q14 6 30 13L36 11 33 16 39 16Q39 19 31 20Q24 25 18 24L13 29 14 22Q10 21 8 25L4 28 6 23 2 22Z"/><circle cx="30" cy="16" r="1" fill="#123748"/>',
    barbie: '<path fill="#e65394" d="M6 13 9 23H27L31 12 23 17 19 9 14 17Z"/><path fill="#ff9ac4" d="M28 26q-6-7-9-2-2 4 9 10 10-9 6-12-3-2-6 4"/>',
    santa: '<path fill="#b71d38" d="M8 19q4-17 15-13l7 9-6-2 3 6Z"/><circle cx="31" cy="16" r="3" fill="white"/><circle cx="18" cy="23" r="9" fill="#f3bb94"/><path fill="white" d="M7 17h22v4H7zm1 8q5 2 9 0 5 3 11-1-1 11-11 12-8-3-9-11"/><path stroke="#49332f" d="M13 23h2m5 0h2"/>',
    snowman: '<g fill="#fff" stroke="#85a9bc"><circle cx="20" cy="27" r="9"/><circle cx="20" cy="15" r="7"/></g><path fill="#344c69" d="M12 10h16v3H12zm4-6h9v7h-9z"/><path fill="#b64750" d="M13 20h14v3H13zm9 1 5 1 2 8-4-1z"/><path fill="#ee9240" d="m20 15 7 2-7 1z"/>',
    nutcracker: '<path fill="#aa2637" d="M13 4h14v9H13zm-2 18h18v11H11z"/><path fill="#e9c781" d="M12 11h16v3H12zm-1 13h18v2H11z"/><path fill="#f5c5a1" d="M14 14h12v9H14z"/><path fill="#29374a" d="M14 32h5v6h-5zm7 0h5v6h-5zm-6-14 5-2 5 2-5 1z"/><path stroke="#fff" d="M17 21h6"/>',
    gingerbread: '<path fill="#b8784c" stroke="#fff4df" stroke-width="1.5" d="M16 15a7 7 0 1 1 9 0l7 1q5 3 1 6l-7-1 4 10q1 5-4 5l-6-8-5 8q-5 1-5-4l4-11-6 1q-6-2-2-6z"/><path stroke="white" fill="none" d="M17 10q3 4 6 0"/><circle cx="20" cy="20" r="1.7" fill="#c23d46"/>',
    evergreen: '<path fill="#46775a" d="m20 3 8 11h-4l9 10h-5l7 7H5l8-7H8l8-10h-4Z"/><path fill="#997052" d="M17 31h6v5h-6Z"/><circle cx="19" cy="16" r="2" fill="#d18b56"/>',
    confetti: '<g stroke-width="3" fill="none"><path stroke="#ed638e" d="m5 6 3 5m18 15 4 3"/><path stroke="#7982db" d="m30 6-3 4M8 27l-3 4"/><path stroke="#dca646" d="m16 16 4 3"/><path stroke="#62ac99" d="m16 32 2 3"/></g>'
  };
  const node = (tag, text) => {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    return element;
  };
  function button(label, action) {
    const b = node('button', label);
    b.type = 'button';
    b.onclick = action;
    return b;
  }
  function iconButton(label, path, action) {
    const b = button('', action);
    b.title = label;
    b.setAttribute('aria-label', label);
    b.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="'+path+'"/></svg>';
    b.className = 'layout-icon';
    return b;
  }
  function modal(title) {
    const d = node('dialog');
    d.className = 'layout-dialog';
    d.setAttribute('aria-label',title);
    const head = node('header');
    head.append(node('h2',title),button('Close',()=>d.close()));
    d.append(head);
    body.append(d);
    d.addEventListener('close',()=>d.remove(),{once:true});
    return d;
  }
  let closed;
  try { closed=JSON.parse(localStorage.getItem('dashboard-rail-closed')) } catch {}
  if(typeof closed!=='boolean')closed=matchMedia('(max-width:750px)').matches;
  const toggle=iconButton('Collapse sidebar','M3 4h18v16H3zM9 4v16',()=>{
    closed=!closed;
    try {localStorage.setItem('dashboard-rail-closed',JSON.stringify(closed))} catch {}
    setRail();
  });
  toggle.id='railToggle';
  const settingsWheel=sidebar.querySelector('.glow-side-settings');
  const railControls=node('div');
  railControls.className='rail-controls';
  settingsWheel.before(railControls);
  railControls.append(settingsWheel,toggle);
  function setRail(){
    body.classList.toggle('rail-closed',closed);
    toggle.title=closed?'Expand sidebar':'Collapse sidebar';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.setAttribute('aria-expanded',String(!closed));
  }
  setRail();
  function chooseSection(label,list){
    const links=[...list.children].filter(item=>!item.hidden);
    if(links.length===1){links[0].click();return}
    const d=modal(label);
    for(const item of links){
      const choice=button(item.title||item.textContent.trim(),()=>{d.close();item.click()});
      d.append(choice);
    }
    d.showModal();
  }

  const mixedTiles=new Map();
  function mixedTile(parts){
    const key=parts.slice().sort().join('|');
    if(mixedTiles.has(key))return mixedTiles.get(key);
    const columns=5, rows=Math.ceil(Math.max(25,parts.length*3)/columns);
    const motifs=Array.from({length:rows*columns},(_,i)=>parts[i%parts.length]);
    for(let i=motifs.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [motifs[i],motifs[j]]=[motifs[j],motifs[i]];
    }
    const symbols=parts.map(id=>'<g id="'+id+'">'+designs[id]+'</g>').join('');
    const marks=motifs.map((id,i)=>{
      const x=i%columns*62+4+Math.floor(Math.random()*23);
      const y=Math.floor(i/columns)*57+4+Math.floor(Math.random()*17);
      const scale=(.48+Math.random()*.17).toFixed(2);
      return '<use href="#'+id+'" transform="translate('+x+' '+y+') scale('+scale+')"/>';
    });
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+columns*62+'" height="'+rows*57+'"><defs>'+symbols+'</defs><g opacity=".55">'+marks.join('')+'</g></svg>';
    const pattern='url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
    mixedTiles.set(key,pattern);
    return pattern;
  }
  function tile(layers){
    const parts=layers.filter(id=>Object.hasOwn(designs,id));
    if(!parts.length)return 'none';
    if(parts.length>1)return mixedTile(parts);
    const width=parts.length*70;
    const ribbon=parts.includes('santa')?'<path d="M-15 15 15-15M0 66 66 0m-15 81 35-35" stroke="#35644c" stroke-width="5" opacity=".45"/><path d="m0 60 60-60" stroke="#a82d40" stroke-width="3"/>':'';
    const art=ribbon+parts.map((id,i)=>'<g transform="translate('+(i*70+4)+' 3) scale(.57)">'+designs[id]+'</g><g transform="translate('+(i*70+36)+' 32) scale(.47)">'+designs[id]+'</g>').join('');
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="66" viewBox="0 0 '+width+' 66"><g opacity=".55">'+art+'</g></svg>';
    return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
  }
  const selectors={
    Header:'body.glow-redesign #appMobileHeader',
    Sidebar:'body.glow-redesign > aside',
    Background:'body.glow-redesign > main',
    Containers:'body.glow-redesign main #content :is(.card,.cf-card,.cf-account,.cf-record,.cf-metric,.dashboard-feature > section,.joy-tile,.achievement-tile,article)',
    Text:'body.glow-redesign main #content :is(h1,h2,h3,h4,p,summary,label,li,small,strong,td,th,legend,blockquote,dt,dd,span):not(button *)'
  };
  const sheet=node('style');
  document.head.append(sheet);
  const swatches=node('style');
  swatches.textContent=Object.entries(themes).map(([id,[,head,side,back,panel,ink]])=>
    '[data-dashboard-theme="'+id+'"]{--theme-sidebar:'+side+';--theme-sidebar-end:'+side+';--theme-active-start:'+head+';--theme-active-end:'+head+';--theme-header:'+head+';--theme-background:'+back+';--theme-page-panel:'+panel+';--theme-finance-panel:'+panel+';--theme-panel-text:'+ink+'}'+
    '.theme-preview-option[data-dashboard-theme="'+id+'"] .theme-preview-sample{background-image:'+tile([id])+'}'
  ).join('\n');
  document.head.append(swatches);
  function regionStyle(area,draft){
    const theme=themes[body.dataset.dashboardTheme];
    const fallback=theme?.[regions.indexOf(area)+1];
    const color=draft?.color||fallback;
    const layers=draft?.designs??(area==='Background'&&theme?[body.dataset.dashboardTheme]:[]);
    const valid=/^#[0-9a-f]{6}$/i.test(color||'');
    if(area==='Background' && layers.length===1 && layers[0]==='oz') {
      return 'background-color:'+ (color||themes.oz[3]) +'!important;background-image:url("./oz-landscape.webp")!important;background-size:cover!important;background-position:66% center!important;background-attachment:fixed!important;background-repeat:no-repeat!important;';
    }
    if(area==='Text')return valid?'color:'+color+'!important;':'';
    if(!valid&&!layers.length&&!draft)return '';
    return (valid?'background-color:'+color+'!important;':'')+'background-image:'+tile(layers)+'!important;background-repeat:repeat!important;';
  }
  function applyPage(){
    const current=state.dashboardPersonalization?.regions?.[page]||{};
    sheet.textContent=regions.map(area=>selectors[area].replace('body.glow-redesign','body.glow-redesign:is(body,#dashboardLayout):is(body,#pageAppearance)')+'{'+regionStyle(area,current[area])+'}').join('\n');
  }
  const palette=iconButton('Customize this page','M12 3a9 9 0 1 0 0 18c3 0 3-2 2-4-.7-1.7 1-2.5 3-2.5 3 0 5-1.5 4-5C20 5 16 3 12 3zM7 10h2m2-4h2m3 3h2',openPalette);
  palette.id='pagePalette';
  body.append(palette);
  function openPalette(){
    const route=page,owner=state;
    const d=modal('Customize '+(page==='Overview'?'Home':page));
    d.append(button('Dashboard themes',()=>{d.close();window.DashboardThemes.open()}));
    const draft=structuredClone(state.dashboardPersonalization?.regions?.[route]||{});
    const preview=node('div');preview.className='layout-preview';
    const fields=node('fieldset');
    let active='Background';
    function draw(){
      preview.replaceChildren();
      for(const area of regions){
        const b=button(area,()=>{active=area;draw()});
        b.dataset.region=area;
        const actual=document.querySelector(selectors[area]);
        if(actual){
          const appearance=getComputedStyle(actual);
          if(area==='Text')b.style.color=appearance.color;
          else {b.style.background=appearance.background;b.style.color=appearance.color}
        }
        b.style.cssText+=regionStyle(area,draft[area]);
        b.setAttribute('aria-pressed',String(active===area));
        preview.append(b);
      }
      fields.replaceChildren(node('legend',active==='Text'?'Text color':active));
      const label=node('label','Color ');
      const color=node('input');color.type='color';
      const actual=document.querySelector(selectors[active]);
      const rgb=actual&&getComputedStyle(actual)[active==='Text'?'color':'backgroundColor'].match(/\d+/g);
      const base=rgb?'#'+rgb.slice(0,3).map(n=>Number(n).toString(16).padStart(2,'0')).join(''):'#ffffff';
      color.value=draft[active]?.color||themes[body.dataset.dashboardTheme]?.[regions.indexOf(active)+1]||base;
      color.oninput=()=>{(draft[active]??={}).color=color.value;preview.querySelector('[data-region="'+active+'"]').style.cssText=regionStyle(active,draft[active])};
      label.append(color);fields.append(label);
      if(active!=='Text'){
        const group=node('div');group.className='design-choices';
        const selected=draft[active]?.designs??(active==='Background'&&themes[body.dataset.dashboardTheme]?[body.dataset.dashboardTheme]:[]);
        for(const [id,[name]] of Object.entries(themes)){
          const option=node('label',name),check=node('input');check.type='checkbox';check.checked=selected.includes(id);
          check.onchange=()=>{(draft[active]??={}).designs=check.checked?[...selected,id]:selected.filter(x=>x!==id);draw()};
          option.prepend(check);group.append(option);
        }
        fields.append(group);
      }
      fields.append(button('Use theme for this area',()=>{delete draft[active];draw()}));
    }
    d.append(preview,fields,button('Save page appearance',()=>{
      if(state!==owner||page!==route){d.close();return}
      state.dashboardPersonalization??={};
      (state.dashboardPersonalization.regions??={})[route]=draft;
      save();applyPage();d.close();
    }));
    draw();d.showModal();
  }
  function calendarPrintButton(){
    return iconButton('Print calendar entries',printerPath,openPrint);
  }
  window.DashboardLayout={chooseSection,openPalette,calendarPrintButton};
  new MutationObserver(applyPage).observe(body,{attributes:true,attributeFilter:['data-dashboard-theme','data-midnight-glitter']});
  const sections=['Accounts','Income','Bills','Activity','Forecast'];
  function calendarRows(from,to){
    const rows=[];
    for(let day=from;day<=to;day=CashFlowCore.add(day,1)){
      const events=[...holidaysOnDate(day),...calendarEventsOn(day)];
      events.sort((a,b)=>(a.time||'').localeCompare(b.time||''));
      for(const event of events)rows.push([day,calendarTimeRange(event)||'All day',event.title||event.name||'',event.notes||'']);
    }
    return rows;
  }
  function printDocument(title,range,tables){
    byId('dashboardPrintFrame')?.remove();
    const frame=node('iframe');frame.id='dashboardPrintFrame';frame.title='Printable report';
    body.append(frame);
    const doc=frame.contentDocument;
    doc.title=title;
    const style=node('style');
    style.textContent='@page{margin:15mm}body{font:11pt/1.4 system-ui;color:#18202a}h1{font-size:19pt}h2{font-size:14pt;break-after:avoid}table{border-collapse:collapse;width:100%}th,td{text-align:left;vertical-align:top;padding:5pt;border-bottom:1px solid #ccc;overflow-wrap:anywhere}th{font-size:10pt}tr{break-inside:avoid}thead{display:table-header-group}';
    doc.head.append(style);
    doc.body.append(node('h1',title),node('p',range));
    for(const {label,headers,rows} of tables){
      doc.body.append(node('h2',label));
      if(!rows.length){doc.body.append(node('p','No entries in this date range.'));continue}
      const table=node('table'),head=table.createTHead().insertRow(),tbody=table.createTBody();
      for(const label of headers)head.append(node('th',label));
      for(const values of rows){
        const tr=tbody.insertRow();
        headers.forEach((_,i)=>tr.insertCell().textContent=i===0?displayUSDate(values[0]):values[i]??'');
      }
      doc.body.append(table);
    }
    frame.contentWindow.focus();frame.contentWindow.print();
  }
  function clearFinancePrint(){
    body.classList.remove('finance-native-print','finance-print-fallback');
    byId('financeNativePrint')?.remove();
  }
  function prepareFinancePrint(){
    if(page!=='Finances')return;
    if(byId('financeNativePrint'))return;
    const source=byId('content');if(!source)return;
    clearFinancePrint();
    try{
      const sheet=node('section');sheet.id='financeNativePrint';
      const clone=source.cloneNode(true);
      const originals=[...source.querySelectorAll('input,textarea,select')],copies=[...clone.querySelectorAll('input,textarea,select')];
      copies.forEach((control,i)=>{const original=originals[i];const value=original?.tagName==='SELECT'?original.selectedOptions?.[0]?.textContent:original?.value;if(['checkbox','search','hidden','button','submit'].includes(control.type)){control.remove();return}control.replaceWith(node('span',value||'—'))});
      let opts={};try{opts=window.dashboardFinancePrint?.options?.()||{}}catch(err){console.warn('Finance print filter label unavailable',err)}
      for(const item of clone.querySelectorAll('.finance-title-links,.finance-toolbar,.finance-account-heading,.finance-footer,.finance-undo,.finance-bulk-top,.cf-delete-bar,.cf-bill-views,.wb-filters,.wb-month-controls,.wb-schedule-filterbar,.wb-reconcile-menu,.cf-row-menu,.cf-change-history,.finance-direct-actions,.wb-schedule-actions,.cf-error,#reportPrint,dialog,[hidden]'))item.remove();
      // Keep financial values and headings, but omit interactive menu and form controls.
      clone.querySelectorAll('details').forEach(n=>{if(n.matches('.wb-balance-menu')){const summary=n.querySelector('summary');if(summary)n.replaceWith(...summary.childNodes);else n.remove()}else if(!n.open)n.remove();else n.replaceWith(...n.childNodes)});
      clone.querySelectorAll('button').forEach(n=>{if(n.classList.contains('wb-text'))n.replaceWith(node('span',n.textContent));else n.remove()});
      clone.querySelectorAll('a').forEach(n=>n.replaceWith(node('span',n.textContent)));
      clone.querySelectorAll('svg').forEach(n=>n.remove());
      clone.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
      const heading=clone.querySelector('h1');sheet.append(node('h1',heading?.textContent||'Finance Workbook'));heading?.remove();
      sheet.append(node('p',[opts.scope||'All accounts',opts.month].filter(Boolean).join(' · ')),...clone.childNodes);
      body.append(sheet);body.classList.add('finance-native-print');
    }catch(err){
      console.warn('Printing the current finance page instead of a separate report',err);
      clearFinancePrint();body.classList.add('finance-print-fallback');
    }
  }
  // Prepare the printed page for both the printer icon and the browser Print command.
  let financePrintStarted=false;
  window.addEventListener('beforeprint',()=>{if(page==='Finances'){financePrintStarted=true;prepareFinancePrint()}});
  window.addEventListener('afterprint',()=>{financePrintStarted=true;clearFinancePrint()});
  function printCurrentFinance(){
    financePrintStarted=false;
    clearFinancePrint();
    try{
      // Call the browser's native print directly during the user's click.
      // beforeprint builds the report without blocking the request for the dialog.
      if(typeof window.print!=='function')throw new Error('Native printing is unavailable');
      prepareFinancePrint();
      window.print();
    }catch(err){
      clearFinancePrint();
      printHelp();
      return;
    }
    // Some embedded web views silently ignore window.print(). Do not leave a hidden report behind.
    if(!financePrintStarted){window.setTimeout(()=>{if(!financePrintStarted){clearFinancePrint();printHelp()}},1800)}
  }
  function printHelp(){
    if(byId('financePrintHelp'))return;
    const d=modal('Print finance report');d.id='financePrintHelp';
    d.append(node('p','If the native printer dialog did not appear, try the alternate report print method below. Desktop wallpaper apps may not support printing; Chrome or Safari can print the report.'));
    d.append(button('Print report (alternate method)',()=>{
      d.close();clearFinancePrint();prepareFinancePrint();const sheet=byId('financeNativePrint');
      if(!sheet){printHelp();return;}
      // Same-origin print frame, no network requests or financial data in the URL.
      byId('dashboardPrintFrame')?.remove();const frame=node('iframe');frame.id='dashboardPrintFrame';frame.title='Printable finance report';frame.style.cssText='position:fixed;width:1px;height:1px;left:-10000px;top:0;border:0';body.append(frame);
      try{const doc=frame.contentDocument;doc.title='Finance Workbook';const style=doc.createElement('style');style.textContent='@page{margin:13mm}body{font:11pt/1.4 Arial,sans-serif;color:#111}h1{font-size:19pt}h2{font-size:14pt;break-after:avoid}table{border-collapse:collapse;width:100%;margin:6pt 0 12pt}th,td{padding:4pt;text-align:left;border-bottom:1px solid #ccc;overflow-wrap:anywhere}thead{display:table-header-group}tr{break-inside:avoid}.wb-account-metric{display:flex;justify-content:space-between;gap:12pt}.wb-account-name{display:block;font-weight:bold;margin-top:8pt}';doc.head.append(style);doc.body.append(doc.importNode(sheet,true));clearFinancePrint();frame.contentWindow.focus();frame.contentWindow.print();}catch(error){console.warn('Alternate finance print unavailable',error);clearFinancePrint();printHelp();}
    }));
    const link=node('a','Open dashboard in browser');link.href=location.href;link.target='_blank';link.rel='noopener';d.append(link);d.showModal();
  }
  function openPrint(){
    if(page==='Finances'){printCurrentFinance();return}
    const finance=page==='Finances',report=finance?window.dashboardFinancePrint:null;
    const options=report?.options();
    const label=finance?'Finances · '+options.scope:'Calendar';
    const d=modal('Print '+label),form=node('form');
    const period=finance?options.month:localDate(month).slice(0,7);
    function dateInput(title,value){
      const wrap=node('label',title),input=node('input');input.type='date';input.required=true;input.value=value;
      input.min='1900-01-01';input.max='2199-12-31';wrap.append(input);form.append(wrap);return input;
    }
    const from=dateInput('From',period+'-01'),to=dateInput('Through',FinanceTools.monthEnd(period));
    const choices=new Map();
    if(finance){
      const fields=node('fieldset');fields.append(node('legend','Pages to print'));
      for(const name of sections){
        const label=node('label',name),input=node('input');input.type='checkbox';
        input.checked=name===(sections.includes(options.section)?options.section:'Accounts');
        choices.set(name,input);label.prepend(input);fields.append(label);
      }
      form.append(fields);
    }
    const error=node('p');error.setAttribute('role','alert');
    const print=node('button','Print');print.type='submit';form.append(error,print);
    form.onsubmit=event=>{
      event.preventDefault();
      if(to.value<from.value){error.textContent='Choose an end date on or after the start date.';return}
      const selected=[...choices].filter(([,box])=>box.checked).map(([name])=>name);
      if(finance&&!selected.length){error.textContent='Choose at least one page to print.';return}
      const tables=finance?selected.map(name=>({
        label:name,headers:name==='Accounts'?['As of','Account','Balance type','Amount']:
          name==='Forecast'?['Date','Account','Activity','Change / opening','Projected balance']:['Date','Account','Item','Amount','Status'],
        rows:report.rows(name,from.value,to.value)
      })):[{label:'Events',headers:['Date','Time','Event','Notes'],rows:calendarRows(from.value,to.value)}];
      const range=displayUSDate(from.value)+' – '+displayUSDate(to.value);
      d.close();printDocument(label,range,tables);
    };
    d.append(form);d.showModal();
  }
  const printerPath='M6 8V3h12v5M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11h2';
  const print=iconButton('Print report',printerPath,openPrint);
  print.id='reportPrint';
  const expanded=new Set();
  function badges(){
    if(page!=='Badges')return;
    for(const card of content.querySelectorAll('.achievement-collection')){
      if(card.firstElementChild?.matches('.badge-disclosure'))continue;
      const heading=card.querySelector('h2,h3');
      if(!heading)continue;
      const details=node('details');details.className='badge-disclosure';
      const summary=node('summary',heading.textContent);heading.remove();
      const old=card.querySelector(':scope > details');
      if(old){old.querySelector('summary')?.remove();old.replaceWith(...old.childNodes)}
      details.append(summary,...card.childNodes);card.append(details);
      details.open=expanded.has(card.id);
      details.ontoggle=()=>{if(details.isConnected){if(details.open)expanded.add(card.id);else expanded.delete(card.id)}};
    }
  }
  function refresh(){
    applyPage();
    print.remove();
    if(page==='Calendar'||page==='Finances'){
      print.title=page==='Calendar'?'Print calendar list':'Print finance report';
      print.setAttribute('aria-label',print.title);
      const host=page==='Finances'?content.querySelector('.finance-page-title')||content.firstElementChild:content;
      host?.append(print);
    }
    badges();
  }
  new MutationObserver(badges).observe(content,{childList:true,subtree:true});
  addEventListener('dashboard:account-changing',()=>{
    expanded.clear();document.querySelectorAll('.layout-dialog').forEach(d=>d.close());byId('dashboardPrintFrame')?.remove();
  });
  const menus='details.finance-scope-menu,details.cf-month-picker,details.cf-add-menu,details.cf-row-menu,details.wb-balance-menu,details.cf-nav-menu,details.app-nav-group';
  const closeMenus=(except=null)=>{for(const menu of document.querySelectorAll(menus))if(menu.open&&menu!==except&&!menu.contains(except))menu.open=false;};
  document.addEventListener('pointerdown',event=>{const target=event.target;if(!(target instanceof Element))return;for(const menu of document.querySelectorAll(menus))if(menu.open&&!menu.contains(target))menu.open=false;},true);
  document.addEventListener('click',event=>{const target=event.target;if(!(target instanceof Element))return;const menu=target.closest(menus);if(!menu)return;const summary=target.closest('summary');if(summary?.parentElement===menu){closeMenus(menu);return;}const link=target.closest('a,button');if(link&&!menu.matches('.cf-month-picker')){queueMicrotask(()=>{if(menu.isConnected)menu.open=false;});}},true);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){const menu=document.activeElement?.closest(menus);closeMenus();menu?.querySelector('summary')?.focus();}},true);
  const prior=render;
  render=function(){prior();refresh()};
  refresh();
})();
