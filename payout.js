'use strict';
// U13 · Snapshot the selected bank details and reserve only the chosen
// referral currency on submission. Pending requests must not reduce card funds.
// Local simulation only. A pending request reserves earned referral funds.
// No bank, card, wallet or transfer API is connected to this module.
const payoutBanks={
 KH:[
  ['kh-aba','ABA Bank','Advanced Bank of Asia'],['kh-3','ACLEDA Bank','អេស៊ីលីដា'],
  ['kh-canadia','Canadia Bank','កាណាឌីយ៉ា'],['kh-wing','Wing Bank','វីង'],
  ['kh-1','Sathapana Bank','ស្ថាបនា'],['kh-2','Vattanac Bank','វឌ្ឍនៈ'],
  ['kh-6','Cambodia Post Bank','CPBank CPB ប្រៃសណីយ៍'],['kh-4','Foreign Trade Bank','FTB'],
  ['kh-chipmong','Chip Mong Bank','ជីប ម៉ុង'],['kh-phillip','Phillip Bank'],['kh-ppcb','PPCBank','Phnom Penh Commercial Bank']
 ],
 VN:[
  ['vn-418','BIDV','Đầu tư và Phát triển'],['vn-415','VietinBank','ICB Công thương'],
  ['vn-436','Vietcombank','VCB Ngoại thương'],['vn-405','Agribank','VBA Nông nghiệp'],
  ['vn-422','MB Bank','MBBank Quân đội'],['vn-407','Techcombank','TCB Kỹ thương'],
  ['vn-432','VPBank','VPB Việt Nam Thịnh Vượng'],['vn-416','ACB','Á Châu'],
  ['vn-403','Sacombank','STB Sài Gòn Thương Tín'],['vn-423','TPBank','TPB Tiên Phong'],['vn-437','HDBank','HDB']
 ],
 LA:[
  ['la-BCEL','BCEL','Banque pour le Commerce Extérieur Lao ການຄ້າ'],
  ['la-LDB','Lao Development Bank','LDB ພັດທະນາລາວ'],['la-JDB','Joint Development Bank','JDB ຮ່ວມພັດທະນາ'],
  ['la-APBB','Agricultural Promotion Bank','APB ສົ່ງເສີມກະສິກຳ'],
  ['la-lvb','LaoVietBank','LVB Lao Viet ລາວຫວຽດ'],['la-BIC','BIC Bank Lao'],
  ['la-STB','ST Bank','STB'],['la-MJBL','Maruhan Japan Bank Lao','MJBL']
 ]
};
const payBank=id=>payoutBanks[country].find(row=>row[0]===id);
const payKey=()=> 'saat.payout.v1.'+country+'.'+refMe();
const payDate=iso=>new Date(iso).toLocaleString(lang,{dateStyle:'medium',timeStyle:'short',timeZone:{KH:'Asia/Phnom_Penh',VN:'Asia/Ho_Chi_Minh',LA:'Asia/Vientiane'}[country]});
const payMask=a=>'•••• '+a.number.slice(-4);
const payLogo=id=>`<span class="poLogo"><img alt="" src="data:image/webp;base64,${payoutLogos[id]}"></span>`;
const payName=id=>`<b data-raw>${esc(payBank(id)[1])}</b>`;
const payCurrencies=()=>country==='KH'?['KHR','USD']:[shopCurrency()];
let payDraft, payReview, payAmount, payBusy=false;
function payRead(){
 try{
  const data=JSON.parse(localStorage.getItem(payKey()));
  if(data?.requests&&data.accounts)return data;
 }catch{}
 return {accounts:{},active:'',requests:[]};
}
function payWrite(data){
 try{localStorage.setItem(payKey(),JSON.stringify(data));return true}
 catch{fail('Could not save. Check browser storage and try again.');return false}
}
function payBalance(data=payRead(),earnings=refLedger(refBook(),refMe())){
 const rows=payCurrencies().map(currency=>{
  const earned=earnings.filter(r=>r.currency===currency).reduce((v,r)=>v+r.amount,0);
  const pending=data.requests.filter(r=>r.currency===currency&&r.status==='pending').reduce((v,r)=>v+r.amount,0);
  return {currency,earned,pending,available:Math.max(0,earned-pending)};
 });
 return rows.filter(r=>r.currency===shopCurrency()||r.earned||r.pending).sort((a,b)=>b.available>0&&a.available===0?1:a.available>0&&b.available===0?-1:0);
}
function payParse(raw,currency){
 const str=String(raw).trim().replace(',','.');
 if(!(currency==='USD'?/^\d+(?:\.\d{1,2})?$/:/^\d+$/).test(str))return 0;
 const [whole,fraction='']=str.split('.');
 const amount=currency==='USD'?Number(whole)*100+Number(fraction.padEnd(2,'0')):Number(whole);
 return Number.isSafeInteger(amount)?amount:0;
}
function paySetAccount(data,bank,number,name,qr){
 number=number.replace(/[\s-]/g,'');name=name.trim().replace(/\s+/g,' ');
 if(!payBank(bank))return 'Select a bank';
 if(!/^\d{4,34}$/.test(number))return 'Check your account number.';
 if(!/\p{L}/u.test(name)||name.length>100)return 'Enter the account holder’s name.';
 if(qr&&!/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(qr))return 'Choose a JPG, PNG or WebP up to 5 MB.';
 // Preserve the account and QR used by an earlier request, even after an edit.
 const prior=data.active;
 data.active=refUid();
 data.accounts[data.active]={bank,number,name,qr:qr||''};
 if(prior&&!data.requests.some(r=>r.account===prior))delete data.accounts[prior];
}
function payReserve(data,review){
 if(!review||review.owner!==payKey()||!data.active||data.active!==review.account||data.requests.some(r=>r.id===review.id))return 'Review the account and amount again.';
 const {currency,amount,account,id}=review;
 const funds=payBalance(data).find(r=>r.currency===currency);
 if(!funds||!Number.isSafeInteger(amount)||amount<1||amount>funds.available)return 'Check the amount and available balance.';
 data.requests.unshift({id,currency,amount,account,at:new Date().toISOString(),status:'pending'});
}
function payProfile(){
 const data=payRead(),a=data.accounts[data.active];
 return item('poBank','Landmark','Bank account',a?payBank(a.bank)[1]+' · '+payMask(a):'For referral withdrawals','#1264e8');
}
function payCaption(){
 return `<p class="poNote">${icon('ShieldCheck',17)}<span>Use test details only. Saved in this browser. No money moves.</span></p>`;
}
function payHero(list){
 const data=payRead(),rows=payBalance(data,list);
 return rows.map(({currency:c,available,pending},i)=>`<div class="${i?'refOther':'refAmount'}">${shopMoney(available,c)}</div>${pending?`<div class="poHeld">${tr('Pending')} · ${shopMoney(pending,c)}</div>`:''}`).join('');
}
function payLinks(){
 return `<div class="poLinks">${btn('poOpen',icon('Banknote',20)+'<span>Withdraw</span>') }${btn('poHistory',icon('History',18)+'<span>Withdrawal history</span>')}</div>`;
}
function payAccountView(){
 const data=payRead(),saved=data.accounts[data.active];
 if(!payDraft||payDraft.owner!==payKey())payDraft={owner:payKey(),prior:data.active,bank:'',name:'',number:'',qr:'',...saved};
 const a=payDraft;
 return `<div class="poWrap">
  <div class="poIdentity">${refAvatar(refMe())}<div class="grow"><b data-raw>${esc(refName(refMe()))}</b><small>For referral withdrawals</small></div><span>${flags[country]} ${country}</span></div>
  ${payCaption()}
  <form id="poAccount" autocomplete="off">
  <div class="poLabel">Bank</div><button type="button" class="poPick" data-do="poPick" aria-haspopup="dialog">
  ${a.bank?payLogo(a.bank)+payName(a.bank):icon('Landmark',21)+'<span>Select a bank</span>'}${icon('ChevronDown',18)}</button>
  <label>Account number<input name="accountNo" dir="ltr" inputmode="numeric" type="text" required maxlength="45" value="${esc(a.number)}"></label>
  <label>Account holder name<input name="accountName" required maxlength="100" value="${esc(a.name)}"></label>
  <div class="poLabel">Bank QR code (optional)</div>
  <div id="poImage">${payImage(a.qr)}</div>
  <button type="submit" class="primary" ${a.loading?'disabled':''}>Save bank account</button>
  </form></div>`;
}
function payImage(qr){
 return (qr?`<div class="poPreview">${btn('poZoom',`<img alt="Bank QR code" src="${esc(qr)}">`)}<div class="grow">${tr('Bank QR code')}<br>${btn('poRemove','Remove','link')}</div></div>`:'')+
 `<label class="poFile">${icon(qr?'Images':'QrCode',24)}<span>${tr(qr?'Replace image':'Upload QR image')}<small>JPG, PNG, WebP · 5 MB</small></span><input type="file" id="poQr" accept="image/jpeg,image/png,image/webp"></label>`;
}
function payPicker(){
 sheet('Select a bank',`<div class="search">${icon('Search',19)}<input type="search" id="poSearch" aria-label="Search banks" placeholder="Search banks"></div>
 <div class="poBankList">${payoutBanks[country].map(([id])=>btn('poSelect:'+id,payLogo(id)+payName(id)+(id===payDraft.bank?icon('Check',19):''),'row')).join('')}</div>
 <p id="poMissing" hidden>No banks found</p>`);
}
async function payUpload(file){
 const draft=payDraft;
 if(!file||!draft||draft.loading)return;
 const invalid='Choose a JPG, PNG or WebP up to 5 MB.';
 if(file.size>5*1024**2||!['image/png','image/jpeg','image/webp'].includes(file.type))return fail(invalid);
 const url=URL.createObjectURL(file);
 const revision=draft.qrRevision||0;
 draft.loading=true;$('#poAccount button[type="submit"]').disabled=true;
 try{
  const img=new Image();img.src=url;await img.decode();
  if(img.width*img.height>40000000)throw Error();
  const ratio=Math.min(1,800/Math.max(img.width,img.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  if((draft.qrRevision||0)===revision){draft.qr=canvas.toDataURL('image/webp',.94);draft.newImage=true}
 }catch{if(draft===payDraft&&page==='payout')fail(invalid)}
 finally{
  URL.revokeObjectURL(url);draft.loading=false;
  if(draft===payDraft&&page==='payout'){$('#poImage').innerHTML=payImage(draft.qr);localize($('#poImage'));$('#poAccount button[type="submit"]').disabled=false}
 }
}

function payDestination(a){
 return payLogo(a.bank)+`<span class="grow">${payName(a.bank)}<small data-raw>${esc(a.name)} · ${payMask(a)}</small></span>`+(a.qr?icon('QrCode',18):'');
}
function payWithdrawalView(){
 const data=payRead(),a=data.accounts[data.active],rows=payBalance(data);
 if(payAmount?.owner!==payKey())payAmount={owner:payKey(),currency:rows[0].currency,value:''};
 const row=rows.find(r=>r.currency===payAmount.currency)||rows[0],c=row.currency;
 payAmount.currency=c;
 return `<div class="poWrap"><section class="refHero poFunds">
 <div class="between"><span>Available to withdraw</span>${rows.length>1?btn('poCurrency',c+icon('ChevronDown',16),'poCurrency'):`<b>${c}</b>`}</div>
 <div class="refAmount">${shopMoney(row.available,c)}</div>
 <div class="poHeld">${tr('Pending')} · ${shopMoney(row.pending,c)}</div></section>
 <div class="between heading"><h2>Bank account</h2></div>
 <div class="box">${btn('poBank',a?payDestination(a)+icon('Pencil',17):tile('Landmark','#1264e8',21)+'<b class="grow">Add bank account</b>'+icon('ChevronRight',18),'row poBankRow')}</div>
 ${!a?'<p class="poInfo">Add your account to request a withdrawal.</p>':''}
 ${row.available?`<form id="poAmount" autocomplete="off">
 <label for="poValue">Withdrawal amount</label>
 <div class="poValue"><b>${c}</b><input type="text" id="poValue" name="amount" required maxlength="18" inputmode="${c==='USD'?'decimal':'numeric'}" placeholder="${c==='USD'?'0.00':'0'}" value="${esc(payAmount.value)}">${btn('poMax','Max','link')}</div>
 <button type="submit" class="primary" ${!a?'disabled':''}>Review withdrawal</button></form>`:
 `<div class="poEmpty"><p>No available referral balance</p>${!row.earned&&refMe()!=='E'?btn('refVisit:E','View sample network','link'):''}</div>`}
 ${btn('poHistory',icon('History',18)+'Withdrawal history','secondary')}${payCaption()}</div>`;
}
function payDetails(r,a){
 return `<div class="poSum">${shopMoney(r.amount,r.currency)} <small>${r.currency}</small></div>
 <div class="box"><div class="row poBankRow">${payDestination(a)}</div></div>
 ${a.qr?`<details class="poQrDetails"><summary>Bank QR code</summary><img class="poZoom" alt="Bank QR code" src="${esc(a.qr)}"></details>`:''}
 <p class="poInfo">Requests are reviewed manually. Pending amounts are reserved.</p>`;
}
function payHistoryView(){
 const data=payRead();
 const totals=payBalance(data).filter(r=>r.pending);
 return `<div class="poWrap">${totals.length?`<section class="refHero poFunds"><span>Pending review</span>
 ${totals.map(r=>`<div class="refAmount">${shopMoney(r.pending,r.currency)}</div>`).join('')}</section>`:''}
 ${data.requests.length?`<div class="poList box">${data.requests.map(r=>{
  const a=data.accounts[r.account];
  return btn('poDetail:'+r.id,`<div class="between">${payLogo(a.bank)}<span class="grow">${payName(a.bank)}<small>${payMask(a)}</small></span>${icon('ChevronRight',18)}</div>
  <div class="between"><strong>${shopMoney(r.amount,r.currency)}</strong><span class="poPending">${icon('Clock',15)}Pending</span></div>
  <small>${payDate(r.at)} · ${r.id}</small>`,'poRequest');
 }).join('')}</div>`:`<div class="poEmpty">${tile('History','#1264e8')}<p>No withdrawals yet</p></div>`}
 ${payCaption()}</div>`;
}
function payForm(form,f){
 if(form.id==='poAccount'&&page==='payout'&&payDraft?.owner===payKey()){
  if(payDraft.loading)return;
  const data=payRead();
  if(data.active!==payDraft.prior)return fail('Bank account changed. Open it again.');
  const error=paySetAccount(data,payDraft.bank,f.accountNo,f.accountName,payDraft.qr);
  if(error)return fail(error);
  if(!payWrite(data))return;
  payDraft=null;back();toast('Bank account saved');return;
 }
 if(form.id!=='poAmount'||page!=='withdraw'||payAmount?.owner!==payKey())return;
 const data=payRead(),a=data.accounts[data.active],currency=payAmount.currency;
 if(!a)return fail('Add your account to request a withdrawal.');
 const amount=payParse(f.amount,currency);
 const funds=payBalance(data).find(row=>row.currency===currency);
 if(!amount||!funds||amount>funds.available)return fail('Check the amount and available balance.');
 payReview={id:'WD-'+refUid().slice(0,10),owner:payKey(),amount,currency,account:data.active};
 sheet('Review withdrawal',payDetails(payReview,a)+primary('poSubmit:'+payReview.id,'Submit request')+btn('close','Cancel','secondary'));
}
async function paySubmit(id){
 if(payBusy||page!=='withdraw'||!payReview||payReview.id!==id)return;
 const review=payReview;payReview=null;payBusy=true;
 function reserve(){
  if(page!=='withdraw'||review.owner!==payKey())return;
  const data=payRead(),error=payReserve(data,review);
  if(error){render();toast(error);return}
  if(!payWrite(data))return;
  payAmount=null;go('withdrawals','',true);toast('Withdrawal pending review');
 }
 try{
  if(globalThis.navigator?.locks)await navigator.locks.request(review.owner,reserve);
  else reserve();
 }finally{payBusy=false}
}
function clearPayoutQr(){
 if(!payDraft)return;
 payDraft.qr='';payDraft.qrRevision=(payDraft.qrRevision||0)+1;
 if(page==='payout'&&$('#poImage')){$('#poImage').innerHTML=payImage('');localize($('#poImage'))}
}
function payAction(action,id){
 switch(action){
 case 'poBank':payDraft=null;return go('payout');
 case 'poPick':return payPicker();
 case 'poSelect':
  if(payDraft&&payBank(id)){
   if(payDraft.bank&&payDraft.bank!==id){
    clearPayoutQr();
    payDraft.number='';
   }
   payDraft.bank=id;render();
  }
  return;
 case 'poRemove':return clearPayoutQr();
 case 'poZoom':if(payDraft?.qr)return sheet('Bank QR code',`<img class="poZoom" alt="Bank QR code" src="${esc(payDraft.qr)}">`);return;
 case 'poOpen':payAmount=null;payReview=null;return go('withdraw');
 case 'poCurrency':return sheet('Currency',payBalance().map(r=>btn('poUnit:'+r.currency,`<b class="grow">${r.currency}</b>${shopMoney(r.available,r.currency)}${r.currency===payAmount.currency?icon('Check',18):''}`,'row')).join(''));
 case 'poUnit':if(payAmount&&payCurrencies().includes(id)){payAmount.currency=id;payAmount.value='';render()}return;
 case 'poMax':{
  const row=payBalance().find(r=>r.currency===payAmount.currency);
  if(!row)return render();
  payAmount.value=$('#poValue').value=row.currency==='USD'?(row.available/100).toFixed(2):String(row.available);
  $('#poAmount .err')?.remove();return;
 }
 case 'poSubmit':return paySubmit(id);
 case 'poHistory':return go('withdrawals');
 case 'poDetail':{
  const data=payRead(),r=data.requests.find(request=>request.id===id);
  if(!r)return;
  return sheet('Withdrawal details',`<div class="between poReference"><b>${r.id}</b><span class="poPending">${icon('Clock',15)}Pending</span></div>
    <small>${payDate(r.at)}</small>`+payDetails(r,data.accounts[r.account])+primary('close','Done'));
 }
 }
}
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='poSearch'){
  const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s-]/g,'');
  const q=clean(el.value);
  let count=0;
  dlg.querySelectorAll('.poBankList button').forEach((node,i)=>{
   node.hidden=!clean(payoutBanks[country][i].slice(1).join(' ')).includes(q);
   if(!node.hidden)count++;
  });
  $('#poMissing').hidden=!!count;
 }
 if(page==='payout'&&payDraft){
  if(el.name==='accountNo'){
   if(!payDraft.newImage&&payDraft.number&&payDraft.prior&&payDraft.qr&&payDraft.number!==el.value)clearPayoutQr();
   payDraft.number=el.value;
  }
  if(el.name==='accountName')payDraft.name=el.value;
 }
 if(el.id==='poValue'&&payAmount)payAmount.value=el.value;
 if(el.closest('#poAccount,#poAmount'))el.form?.querySelector('.err')?.remove();
});
document.addEventListener('change',e=>{
 if(e.target.id==='poQr'&&e.target.files?.length)payUpload(e.target.files[0]);
});
window.addEventListener('storage',e=>{
 if(!['refer','profile','withdraw','withdrawals'].includes(page))return;
 if(e.key!==payKey()&&!(page==='withdraw'&&e.key===refStorage()))return;
 if(dlg.open&&dlg.querySelector('[data-do^="poSubmit:"]')){payReview=null;dlg.close()}
 render();
});


