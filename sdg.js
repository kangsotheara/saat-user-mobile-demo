'use strict';
// Integer hundredths of one SDG. Quantities are in each machine's native unit.
const sdgRates={
 Water:[10,'L','Water'],Coffee:[100,'cup','Coffee'],Ice:[100,'kg','Ice'],
 Laundry:[300,'cycle','Laundry'],EV:[200,'kWh','EV charging'],Vending:[50,'item','Vending'],
 Detergent:[200,'L','Detergent refill']
};
const sdgBonus={first:500,category:300,days:500,referral:1000,report:200};
const sdgAmount=n=>(n/100).toLocaleString(lang,{minimumFractionDigits:2,maximumFractionDigits:2});
const sdgKind=id=>stations[publicMachines[id]][2];
const sdgDay=at=>Math.floor((at+7*3600000)/86400000);
const sdgKey=()=> 'saat.sdg.v1.'+country+'.'+phone;
const sdgSerial=r=>Number(r.ref.split('-').pop())-10000;
const sdgArt={
 Water:['Droplets',191],Coffee:['Coffee',33],Ice:['Snowflake',218],
 Laundry:['WashingMachine',273],Vending:['ShoppingBag',333],EV:['Zap',148],
 Detergent:['Droplets',260],Genesis:['Star',261],Explorer:['Compass',36]
};
function sdgRestore(){
 // Trial receipts are already persisted by save(). Member receipts are session-only.
 if(phone==='demo')return;
 s.sdgHistory=[];
 try{
   const records=JSON.parse(localStorage.getItem(sdgKey()));
   if(Array.isArray(records))s.sdgHistory=records.filter(r=>r?.source==='machine'&&
     Object.hasOwn(publicMachines,r.id)&&Number.isFinite(r.at)&&Math.abs(r.at)<8.64e15&&
     typeof r.ref==='string'&&new RegExp('^MU-'+country+'-[0-9]{5,12}$').test(r.ref)&&sdgSerial(r)>0);
 }catch{}
}
function sdgReset(){
 try{localStorage.removeItem(sdgKey())}catch{}
}
function sdgSequence(){
 return (s.sdgHistory||[]).reduce((n,r)=>Math.max(n,sdgSerial(r)),s.usage.length);
}
function sdgCredit({ref,id,at,qty}){
 return {source:'machine',ref,id,at,qty};
}
function sdgEntries(){
 const unique=new Map();
 for(const entry of [...(s.sdgHistory||[]),...s.usage.map(sdgCredit)]){
   unique.set(entry.source+':'+entry.ref,entry);
 }
 return [...unique.values()].sort((a,b)=>b.at-a.at||sdgSerial(b)-sdgSerial(a));
}
function sdgSave(){
 if(phone==='demo')return;
 s.sdgHistory=sdgEntries();
 try{localStorage.setItem(sdgKey(),JSON.stringify(s.sdgHistory))}
 catch{toast('Temporary session. Changes may disappear on reload.')}
}
function sdgCoin(kind=''){
 const art=sdgArt[kind];
 return `<span class="sdgCoin" aria-hidden="true"><span class="sdgFace">${art?icon(art[0],44):'<img src="./logo.png" alt="">'}</span></span>`;
}

