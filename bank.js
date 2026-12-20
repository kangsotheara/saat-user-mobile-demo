'use strict';
// U07–08 · Cambodia only. Never debit wallet funds at checkout. A simulated
// reader tap debits one enabled card after limits pass. Unlink returns funds once.
// Cambodia demo only. No bank credentials, network requests or live NFC commands.
const sampleCards=['8302','4618','5724'];
const bankPages=['wallet','cards','nfc','ledger','receive'];
const activeCards=b=>Object.values(b.cards).filter(c=>c.linked).sort((a,b)=>(a.position||0)-(b.position||0)||sampleCards.indexOf(a.id)-sampleCards.indexOf(b.id));
const cardLabel=c=>c.nickname?c.nickname+' · •• '+c.id:cardName(c.id);
const cardName=id=>'SAAT NFC •• '+id;
const makeCard=id=>({id,linked:true,disabled:false,balance:0,perTap:10000,daily:20000});
const bankDay=at=>Math.floor((at+7*3600000)/86400000);
function spentToday(b,id,at=Date.now()){
 return b.log.reduce((sum,x)=>x.card===id&&x.kind==='machine'&&bankDay(x.at)===bankDay(at)?sum-x.delta:sum,0);
}
function bankEntry(b,card,delta,kind,detail='',at=Date.now(),receipt=''){
 const account=card?b.cards[card]:b;
 account.balance+=delta;
 const row={id:'AW'+(200001+b.log.length),at,kind,card,delta,detail,receipt,after:account.balance};
 b.log.unshift(row);
 return row;
}
function initBank(){
 if(country!=='KH'||s.bank)return;
 const trial=phone==='demo';
 const b=s.bank={account:trial?'AW-01234567':'AW-00002026',linked:trial,cards:{},log:[],balance:0};
 const now=Date.now();
 if(trial){
   const c=b.cards['8302']=makeCard('8302');
   const history=s.usage.filter(r=>r.at<=now&&r.payment==='SAAT card').slice().sort((a,b)=>a.at-b.at);
   const start=(history[0]?.at||now)-86400000;
   const sum=history.reduce((t,r)=>t+r.sum,0);
   const funded=s.card+sum;
   const credit=Math.min(20000,s.balance);
   bankEntry(b,'',s.balance-credit,'opening','Asia Weiluy',start);
   bankEntry(b,c.id,funded,'opening',cardName(c.id),start+1000);
   // Give new trial sessions two cards to swipe between. Existing accounts keep their cards.
   const second=b.cards['5724']=makeCard('5724');
   bankEntry(b,second.id,5000,'opening',cardName(second.id),start+2000);
   const incoming=now-3600000;
   const events=[...history,{at:incoming}].sort((a,b)=>a.at-b.at);
   for(const r of events){
     if(!r.id){if(credit)bankEntry(b,'',credit,'credit','Sokha · KHQR',r.at);continue}
     bankEntry(b,c.id,-r.sum,'machine',r.id,r.at,r.ref);
     r.payment=cardName(c.id);
   }
   c.disabled=!!s.frozen;
 }else bankEntry(b,'',s.balance,'opening','Asia Weiluy',now);
 // Legacy card and wallet fields are retained only by the other markets.
 delete s.balance;delete s.card;delete s.frozen;
 save();
}
function bankCheck(b,op,at=Date.now()){
 if(!b?.linked)return 'Link Asia Weiluy first.';
 const {kind,card,amount}=op,c=b.cards[card];
 // Only incoming KHQR and automatic unlink refunds may change the wallet.
 if(!['link','unlink','enable','disable','limits','credit','machine'].includes(kind)||
    (kind==='machine'&&!sampleCards.includes(card))||(kind==='credit'&&card))
   return 'Wallet payments and transfers are unavailable in SAAT.';
 if(kind==='link')return !sampleCards.includes(card)?'Unknown card.':c?.linked?'Card already linked.':'';
 if((card||['unlink','enable','disable','limits'].includes(kind))&&!c?.linked)return 'Card is not linked.';
 if(kind==='unlink'||kind==='enable'||kind==='disable')return '';
 const valid=n=>Number.isSafeInteger(n)&&n>0&&n<=999999999;
 if(kind==='limits')return valid(op.perTap)&&valid(op.daily)&&op.daily>=op.perTap?'':'Daily limit must cover one payment.';
 if(!valid(amount))return 'Enter a positive amount in riel.';
 if(kind==='credit')return '';
 if(c?.disabled)return 'Card disabled. Enable it first.';
 if(kind==='machine'&&card){
   if(amount>c.perTap)return 'Over the per-payment limit.';
   if(spentToday(b,card,at)+amount>c.daily)return 'Over the daily limit.';
   if(amount>c.balance)return 'Insufficient card balance. Top up your card.';
   return '';
 }
 return 'Wallet payments and transfers are unavailable in SAAT.';
}
// A reader debit can only affect the linked card. There is no wallet fallback.
function applyBank(b,op,at=Date.now()){
 const error=bankCheck(b,op,at);
 if(error)return error;
 const {kind,card='',amount,detail,receipt}=op,c=b.cards[card];
 switch(kind){
 case 'link':{
   const position=1+Math.max(0,...activeCards(b).map(x=>x.position||0));
   if(!c)b.cards[card]=makeCard(card);
   else Object.assign(c,{linked:true,disabled:false});
   b.cards[card].position=position;
   break;
 }
 case 'limits':Object.assign(c,{perTap:op.perTap,daily:op.daily});break;
 case 'enable':case 'disable':c.disabled=kind==='disable';break;
 case 'unlink':{
   const value=c.balance;
   if(value){
     bankEntry(b,card,-value,kind,'Asia Weiluy',at);
     bankEntry(b,'',value,kind,cardName(card),at);
   }
   c.linked=false;c.disabled=true;break;
 }
 case 'credit':bankEntry(b,'',amount,kind,detail,at,receipt);break;
 case 'machine':bankEntry(b,card,-amount,kind,detail,at,receipt);break;
 }
 return '';
}
// Retain labels for historical payments and transfers saved before this update.
const bankLabels={opening:'Opening balance',fund:'Card top-up',unlink:'Card balance returned',credit:'KHQR received',send:'Money sent',machine:'Machine usage',scan:'QR payment',order:'SAAT Market',link:'Card linked',disable:'Card disabled',enable:'Card enabled',limits:'Limits updated'};
const bankAmount=n=>money(n);
const bankSigned=n=>(n<0?'−':'+')+bankAmount(Math.abs(n));
let bankHidden=false,bankReview=null;
function bankMask(value){return bankHidden?'•••••• ៛':bankAmount(value)}
function bankLine(row){
 const water=row.kind==='machine'&&waterMachines[row.detail]?.model;
 const title=row.kind==='machine'?stationIdentity(row.detail).name:bankLabels[row.kind];
 const caption=row.kind==='machine'?tr(stations[publicMachines[row.detail]][7]):row.detail;
 const glyph={machine:'Store',credit:'QrCode',send:'Send',scan:'ScanLine',order:'ShoppingBag',fund:'CreditCard',unlink:'Wallet',opening:'Landmark'}[row.kind];
 return btn('awEntry:'+row.id,`${tile(water?.symbol||glyph,water?.color||(row.delta>0?'#008565':'#2367cc'),20)}<span class="grow"><b>${tr(title)}</b><small>${esc(caption)}</small><small>${usageDay(row.at)} · ${usageTime(row.at)}</small></span><strong class="${row.delta>0?'green':''}">${bankHidden?'••••':bankSigned(row.delta)}</strong>`,'row awTx');
}
function bankHistory(id='',full=false){
 const b=s.bank,list=b.log.filter(x=>x.card===id&&(!full||filter==='All'||(filter==='Money in'?x.delta>0:x.delta<0)));
 const head=full?`<div class="awSub">${id?esc(cardLabel(b.cards[id])):'Asia Weiluy · '+b.account}</div><div class="chips">${['All','Money in','Money out'].map(k=>btn('awFilter:'+k,tr(k),filter===k?'selected':'')).join('')}</div>`:
 heading(tr(id?'Card transactions':'Wallet transactions'),list.length?'ledger:'+id:'',tr('View all'));
 return head+`<div class="awRows">${list.length?(full?list:list.slice(0,4)).map(bankLine).join(''):`<p class="awEmpty">${tr('No transactions yet.')}</p>`}</div>`;
}
function awButton(action,glyph,label){
 return btn(action,`<span>${icon(glyph,23)}</span>${tr(label)}`,'awQuick');
}
const awNote=()=>`<p class="note awNote">${tr('Simulation only. No money moves.')}</p>`;
function bankHome(){
 if(country!=='KH')return '';
 const b=s.bank;
 return `<div class="awHome" data-raw>${btn('wallet',icon('Wallet',20)+`<span>Asia Weiluy</span>`,'awOpen')}${b.linked?btn('receive',icon('QrCode',18)+tr('My KHQR'),'awQrLink'):btn('wallet',tr('Link account'),'awQrLink')}</div>`;
}
function bankCardRow(c){
 return btn((c.linked?'cards:':'nfc:')+c.id,`<span class="awMini">${icon('Wifi',16)}</span><span class="grow"><b>${esc(cardLabel(c))}</b><small>${c.purpose?esc(c.purpose)+' · ':''}${tr(!c.linked?'Unlinked':c.disabled?'Disabled':'Active')}</small></span><strong>${bankMask(c.balance)}</strong>${icon('ChevronRight',16)}`,'row awCardRow');
}
function walletCards(){
 const live=activeCards(s.bank);
 return heading(tr('NFC cards'),'awAdd',tr('Link new card'))+
   (live.length?`<div class="box">${live.map(bankCardRow).join('')}</div>`:`<div class="awIntro">${icon('CreditCard',32)}<p>${tr('Link an NFC card to pay at SAAT readers.')}</p></div>`);
}
function setCardDetails(b,id,name,purpose){
 const card=b?.cards[id];
 if(!b?.linked||!card?.linked||typeof name!=='string'||typeof purpose!=='string')return false;
 name=name.trim();purpose=purpose.trim();
 if(name.length>28||purpose.length>60)return false;
 card.nickname=name;card.purpose=purpose;
 return true;
}
function cardFace(c){
 const status=!c.linked?'Unlinked':c.disabled?'Disabled':'Active';
 const label=`<span class="grow"><strong dir="auto">${esc(c.nickname||tr('My card'))}</strong><small dir="auto">${esc(c.purpose||(c.linked?tr('Add a purpose'):''))}</small></span>`;
 return `<section class="awHero awPlastic ${status==='Active'?'':'awOff'}" data-id="${c.id}">
  <div class="between"><b>SAAT <span>NFC</span></b><span class="awLinked">${tr(status)}</span></div>
  ${c.linked?btn('awEdit:'+c.id,label+icon('Pencil',17),'awRename',tr('Edit card details')+' · '+cardLabel(c)):label}
  <div class="awCaption">${tr('Card balance')} ${ib('awHide',bankHidden?'Eye':'EyeOff',tr(bankHidden?'Show balance':'Hide balance'),'awEye')}</div>
  <strong class="awMoney">${bankMask(c.balance)}</strong>
  <div class="between awAccount"><span>Asia Weiluy · •••• ${c.id}</span>${icon('Wifi',25)}</div></section>`;
}
function cardTools(c){
 if(!c)return `<p class="awSub">${tr('Scan the QR on a SAAT NFC card to link it to Asia Weiluy.')}</p>`;
 const spent=spentToday(s.bank,c.id),id=c.id;
 return `<form id="cardDetails" data-id="${id}" hidden>
   <label>${tr('Card name')}<input name="nickname" maxlength="28" autocomplete="off" placeholder="${tr('My card')}" value="${esc(c.nickname||'')}"></label>
   <label>${tr('Purpose')}<input name="purpose" maxlength="60" autocomplete="off" placeholder="${tr('e.g. Water refills')}" value="${esc(c.purpose||'')}"></label>
   <div class="between">${btn('awCancelEdit',tr('Cancel'),'secondary')}<button class="primary">${tr('Save')}</button></div>
  </form>
  <div class="awActions">
  ${awButton('awTopUpInfo:'+id,'CirclePlus','How to top up')}${awButton('awTap:'+id,'SmartphoneNfc','Reader demo')}${awButton('awLimits:'+id,'SlidersHorizontal','Limits')}${awButton('awToggle:'+id,c.disabled?'LockKeyholeOpen':'LockKeyhole',c.disabled?'Enable':'Disable')}</div>
  <div class="awMeter"><div class="between"><b>${tr('Spent today')}</b><span>${bankMask(spent)} / ${bankAmount(c.daily)}</span></div>
  <progress value="${Math.min(c.daily,spent)}" max="${c.daily}"></progress>
  <small>${tr('Per payment')} · ${bankAmount(c.perTap)}</small></div>
  ${bankHistory(id)}${btn('awRemove:'+id,icon('Unplug',18)+tr('Unlink card'),'awRemove')}`;
}
function cardDeck(b){
 const cards=activeCards(b),old=Object.values(b.cards).filter(c=>!c.linked);
 const current=arg==='add'?null:cards.find(c=>c.id===arg)||cards[0];
 return `<div class="awDeck" data-selected="${current?.id||'add'}" role="region" aria-label="${tr('NFC cards')}">
   <div class="awRail">
    <section class="awNew" data-id="add">${btn('awAdd',icon('ScanLine',36)+`<strong>${tr('Link new card')}</strong><small>${tr('Scan QR')}</small>`)}</section>
    ${cards.map(cardFace).join('')}
   </div>
   <div class="awPicker">${ib('awPrev','ChevronLeft',tr('Previous card'))}<div class="awDots">${[null,...cards].map(c=>btn('awSlide:'+(c?.id||'add'),c?'':icon('Plus',16),'awDot',c?cardLabel(c):tr('Show new card option'))).join('')}</div>${ib('awNext','ChevronRight',tr('Next card'))}</div>
   <div class="between awCounter"><span aria-live="polite"></span>${btn('awAdd',icon('ScanLine',17)+tr('Link new card'),'link')}</div>
   <div class="awTools">${cardTools(current)}</div>
  </div>${old.length?heading(tr('Unlinked cards'))+`<div class="box">${old.map(bankCardRow).join('')}</div>`:''}
  ${btn('wallet',tr('Wallet'),'secondary')}`;
}
function mountCardDeck(){
 const root=$('.awDeck');
 if(!root)return;
 const rail=root.querySelector('.awRail'),slides=Array.from(rail.children),dots=root.querySelectorAll('.awDot');
 const prev=root.querySelector('[data-do="awPrev"]'),next=root.querySelector('[data-do="awNext"]');
 let index=slides.findIndex(el=>el.dataset.id===root.dataset.selected);
 function select(i){
   if(!slides[i])return;
   const changed=i!==index;
   index=i;arg=slides[i].dataset.id;
   slides.forEach((el,j)=>{el.inert=j!==i;dots[j].setAttribute('aria-pressed',String(i===j))});
   prev.disabled=!i;next.disabled=i===slides.length-1;
   root.querySelector('.awPicker').hidden=slides.length===1;
   root.querySelector('.awCounter').hidden=i===0;
   root.querySelector('.awCounter span').textContent=i+' / '+(slides.length-1)+' · '+tr(slides.length>2?'Swipe to switch':'Swipe right to add');
   if(changed)root.querySelector('.awTools').innerHTML=cardTools(s.bank.cards[arg]);
 }
 function move(i){
   if(!slides[i])return;
   rail.scrollTo({left:i*rail.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }
 select(index);rail.scrollLeft=index*rail.clientWidth;
 rail.onscroll=()=>{
   const i=Math.round(rail.scrollLeft/rail.clientWidth);
   if(i!==index)select(i);
 };
 root.addEventListener('click',e=>{
   const button=e.target.closest('.awPicker button');if(!button)return;
   e.stopPropagation();
   move(button===prev?index-1:button===next?index+1:Array.from(dots).indexOf(button));
 });
 rail.onkeydown=e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(index+(e.key==='ArrowRight'?1:-1))}
 };
 // Touch uses native horizontal scroll snapping. Allow mouse drags in desktop previews.
 let start=null,dragging=false;
 rail.onpointerdown=e=>{
   if(e.pointerType!=='mouse'||e.button!==0)return;
   dragging=false;start=e.clientX;
 };
 rail.onpointermove=e=>{
   if(start===null||!(e.buttons&1))return;
   if(Math.abs(e.clientX-start)>8&&!dragging){dragging=true;rail.setPointerCapture(e.pointerId)}
 };
 rail.onpointerup=e=>{
   if(start!==null&&dragging&&Math.abs(e.clientX-start)>38)move(index+(e.clientX>start?-1:1));
   start=null;
 };
 rail.onpointercancel=()=>{start=null;dragging=false};
 rail.addEventListener('click',e=>{if(dragging&&e.detail){e.stopPropagation();e.preventDefault()}dragging=false},true);
}
function bankPage(){
 const b=s.bank,c=b.cards[arg],t=tr;
 let body='';
 if(!b.linked){
   body=`<div class="awIntro">${tile('Landmark','#1666ed',28)}<h2>Asia Weiluy</h2><p>${t('Link your account to see your riel balance, transactions and NFC cards in SAAT.')}</p>${primary('awConnect',t('Link account'),'Link2')}</div>`;
 }else if(page==='wallet'){
   body=`<section class="awHero">
    <div class="between"><b>${icon('Landmark',20)} Asia Weiluy</b>${btn('awAccount',icon('BadgeCheck',16)+t('Linked'),'awLinked')}</div>
    <div class="awCaption">${t('Wallet balance')} ${ib('awHide',bankHidden?'Eye':'EyeOff',t(bankHidden?'Show balance':'Hide balance'),'awEye')}</div>
    <strong class="awMoney">${bankMask(b.balance)}</strong>
    <div class="between awAccount"><span>${phone==='demo'?'Dara':t('SAAT customer')} · ${b.account}</span><span>KHR</span></div>
   </section>
   <div class="awActions">${awButton('receive','QrCode','My KHQR')}${awButton('ledger','History','History')}${awButton('cards','CreditCard','Cards')}${awButton('awAccount','UserRound','Account')}</div>
   <p class="note awNote">${t('Wallet payments and transfers are unavailable in SAAT.')}</p>
   ${walletCards()}${bankHistory()}`;
 }else if(page==='cards')body=cardDeck(b);
 else if(page==='ledger')body=bankHistory(arg,true);
 else if(page==='receive'){
   body=`<div class="awReceive">
    <div class="awRed">KHQR <span>${t('Demo')}</span></div>
    <h2>${phone==='demo'?'Dara':t('SAAT customer')}</h2>
    <div>Asia Weiluy · KHR</div><small>${b.account}</small>
    <img src="${demoCodes[b.account]}" alt="${t('My KHQR')}">
    <b>${t('Demo QR only. Banking apps cannot pay this code.')}</b>
   </div><a class="secondary awSave" download="SAAT-demo-KHQR.png" href="${demoCodes[b.account]}">${icon('QrCode',19)}${t('Save demo QR')}</a>
   ${primary('awCredit',t('Simulate incoming payment'),'CirclePlus')}`;
 }else if(page==='nfc'&&c){
   body=cardFace(c)+bankHistory(c.id)+btn('cards',t('NFC cards'),'secondary')+primary('awAdd',t('Link new card'),'ScanLine');
 }
 return `<section class="aw" data-raw>${body}${awNote()}</section>`;
}


