'use strict';
// The shared demo book stores opaque member keys, never phone numbers,
// addresses or login details. Each country has an independent network.
const refSamples={A:'demo',B:'demo2',C:'demo3',D:'012345678',E:'demo4',F:'demo5',G:'demo6'};
const refMemory={},refGuests={};
const refStorage=()=> 'saat.market.referral.v1.'+country;
// Version 2 moves sample branches into the same editable parent map as
// checkouts. Seed once, never recreate a deleted relationship on reload.
function refUpgrade(b){
 if(b.version===2)return b;
 if(!b.parents.E&&!Object.hasOwn(b.revisions,'E'))b.parents.E='D';
 for(const [parent,children] of Object.entries(refDemo().branches)){
  for(const child of children)b.parents[child]=parent;
 }
 b.detached={};b.exits={};b.version=2;
 // Apply the same rule to a voluntary disconnect saved by the older demo.
 for(const id of Object.keys(b.revisions)){
  if(!b.parents[id]&&refChildren(b,id).length)refDetachTeam(b,id,null);
 }
 return b;
}
const refSeed=()=>refUpgrade({parents:{B:'C',E:'D'},revisions:{},sales:[]});
const refUid=()=>crypto.randomUUID().replaceAll('-','').toUpperCase();
function refBook(){
 const key=refStorage();
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved?.parents&&saved.revisions&&Array.isArray(saved.sales)){
   return refUpgrade(saved);
  }
 }catch{}
 return refMemory[key]||refSeed();
}
function refStore(b){
 const key=refStorage();refMemory[key]=b;
 try{localStorage.setItem(key,JSON.stringify(b))}
 catch{toast('Temporary session. Changes may disappear on reload.')}
}
function refMe(){
 const sample=Object.keys(refSamples).find(k=>refSamples[k]===phone);
 if(sample)return sample;
 const id=key();
 if(!refGuests[id])refGuests[id]='X'+refUid().slice(0,8);
 return refGuests[id];
}
// A member detached by someone else keeps their team and their own
// coupon. Only a live parent link grants an automatic buyer discount.
function refCode(id,b=refBook()){
 if(!id||(!b.parents[id]&&!b.detached[id]))return '';
 return Object.hasOwn(refSamples,id)?'SAAT'+id+'5':id;
}
function refName(id){
 if((id?.startsWith('F')||id==='G')&&refDemo().names[id])return refDemo().names[id];
 const guest=Object.entries(refGuests).find(([,v])=>v===id)?.[0];
 return member(refSamples[id]||guest?.split('.').at(-1))?.[1]||tr('SAAT customer');
}
function refLookup(input,b=refBook()){
 const value=String(input||'').trim().toUpperCase();
 if(!value)return;
 const current='saat.customer.v1.'+country+'.';
 const ids=Object.keys(refSamples).concat(Object.entries(refGuests).filter(([k])=>k.startsWith(current)).map(([,v])=>v));
 return ids.find(id=>refCode(id,b)===value);
}
function refProblem(b,me,parent){
 if(!parent)return 'Coupon not found';
 if(parent===me)return 'You cannot use your own coupon.';
 if(b.parents[me]!==parent&&!refCode(parent,b))return 'Coupon not found';
 const path=new Set([me]);
 for(let p=parent;p;p=b.parents[p]){
  if(path.has(p))return 'This would create a referral loop.';
  path.add(p);
 }
 return '';
}
const refAmount=(n,rate)=>Math.round(n*rate/100);
function refTerms(subtotal,b=refBook(),useDraft=true){
 const me=refMe(),linked=b.parents[me],proposal=s.coupon||referral?.code;
 const validDraft=useDraft&&(s.couponRevision??0)===(b.revisions[me]||0);
 const parent=linked||(validDraft&&refLookup(proposal,b));
 if(!parent||refProblem(b,me,parent))return {discount:0,ref:'',reward:null};
 return {discount:refAmount(subtotal,5),ref:refCode(parent,b),
  reward:{buyer:me,direct:parent,issuerExit:b.exits[parent]?.serial||0,second:b.parents[parent]||'',revision:b.revisions[me]||0,auto:!!linked}};
}
function refClear(){
 delete s.coupon;delete s.couponRevision;referral=null;refCleanLink();
}
function refCleanLink(){
 if(params.has('ref')){
  try{
   const u=new URL(location.href);u.searchParams.delete('ref');u.searchParams.delete('product');
   history.replaceState(null,'',u);
  }catch{}
 }
}
function refApply(code){
 const b=refBook(),me=refMe(),id=refLookup(code);
 if(b.parents[me])return render();
 const error=refProblem(b,me,id);
 if(error)return fail(error);
 refClear();s.coupon=refCode(id);s.couponRevision=b.revisions[me]||0;
 save();render();
}
function refResetConnection(){
 const b=refBook(),me=refMe();
 // Profile reset must not undo another member's disconnect or restore
 // a former team by re-seeding the shared demo.
 if(b.parents[me]&&b.parents[me]!==refSeed().parents[me])refUnlink(b,me);
 b.revisions[me]=(b.revisions[me]||0)+1;
 refStore(b);refClear();
}
function refDetachTeam(b,me,at){
 const direct=refChildren(b,me);
 for(const id of direct){
  delete b.parents[id];
  b.revisions[id]=(b.revisions[id]||0)+1;
  b.detached[id]={by:me,at,read:false};
 }
 return direct;
}
function refUnlink(b,me){
 const was=b.parents[me];
 if(!was)return;
 const at=new Date().toISOString(),direct=refDetachTeam(b,me,at);
 delete b.parents[me];delete b.detached[me];
 b.revisions[me]=(b.revisions[me]||0)+1;
 b.exits[me]={at,was,count:direct.length,serial:(b.exits[me]?.serial||0)+1};
}
function refDisconnect(expected){
 const b=refBook(),me=refMe();
 if(!b.parents[me])return render();
 if(expected&&expected!==refImpactKey(b,me))return refReview();
 refUnlink(b,me);
 refStore(b);refClear();save();render();toast('Disconnected');
}
function refRequote(o,b){
 const r=o.reward,me=refMe();
 if(o.step!==0||!r||r.buyer!==me||b.sales.some(x=>x.id===o.rewardId))return false;
 const changed=(b.revisions[me]||0)!==r.revision||
  (b.parents[me]&&b.parents[me]!==r.direct)||
  (r.issuerExit??0)!==(b.exits[r.direct]?.serial||0)||refProblem(b,me,r.direct);
 if(!changed)return false;
 // An old payment must not claim an unrelated coupon from the current cart.
 Object.assign(o,refTerms(o.subtotal,b,false),{couponUpdated:true});
 return true;
}
function refRefreshOrders(){
 if(!s.orders.some(o=>o.step===0&&o.reward))return;
 const b=refBook();
 let changed=false;
 for(const o of s.orders)if(refRequote(o,b))changed=true;
 if(changed)save();
}
// Bind on the first successful payment. Unpaid orders must never silently
// reconnect a member who disconnected or switched to a different referrer.
function refPayment(o){
 if(!o.reward)return true;
 const b=refBook(),me=refMe(),r=o.reward;
 if(r.buyer!==me)return false;
 const sale=b.sales.find(x=>x.id===o.rewardId);
 if(sale){
  // A delivery re-quote reopens the existing sale, preserving its attribution.
  if(!sale.paid){sale.paid=true;sale.at=new Date().toISOString();refStore(b)}
  return true;
 }
 if(refRequote(o,b)){
  save();render();
  sheet('Coupon updated','<p>Your connection changed. Review the updated total before paying.</p><h2>'+shopTotal(o)+'</h2>'+primary('close','Review order'));
  return false;
 }
 b.parents[me]=r.direct;delete b.detached[me];
 r.second=b.parents[r.direct]||'';
 b.sales.unshift({id:o.rewardId,order:o.id,buyer:me,direct:r.direct,second:r.second,subtotal:o.subtotal,
  currency:o.currency,paid:true,at:new Date().toISOString()});
 refStore(b);
 return true;
}
function refSuspend(o){
 if(!o.rewardId)return;
 const b=refBook(),sale=b.sales.find(x=>x.id===o.rewardId);
 if(sale){sale.paid=false;refStore(b)}
}
function refLedger(b,me){
 const sales=(me==='E'||me==='F')?[...b.sales,...refDemo().sales].sort((x,y)=>y.at.localeCompare(x.at)):b.sales;
 return sales.filter(x=>x.paid&&(x.direct===me||x.second===me)).map(x=>{
  const rate=x.direct===me?10:5;
  return {...x,rate,amount:refAmount(x.subtotal,rate)};
 });
}
function refChildren(b,id){
 return Object.keys(b.parents).filter(k=>b.parents[k]===id);
}
function refFormat(id){
 return `<span data-raw>${refSamples[id]?id+' · ':''}${esc(refName(id))}</span>`;
}
function refAvatar(id){
 return `<span class="refAvatar ref${refSamples[id]?id:'X'}" data-raw>${refSamples[id]?id:esc(refName(id)[0])}</span>`;
}
function refAccountButton(){
 const me=refMe();
 return btn('refSwitch',refAvatar(me)+`<b data-raw>${esc(refName(me))}</b><span>Switch demo user</span>${icon('ChevronDown',16)}`,'refSwitch');
}
function refSwitch(){
 const b=refBook(),me=refMe();
 sheet('Switch demo user',Object.entries(refSamples).map(([id,num])=>{
  const p=b.parents[id];
  return btn('refVisit:'+id,refAvatar(id)+`<span class="grow"><b data-raw>${esc(refName(id))}</b>
   <small>${b.detached[id]?tr('No referrer'):id==='E'&&p?tr('Sample network'):p?tr('Connected to')+' '+refFormat(p):tr('Not connected')}</small></span><span class="refKey">${refCode(id,b)}</span>${me===id?icon('Check',17):''}`,'row');
 }).join(''));
}
function refMarket(){
 const b=refBook(),me=refMe(),p=b.parents[me],pending=refTerms(0,b).ref;
 return btn('refer',tile('Ticket','#1367cc',21)+`<span class="grow"><b>Refer & earn</b><small>${p?tr('Automatic discount')+' · 5% · '+refFormat(p):pending?tr('Coupon applied')+' · '+pending:b.detached[me]?tr('5% discount paused. Your team and coupon stay active.'):tr('Use a coupon at checkout to connect.')}</small></span>${icon('ChevronRight',17)}`,'refMarket');
}
function refCoupon(q){
 const r=q.reward;
 if(r)return `<div class="refCoupon active"><div class="shopLine">${icon('BadgeCheck',23)}
 <span class="grow"><b>${tr(r.auto?'Automatic discount':'Coupon applied')} · 5%</b><small>${q.ref?q.ref+' · ':''}${refFormat(r.direct)}</small></span>
 ${r.auto?btn('refer','Manage','link'):ib('refRemove','X','Remove coupon')}</div>
 ${r.auto?'':'<small>Paying connects you for 5% off future orders.</small>'}</div>`;
 const b=refBook(),me=refMe();
 const suggested=Object.keys(refSamples).find(id=>!refProblem(b,me,id));
 const hint=suggested?btn('refExample:'+suggested,tr('Try coupon')+' '+refCode(suggested,b),'link'):'';
 return (b.detached[me]?refNotice():'')+`<form id="refCoupon" class="refCoupon"><div class="shopLine"><label for="refInput">${icon('Ticket',19)}Coupon code</label>${hint}</div>
 <div class="refInput"><input id="refInput" name="coupon" placeholder="Enter coupon" autocomplete="off" autocapitalize="characters" maxlength="16" required>
 <button type="submit">Apply</button></div><small>Save 5% on goods and connect after payment.</small></form>`;
}
function refTree(b,me,list=refLedger(b,me)){
 if(me==='E'&&refChildren(b,me).length)return refLargeTree(b,me,list);
 const direct=refChildren(b,me);
 const count=direct.reduce((n,p)=>n+refChildren(b,p).length,0);
 const row=(id,rate)=>`<div class="refMember">${refAvatar(id)}<span class="grow"><b data-raw>${esc(refName(id))}</b><small>${rate===10?'Direct':'Second level'}</small></span><strong>${rate}%</strong></div>`;
 return `<div class="refStats"><span>${direct.length} · ${tr('Direct')}</span><span>${count} · ${tr('Second level')}</span></div>`+
 (direct.length?direct.map(p=>`<div class="refBranch">${row(p,10)}${refChildren(b,p).map(k=>`<div class="refChild">${row(k,5)}</div>`).join('')}</div>`).join(''):
 me==='E'?'<div class="refEmpty"><small>No active referrals</small></div>':
 btn('refVisit:E',icon('UsersRound',22)+`<span class="grow"><b>View sample network</b><small>${refChildren(b,'E').length} ${tr('Direct')} · ${refChildren(b,'E').reduce((n,h)=>n+refChildren(b,h).length,0)} ${tr('Second level')}</small></span>`+icon('ChevronRight',17),'refExample'));
}
function refEarnings(list){
 if(!list.length)return '<div class="refEmpty">'+icon('ReceiptText',26)+'<small>Rewards appear after payment.</small></div>';
 return list.map(x=>`<div class="refMember">${refAvatar(x.buyer)}<div class="grow"><b data-raw>${esc(refName(x.buyer))}</b>
 <small>${esc(x.order)} · ${tr(x.rate===10?'Direct':'Second level')}</small>
 <small>${shopDate(x.at)}</small></div><div class="refCredit"><strong>+${shopMoney(x.amount,x.currency)}</strong>
 <small>${x.rate}% × ${shopMoney(x.subtotal,x.currency)}</small></div></div>`).join('');
}
function referrals(){
 const b=refBook(),me=refMe(),p=b.parents[me],list=refLedger(b,me);
 const balances={[shopCurrency()]:0};
 for(const row of list)balances[row.currency]=(balances[row.currency]||0)+row.amount;
 const tab=arg==='earnings',eligible=!!refCode(me,b);
 if(b.detached[me]&&!b.detached[me].read){b.detached[me].read=true;refStore(b)}
 return refAccountButton()+`<section class="refHero"><div class="shopLine"><span>Referral balance</span>${ib('refRules','CircleHelp','How it works','refHelp')}</div>
 ${Object.entries(balances).sort((a,b)=>(!a[1])-(!b[1])).map(([c,n],i)=>`<div class="${i?'refOther':'refAmount'}">${shopMoney(n,c)}</div>`).join('')}
 <div class="refSplit"><span>${tr('Direct')} <b>10%</b></span><span>${tr('Second level')} <b>5%</b></span></div>
 ${eligible?`<div class="refTicket"><div class="grow"><small>Your coupon</small><b data-raw>${refCode(me,b)}</b></div>
 ${ib('refCopy','Copy','Copy coupon','refCopy')}${btn('refShare',icon('Share2',17)+'Share','refShare')}</div>`:`<div class="refLocked">${icon('LockKeyhole',19)}<span>Connect to unlock your own coupon.</span></div>`}</section>
 ${refConnection(b,me)}
 <section class="box refPanel"><div class="refTabs">${btn('refTab:network','My network',tab?'':'on')}${btn('refTab:earnings','Earnings',tab?'on':'')}</div>${tab?refEarnings(list):refTree(b,me,list)}</section>
 ${primary('refTry',count()?'Checkout':'Try checkout · Water filter','ShoppingCart')}
 ${eligible?btn('refProducts','Refer a product','secondary'):''}
 <p class="note">Demo rewards stay in this browser. No cash payout.</p>`;
}
function refRules(){
 const example=shopUnit(100000,shopCurrency());
 sheet('How it works',`<p>${tr('Goods subtotal')} · <b>${shopMoney(example)}</b></p>`+
 [['A','Buyer saves',5],['B','Direct',10],['C','Second level',5]].map(([id,t,r])=>`<div class="row">${refAvatar(id)}<span class="grow">${tr(t)} · ${r}%</span><b>${shopMoney(refAmount(example,r))}</b></div>`).join('')+
 '<p>Rewards use the goods subtotal before discounts. Delivery is excluded.</p><p>Payment connects the buyer and credits both levels. Disconnecting affects future orders only.</p>'+primary('close','Done'));
}
function share(i){
 const coupon=refCode(refMe());
 if(!coupon)return toast('Connect to unlock your own coupon.');
 const url=new URL(location.href);url.search='';url.hash='';
 url.searchParams.set('market',country);url.searchParams.set('lang',lang);
 if(i!==undefined)url.searchParams.set('product',i);
 url.searchParams.set('ref',coupon);
 sheet(i===undefined?'Share coupon':'Refer '+goods[i][0],`<p>Give 5% off and earn 10%</p><div class="refShareKey">${coupon}</div>
 <label>${i===undefined?'Coupon link':'Product link'}<input readonly id="refUrl" value="${esc(url.href)}"></label>${primary('refLink','Copy link','Copy')}${btn('refCopy','Copy coupon','secondary')}`);
}
async function refCopy(value){
 if(!refCode(refMe())||!value)return toast('Connect to unlock your own coupon.');
 try{await navigator.clipboard.writeText(value);toast('Copied')}
 catch{sheet('Copy',`<input readonly value="${esc(value)}">`)}
}
function refAction(a,id){
 if(['refProducts','refShare','refCopy','refLink'].includes(a)&&!refCode(refMe()))return toast('Connect to unlock your own coupon.');
 switch(a){
  case 'refSwitch':return refSwitch();
  case 'refVisit':
   if(!Object.hasOwn(refSamples,id))return;
   referral=null;enter(refSamples[id]);return go('refer');
  case 'refTab':arg=id;return render();
  case 'refRules':return refRules();
  case 'refProducts':return sheet('Choose a product',goods.map(([name,pic,price],i)=>btn('share:'+i,`${img(pic)}<span class="grow"><b>${name}</b><small>${shopPrice(price)}</small></span>${icon('Share2',18)}`,'row')).join(''));
  case 'refCopy':return refCopy(refCode(refMe()));
  case 'refLink':return refCopy($('#refUrl').value);
  case 'refShare':return share();
  case 'refTry':if(!count()){s.cart[0]=1;save()}return go('checkout');
  case 'refExample':return refApply(refCode(id));
  case 'refRemove':refClear();save();return render();
  case 'refDisconnect':return refReview();
  case 'refLeave':return refDisconnect(id);
 }
}


