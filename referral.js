'use strict';
// The shared demo book stores opaque member keys, never phone numbers,
// addresses or login details. Each country has an independent network.
const refSamples={A:'demo',B:'demo2',C:'demo3',D:'012345678'};
const refMemory={},refGuests={};
const refStorage=()=> 'saat.market.referral.v1.'+country;
const refSeed=()=>({parents:{B:'C'},revisions:{},sales:[]});
const refUid=()=>crypto.randomUUID().replaceAll('-','').toUpperCase();
function refBook(){
 const key=refStorage();
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved?.parents&&saved.revisions&&Array.isArray(saved.sales))return saved;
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
const refCode=id=>refSamples[id]?'SAAT'+id+'5':id;
function refName(id){
 const guest=Object.entries(refGuests).find(([,v])=>v===id)?.[0];
 return member(refSamples[id]||guest?.split('.').at(-1))?.[1]||tr('SAAT customer');
}
function refLookup(input){
 const value=String(input||'').trim().toUpperCase();
 if(value==='DARA24')return 'A'; // Original demo links
 const current='saat.customer.v1.'+country+'.';
 return Object.keys(refSamples).find(id=>refCode(id)===value)||
  Object.entries(refGuests).find(([k,v])=>k.startsWith(current)&&v===value)?.[1];
}
function refProblem(b,me,parent){
 if(!parent)return 'Coupon not found';
 if(parent===me)return 'You cannot use your own coupon.';
 const path=new Set([me]);
 for(let p=parent;p;p=b.parents[p]){
  if(path.has(p))return 'This would create a referral loop.';
  path.add(p);
 }
 return '';
}
const refAmount=(n,rate)=>Math.round(n*rate/100);
function refTerms(subtotal,b=refBook()){
 const me=refMe(),linked=b.parents[me],proposal=s.coupon||referral?.code;
 const validDraft=(s.couponRevision??0)===(b.revisions[me]||0);
 const parent=linked||(validDraft&&refLookup(proposal));
 if(!parent||refProblem(b,me,parent))return {discount:0,ref:'',reward:null};
 return {discount:refAmount(subtotal,5),ref:refCode(parent),
  reward:{buyer:me,direct:parent,second:b.parents[parent]||'',revision:b.revisions[me]||0,auto:!!linked}};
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
 delete b.parents[me];
 if(me==='B'&&!refProblem(b,me,'C'))b.parents.B='C';
 b.revisions[me]=(b.revisions[me]||0)+1;
 refStore(b);refClear();
}
function refDisconnect(){
 const b=refBook(),me=refMe();
 if(!b.parents[me])return;
 delete b.parents[me];b.revisions[me]=(b.revisions[me]||0)+1;
 refStore(b);refClear();save();render();toast('Disconnected');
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
 if((b.revisions[me]||0)!==r.revision||(b.parents[me]&&b.parents[me]!==r.direct)||refProblem(b,me,r.direct)){
  refClear();Object.assign(o,refTerms(o.subtotal,b));save();render();
  sheet('Coupon updated','<p>Your connection changed. Review the updated total before paying.</p><h2>'+shopTotal(o)+'</h2>'+primary('close','Review order'));
  return false;
 }
 b.parents[me]=r.direct;
 r.second=b.parents[r.direct]||'';
 b.sales.unshift({id:o.rewardId,order:o.id,buyer:me,direct:r.direct,second:r.second,subtotal:o.subtotal,
  currency:o.currency,paid:true,at:new Date().toISOString()});
 refStore(b);refClear();
 return true;
}
function refSuspend(o){
 if(!o.rewardId)return;
 const b=refBook(),sale=b.sales.find(x=>x.id===o.rewardId);
 if(sale){sale.paid=false;refStore(b)}
}
function refLedger(b,me){
 return b.sales.filter(x=>x.paid&&(x.direct===me||x.second===me)).map(x=>{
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
   <small>${p?tr('Connected to')+' '+refFormat(p):tr('Not connected')}</small></span><span class="refKey">${refCode(id)}</span>${me===id?icon('Check',17):''}`,'row');
 }).join(''));
}
function refMarket(){
 const b=refBook(),p=b.parents[refMe()],pending=refTerms(0,b).ref;
 return btn('refer',tile('Ticket','#1367cc',21)+`<span class="grow"><b>Refer & earn</b><small>${p?tr('Automatic discount')+' · 5% · '+refFormat(p):pending?tr('Coupon applied')+' · '+pending:tr('Give 5% off and earn 10%')}</small></span>${icon('ChevronRight',17)}`,'refMarket');
}
function refCoupon(q){
 const r=q.reward;
 if(r)return `<div class="refCoupon active"><div class="shopLine">${icon('BadgeCheck',23)}
 <span class="grow"><b>${tr(r.auto?'Automatic discount':'Coupon applied')} · 5%</b><small>${q.ref} · ${refFormat(r.direct)}</small></span>
 ${r.auto?btn('refer','Manage','link'):ib('refRemove','X','Remove coupon')}</div>
 ${r.auto?'':'<small>Paying connects you for 5% off future orders.</small>'}</div>`;
 const suggested=refMe()==='A'?'B':'C';
 const hint=refProblem(refBook(),refMe(),suggested)?'':btn('refExample:'+suggested,tr('Try coupon')+' '+refCode(suggested),'link');
 return `<form id="refCoupon" class="refCoupon"><div class="shopLine"><label for="refInput">${icon('Ticket',19)}Coupon code</label>${hint}</div>
 <div class="refInput"><input id="refInput" name="coupon" placeholder="Enter coupon" autocomplete="off" autocapitalize="characters" maxlength="16" required>
 <button type="submit">Apply</button></div><small>Save 5% on goods and connect after payment.</small></form>`;
}
function refTree(b,me){
 const direct=refChildren(b,me);
 const count=direct.reduce((n,p)=>n+refChildren(b,p).length,0);
 const row=(id,rate)=>`<div class="refMember">${refAvatar(id)}<span class="grow"><b data-raw>${esc(refName(id))}</b><small>${rate===10?'Direct':'Second level'}</small></span><strong>${rate}%</strong></div>`;
 return `<div class="refStats"><span>${direct.length} · ${tr('Direct')}</span><span>${count} · ${tr('Second level')}</span></div>`+
 (direct.length?direct.map(p=>`<div class="refBranch">${row(p,10)}${refChildren(b,p).map(k=>`<div class="refChild">${row(k,5)}</div>`).join('')}</div>`).join(''):
 '<div class="refEmpty">'+icon('UsersRound',26)+'<small>Share your coupon to grow your network.</small></div>');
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
 const tab=arg==='earnings';
 return refAccountButton()+`<section class="refHero"><div class="shopLine"><span>Referral balance</span>${ib('refRules','CircleHelp','How it works','refHelp')}</div>
 ${Object.entries(balances).sort((a,b)=>(!a[1])-(!b[1])).map(([c,n],i)=>`<div class="${i?'refOther':'refAmount'}">${shopMoney(n,c)}</div>`).join('')}
 <div class="refSplit"><span>${tr('Direct')} <b>10%</b></span><span>${tr('Second level')} <b>5%</b></span></div>
 <div class="refTicket"><div class="grow"><small>Your coupon</small><b data-raw>${refCode(me)}</b></div>
 ${ib('refCopy','Copy','Copy coupon','refCopy')}${btn('refShare',icon('Share2',17)+'Share','refShare')}</div></section>
 <div class="refConnection"><div class="shopLine">${p?refAvatar(p):tile('Link2','#61748f',21)}
 <div class="grow"><b>${p?tr('Connected to')+' '+refFormat(p):tr('Not connected')}</b><small>${p?tr('Automatic discount')+' · 5%':tr('Use a coupon at checkout to connect.')}</small></div>
 ${p?btn('refDisconnect','Disconnect','refLeave'):btn('market','Market','link')}</div></div>
 <section class="box refPanel"><div class="refTabs">${btn('refTab:network','My network',tab?'':'on')}${btn('refTab:earnings','Earnings',tab?'on':'')}</div>${tab?refEarnings(list):refTree(b,me)}</section>
 ${primary('refTry',count()?'Checkout':'Try checkout · Water filter','ShoppingCart')}
 ${btn('refProducts','Refer a product','secondary')}
 <p class="note">Demo rewards stay in this browser. No cash payout.</p>`;
}
function refRules(){
 const example=shopUnit(100000,shopCurrency());
 sheet('How it works',`<p>${tr('Goods subtotal')} · <b>${shopMoney(example)}</b></p>`+
 [['A','Buyer saves',5],['B','Direct',10],['C','Second level',5]].map(([id,t,r])=>`<div class="row">${refAvatar(id)}<span class="grow">${tr(t)} · ${r}%</span><b>${shopMoney(refAmount(example,r))}</b></div>`).join('')+
 '<p>Rewards use the goods subtotal before discounts. Delivery is excluded.</p><p>Payment connects the buyer and credits both levels. Disconnecting affects future orders only.</p>'+primary('close','Done'));
}
function share(i){
 const url=new URL(location.href);url.search='';url.hash='';
 url.searchParams.set('market',country);url.searchParams.set('lang',lang);
 if(i!==undefined)url.searchParams.set('product',i);
 url.searchParams.set('ref',refCode(refMe()));
 sheet(i===undefined?'Share coupon':'Refer '+goods[i][0],`<p>Give 5% off and earn 10%</p><div class="refShareKey">${refCode(refMe())}</div>
 <label>${i===undefined?'Coupon link':'Product link'}<input readonly id="refUrl" value="${esc(url.href)}"></label>${primary('refLink','Copy link','Copy')}${btn('refCopy','Copy coupon','secondary')}`);
}
async function refCopy(value){
 try{await navigator.clipboard.writeText(value);toast('Copied')}
 catch{sheet('Copy',`<input readonly value="${esc(value)}">`)}
}
function refAction(a,id){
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
  case 'refDisconnect':return sheet('Disconnect?', '<p>Automatic discounts will stop. Use another coupon at checkout to reconnect. Past rewards stay unchanged.</p>'+primary('refLeave','Disconnect')+btn('close','Cancel','secondary'));
  case 'refLeave':return refDisconnect();
 }
}


// Repaint the network if another demo tab pays or disconnects.
window.addEventListener('storage',event=>{
 if(event.key===refStorage()&&!dlg.open&&['refer','market','cart','checkout'].includes(page))render();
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
