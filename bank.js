'use strict';
// Cambodia demo only. No bank credentials, network requests or live NFC commands.
const sampleCards=['8302','4618','5724'];
const bankPages=['wallet','cards','nfc','ledger','receive'];
const activeCards=b=>Object.values(b.cards).filter(c=>c.linked);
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
 case 'link':
   if(!c)b.cards[card]=makeCard(card);
   else Object.assign(c,{linked:true,disabled:false});
   break;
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
 const title=row.kind==='machine'?stations[publicMachines[row.detail]][0]:bankLabels[row.kind];
 const caption=row.kind==='machine'?tr(stations[publicMachines[row.detail]][7]):row.detail;
 const glyph={machine:'Store',credit:'QrCode',send:'Send',scan:'ScanLine',order:'ShoppingBag',fund:'CreditCard',unlink:'Wallet',opening:'Landmark'}[row.kind];
 return btn('awEntry:'+row.id,`${tile(glyph,row.delta>0?'#008565':'#2367cc',20)}<span class="grow"><b>${tr(title)}</b><small>${esc(caption)}</small><small>${usageDay(row.at)} · ${usageTime(row.at)}</small></span><strong class="${row.delta>0?'green':''}">${bankHidden?'••••':bankSigned(row.delta)}</strong>`,'row awTx');
}
function bankHistory(id='',full=false){
 const b=s.bank,list=b.log.filter(x=>x.card===id&&(!full||filter==='All'||(filter==='Money in'?x.delta>0:x.delta<0)));
 const head=full?`<div class="awSub">${id?cardName(id):'Asia Weiluy · '+b.account}</div><div class="chips">${['All','Money in','Money out'].map(k=>btn('awFilter:'+k,tr(k),filter===k?'selected':'')).join('')}</div>`:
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
 return btn('nfc:'+c.id,`<span class="awMini">${icon('Wifi',16)}</span><span class="grow"><b>${cardName(c.id)}</b><small>${tr(!c.linked?'Unlinked':c.disabled?'Disabled':'Active')}</small></span><strong>${bankMask(c.balance)}</strong>${icon('ChevronRight',16)}`,'row awCardRow');
}
function cardList(compact=false){
 const b=s.bank,live=activeCards(b),old=Object.values(b.cards).filter(c=>!c.linked);
 return (compact?heading(tr('NFC cards'),'awAdd',tr('Link card')):'')+
   (live.length?`<div class="box">${live.map(bankCardRow).join('')}</div>`:`<div class="awIntro">${icon('CreditCard',32)}<p>${tr('Link an NFC card to pay at SAAT readers.')}</p></div>`)+
   (!compact?primary('awAdd',tr('Link card'),'ScanLine')+`<p class="note">${tr('Cards belong to your Asia Weiluy account. Each card spends only its own balance.')}</p>`+
   (old.length?heading(tr('Unlinked cards'))+`<div class="box">${old.map(bankCardRow).join('')}</div>`:'')+btn('wallet',tr('Wallet'),'secondary'):'');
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
   ${cardList(true)}${bankHistory()}`;
 }else if(page==='cards')body=cardList();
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
   const spent=spentToday(b,arg),status=!c.linked?'Unlinked':c.disabled?'Disabled':'Active';
   body=`<section class="awHero awPlastic ${status==='Active'?'':'awOff'}">
   <div class="between"><b>SAAT <span>NFC</span></b><span class="awLinked">${t(status)}</span></div>
   <div class="awCaption">${t('Card balance')}${ib('awHide',bankHidden?'Eye':'EyeOff',t(bankHidden?'Show balance':'Hide balance'),'awEye')}</div>
   <strong class="awMoney">${bankMask(c.balance)}</strong>
   <div class="between awAccount"><span>Asia Weiluy · •••• ${c.id}</span>${icon('Wifi',25)}</div></section>`;
   if(c.linked)body+=`<div class="awActions">
   ${awButton('awTopUpInfo:'+arg,'CirclePlus','How to top up')}${awButton('awTap:'+arg,'SmartphoneNfc','Reader demo')}${awButton('awLimits:'+arg,'SlidersHorizontal','Limits')}${awButton('awToggle:'+arg,c.disabled?'LockKeyholeOpen':'LockKeyhole',c.disabled?'Enable':'Disable')}</div>
   <div class="awMeter"><div class="between"><b>${t('Spent today')}</b><span>${bankMask(spent)} / ${bankAmount(c.daily)}</span></div>
   <progress value="${Math.min(c.daily,spent)}" max="${c.daily}"></progress>
   <small>${t('Per payment')} · ${bankAmount(c.perTap)}</small></div>
   <p class="note">${t('At a SAAT reader, only this card balance is used.')}</p>`;
   body+=bankHistory(arg)+btn('cards',t('NFC cards'),'secondary')+
     (c.linked?btn('awRemove:'+arg,icon('Unplug',18)+t('Unlink card'),'awRemove'):primary('awAdd',t('Link card'),'ScanLine'));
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
 if(op.kind==='link')go('nfc',op.card);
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
 if(b.cards[id]?.linked)return go('nfc',id);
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
 case 'awAdd':{
   const choices=sampleCards.filter(x=>!b.cards[x]?.linked);
   return bankSheet('Link card',`<p>${t('Scan the QR on a SAAT NFC card to link it to Asia Weiluy.')}</p>${primary('scan',t('Scan QR'),'ScanLine')}`+
     (choices.length?`<h3>${t('Try a sample card')}</h3>${choices.map(x=>btn('awSample:'+x,`<img width="62" height="62" src="${demoCodes[x]}" alt=""><span class="grow"><b>${cardName(x)}</b><small>${t('Read sample QR')}</small></span>${icon('ScanLine')}`,'row')).join('')}`:''));
 }
 case 'awSample':return readSampleCard(id);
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
   return bankSheet('SAAT NFC reader',`<p>${cardName(id)} · ${money(c.balance)}</p>`+stationCodes.map((code,i)=>i===4?'':item('awReader:'+code,'SmartphoneNfc',t(stations[i][0]),t(stations[i][7]))).join(''));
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
async function readSampleCard(id){
 const b=s.bank,account=key();
 try{
   const image=new Image();image.src=demoCodes[id];await image.decode();
   const result=resolveQR(await decodeQR(image,qrReader()),s,country);
   if(s.bank!==b||key()!==account||!['nfc','wallet','cards'].includes(page)||dlg.open)return;
   if(result.kind==='card'&&result.id===id)return cardScanResult(result.id);
 }catch{}
 toast('Unknown card.');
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
  ${cards.map(c=>`<option value="${c.id}">${tr('Reader demo')} · ${cardName(c.id)} · ${money(c.balance)}</option>`).join('')}
 </select></label>`;
}


// Cambodia-only language entries.
for(const line of `My KHQR|KHQR របស់ខ្ញុំ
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