// Repaint the network if another demo tab pays or disconnects.
window.addEventListener('storage',event=>{
 if(event.key!==refStorage())return;
 if(dlg.open&&dlg.querySelector('[data-do^="refLeave:"],#refUrl,[data-do="refCopy"],[data-do="refVisit:A"],[data-do^="share:"]'))dlg.close();
 if(!dlg.open&&['home','activity','refer','market','product','cart','checkout','payment','order'].includes(page))render();
});

for(const row of `Coupon not found|រកមិនឃើញគូប៉ុង|Không tìm thấy mã|ບໍ່ພົບຄູປອງ
You cannot use your own coupon.|អ្នកមិនអាចប្រើគូប៉ុងខ្លួនឯងទេ។|Bạn không thể dùng mã của chính mình.|ໃຊ້ຄູປອງຂອງຕົນເອງບໍ່ໄດ້.
This would create a referral loop.|មិនអាចណែនាំគ្នាទៅវិញទៅមកបានទេ។|Không thể giới thiệu vòng tròn.|ບໍ່ສາມາດແນະນຳວົນກັບຫາຕົນເອງ.
Coupon updated|គូប៉ុងបានផ្លាស់ប្ដូរ|Đã cập nhật mã|ອັບເດດຄູປອງແລ້ວ
Your connection changed. Review the updated total before paying.|ការភ្ជាប់បានផ្លាស់ប្ដូរ។ សូមពិនិត្យចំនួនសរុបថ្មីមុនពេលទូទាត់។|Liên kết đã thay đổi. Hãy kiểm tra tổng mới trước khi thanh toán.|ການເຊື່ອມຕໍ່ປ່ຽນແລ້ວ. ກວດຍອດໃໝ່ກ່ອນຊຳລະ.
Review order|ពិនិត្យការបញ្ជាទិញ|Kiểm tra đơn|ກວດຄຳສັ່ງຊື້
Switch demo user|ប្ដូរអ្នកប្រើសាកល្បង|Đổi tài khoản thử|ປ່ຽນຜູ້ໃຊ້ທົດລອງ
Connected to|បានភ្ជាប់ជាមួយ|Đã kết nối với|ເຊື່ອມຕໍ່ກັບ
Not connected|មិនទាន់ភ្ជាប់|Chưa kết nối|ຍັງບໍ່ເຊື່ອມຕໍ່
Automatic discount|បញ្ចុះតម្លៃស្វ័យប្រវត្តិ|Giảm tự động|ຫຼຸດລາຄາອັດຕະໂນມັດ
Give 5% off and earn 10%|ផ្ដល់ការបញ្ចុះតម្លៃ 5% និងទទួលបាន 10%|Tặng bạn bè 5%, nhận 10%|ໃຫ້ສ່ວນຫຼຸດ 5% ແລະ ຮັບ 10%
Coupon applied|បានប្រើគូប៉ុង|Đã áp dụng mã|ໃຊ້ຄູປອງແລ້ວ
Remove coupon|ដកគូប៉ុង|Gỡ mã|ລຶບຄູປອງ
Paying connects you for 5% off future orders.|បន្ទាប់ពីទូទាត់ អ្នកនឹងភ្ជាប់ដើម្បីទទួលការបញ្ចុះតម្លៃ 5% រាល់ការបញ្ជាទិញបន្ទាប់។|Thanh toán để kết nối và giảm 5% cho đơn sau.|ຊຳລະເພື່ອເຊື່ອມຕໍ່ ແລະ ຮັບສ່ວນຫຼຸດ 5% ສຳລັບຄັ້ງຕໍ່ໄປ.
Try coupon|សាកល្បង|Thử mã|ລອງໃຊ້
Coupon|គូប៉ុង|Mã giảm|ຄູປອງ
Coupon code|លេខកូដគូប៉ុង|Mã giảm giá|ລະຫັດຄູປອງ
Enter coupon|បញ្ចូលលេខកូដ|Nhập mã|ປ້ອນລະຫັດ
Apply|ប្រើ|Áp dụng|ນຳໃຊ້
Save 5% on goods and connect after payment.|ចុះថ្លៃទំនិញ 5% និងភ្ជាប់បន្ទាប់ពីទូទាត់។|Giảm 5% tiền hàng và kết nối sau khi thanh toán.|ຫຼຸດຄ່າສິນຄ້າ 5% ແລະ ເຊື່ອມຕໍ່ຫຼັງຊຳລະ.
Direct|ផ្ទាល់|Trực tiếp|ໂດຍກົງ
Second level|កម្រិតទី ២|Cấp 2|ຂັ້ນທີ 2
Share your coupon to grow your network.|ចែករំលែកគូប៉ុងដើម្បីពង្រីកបណ្ដាញ។|Chia sẻ mã để mở rộng mạng lưới.|ແບ່ງປັນຄູປອງເພື່ອຂະຫຍາຍເຄືອຂ່າຍ.
Rewards appear after payment.|រង្វាន់បង្ហាញបន្ទាប់ពីទូទាត់។|Thưởng hiển thị sau khi thanh toán.|ລາງວັນຈະສະແດງຫຼັງຊຳລະ.
Referral balance|សមតុល្យកម្រៃណែនាំ|Số dư giới thiệu|ຍອດຄ່າແນະນຳ
How it works|របៀបដំណើរការ|Cách hoạt động|ວິທີໃຊ້
Your coupon|គូប៉ុងរបស់អ្នក|Mã của bạn|ຄູປອງຂອງທ່ານ
Copy coupon|ចម្លងគូប៉ុង|Sao chép mã|ສຳເນົາຄູປອງ
Share|ចែករំលែក|Chia sẻ|ແບ່ງປັນ
Use a coupon at checkout to connect.|ប្រើគូប៉ុងពេលទូទាត់ដើម្បីភ្ជាប់។|Dùng mã khi thanh toán để kết nối.|ໃຊ້ຄູປອງເມື່ອຊຳລະເພື່ອເຊື່ອມຕໍ່.
Disconnect|ផ្ដាច់|Ngắt kết nối|ຕັດການເຊື່ອມຕໍ່
My network|បណ្ដាញខ្ញុំ|Mạng lưới|ເຄືອຂ່າຍຂອງຂ້ອຍ
Earnings|ចំណូល|Thu nhập|ລາຍຮັບ
Try checkout|សាកល្បងទូទាត់|Thử thanh toán|ລອງຊຳລະ
Refer a product|ណែនាំផលិតផល|Giới thiệu sản phẩm|ແນະນຳສິນຄ້າ
Demo rewards stay in this browser. No cash payout.|រង្វាន់សាកល្បងរក្សាទុកក្នុងកម្មវិធីរុករកនេះ។ មិនអាចដកជាសាច់ប្រាក់។|Thưởng mô phỏng lưu trên trình duyệt này. Không rút tiền.|ລາງວັນທົດລອງເກັບໄວ້ໃນບຣາວເຊີນີ້. ຖອນເງິນບໍ່ໄດ້.
Goods subtotal|តម្លៃទំនិញ|Tổng tiền hàng|ລວມຄ່າສິນຄ້າ
Buyer saves|អ្នកទិញសន្សំ|Người mua tiết kiệm|ຜູ້ຊື້ປະຢັດ
Rewards use the goods subtotal before discounts. Delivery is excluded.|គណនារង្វាន់លើតម្លៃទំនិញមុនបញ្ចុះតម្លៃ ដោយមិនរាប់ថ្លៃដឹកជញ្ជូន។|Thưởng tính trên tiền hàng trước giảm giá, không gồm phí giao hàng.|ຄິດລາງວັນຈາກຄ່າສິນຄ້າກ່ອນຫຼຸດລາຄາ ບໍ່ລວມຄ່າສົ່ງ.
Payment connects the buyer and credits both levels. Disconnecting affects future orders only.|ការទូទាត់ភ្ជាប់អ្នកទិញ និងផ្ដល់រង្វាន់ទាំងពីរកម្រិត។ ការផ្ដាច់ប៉ះពាល់តែការបញ្ជាទិញក្រោយប៉ុណ្ណោះ។|Thanh toán sẽ kết nối người mua và cộng thưởng hai cấp. Ngắt kết nối chỉ ảnh hưởng đơn sau.|ການຊຳລະເຊື່ອມຕໍ່ຜູ້ຊື້ ແລະ ໃຫ້ລາງວັນທັງສອງຂັ້ນ. ການຕັດການເຊື່ອມຕໍ່ມີຜົນກັບຄຳສັ່ງຕໍ່ໄປເທົ່ານັ້ນ.
Share coupon|ចែករំលែកគូប៉ុង|Chia sẻ mã|ແບ່ງປັນຄູປອງ
Coupon link|តំណគូប៉ុង|Liên kết mã|ລິ້ງຄູປອງ
Copied|បានចម្លង|Đã sao chép|ສຳເນົາແລ້ວ
Copy|ចម្លង|Sao chép|ສຳເນົາ
Disconnect?|ផ្ដាច់ការភ្ជាប់?|Ngắt kết nối?|ຕັດການເຊື່ອມຕໍ່ບໍ?
Automatic discounts will stop. Use another coupon at checkout to reconnect. Past rewards stay unchanged.|ការបញ្ចុះតម្លៃស្វ័យប្រវត្តិនឹងឈប់។ ប្រើគូប៉ុងផ្សេងពេលទូទាត់ដើម្បីភ្ជាប់ម្ដងទៀត។ រង្វាន់ចាស់នៅដដែល។|Dừng giảm giá tự động. Dùng mã khác khi thanh toán để kết nối lại. Thưởng cũ được giữ nguyên.|ສ່ວນຫຼຸດອັດຕະໂນມັດຈະຢຸດ. ໃຊ້ຄູປອງອື່ນເມື່ອຊຳລະເພື່ອເຊື່ອມຕໍ່ໃໝ່. ລາງວັນເກົ່າຍັງຄົງເດີມ.`.split('\n')){
 const [key,km,vi,lo]=row.split('|');translations.set(key,{km,vi,lo});
}

