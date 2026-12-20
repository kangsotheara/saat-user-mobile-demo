'use strict';
// U06 · Recheck machine connectivity and service availability at checkout.
// An offline machine keeps its history. Only completed sessions earn a receipt.
// Match nearby locations to the same labels used by the QR scanner.
const stationCodes=['SW-TK001','CF-BK005','SI-CM002','WS-PH004','VM-AE008','EV-AE003','SW-CM007'];
// Use the scanned machine's identity even when two IDs share a Nearby position.
function stationIdentity(id){
 const [name,photo]=stations[publicMachines[id]];
 return waterMachines[id]?.model||{name,photo};
}
function stationPhoto(id){
 const {photo,symbol,color}=stationIdentity(id);
 if(!symbol)return img(photo);
 return `<span class="waterPhoto" style="--water-color:${color}">${img(photo)}<span class="waterBadge">${icon(symbol,14)}</span></span>`;
}
// Demo telemetry is keyed by the exact scanned ID, including machines sharing a map location.
// Online machines report whether service is available. Never infer availability from stale data.
const machineSignals={
 'SW-TK001':{online:true},'SW-CM007':{online:false},'SW-BK012':{online:true,reason:'Filter replacement in progress'},
 'CF-BK005':{online:true},'CF-TK010':{online:true,reason:'Out of coffee beans'},
 'SI-CM002':{online:true,reason:'Out of ice'},'SI-RK009':{online:true},
 'WS-PH004':{online:true,reason:'All machines in use'},'EV-AE003':{online:true}
};
function previewMachineStatus(mode){
 if(!['available','unavailable','offline'].includes(mode))return;
 const reasons={Water:'Filter replacement in progress',Coffee:'Out of coffee beans',Ice:'Out of ice',
   Laundry:'All machines in use',EV:'All chargers in use',Vending:'Restocking in progress'};
 for(const [id,signal] of Object.entries(machineSignals)){
   signal.online=mode!=='offline';
   signal.reason=mode==='unavailable'?reasons[stations[publicMachines[id]][2]]:null;
 }
}
function machineState(id){
 const signal=machineSignals[id];
 if(!signal?.online)return {online:false,available:null,reason:null};
 let reason=signal.reason||null;
 if(!reason&&stations[publicMachines[id]][2]==='Vending'){
   const items=vendingItems();
   if(!items.some(row=>vendStatus(row)==='In stock')){
     reason=items.length&&items.every(row=>row.stock===0)?'All products sold out':'No products available';
   }
 }
 return {online:true,available:!reason,reason};
}
function machineAvailability(state){
 return tr(!state.online?'Availability unknown':state.available?'Available':'Unavailable');
}
function machineStatusText(state){
 return [tr(state.online?'Online':'Offline'),machineAvailability(state),state.reason&&tr(state.reason)].filter(Boolean).join(' · ');
}
function machineConnection(state){
 return `<span class="status${state.online?'':' offline'}" data-raw>${tr(state.online?'Online':'Offline')}</span>`;
}
function machineService(state){
 const mode=!state.online?'unknown':state.available?'ready':'blocked';
 const symbol={ready:'CircleCheck',blocked:'CircleAlert',unknown:'CircleHelp'}[mode];
 return `<span class="machineService ${mode}" data-raw>${icon(symbol,15)}<span>${machineAvailability(state)}${state.reason?`<span class="machineReason">${tr(state.reason)}</span>`:''}</span></span>`;
}
function machineStatus(state){
 return `<span class="machineStatus">${machineConnection(state)}${machineService(state)}</span>`;
}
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

