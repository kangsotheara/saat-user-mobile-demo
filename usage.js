'use strict';
// Match nearby locations to the same labels used by the QR scanner.
const stationCodes=['SW-TK001','CF-BK005','SI-CM002','WS-PH004','VM-AE008','EV-AE003','SW-CM007'];
const usageZone={KH:'Asia/Phnom_Penh',VN:'Asia/Ho_Chi_Minh',LA:'Asia/Vientiane'};
const usageDate=(at,options)=>new Intl.DateTimeFormat(lang,{timeZone:usageZone[country],...options}).format(at);
function usageDay(at){
 if((lang==='km'||lang==='lo')&&!Intl.DateTimeFormat.supportedLocalesOf([lang]).length){
   return new Intl.DateTimeFormat('en-GB',{timeZone:usageZone[country]}).format(at);
 }
 return usageDate(at,{year:'numeric',month:'short',day:'numeric'});
}
const usageTime=at=>usageDate(at,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const usageCount=(n,unit)=>n.toLocaleString(lang)+' '+(lang==='en'&&n!==1&&['cup','cycle','item'].includes(unit)?unit+'s':tr(unit));
function usageRecord(id,qty,zone,at,seq,payment){
 const i=publicMachines[id];
 const [, , ,rate,unit]=stations[i];
 return {ref:'MU-'+country+'-'+(10001+seq),id,i,qty,zone,at,rate,unit,sum:qty*rate,payment};
}
function initUsage(){
 if(Array.isArray(s.usage))return;
 const now=Date.now();
 // Only the trial account starts with examples. Keep their dates stable across visits.
 s.usage=phone==='demo'?[
   [0,20,0,0.2],[1,1,0,1.5],[5,8,1,22],[2,3,2,43],[0,15,0,68],
   [3,1,1,103],[4,2,2,145],[1,2,0,216],[6,10,2,278],[0,20,0,815]
 ].map(([i,qty,zone,hours],k)=>usageRecord(stationCodes[i],qty,zone,now-hours*3600000,9-k,k%3===1?'SAAT card':m.pay)):[];
 save();
}
function usageRows(records,id,type,days,now=Date.now()){
 // All three markets use UTC+7. Include the current local day in each range.
 const day=86400000,offset=7*3600000;
 const from=days?(Math.floor((now+offset)/day)-days+1)*day-offset:-Infinity;
 return records.filter(r=>(!id||r.id===id)&&(type==='All'||stations[r.i][2]===type)&&r.at>=from);
}
function usagePicker(name,title,options,selected){
 return `<label>${icon(name==='period'?'Clock':'ListFilter',17)}<select name="${name}" aria-label="${tr(title)}">
 ${options.map(([k,v])=>`<option value="${k}" ${k===selected?'selected':''}>${tr(v)}</option>`).join('')}
 </select>${icon('ChevronDown',15)}</label>`;
}
function usagePage(){
 const scope=arg&&stations[publicMachines[arg]];
 const days=Number(query)||0;
 const list=usageRows(s.usage,arg,filter,days);
 const sum=list.reduce((a,v)=>a+v.sum,0);
 const types=[...new Set(stations.map(x=>x[2]))];
 let prev='';
 const rows=list.map(r=>{
   const [title,pic,,,,,,place]=stations[r.i],date=usageDay(r.at);
   const label=date===prev?'':`<h2>${date}</h2>`;
   prev=date;
   return label+btn('receipt:'+r.ref,`${img(pic)}
    <span class="grow"><b>${tr(title)}</b><small>${tr(place)}</small><small>${usageTime(r.at)} · ${tr(m.areas[r.zone])}</small></span>
    <span class="usageValue"><b>${money(r.sum)}</b><small>${usageCount(r.qty,r.unit)}</small></span>`,'row usageLine');
 }).join('');
 return `<section class="usage" data-raw>
  ${scope?`<div class="row usageScope">${img(scope[1])}<span class="grow"><b>${tr(scope[0])}</b><small>${tr(scope[7])} · ${arg}</small></span>${btn('allUsage',tr('View all'),'link')}</div>`:''}
  <div class="usageFilters">
    ${scope?'':usagePicker('machineType','Machine type',[['All','All types'],...types.map(k=>[k,k])],filter)}
    ${usagePicker('period','Period',[[0,'All time'],[7,'Last 7 days'],[30,'Last 30 days']],days)}
  </div>
  <div class="usageStats" aria-live="polite"><div><small>${tr('Total spent')}</small><strong>${money(sum)}</strong></div>
    <div><small>${tr('Sessions')}</small><strong>${list.length.toLocaleString(lang)}</strong></div>${icon('ReceiptText',34)}</div>
  ${rows||(days||filter!=='All'?empty(tr('No sessions match these filters.'),'clear',tr('Clear filters')):empty(tr('No machine usage yet.'),'nearby',tr('Browse nearby')))}
  <p class="note">${tr('Demo history · No real payments.')}</p></section>`;
}
function usageDetail(label,value){
 return `<div class="between"><span>${tr(label)}</span><b>${esc(value)}</b></div>`;
}
function usageReceipt(ref){
 const r=s.usage.find(v=>v.ref===ref);
 if(!r)return;
 const [title,pic,,,,,,place]=stations[r.i];
 sheet('Usage receipt',`<div class="usageReceipt" data-raw>
  <div class="row">${img(pic)}<div class="grow"><h2>${tr(title)}</h2><small>${tr(place)} · ${tr(m.areas[r.zone])}, ${tr(m.city)}</small></div></div>
  <div class="between"><h2>${money(r.sum)}</h2><span class="status">${tr('Completed')}</span></div>
  ${usageDetail('Date and time',usageDay(r.at)+' · '+usageTime(r.at))}
  ${usageDetail('Machine ID',r.id)}
  ${usageDetail('Quantity',usageCount(r.qty,r.unit))}
  ${usageDetail('Unit price',money(r.rate)+' / '+tr(r.unit))}
  ${usageDetail('Payment',tr(r.payment))}
  ${usageDetail('Receipt ID',r.ref)}
  <p class="note">${tr('Demo history · No real payments.')}</p></div>
  ${primary('station:'+r.id,'View machine details','MapPin')}
  ${page==='usage'?btn('close','Close','secondary'):btn('usage','Machine usage','secondary')}`);
}
function simulateUsage(id,card=''){
 const i=publicMachines[id];
 if(i===undefined||i===4)return;
 const [title,pic,,rate,unit,,,place]=stations[i];
 const amounts=[[5,10,15,20],[1,2,3],[1,2,3,5],[1,2],[],[2,5,8,10],[5,10,15,20]][i];
 sheet('Use machine',`<form id="vend" data-machine="${id}" data-raw>
 <div class="row">${img(pic)}<div class="grow"><b>${tr(title)}</b><small>${tr(place)} · ${tr(area())}</small><small>${id}</small></div></div>
 <label>${tr('Quantity')}<select name="units">${amounts.map(n=>`<option value="${n}">${usageCount(n,unit)}</option>`).join('')}</select></label>
 ${card?`<input type="hidden" name="paySource" value="${card}"><p>${tr('SAAT NFC reader')} · ${cardName(card)}</p>`:bankPayments(true)}
 <div class="between"><span>${tr('Total')}${country==='KH'&&s.bank.linked?'':' · '+m.pay}</span><strong id="vendTotal">${money(rate*amounts[0])}</strong></div>
 <p class="note">${tr('Demo history · No real payments.')}</p>
 <button class="primary">${tr('Simulate use')}</button></form>`);
 const input=dlg.querySelector('[name=units]');
 input.onchange=()=>{$('#vendTotal').textContent=money(rate*Number(input.value))};
}
function completeUsage(form,qty){
 const id=form.dataset.machine;
 if(!dlg.open||form!==dlg.querySelector('#vend')||!Object.hasOwn(publicMachines,id)||publicMachines[id]===4||
    !Number.isInteger(qty)||qty<1||qty>20)return;
 const r=usageRecord(id,qty,s.area,Date.now(),s.usage.length,m.pay);
 const source=form.elements?.paySource?.value;
 if(country==='KH'&&source){
   const card=source==='wallet'?'':source;
   const error=applyBank(s.bank,{kind:'machine',card,amount:r.sum,detail:id,receipt:r.ref},r.at);
   if(error)return fail(tr(error));
   r.payment=card?cardName(card):'Asia Weiluy';
 }
 s.usage.unshift(r);
 record('Machine usage',stations[r.i][0]+' · '+money(r.sum));
 dlg.close();render();usageReceipt(r.ref);
}