// Synthetic rows never enter the saved network, so updates and reloads
// preserve the user's connections and cannot duplicate the fixtures.
const refFixtures={};
function refDemo(){
 if(refFixtures[country])return refFixtures[country];
 const [given,family]={
  KH:['Soklin Visal Malis Ratha Pisey Sovan Kanha Vichet Bopha Chenda','Lim Chan Heng Kim Chea Keo'],
  VN:['Bảo Trang Phúc Ngọc Huy Lan Thảo Khoa Vy Dũng','Nguyễn Trần Lê Phạm Hoàng Võ'],
  LA:['Nida Khamla Vanh Phon Dao Keo Somchai Seng Noi Bounmy','Phomma Inthavong Keola Sisavath Chantha Phanouvong']
 }[country].map(line=>line.split(' '));
 const currency={KH:'KHR',VN:'VND',LA:'LAK'}[country];
 const names={},sales=[],branches={E:[]};
 let index=0;
 function addMember(parent,branch){
  const i=index++,id=i===0?'F':i===10?'G':'F'+i,pair=i*17%60;
  const first=given[pair%10],last=family[Math.floor(pair/10)];
  names[id]=country==='LA'?first+' '+last:last+' '+first;
  (branches[parent]??=[]).push(id);
  // Every third customer placed a second order. Direct members joined
  // before their referrals. All amounts use the local Market catalog.
  for(let n=0;n<(i%3===0?2:1);n++){
   const seq=sales.length;
   const price=goods[(i*3+n+branch)%goods.length][2],qty=1+((i*7+n)%3);
   const days=n?i%7:39-Math.floor(i/2);
   const at=new Date(Date.UTC(2026,11,14-days,(i*7+n)%14+1,(i*13)%60)).toISOString();
   sales.push({id:'sample-'+seq,order:'SA-'+(8001+seq),buyer:id,direct:parent,second:parent==='E'?'':'E',
    currency,subtotal:shopUnit(price,currency)*qty,at,paid:true});
  }
  return id;
 }
 const sizes=[8,4,7,3,6,2,5,4,6,5];
 const heads=sizes.map((_,i)=>addMember('E',i));
 sizes.forEach((size,i)=>{for(let j=0;j<size;j++)addMember(heads[i],i)});
 return refFixtures[country]={names,branches,sales};
}
function refSums(rows){
 const sums={};
 for(const x of rows)sums[x.currency]=(sums[x.currency]||0)+x.amount;
 return Object.entries(sums).map(([c,n])=>shopMoney(n,c)).join(' + ')||shopMoney(0);
}
function refLargeTree(b,me,list){
 const teams=refChildren(b,me).map(head=>({head,children:refChildren(b,head)}));
 const second=teams.reduce((n,t)=>n+t.children.length,0);
 const stat=(n,k)=>`<div><b>${n}</b><small>${tr(k)}</small></div>`;
 const rows=teams.map(({head,children},i)=>{
  const ids=[head,...children];
  const totals=refSums(list.filter(x=>ids.includes(x.buyer)));
  const detail=(id,rate)=>`<div class="refMember refDetail" data-person="${esc(refName(id))}">${refAvatar(id)}
   <span class="grow"><b data-raw>${esc(refName(id))}</b><small>${tr(rate===10?'Direct':'Second level')} · ${rate}%</small></span>
   <strong>${refSums(list.filter(x=>x.buyer===id))}</strong></div>`;
  return `<details class="refTeam" ${i===0?'open':''}><summary>${refAvatar(head)}
   <span class="grow"><b data-raw>${esc(refName(head))}</b><small>${children.length} · ${tr('Second level')}</small></span>
   <strong>${totals}</strong>${icon('ChevronDown',16)}</summary>
   <div class="refRoster">${detail(head,10)}${children.map(k=>detail(k,5)).join('')}</div></details>`;
 }).join('');
 return `<div class="refCounts">${stat(teams.length,'Direct')}${stat(second,'Second level')}${stat(teams.length+second,'Total')}</div>
 <label class="refFind">${icon('Search',18)}<input id="refFind" type="search" autocomplete="off" aria-label="Search members" placeholder="Search members"></label>
 <div class="refLegend"><span>${tr('Direct')}</span><span>Branch earnings</span></div>${rows}
 <p class="refNoMatch" hidden>No matching members</p>`;
}
document.addEventListener('input',e=>{
 if(e.target.id!=='refFind')return;
 const normalize=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const term=normalize(e.target.value);
 let visible=0;
 for(const team of document.querySelectorAll('.refTeam')){
  const rows=Array.from(team.querySelectorAll('[data-person]'));
  const match=row=>normalize(row.dataset.person).includes(term);
  const all=match(rows[0]);
  team.hidden=!rows.some(match);
  if(!team.hidden)visible++;
  for(const row of rows)row.hidden=!all&&!match(row);
  if(term){
   if(!('wasOpen' in team.dataset))team.dataset.wasOpen=String(team.open);
   team.open=!team.hidden;
  }else if('wasOpen' in team.dataset){
   team.open=team.dataset.wasOpen==='true';delete team.dataset.wasOpen;
  }
 }
 $('.refNoMatch').hidden=visible>0;
});
for(const line of `Connect to unlock your own coupon.|ភ្ជាប់គណនីដើម្បីទទួលបានគូប៉ុងផ្ទាល់ខ្លួន។|Kết nối để mở khóa mã giảm giá của bạn.|ເຊື່ອມຕໍ່ເພື່ອຮັບຄູປອງຂອງທ່ານ.
View sample network|មើលបណ្ដាញគំរូ|Xem mạng lưới mẫu|ເບິ່ງເຄືອຂ່າຍຕົວຢ່າງ
Sample network|បណ្ដាញគំរូ|Mạng lưới mẫu|ເຄືອຂ່າຍຕົວຢ່າງ
Branch earnings|ចំណូលតាមក្រុម|Thu nhập theo nhóm|ລາຍຮັບຕໍ່ກຸ່ມ
Search members|ស្វែងរកសមាជិក|Tìm thành viên|ຄົ້ນຫາສະມາຊິກ
No matching members|រកមិនឃើញសមាជិក|Không tìm thấy thành viên|ບໍ່ພົບສະມາຊິກ`.split('\n')){
 const [key,km,vi,lo]=line.split('|');translations.set(key,{km,vi,lo});
}