// The first paid referral order per buyer counts only for their direct referrer.
// A re-quote holds that order's bonus until payment is complete again.
function sdgReferrals(){
 if(typeof refBook!=='function')return [];
 const me=refMe(),book=refBook(),first=new Map();
 for(const sale of [...(me==='E'||me==='F'?refDemo().sales:[]),...book.sales.slice().reverse()]){
  if(!first.has(sale.buyer))first.set(sale.buyer,sale);
 }
 return [...first.values()].filter(o=>o.direct===me&&o.paid&&o.buyer!==me&&Number.isFinite(Date.parse(o.at)))
  .map(o=>({source:'referral',ref:o.id,order:o.order,at:Date.parse(o.at),amount:sdgBonus.referral}));
}
function sdgReports(){
 // Only an explicitly simulated verification qualifies. Receiving a copy is not verification.
 const used=new Set(),entries=[];
 const reports=Object.values(s.reportInboxes||{}).flat().filter(r=>Number.isFinite(r.demoVerifiedAt))
  .sort((a,b)=>a.demoVerifiedAt-b.demoVerifiedAt);
 for(const r of reports){
  const id=r.target.inbox,k=id+'-'+sdgDay(r.at);
  if(!Object.hasOwn(publicMachines,id)||used.has(k)||used.has(r.ref))continue;
  used.add(k);used.add(r.ref);
  entries.push({source:'report',ref:r.ref,id,day:sdgDay(r.at),at:r.demoVerifiedAt,amount:sdgBonus.report});
 }
 return entries;
}
function sdgReportAction(r){
 if(phone!=='demo'||!Object.hasOwn(publicMachines,r.target.inbox))return '';
 const earned=sdgReports();
 if(earned.some(e=>e.ref===r.ref))return btn('sdg',icon('CircleCheck',17)+' +'+sdgAmount(sdgBonus.report)+' SDG','sdgGain secondary');
 if(earned.some(e=>e.id===r.target.inbox&&sdgDay(r.at)===e.day))
  return `<small>${tr('One verified report per machine per day.')}</small>`;
 return btn('sdgVerify:'+r.ref,icon('BadgeCheck',18)+tr('Simulate operator verification'),'link');
}
function sdgVerify(ref){
 const r=Object.values(s.reportInboxes||{}).flat().find(x=>x.ref===ref);
 if(!r||phone!=='demo'||r.demoVerifiedAt||!Object.hasOwn(publicMachines,r.target.inbox))return;
 r.demoVerifiedAt=Date.now();
 if(!sdgReports().some(e=>e.ref===ref)||!save())delete r.demoVerifiedAt;
 render();reportView(ref);
}
function sdgSummary(preview){
 const categories=new Set(),days=new Set(),rows=[],unlock={};
 let water=0,ev=0,base=0;
 const machine=sdgEntries().reverse();
 if(preview)machine.push(preview);
 for(const r of machine){
  const kind=sdgKind(r.id),day=sdgDay(r.at),rate=sdgRates[kind][0];
  // V1 member records did not store quantity. Preserve the original credit.
  const legacy=!Number.isSafeInteger(r.qty)||r.qty<=0;
  const points=legacy?100:r.qty*rate,bonuses=[];
  if(!legacy){
   if(!rows.length)bonuses.push(['First machine use',sdgBonus.first]);
   if(!categories.has(kind))bonuses.push(['New machine category',sdgBonus.category]);
   if(days.size===6&&!days.has(day))bonuses.push(['7 active days',sdgBonus.days]);
   if(kind==='Water')water+=r.qty;
   if(kind==='EV')ev+=r.qty;
  }
  days.add(day);categories.add(kind);
  if(water>=1000)unlock.Water??=r;
  if(ev>=100)unlock.EV??=r;
  if(categories.size>=5)unlock.Explorer??=r;
  if(phone==='demo')unlock.Genesis??=r;
  base+=points;
  rows.push({...r,kind,legacy,points,bonuses,amount:points+bonuses.reduce((a,b)=>a+b[1],0)});
 }
 if(preview)return rows.at(-1);
 const medals=[
  ['Genesis','Genesis Member','Early SAAT member',phone==='demo'&&rows.length?1:0,1,''],
  ['Explorer','SAAT Explorer','Machine categories',categories.size,5,''],
  ['Water','Water Champion','Water refills',water,1000,'L'],
  ['EV','Green Mobility','EV charging',ev,100,'kWh']
 ].map(([id,name,label,value,goal,unit])=>{
  const r=unlock[id];
  return {id,name,label,value,goal,unit,at:r?.at,serial:r?country+'-'+id.slice(0,2).toUpperCase()+'-'+r.at.toString(36).toUpperCase()+'-'+sdgSerial(r):''};
 });
 rows.push(...sdgReferrals(),...sdgReports());
 rows.sort((a,b)=>b.at-a.at);
 const total=rows.reduce((n,r)=>n+r.amount,0);
 return {total,base,extras:total-base,days:days.size,categories:categories.size,medals,rows};
}
const sdgPlus=amount=>'+'+sdgAmount(amount)+' SDG';
function sdgPreview(id,qty){
 const row=sdgSummary({source:'machine',id,qty,at:Date.now(),ref:'preview'});
 return `<span>${icon('Coins',18)} ${tr('You’ll earn')}</span><b>${sdgPlus(row.amount)}</b>`;
}
function sdgHero(compact=false,book=sdgSummary()){
 const text=`<span class="grow"><span class="sdgBrand">${compact?'SAAT SDG':tr('Lifetime earnings')}</span>
  <span class="sdgTotal">${sdgAmount(book.total)}</span> <span class="sdgUnit">SDG</span>
  ${compact?`<span class="sdgOpen">${tr('My collection')} ${icon('ChevronRight',15)}</span>`:''}</span>
  <span class="sdgOrbit">${sdgCoin()}${icon('Sparkles',19)}</span>`;
 return compact?btn('sdg',`<span class="sdgHero" data-raw>${text}</span>`,'sdgProfile'):
 `<div class="sdgHero">${text}<div class="sdgSplit">
  <span>${tr('Machine usage')} <b>${sdgAmount(book.base)}</b></span>
  <span>${tr('Bonuses')} <b>${sdgAmount(book.extras)}</b></span></div></div>`;
}
// U14 · 100% simple annual rate, display six decimals. No cash conversion,
// payment, referral withdrawal or secondary reward on these credits.
// Each award contributes at the next clock hour and every hour thereafter.
// Keep integer hundredths × hours until display, including time away from the app.
const sdgHourMs=3600000,sdgYearHours=365*24;
function sdgHourly(book,now=Date.now()){
 const hour=Math.floor(now/sdgHourMs);
 const weighted=book.rows.reduce((sum,r)=>
  sum+r.amount*Math.max(0,hour-Math.floor(r.at/sdgHourMs)),0);
 return {balance:weighted/(100*sdgYearHours),next:book.total/(100*sdgYearHours)};
}
function sdgClock(now){
 const elapsed=now%sdgHourMs;
 const seconds=Math.ceil((sdgHourMs-elapsed)/1000);
 const pad=n=>String(n).padStart(2,'0');
 return {time:pad(Math.floor(seconds/60))+':'+pad(seconds%60),progress:elapsed/sdgHourMs};
}
const sdgFraction=n=>n.toLocaleString(lang,{minimumFractionDigits:6,maximumFractionDigits:6});
function sdgHourlyCard(book,now=Date.now()){
 const {balance,next}=sdgHourly(book,now),clock=sdgClock(now);
 return `<section class="sdgHourly" aria-labelledby="hourlyTitle">
  <div class="between"><h2 id="hourlyTitle">${tr('Hourly reward balance')}</h2>
   <span class="sdgRate">${tr('100% per year')}</span></div>
  <div class="sdgAccrued" aria-live="polite"><strong>${sdgFraction(balance)}</strong> SDG</div>
  <div class="sdgTrack" aria-hidden="true"><span style="transform:scaleX(${clock.progress})"></span></div>
  <div class="sdgNext">
   <div>${tr('Next credit')}<b>+${sdgFraction(next)} SDG</b></div>
   <div>${tr('Time remaining')}<b>${icon('Timer',18)}<span role="timer">${clock.time}</span></b></div>
  </div>
 </section>`;
}
let sdgStopClock;
function sdgMountClock(){
 const timer=$('.sdgHourly [role=timer]'),track=$('.sdgTrack span');
 let timeout,lastHour;
 function tick(){
  clearTimeout(timeout);
  if(document.hidden)return;
  const now=Date.now(),hour=Math.floor(now/sdgHourMs);
  if(lastHour!==hour){
   const {balance,next}=sdgHourly(sdgSummary(),now);
   $('.sdgAccrued strong').textContent=sdgFraction(balance);
   $('.sdgNext b').textContent='+'+sdgFraction(next)+' SDG';
   lastHour=hour;
  }
  const clock=sdgClock(now);
  timer.textContent=clock.time;
  track.style.transform='scaleX('+clock.progress+')';
  timeout=setTimeout(tick,1000-now%1000);
 }
 document.addEventListener('visibilitychange',tick);
 sdgStopClock=()=>{
  clearTimeout(timeout);
  document.removeEventListener('visibilitychange',tick);
  sdgStopClock=undefined;
 };
 tick();
}
function sdgBreakdown(r){
 const rate=sdgRates[r.kind];
 const label=r.legacy?tr('Previous credit'):usageCount(r.qty,rate[1])+' × '+sdgAmount(rate[0]);
 return `<span class="sdgLine"><span>${label}</span><b>+${sdgAmount(r.points)}</b></span>`+
  r.bonuses.map(([name,n])=>`<span class="sdgLine"><span>${tr(name)}</span><b>+${sdgAmount(n)}</b></span>`).join('');
}
function sdgAward(receipt){
 const r=sdgSummary().rows.find(x=>x.source==='machine'&&x.ref===receipt.ref);
 if(!r)return '';
 return btn(page==='sdg'?'close':'sdg',`${sdgCoin()}<span class="grow"><b>${sdgPlus(r.amount)}</b>
 ${sdgBreakdown(r)}</span>${icon('ChevronRight',18)}`,'sdgAward');
}
function sdgMedal(medal){
 const {id,name,serial,value,goal,unit,label}=medal,earned=!!serial;
 return btn('sdgMedal:'+id,`<span class="sdgArt ${earned?'':'sdgLocked'}" style="--h:${sdgArt[id][1]}">${sdgCoin(id)}
 <span class="sdgNum">${earned?'#'+serial.slice(-6):icon('LockKeyhole',14)}</span></span>
 <span class="sdgCaption"><b>${tr(name)}</b><small>${earned?tr('Collected')+' · '+usageDay(medal.at):tr(label)}</small>
 ${earned?'':`<span class="sdgMeter"><span style="width:${Math.min(100,100*value/goal)}%"></span></span>
 <small>${value.toLocaleString(lang)} / ${goal.toLocaleString(lang)} ${unit}</small>`}</span>`,'sdgCard');
}
function sdgMedalDetail(id){
 const medal=sdgSummary().medals.find(v=>v.id===id);
 if(!medal)return;
 const {name,serial,value,goal,unit,label,at}=medal;
 sheet(tr(name),`<section class="usageReceipt sdgDetail" data-raw>
  <div class="sdgArt ${serial?'':'sdgLocked'}" style="--h:${sdgArt[id][1]}">${sdgCoin(id)}
  <strong>${tr(name)}</strong><span>${tr(serial?'Collected':'Locked')}</span></div>
  ${usageDetail(label,id==='Genesis'?tr(serial?'Collected':'Locked'):value.toLocaleString(lang)+' / '+goal.toLocaleString(lang)+' '+unit)}
  ${serial?usageDetail('Medal ID',serial)+usageDetail('Date and time',usageDay(at)+' · '+usageTime(at)):''}
  </section>${serial||id==='Genesis'?primary('close','Done'):primary('nearby','Find a machine','MapPin')}`);
}
function sdgActivity(book){
 const limit=Number(query)||8;
 if(!book.rows.length)return `<div class="sdgEmpty">${icon('Coins',32)}<h2>${tr('Your first token starts here')}</h2><small>${tr('Use a SAAT machine to start your collection.')}</small></div>`;
 return book.rows.slice(0,limit).map(r=>{
  const machine=r.source==='machine',report=r.source==='report';
  const name=machine?stationIdentity(r.id).name:report?'Verified machine report':'First referral purchase';
  const detail=machine?(r.legacy?tr('Previous credit'):usageCount(r.qty,sdgRates[r.kind][1])):report?r.id:r.order;
  const body=`${machine?stationPhoto(r.id):tile(report?'BadgeCheck':'Gift','#8054cd')}
   <span class="grow"><b>${esc(tr(name))}</b><small>${esc(detail)} · ${usageDay(r.at)} · ${usageTime(r.at)}</small></span>
   <span class="sdgGain">${sdgPlus(r.amount)}${machine&&r.bonuses.length?`<small>${tr('Includes bonus')}</small>`:''}</span>`;
  return machine||report?btn((report?'reportView:':'sdgToken:')+r.ref,body+icon('ChevronRight',16),'row sdgRow'):`<div class="row sdgRow">${body}</div>`;
 }).join('')+(book.rows.length>limit?btn('sdgMore',tr('Show more')+icon('ChevronDown',17),'secondary'):'');
}
function sdgDetail(ref){
 const r=sdgSummary().rows.find(item=>item.source==='machine'&&item.ref===ref);
 if(!r)return;
 const receipt=s.usage.some(v=>v.ref===r.ref&&v.at===r.at);
 sheet(tr('Machine usage'),`<section class="usageReceipt sdgDetail" data-raw>
  <div class="sdgArt" style="--h:${sdgArt[r.kind][1]}">${sdgCoin(r.kind)}<strong>${esc(tr(stationIdentity(r.id).name))}</strong><span>${sdgPlus(r.amount)}</span></div>
  <div class="sdgCalc">${sdgBreakdown(r)}</div>
  ${usageDetail('Date and time',usageDay(r.at)+' · '+usageTime(r.at))}
  ${usageDetail('Machine ID',r.id)}
  ${usageDetail('Receipt ID',r.ref)}
  </section>${receipt?primary('receipt:'+r.ref,'View receipt','ReceiptText'):primary('close','Done')}`);
}
function sdgGuide(book){
 const rule=(title,amount,sub,symbol)=>`<div class="row sdgRow">${tile(symbol,'#086d91',21)}<div class="grow"><b>${tr(title)}</b><small>${sub}</small></div><b class="sdgGain">${sdgPlus(amount)}</b></div>`;
 const rates=Object.entries(sdgRates).map(([kind,[rate,unit,name]])=>{
  const n=kind==='Water'?10:1;
  return rule(name,n*rate,usageCount(n,unit)+(kind==='Detergent'?' · '+tr('Coming later'):''),sdgArt[kind][0]);
 }).join('');
 return `<div class="sdgGuide"><h2>${tr('Hourly reward balance')}</h2>
 <small>${tr('Every hour, you earn 1/8,760 of your lifetime earnings. Hourly rewards stay separate and earn no further rewards.')}</small>
 <h2>${tr('Machine usage')}</h2>
 <small>${tr('Earn by quantity, even for small amounts.')}</small>${rates}
 <h2>${tr('Bonuses')}</h2>
 ${rule('First machine use',sdgBonus.first,tr('Once per account'),'Star')}
 ${rule('New machine category',sdgBonus.category,tr('Once per category')+' · '+book.categories+' / 6','Grid2X2')}
 ${rule('7 active days',sdgBonus.days,tr('Once per account')+' · '+Math.min(7,book.days)+' / 7','Clock')}
 ${rule('First referral purchase',sdgBonus.referral,tr('First paid Market order per direct referral'),'Gift')}
 ${rule('Verified machine report',sdgBonus.report,tr('One verified report per machine per day.'),'BadgeCheck')}
 <p class="note">${tr('Campaigns and special editions are coming later.')}</p></div>`;
}
function sdgPage(){
 const book=sdgSummary(),earned=book.medals.filter(v=>v.serial).length;
 const tab=(value,label)=>`<button type="button" data-do="sdgTab:${value}" aria-pressed="${value===filter}">${tr(label)}</button>`;
 return `<section class="sdg" data-raw><div class="sdgBalances">${sdgHero(false,book)}
 ${sdgHourlyCard(book)}</div>
 <div class="sdgEarn"><span>${tr('Earn by quantity, even for small amounts.')}</span>
 ${btn('nearby',tr('Find a machine')+icon('ArrowUpRight',15),'link')}</div>
 <div class="sdgTabs">${tab('All','Medals')}${tab('Activity','Activity')}${tab('Guide','How to earn')}</div>
 ${filter==='Activity'?sdgActivity(book):filter==='Guide'?sdgGuide(book):
 `<div class="between sdgTitle"><h2>${tr('My collection')}</h2><b>${earned} / ${book.medals.length}</b></div>
 <div class="sdgGrid">${book.medals.map(sdgMedal).join('')}</div>
 <div class="sdgMystery">${icon('Gift',23)}<div class="grow"><b>${tr('A future surprise')}</b><small>${tr('Keep collecting. We’ll reveal more later.')}</small></div>${icon('LockKeyhole',17)}</div>`}
 <p class="note">${tr('Demo tokens stay in this browser. No blockchain transactions or cash value.')}</p></section>`;
}