for(const line of `Bank account|គណនីធនាគារ|Tài khoản ngân hàng|ບັນຊີທະນາຄານ
For referral withdrawals|សម្រាប់ដកកម្រៃណែនាំ|Để rút hoa hồng giới thiệu|ສຳລັບຖອນຄ່າແນະນຳ
Bank|ធនាគារ|Ngân hàng|ທະນາຄານ
Select a bank|ជ្រើសរើសធនាគារ|Chọn ngân hàng|ເລືອກທະນາຄານ
Search banks|ស្វែងរកធនាគារ|Tìm ngân hàng|ຄົ້ນຫາທະນາຄານ
No banks found|រកមិនឃើញធនាគារ|Không tìm thấy ngân hàng|ບໍ່ພົບທະນາຄານ
Account number|លេខគណនី|Số tài khoản|ເລກບັນຊີ
Account holder name|ឈ្មោះម្ចាស់គណនី|Tên chủ tài khoản|ຊື່ເຈົ້າຂອງບັນຊີ
Bank QR code (optional)|កូដ QR ធនាគារ (មិនបង្ខំ)|Mã QR ngân hàng (không bắt buộc)|ລະຫັດ QR ທະນາຄານ (ບໍ່ບັງຄັບ)
Bank QR code|កូដ QR ធនាគារ|Mã QR ngân hàng|ລະຫັດ QR ທະນາຄານ
Upload QR image|បញ្ចូលរូប QR|Tải ảnh QR lên|ອັບໂຫຼດຮູບ QR
Replace image|ប្ដូររូបភាព|Thay ảnh|ປ່ຽນຮູບ
Add bank account|បន្ថែមគណនីធនាគារ|Thêm tài khoản ngân hàng|ເພີ່ມບັນຊີທະນາຄານ
Save bank account|រក្សាទុកគណនីធនាគារ|Lưu tài khoản ngân hàng|ບັນທຶກບັນຊີທະນາຄານ
Bank account saved|បានរក្សាទុកគណនីធនាគារ|Đã lưu tài khoản ngân hàng|ບັນທຶກບັນຊີແລ້ວ
Check your account number.|សូមពិនិត្យលេខគណនី។|Kiểm tra số tài khoản.|ກວດເລກບັນຊີ.
Enter the account holder’s name.|បញ្ចូលឈ្មោះម្ចាស់គណនី។|Nhập tên chủ tài khoản.|ປ້ອນຊື່ເຈົ້າຂອງບັນຊີ.
Use test details only. Saved in this browser. No money moves.|ប្រើតែព័ត៌មានសាកល្បង។ ទិន្នន័យរក្សាទុកក្នុងកម្មវិធីរុករកនេះ។ គ្មានការផ្ទេរប្រាក់ពិតទេ។|Chỉ dùng thông tin mẫu. Dữ liệu lưu trên trình duyệt này. Không chuyển tiền thật.|ໃຊ້ແຕ່ຂໍ້ມູນທົດລອງ. ບັນທຶກໄວ້ໃນບຣາວເຊີນີ້. ບໍ່ມີການໂອນເງິນແທ້.
Withdraw|ដកប្រាក់|Rút tiền|ຖອນເງິນ
Available to withdraw|ប្រាក់អាចដកបាន|Có thể rút|ຍອດທີ່ຖອນໄດ້
Pending|កំពុងរង់ចាំ|Chờ duyệt|ລໍຖ້າ
Pending review|កំពុងរង់ចាំការពិនិត្យ|Đang chờ duyệt|ລໍຖ້າກວດສອບ
Withdrawal history|ប្រវត្តិដកប្រាក់|Lịch sử rút tiền|ປະຫວັດຖອນເງິນ
Withdrawal amount|ចំនួនប្រាក់ត្រូវដក|Số tiền rút|ຈຳນວນເງິນທີ່ຖອນ
Max|ទាំងអស់|Tối đa|ທັງໝົດ
Review withdrawal|ពិនិត្យការដកប្រាក់|Kiểm tra yêu cầu rút tiền|ກວດການຖອນເງິນ
Withdrawal details|ព័ត៌មានលម្អិតនៃការដកប្រាក់|Chi tiết rút tiền|ລາຍລະອຽດການຖອນເງິນ
Submit request|ដាក់សំណើ|Gửi yêu cầu|ສົ່ງຄຳຮ້ອງ
Withdrawal pending review|សំណើដកប្រាក់កំពុងរង់ចាំការពិនិត្យ|Yêu cầu rút tiền đang chờ duyệt|ຄຳຮ້ອງຖອນເງິນລໍຖ້າກວດສອບ
No withdrawals yet|មិនទាន់មានការដកប្រាក់|Chưa có yêu cầu rút tiền|ຍັງບໍ່ມີການຖອນເງິນ
No available referral balance|គ្មានកម្រៃណែនាំអាចដកបាន|Chưa có hoa hồng để rút|ບໍ່ມີຄ່າແນະນຳໃຫ້ຖອນ
Add your account to request a withdrawal.|បន្ថែមគណនីដើម្បីស្នើដកប្រាក់។|Thêm tài khoản để yêu cầu rút tiền.|ເພີ່ມບັນຊີເພື່ອຂໍຖອນເງິນ.
Requests are reviewed manually. Pending amounts are reserved.|សំណើត្រូវបានពិនិត្យដោយបុគ្គលិក។ ប្រាក់ដែលបានស្នើដកត្រូវបានរក្សាទុកដោយឡែក។|Nhân viên sẽ duyệt yêu cầu. Số tiền chờ duyệt được tạm giữ.|ພະນັກງານຈະກວດຄຳຮ້ອງ. ຍອດທີ່ລໍຖ້າຖືກກັນໄວ້.
Check the amount and available balance.|ពិនិត្យចំនួនទឹកប្រាក់ និងសមតុល្យដែលអាចដកបាន។|Kiểm tra số tiền và số dư khả dụng.|ກວດຈຳນວນເງິນແລະຍອດທີ່ຖອນໄດ້.
Review the account and amount again.|ពិនិត្យគណនី និងចំនួនប្រាក់ម្ដងទៀត។|Kiểm tra lại tài khoản và số tiền.|ກວດບັນຊີແລະຈຳນວນເງິນອີກຄັ້ງ.
Bank account changed. Open it again.|គណនីបានផ្លាស់ប្ដូរ។ សូមបើកម្ដងទៀត។|Tài khoản đã thay đổi. Hãy mở lại.|ບັນຊີປ່ຽນແລ້ວ. ເປີດອີກຄັ້ງ.
Could not save. Check browser storage and try again.|មិនអាចរក្សាទុកបាន។ ពិនិត្យទំហំផ្ទុក ហើយសាកម្ដងទៀត។|Không thể lưu. Kiểm tra bộ nhớ trình duyệt và thử lại.|ບັນທຶກບໍ່ໄດ້. ກວດພື້ນທີ່ເກັບຂໍ້ມູນແລ້ວລອງໃໝ່.`.split('\n')){
 const [key,km,vi,lo]=line.split('|');
 translations.set(key,{km,vi,lo});
}