function bankSheet(title,body){
 sheet(tr(title),`<div class="awSheet" data-raw>${body}</div>`);
}
function bankPrompt(op,title,detail){
 bankReview={op,b:s.bank,account:key()};
 bankSheet(title,detail+awNote()+primary('awConfirm',tr(title),'CircleCheck')+btn('close',tr('Cancel'),'secondary'));
}
function confirmBank(){
 const review=bankReview;bankReview=null;
 if(!review||review.b!==s.bank||review.account!==key())return;
 const b=s.bank,op=review.op,c=b.cards[op.card];
 if(op.kind==='connect'||op.kind==='disconnect'){
   b.linked=op.kind==='connect';
   record('Asia Weiluy',tr(b.linked?'Linked':'Disconnected'));
   render();return;
 }
 if(op.kind==='unlink'&&c.balance!==op.amount)return toast('Balance changed. Please try again.');
 const error=applyBank(b,op);
 if(error)return toast(error);
 record(bankLabels[op.kind],(op.card?cardName(op.card):'Asia Weiluy')+(op.amount?' · '+money(op.amount):''));
 if(op.kind==='link')go('cards',op.card);
 else if(op.kind==='unlink')go('cards','',true);
 else if(op.kind==='credit')go('wallet','',true);
 else render();
 if(['unlink','credit'].includes(op.kind)){
   bankSheet(bankLabels[op.kind],`<div class="awSuccess">${tile('CircleCheck','#008766',28)}<h2>${money(op.amount)}</h2></div>`+
      usageDetail('Wallet balance',money(b.balance))+(c?usageDetail('Card balance',money(c.balance)):'')+primary('close',tr('Done')));
 }else toast(bankLabels[op.kind]);
}
function cardScanResult(id){
 const b=s.bank;
 if(!b.linked)return go('cards');
 if(b.cards[id]?.linked)return go('cards',id);
 bankPrompt({kind:'link',card:id},'Link card',
  usageDetail('Card',cardName(id))+usageDetail('Asia Weiluy',b.account)+
  `<p>${tr('This card starts at zero. Top up outside SAAT before using it at a reader.')}</p>`);
}
function bankAction(a,id){
 const b=s.bank,c=b.cards[id],t=tr;
 const field=(name,title,value)=>`<label>${t(title)} (៛)<input required inputmode="numeric" type="number" min="1" max="999999999" step="1" name="${name}" value="${value}"></label>`;
 const form=(kind,body)=>`<form id="awForm" data-kind="${kind}" data-card="${id||''}">${body}<button class="primary">${t('Review')}</button></form>`;
 const detail=usageDetail;
 switch(a){
 case 'awConnect':return bankPrompt({kind:'connect'},'Link account',detail('Asia Weiluy',b.account)+`<p>${t('Allow SAAT to show your balance, history and receiving KHQR, and manage your NFC cards.')}</p>`);
 case 'awConfirm':return confirmBank();
 case 'awHide':bankHidden=!bankHidden;return render();
 case 'awAccount':return bankSheet('Asia Weiluy',detail('Linked',b.account)+`<p>${t('Cards belong to your Asia Weiluy account. Each card spends only its own balance.')}</p>`+btn('awDisconnect',t('Disconnect from SAAT'),'secondary'));
 case 'awDisconnect':return bankPrompt({kind:'disconnect'},'Disconnect from SAAT',`<p>${t('Your balances and cards stay with Asia Weiluy. Link again to view them in SAAT.')}</p>`);
 case 'awAdd':return scan('card');
 case 'awEdit':{
   const form=$('#cardDetails');
   if(!form||form.dataset.id!==id||!c?.linked)return;
   form.hidden=false;form.elements.nickname.focus();form.elements.nickname.select();return;
 }
 case 'awCancelEdit':{
   const form=$('#cardDetails');if(form){form.reset();form.hidden=true;$('main').scrollTop=0}return;
 }
 case 'awFilter':filter=id;return render();
 case 'awEntry':{
   const x=b.log.find(e=>e.id===id);if(!x)return;
   return bankSheet(bankLabels[x.kind],`<h2 class="awAmount">${bankSigned(x.delta)}</h2>`+
    detail('Date and time',usageDay(x.at)+' · '+usageTime(x.at))+detail(x.card?'Card':'Wallet',x.card?cardName(x.card):b.account)+
    detail('Details',x.detail)+detail('Balance after',money(x.after))+detail('Reference',x.id)+
    (x.receipt?primary('receipt:'+x.receipt,t('Usage receipt'),'ReceiptText'):primary('close',t('Done'))));
 }
 case 'awTopUpInfo':
   return bankSheet('How to top up',detail('Card',cardName(id))+`<p>${t('Complete your card top-up outside SAAT with Asia Weiluy. SAAT only shows the updated card balance.')}</p>`+primary('close',t('Done')));
 case 'awTap':
   if(!c?.linked||c.disabled)return toast('Card disabled. Enable it first.');
   return bankSheet('SAAT NFC reader',`<p>${esc(cardLabel(c))} · ${money(c.balance)}</p>`+stationCodes.map((code,i)=>{
     if(i===4)return '';
     const state=machineState(code),model=stationIdentity(code);
     const body=tile(model.symbol||'SmartphoneNfc',model.color||'#226bea',21)+`<span class="grow"><b>${t(model.name)}</b><small>${t(stations[i][7])}</small>${machineStatus(state)}</span>`;
     return state.available?btn('awReader:'+code,body+icon('ChevronRight',18),'row'):`<div class="row">${body}</div>`;
   }).join(''));
 case 'awReader':return simulateUsage(id,arg);
 case 'awCredit':return bankSheet('Simulate incoming payment',detail('Asia Weiluy',b.account)+form('credit',field('amount','Amount',20000)));
 case 'awToggle':return bankPrompt({kind:c.disabled?'enable':'disable',card:id},c.disabled?'Enable card':'Disable card',
    detail('Card',cardName(id))+`<p>${t(c.disabled?'This card can pay again within its limits.':'Block reader payments. The card keeps its balance.')}</p>`);
 case 'awLimits':return bankSheet('Spending limits',detail('Card',cardName(id))+form('limits',field('perTap','Per payment',c.perTap)+field('daily','Daily limit',c.daily)+`<small>${t('Daily spending resets at midnight in Cambodia.')}</small>`));
 case 'awRemove':return bankPrompt({kind:'unlink',card:id,amount:c.balance},'Unlink card',
    detail('Card',cardName(id))+detail('Return to wallet',money(c.balance))+detail('New wallet balance',money(b.balance+c.balance))+
    `<p>${t('All remaining funds return to your wallet. The card stops working and its history stays available.')}</p>`);
 }
}
function bankForm(el,f){
 if(!dlg.open||el!==dlg.querySelector('#awForm'))return;
 const kind=el.dataset.kind,id=el.dataset.card;
 if(!['limits','credit'].includes(kind))return;
 const op={kind,card:id,amount:Number(f.amount),detail:'Sokha · KHQR'};
 if(kind==='limits')Object.assign(op,{perTap:Number(f.perTap),daily:Number(f.daily)});
 const error=bankCheck(s.bank,op);
 if(error)return fail(error);
 const title=kind==='limits'?'Save limits':'Confirm receipt';
 const body=kind==='limits'?usageDetail('Card',cardName(id))+usageDetail('Per payment',money(op.perTap))+usageDetail('Daily limit',money(op.daily)):
   usageDetail('From',op.detail)+usageDetail('Amount',money(op.amount))+
   usageDetail('New wallet balance',money(s.bank.balance+op.amount));
 bankPrompt(op,title,body);
}
function machinePaymentOptions(){
 const b=s.bank;
 if(country!=='KH'||!b?.linked)return '';
 const cards=activeCards(b).filter(c=>!c.disabled);
 return `<label>${tr('Payment')}<select name="paySource">
  <option value="">${tr('External KHQR')}</option>
  ${cards.map(c=>`<option value="${c.id}">${tr('Reader demo')} · ${esc(cardLabel(c))} · ${money(c.balance)}</option>`).join('')}
 </select></label>`;
}