function refImpactKey(b,me){
 const direct=refChildren(b,me);
 return [me,b.parents[me],b.revisions[me]||0,...direct.flatMap(id=>[id,refChildren(b,id).length])].join('.');
}
function refReview(){
 const b=refBook(),me=refMe(),parent=b.parents[me];
 if(!parent)return render();
 const direct=refChildren(b,me),second=direct.reduce((n,id)=>n+refChildren(b,id).length,0);
 sheet('Manage connection',`<div class="refMember">${refAvatar(parent)}<span class="grow"><small>Connected to</small><b>${refFormat(parent)}</b></span></div>
 <div class="rfImpact"><b>What happens if you disconnect?</b>
 <p>Your 5% discount and coupon stop. You stop earning from this network.</p>
 ${direct.length?`<div><strong>${direct.length}</strong><span><b>Direct referrals</b><small>They lose their automatic discount but keep their teams, coupons and earnings.</small></span></div>
 <div><strong>${second}</strong><span><b>Second level</b><small>Their connections and discounts stay active.</small></span></div>`:''}
 <small>Past rewards stay unchanged. Reconnecting will not restore removed links.</small></div>
 ${primary('close','Keep connection')}${btn('refLeave:'+refImpactKey(b,me),'Disconnect','rfConfirm')}`);
}
function refConnection(b,me){
 const p=b.parents[me],lost=b.detached[me],exit=b.exits[me];
 if(p)return `<div class="refConnection"><div class="shopLine">${refAvatar(p)}
 <div class="grow"><b>${tr('Connected to')} ${refFormat(p)}</b><small>${tr('Automatic discount')} · 5%</small></div>
 ${btn('refDisconnect','Manage','link')}</div></div>`;
 if(lost)return `<section class="rfLost"><div class="shopLine">${icon('Info',20)}<b class="grow">No referrer</b>${btn('refTry','Reconnect','link')}</div>
 <small>${refFormat(lost.by)} · ${tr('Connection ended')}${lost.at?' · '+shopDate(lost.at):''}</small>
 <p>Your automatic 5% discount is paused. You can still share your coupon and earn from your team.</p>
 <small>Use a new coupon at checkout. Your team stays with you under the new referrer.</small></section>`;
 return `<div class="refConnection"><div class="shopLine">${tile('Link2','#61748f',21)}
 <div class="grow"><b>Not connected</b><small>Use a coupon at checkout to connect.</small></div>${btn('market','Market','link')}</div>
 ${exit?.count?`<small class="rfExit">${tr('Direct links removed')} · ${exit.count} · ${tr('Past rewards kept')}</small>`:''}
 ${me==='E'&&b.detached.F?.by==='E'?btn('refVisit:F',icon('UsersRound',17)+tr('Preview affected member')+' · F'+icon('ChevronRight',16),'secondary'):''}</div>`;
}
function refUnread(){
 const notice=refBook().detached[refMe()];
 return !!notice&&!notice.read;
}
function refNotice(markRead=false){
 const b=refBook(),me=refMe(),notice=b.detached[me];
 if(!notice)return '';
 if(markRead&&!notice.read){notice.read=true;refStore(b)}
 return btn('refer',icon('Info',20)+`<span class="grow"><b>No referrer</b><small>5% discount paused. Your team and coupon stay active.</small></span>`+icon('ChevronRight',16),'rfNotice');
}