// Demo filters follow a 90-day cycle starting at local midnight in each UTC+7 market.
function filterSchedule(service,now=Date.now()){
 const interval=90*86400000,start=Date.parse(service+'T00:00:00+07:00');
 const last=start+Math.floor((now-start)/interval)*interval;
 return {last,next:last+interval};
}
const bottlesSaved=litres=>litres*2;
// The machine counter is shared across accounts. Personal totals come from receipts.
const waterCounters=new Map();
function machineBottles(id,added=0){
 const key='saat.water.v1.'+country+'.'+id;
 let total=waterCounters.get(key)??waterMachines[id].bottles;
 try{
   const stored=Number(localStorage.getItem(key));
   if(Number.isSafeInteger(stored))total=Math.max(total,stored);
 }catch{}
 if(added){
   total+=added;
   waterCounters.set(key,total);
   try{localStorage.setItem(key,String(total))}catch{}
 }
 return total;
}
function waterDetails(id){
 const machine=waterMachines[id];
 if(!machine)return '';
 const {last,next}=filterSchedule(machine.service);
 const litres=usageRows(s.usage,id,'Water',0).reduce((sum,r)=>sum+r.qty,0);
 return `<section class="box waterDetails" data-raw>
   <div class="waterOwner">${tile('UserRound','#1264e8',21)}
     <div><small>${tr('Machine owner')}</small><b>${esc(machine.owner[country])}</b></div>
   </div>
   <dl class="waterPair">
     <div><dt>${tr('Last filter change')}</dt><dd>${usageDay(last)}</dd></div>
     <div><dt>${tr('Next filter change')}</dt><dd class="blue">${usageDay(next)}</dd></div>
   </dl>
   <div class="waterImpact">
     <h2>${icon('Droplets',20)}${tr('Plastic bottles saved')}</h2>
     <small>${tr('Estimated at 500 mL per bottle')}</small>
     <dl class="waterPair">
       <div><dt>${tr('Machine total')}</dt><dd>${machineBottles(id).toLocaleString(lang)}</dd></div>
       <div><dt>${tr('Saved by you')}</dt><dd>${bottlesSaved(litres).toLocaleString(lang)}</dd></div>
     </dl>
   </div>
 </section>`;
}
function usageRecord(id,qty,zone,at,seq,payment){
 const i=publicMachines[id];
 const [, , ,rate,unit]=stations[i];
 return {ref:'MU-'+country+'-'+(10001+seq),id,i,qty,zone,at,rate,unit,sum:qty*rate,payment};
}
function initUsage(){
 if(Array.isArray(s.usage))return;
 sdgRestore();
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
   const place=stations[r.i][7],date=usageDay(r.at);
   const label=date===prev?'':`<h2>${date}</h2>`;
   prev=date;
   const lines=r.vending?vendingLines(r):[];
   const productName=lines.length?tr(lines[0].name)+(lines.length>1?' +'+(lines.length-1):''):tr(stationIdentity(r.id).name);
   return label+btn('receipt:'+r.ref,`${lines.length?vendingImage(lines[0]):stationPhoto(r.id)}
    <span class="grow"><b>${esc(productName)}</b><small>${lines.length===1&&lines[0].allocations.length===1?vendSlot(lines[0].allocations[0])+' · ':''}${tr(place)}</small><small>${usageTime(r.at)} · ${tr(m.areas[r.zone])}</small></span>
    <span class="usageValue"><b>${money(r.sum)}</b><small>${usageCount(r.qty,r.unit)}</small></span>`,'row usageLine');
 }).join('');
 return `<section class="usage" data-raw>
  ${scope?`<div class="row usageScope">${stationPhoto(arg)}<span class="grow"><b>${tr(stationIdentity(arg).name)}</b><small>${tr(scope[7])} · ${arg}</small>${machineStatus(machineState(arg))}</span>${btn('allUsage',tr('View all'),'link')}</div>`:''}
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
function usageReceipt(ref,justPaid=false){
 const r=s.usage.find(v=>v.ref===ref);
 if(!r)return;
 const place=stations[r.i][7];
 const lines=r.vending?vendingLines(r):[];
 sheet('Usage receipt',`<div class="usageReceipt" data-raw>
  ${justPaid&&r.vending?`<div class="vmSuccess inline">${icon('CircleCheck',24)}<div class="grow" role="status"><b>${tr('Payment simulated')}</b><small>${tr('Collect your items from the tray.')}</small></div></div>`:''}
  ${lines.map(line=>vendingLineView(line,false,true)).join('')}
  <div class="row">${lines.length?'':stationPhoto(r.id)}<div class="grow"><h2>${esc(tr(stationIdentity(r.id).name))}</h2>
   <small>${tr(place)} · ${tr(m.areas[r.zone])}, ${tr(m.city)}</small></div></div>
  <div class="between"><h2>${money(r.sum)}</h2><span class="status">${tr('Completed')}</span></div>
  ${sdgAward(r)}
  ${usageDetail('Date and time',usageDay(r.at)+' · '+usageTime(r.at))}
  ${usageDetail('Machine ID',r.id)}
  ${usageDetail('Quantity',usageCount(r.qty,r.unit))}
  ${waterMachines[r.id]?usageDetail('Plastic bottles saved',bottlesSaved(r.qty).toLocaleString(lang)):''}
  ${lines.length?'':usageDetail('Unit price',money(r.rate)+' / '+tr(r.unit))}
  ${usageDetail('Payment',tr(r.payment))}
  ${usageDetail('Receipt ID',r.ref)}
  <p class="note">${tr('Demo history · No real payments.')}</p></div>
  ${justPaid&&r.vending?primary('close','Back to menu','ShoppingBag'):primary('station:'+r.id,'View machine details','MapPin')}
  ${page==='usage'?btn('close','Close','secondary'):btn('usage','Machine usage','secondary')}
  ${btn('report:'+r.ref,icon('CircleAlert',18)+tr('Report issue'),'link reportLink')}`);
}
function simulateUsage(id,card=''){
 const i=publicMachines[id];
 if(i===undefined||i===4)return;
 const state=machineState(id);
 if(!state.available)return toast(machineStatusText(state));
 const [,,,rate,unit,,,place]=stations[i];
 const amounts=[[5,10,15,20],[1,2,3],[1,2,3,5],[1,2],[],[2,5,8,10],[5,10,15,20]][i];
 sheet('Use machine',`<form id="vend" data-machine="${id}" data-raw>
 <div class="row">${stationPhoto(id)}<div class="grow"><b>${tr(stationIdentity(id).name)}</b><small>${tr(place)} · ${tr(area())}</small><small>${id}</small>${machineStatus(state)}</div></div>
 <label>${tr('Quantity')}<select name="units">${amounts.map(n=>`<option value="${n}">${usageCount(n,unit)}</option>`).join('')}</select></label>
 ${card?`<input type="hidden" name="paySource" value="${card}"><p>${tr('SAAT NFC reader')} · ${cardName(card)}</p>`:machinePaymentOptions()}
 <div class="between"><span>${tr('Total')}${country==='KH'&&s.bank.linked?'':' · '+m.pay}</span><strong id="vendTotal">${money(rate*amounts[0])}</strong></div>
 <p class="note">${tr('Demo history · No real payments.')}</p>
 <div class="sdgPreview" aria-live="polite">${sdgPreview(id,amounts[0])}</div>
 <button class="primary">${tr('Simulate use')}</button></form>`);
 const input=dlg.querySelector('[name=units]');
 input.onchange=()=>{
   $('#vendTotal').textContent=money(rate*Number(input.value));
   dlg.querySelector('.sdgPreview').innerHTML=sdgPreview(id,Number(input.value));
 };
}
function completeUsage(form,qty){
 const id=form.dataset.machine;
 if(!dlg.open||form!==dlg.querySelector('#vend')||!Object.hasOwn(publicMachines,id)||publicMachines[id]===4||
    !Number.isInteger(qty)||qty<1||qty>20)return;
 const state=machineState(id);
 if(!state.available)return fail(machineStatusText(state));
 const r=usageRecord(id,qty,s.area,Date.now(),sdgSequence(),m.pay);
 const error=chargeUsageCard(r,form.elements?.paySource?.value);
 if(error)return fail(tr(error));
 finishUsage(r);
}
function chargeUsageCard(r,source){
 if(country==='KH'&&source){
   const error=applyBank(s.bank,{kind:'machine',card:source,amount:r.sum,detail:r.id,receipt:r.ref},r.at);
   if(error)return error;
   r.payment=cardName(source);
 }
}
function finishUsage(r){
 if(s.usage.some(item=>item.ref===r.ref))return;
 s.usage.unshift(r);
 sdgSave();
 if(waterMachines[r.id])machineBottles(r.id,bottlesSaved(r.qty));
 record('Machine usage',(r.vending?.lines?.length===1?r.vending.lines[0].name:stationIdentity(r.id).name)+' · '+money(r.sum));
 dlg.close();render();usageReceipt(r.ref,true);
}