// Cambodia-only language entries.
for(const line of `My KHQR|KHQR របស់ខ្ញុំ
Link new card|ភ្ជាប់កាតថ្មី
My card|កាតរបស់ខ្ញុំ
Edit card details|កែព័ត៌មានកាត
Card name|ឈ្មោះកាត
Purpose|គោលបំណង
Add a purpose|បន្ថែមគោលបំណង
e.g. Water refills|ឧ. ចាក់ទឹក
Save|រក្សាទុក
Card details saved|បានរក្សាទុកព័ត៌មានកាត
Previous card|កាតមុន
Next card|កាតបន្ទាប់
Show new card option|បង្ហាញជម្រើសភ្ជាប់កាតថ្មី
Swipe right to add|អូសទៅស្តាំដើម្បីបន្ថែម
Swipe to switch|អូសដើម្បីប្តូរកាត
History|ប្រវត្តិ
Account|គណនី
How to top up|របៀបបញ្ចូលប្រាក់
Reader demo|សាកល្បងឧបករណ៍អានកាត
Complete your card top-up outside SAAT with Asia Weiluy. SAAT only shows the updated card balance.|សូមបញ្ចូលប្រាក់ទៅកាតតាម Asia Weiluy នៅក្រៅកម្មវិធី SAAT។ SAAT បង្ហាញតែសមតុល្យកាតដែលបានធ្វើបច្ចុប្បន្នភាព។
Wallet payments and transfers are unavailable in SAAT.|មិនអាចទូទាត់ ឬផ្ទេរប្រាក់ពីកាបូបលុយក្នុងកម្មវិធី SAAT បានទេ។
Scan a device, machine, card or account QR|ស្កេន QR ឧបករណ៍ ម៉ាស៊ីន កាត ឬគណនី
Use an external banking app for payment QR codes.|សូមប្រើកម្មវិធីធនាគារផ្សេងសម្រាប់ស្កេន QR ទូទាត់ប្រាក់។
Simulate external payment|សាកល្បងការទូទាត់ពីខាងក្រៅ
Cards belong to your Asia Weiluy account. Each card spends only its own balance.|កាតភ្ជាប់នឹងគណនី Asia Weiluy របស់អ្នក។ កាតនីមួយៗអាចចាយបានតែសមតុល្យរបស់វាប៉ុណ្ណោះ។
Link Asia Weiluy first.|សូមភ្ជាប់គណនី Asia Weiluy ជាមុន។
Link account|ភ្ជាប់គណនី
Link your account to see your riel balance, transactions and NFC cards in SAAT.|ភ្ជាប់គណនីរបស់អ្នក ដើម្បីមើលសមតុល្យប្រាក់រៀល ប្រតិបត្តិការ និងកាត NFC ក្នុង SAAT។
Allow SAAT to show your balance, history and receiving KHQR, and manage your NFC cards.|អនុញ្ញាតឱ្យ SAAT បង្ហាញសមតុល្យ ប្រវត្តិប្រតិបត្តិការ និង KHQR សម្រាប់ទទួលប្រាក់ ព្រមទាំងគ្រប់គ្រងកាត NFC របស់អ្នក។
Linked|បានភ្ជាប់
Disconnect from SAAT|ផ្តាច់ពី SAAT
Your balances and cards stay with Asia Weiluy. Link again to view them in SAAT.|សមតុល្យ និងកាតរបស់អ្នកនៅតែមានក្នុង Asia Weiluy។ ភ្ជាប់ម្តងទៀតដើម្បីមើលក្នុង SAAT។
Show balance|បង្ហាញសមតុល្យ
Hide balance|លាក់សមតុល្យ
Money sent|បានផ្ទេរប្រាក់
Review|ពិនិត្យ
From|ពី
To|ទៅ
Cancel|បោះបង់
Details|ព័ត៌មានលម្អិត
Reference|លេខយោង
Balance after|សមតុល្យក្រោយប្រតិបត្តិការ
Money in|ប្រាក់ចូល
Money out|ប្រាក់ចេញ
Opening balance|សមតុល្យដើម
Wallet transactions|ប្រតិបត្តិការកាបូបលុយ
No transactions yet.|មិនទាន់មានប្រតិបត្តិការទេ។
Enter a positive amount in riel.|សូមបញ្ចូលចំនួនប្រាក់រៀលលើសពីសូន្យ។
KHQR received|បានទទួលប្រាក់តាម KHQR
External KHQR|KHQR ពីធនាគារផ្សេង
QR payment|ទូទាត់តាម QR
Save demo QR|រក្សាទុក QR សាកល្បង
Demo QR only. Banking apps cannot pay this code.|QR សម្រាប់សាកល្បងប៉ុណ្ណោះ។ កម្មវិធីធនាគារមិនអាចបង់ប្រាក់តាមកូដនេះទេ។
Simulation only. No money moves.|សម្រាប់សាកល្បងប៉ុណ្ណោះ។ គ្មានការផ្ទេរប្រាក់ពិតទេ។
Simulate incoming payment|សាកល្បងទទួលប្រាក់
Confirm receipt|បញ្ជាក់ការទទួលប្រាក់
NFC cards|កាត NFC
NFC card|កាត NFC
Link card|ភ្ជាប់កាត
Card linked|បានភ្ជាប់កាត
Unknown card.|មិនស្គាល់កាតនេះទេ។
Card already linked.|កាតនេះបានភ្ជាប់រួចហើយ។
Card is not linked.|កាតនេះមិនទាន់បានភ្ជាប់ទេ។
Link an NFC card to pay at SAAT readers.|ភ្ជាប់កាត NFC ដើម្បីបង់ប្រាក់តាមឧបករណ៍អានកាត SAAT។
Scan the QR on a SAAT NFC card to link it to Asia Weiluy.|ស្កេន QR លើកាត SAAT NFC ដើម្បីភ្ជាប់ទៅគណនី Asia Weiluy។
Try a sample card|សាកល្បងកាតគំរូ
Read sample QR|អាន QR គំរូ
This card starts at zero. Top up outside SAAT before using it at a reader.|សមតុល្យដំបូងនៃកាតនេះគឺសូន្យ។ សូមបញ្ចូលប្រាក់នៅក្រៅកម្មវិធី SAAT មុនពេលប្រើកាតនៅឧបករណ៍អានកាត។
Card transactions|ប្រតិបត្តិការកាត
Top up|បញ្ចូលប្រាក់
Card top-up|បញ្ចូលប្រាក់កាត
New wallet balance|សមតុល្យកាបូបថ្មី
Insufficient card balance. Top up your card.|សមតុល្យកាតមិនគ្រប់គ្រាន់។ សូមបញ្ចូលប្រាក់ទៅកាត។
SAAT NFC reader|ឧបករណ៍អានកាត SAAT NFC
At a SAAT reader, only this card balance is used.|ការបង់ប្រាក់តាមឧបករណ៍អានកាត SAAT កាត់ប្រាក់តែពីកាតនេះប៉ុណ្ណោះ។
Limits|កម្រិត
Spending limits|កម្រិតចំណាយ
Daily limit|កម្រិតប្រចាំថ្ងៃ
Per payment|ក្នុងមួយប្រតិបត្តិការ
Daily limit must cover one payment.|កម្រិតប្រចាំថ្ងៃត្រូវធំជាង ឬស្មើកម្រិតក្នុងមួយប្រតិបត្តិការ។
Daily spending resets at midnight in Cambodia.|ការចំណាយប្រចាំថ្ងៃចាប់ផ្តើមរាប់ឡើងវិញនៅពាក់កណ្តាលអធ្រាត្រ ម៉ោងកម្ពុជា។
Save limits|រក្សាទុកកម្រិត
Limits updated|បានកែប្រែកម្រិត
Over the per-payment limit.|លើសកម្រិតក្នុងមួយប្រតិបត្តិការ។
Over the daily limit.|លើសកម្រិតប្រចាំថ្ងៃ។
Spent today|ចំណាយថ្ងៃនេះ
Disable|ផ្អាក
Enable|បើក
Disabled|បានផ្អាក
Disable card|ផ្អាកកាត
Enable card|បើកកាតឡើងវិញ
Card disabled|បានផ្អាកកាត
Card enabled|បានបើកកាត
Card disabled. Enable it first.|កាតត្រូវបានផ្អាក។ សូមបើកកាតជាមុន។
Block reader payments. The card keeps its balance.|ផ្អាកការទូទាត់តាមឧបករណ៍អានកាត។ សមតុល្យនៅតែមានក្នុងកាត។
This card can pay again within its limits.|កាតនេះអាចទូទាត់ម្តងទៀតតាមកម្រិតដែលបានកំណត់។
Unlink card|ផ្តាច់កាត
Unlinked|បានផ្តាច់
Unlinked cards|កាតដែលបានផ្តាច់
Return to wallet|ផ្ទេរចូលកាបូបវិញ
Card balance returned|បានផ្ទេរសមតុល្យកាតចូលកាបូបវិញ
All remaining funds return to your wallet. The card stops working and its history stays available.|សមតុល្យទាំងអស់នឹងត្រឡប់ទៅកាបូបរបស់អ្នក។ កាតនឹងឈប់ដំណើរការ ហើយអ្នកនៅតែអាចមើលប្រវត្តិបាន។
Balance changed. Please try again.|សមតុល្យបានផ្លាស់ប្ដូរ។ សូមព្យាយាមម្តងទៀត។`.split('\n')){
 const [label,km]=line.split('|');
 if(!translations.has(label))translations.set(label,{km});
}