for(const line of `Manage connection|គ្រប់គ្រងការភ្ជាប់|Quản lý liên kết|ຈັດການການເຊື່ອມຕໍ່
What happens if you disconnect?|តើមានអ្វីកើតឡើងបើអ្នកផ្ដាច់ការភ្ជាប់?|Điều gì xảy ra khi ngắt kết nối?|ຖ້າຕັດການເຊື່ອມຕໍ່ຈະເກີດຫຍັງຂຶ້ນ?
Your 5% discount and coupon stop. You stop earning from this network.|អ្នកបាត់បង់ការបញ្ចុះតម្លៃ 5% និងគូប៉ុង ហើយឈប់ទទួលកម្រៃពីបណ្ដាញនេះ។|Bạn mất ưu đãi 5% và mã giới thiệu, đồng thời ngừng nhận thưởng từ mạng lưới này.|ສ່ວນຫຼຸດ 5% ແລະ ຄູປອງຂອງທ່ານຈະຢຸດ. ທ່ານຈະບໍ່ໄດ້ລາງວັນຈາກເຄືອຂ່າຍນີ້ອີກ.
Direct referrals|អ្នកដែលអ្នកបានណែនាំផ្ទាល់|Người được giới thiệu trực tiếp|ຜູ້ທີ່ທ່ານແນະນຳໂດຍກົງ
They lose their automatic discount but keep their teams, coupons and earnings.|ពួកគេលែងទទួលការបញ្ចុះតម្លៃស្វ័យប្រវត្តិ តែនៅរក្សាក្រុម គូប៉ុង និងចំណូល។|Họ mất ưu đãi tự động nhưng vẫn giữ nhóm, mã và thu nhập.|ພວກເຂົາເສຍສ່ວນຫຼຸດອັດຕະໂນມັດ ແຕ່ຍັງມີທີມ ຄູປອງ ແລະ ລາຍຮັບ.
Their connections and discounts stay active.|ការភ្ជាប់ និងការបញ្ចុះតម្លៃរបស់ពួកគេនៅដដែល។|Liên kết và ưu đãi của họ vẫn có hiệu lực.|ການເຊື່ອມຕໍ່ ແລະ ສ່ວນຫຼຸດຂອງພວກເຂົາຍັງຄົງເດີມ.
Past rewards stay unchanged. Reconnecting will not restore removed links.|កម្រៃចាស់នៅដដែល។ ការភ្ជាប់ម្ដងទៀតមិននាំយកបណ្ដាញចាស់ត្រឡប់មកវិញទេ។|Thưởng cũ được giữ nguyên. Kết nối lại sẽ không khôi phục các liên kết đã xóa.|ລາງວັນເກົ່າຍັງຄົງເດີມ. ການເຊື່ອມຕໍ່ໃໝ່ຈະບໍ່ກູ້ເຄືອຂ່າຍເກົ່າຄືນ.
Keep connection|រក្សាការភ្ជាប់|Giữ kết nối|ຮັກສາການເຊື່ອມຕໍ່
No referrer|គ្មានអ្នកណែនាំ|Chưa có người giới thiệu|ບໍ່ມີຜູ້ແນະນຳ
Reconnect|ភ្ជាប់ឡើងវិញ|Kết nối lại|ເຊື່ອມຕໍ່ໃໝ່
Connection ended|បានផ្ដាច់ការភ្ជាប់|Đã ngắt kết nối|ສິ້ນສຸດການເຊື່ອມຕໍ່
Your automatic 5% discount is paused. You can still share your coupon and earn from your team.|ការបញ្ចុះតម្លៃស្វ័យប្រវត្តិ 5% ត្រូវបានផ្អាក។ អ្នកនៅតែអាចចែករំលែកគូប៉ុង និងទទួលកម្រៃពីក្រុមរបស់អ្នក។|Ưu đãi tự động 5% đang tạm dừng. Bạn vẫn có thể chia sẻ mã và nhận thưởng từ nhóm của mình.|ສ່ວນຫຼຸດອັດຕະໂນມັດ 5% ຖືກພັກໄວ້. ທ່ານຍັງແບ່ງປັນຄູປອງ ແລະ ຮັບລາງວັນຈາກທີມໄດ້.
Use a new coupon at checkout. Your team stays with you under the new referrer.|ប្រើគូប៉ុងថ្មីពេលទូទាត់។ ក្រុមរបស់អ្នកនឹងនៅជាមួយអ្នកក្រោមអ្នកណែនាំថ្មី។|Dùng mã mới khi thanh toán. Nhóm của bạn sẽ theo bạn sang người giới thiệu mới.|ໃຊ້ຄູປອງໃໝ່ເມື່ອຊຳລະ. ທີມຂອງທ່ານຈະຢູ່ກັບທ່ານພາຍໃຕ້ຜູ້ແນະນຳໃໝ່.
Direct links removed|ចំនួនការភ្ជាប់ផ្ទាល់ដែលបានដកចេញ|Liên kết trực tiếp đã gỡ|ການເຊື່ອມຕໍ່ໂດຍກົງທີ່ຖືກລຶບ
Past rewards kept|កម្រៃចាស់នៅដដែល|Đã giữ thưởng cũ|ຍັງເກັບລາງວັນເກົ່າ
Preview affected member|មើលគណនីសមាជិកដែលរងផលប៉ះពាល់|Xem thành viên bị ảnh hưởng|ເບິ່ງສະມາຊິກທີ່ໄດ້ຮັບຜົນ
5% discount paused. Your team and coupon stay active.|ផ្អាកការបញ្ចុះតម្លៃ 5%។ ក្រុម និងគូប៉ុងនៅតែដំណើរការ។|Tạm dừng ưu đãi 5%. Nhóm và mã của bạn vẫn hoạt động.|ພັກສ່ວນຫຼຸດ 5%. ທີມ ແລະ ຄູປອງຍັງໃຊ້ໄດ້.
No active referrals|មិនមានអ្នកណែនាំផ្ទាល់សកម្ម|Không có thành viên đang liên kết|ບໍ່ມີສະມາຊິກທີ່ເຊື່ອມຕໍ່`.split('\n')){
 const [key,km,vi,lo]=line.split('|');translations.set(key,{km,vi,lo});
}
