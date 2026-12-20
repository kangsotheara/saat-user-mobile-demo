'use strict';
// U03 · Camera and image import share one decoder. Review the recognized
// intent before mutation and release the camera on navigation or cancellation.
const qrCopy = {
 "scan": [
  "Scan QR",
  "ស្កេន QR",
  "Quét QR",
  "ສະແກນ QR"
 ],
 "aim": [
  "Place a QR code inside the frame",
  "ដាក់កូដ QR ក្នុងស៊ុម",
  "Đặt mã QR trong khung",
  "ວາງລະຫັດ QR ໃນກອບ"
 ],
 "purposes": [
  "Activate a device, connect an account or pay",
  "បើកដំណើរការឧបករណ៍ ភ្ជាប់គណនី ឬទូទាត់",
  "Kích hoạt thiết bị, liên kết tài khoản hoặc thanh toán",
  "ເປີດໃຊ້ອຸປະກອນ, ເຊື່ອມບັນຊີ ຫຼື ຊຳລະເງິນ"
 ],
 "flash": [
  "Flashlight",
  "ពិល",
  "Đèn pin",
  "ໄຟສາຍ"
 ],
 "photo": [
  "Upload QR image",
  "បញ្ចូលរូបភាព QR",
  "Tải ảnh QR",
  "ເລືອກຮູບ QR"
 ],
 "camera": [
  "Use camera",
  "ប្រើកាមេរ៉ា",
  "Dùng máy ảnh",
  "ໃຊ້ກ້ອງ"
 ],
 "blocked": [
  "Camera unavailable",
  "មិនអាចប្រើកាមេរ៉ា",
  "Không mở được máy ảnh",
  "ບໍ່ສາມາດໃຊ້ກ້ອງ"
 ],
 "enable": [
  "Allow camera access or choose a QR image.",
  "អនុញ្ញាតប្រើកាមេរ៉ា ឬជ្រើសរើសរូបភាព QR។",
  "Cho phép dùng máy ảnh hoặc chọn ảnh QR.",
  "ອະນຸຍາດໃຊ້ກ້ອງ ຫຼື ເລືອກຮູບ QR."
 ],
 "again": [
  "Scan again",
  "ស្កេនម្ដងទៀត",
  "Quét lại",
  "ສະແກນອີກຄັ້ງ"
 ],
 "unknown": [
  "Unsupported QR code",
  "កូដ QR មិនគាំទ្រ",
  "Mã QR không được hỗ trợ",
  "ບໍ່ຮອງຮັບລະຫັດ QR"
 ],
 "noCode": [
  "Choose a clear image with one QR code.",
  "ជ្រើសរូបភាពច្បាស់ដែលមានកូដ QR មួយ។",
  "Chọn ảnh rõ có một mã QR.",
  "ເລືອກຮູບທີ່ຊັດເຈນ ແລະ ມີ QR ດຽວ."
 ],
 "invalidPayment": [
  "Payment unavailable. Use an active SAAT demo QR.",
  "មិនអាចទូទាត់បាន។ សូមប្រើ QR សាកល្បង SAAT។",
  "Không thể thanh toán. Hãy dùng mã QR thử nghiệm SAAT còn hiệu lực.",
  "ໃຊ້ QR ທົດລອງ SAAT ທີ່ຍັງໃຊ້ໄດ້."
 ],
 "wrongMarket": [
  "This payment is for another country.",
  "ការទូទាត់នេះសម្រាប់ប្រទេសផ្សេង។",
  "Thanh toán này dành cho quốc gia khác.",
  "ການຊຳລະນີ້ສຳລັບປະເທດອື່ນ."
 ],
 "unavailable": [
  "Device unavailable for this account.",
  "គណនីនេះមិនអាចចូលប្រើឧបករណ៍បានទេ។",
  "Tài khoản này không có quyền truy cập thiết bị.",
  "ບັນຊີນີ້ໃຊ້ອຸປະກອນນີ້ບໍ່ໄດ້."
 ],
 "used": [
  "Already completed",
  "បានបញ្ចប់រួចហើយ",
  "Đã hoàn tất",
  "ສຳເລັດແລ້ວ"
 ],
 "activate": [
  "Activate device",
  "បើកដំណើរការឧបករណ៍",
  "Kích hoạt thiết bị",
  "ເປີດໃຊ້ອຸປະກອນ"
 ],
 "connect": [
  "Connect to my account",
  "ភ្ជាប់ទៅគណនីរបស់ខ្ញុំ",
  "Liên kết với tài khoản của tôi",
  "ເຊື່ອມກັບບັນຊີຂອງຂ້ອຍ"
 ],
 "pay": [
  "Review payment",
  "ពិនិត្យការទូទាត់",
  "Kiểm tra thanh toán",
  "ກວດສອບການຊຳລະ"
 ],
 "machine": [
  "Machine details",
  "ព័ត៌មានម៉ាស៊ីន",
  "Chi tiết máy",
  "ລາຍລະອຽດເຄື່ອງ"
 ],
 "next": [
  "Continue",
  "បន្ត",
  "Tiếp tục",
  "ຕໍ່ໄປ"
 ],
 "confirm": [
  "Confirm connection",
  "បញ្ជាក់ការភ្ជាប់",
  "Xác nhận liên kết",
  "ຢືນຢັນການເຊື່ອມ"
 ],
 "simulate": [
  "Simulate payment",
  "សាកល្បងទូទាត់",
  "Mô phỏng thanh toán",
  "ທົດລອງຊຳລະ"
 ],
 "demo": [
  "Demo only · No real changes or payments",
  "សាកល្បងតែប៉ុណ្ណោះ · គ្មានការទូទាត់ពិត",
  "Bản thử nghiệm · Không có thay đổi hay giao dịch thật",
  "ທົດລອງເທົ່ານັ້ນ · ບໍ່ມີການຊຳລະຈິງ"
 ],
 "done": [
  "Done",
  "រួចរាល់",
  "Xong",
  "ສຳເລັດ"
 ],
 "paymentDone": [
  "Payment simulated",
  "បានសាកល្បងទូទាត់",
  "Đã mô phỏng thanh toán",
  "ທົດລອງຊຳລະແລ້ວ"
 ],
 "connected": [
  "Account connected",
  "បានភ្ជាប់គណនី",
  "Đã liên kết tài khoản",
  "ເຊື່ອມບັນຊີແລ້ວ"
 ],
 "activated": [
  "Device activated",
  "បានបើកដំណើរការ",
  "Đã kích hoạt thiết bị",
  "ເປີດໃຊ້ອຸປະກອນແລ້ວ"
 ],
 "reading": [
  "Reading image…",
  "កំពុងអានរូបភាព…",
  "Đang đọc ảnh…",
  "ກຳລັງອ່ານຮູບ…"
 ],
 "device": [
  "Device details",
  "ព័ត៌មានឧបករណ៍",
  "Chi tiết thiết bị",
  "ລາຍລະອຽດອຸປະກອນ"
 ]
};

const qrText=k=>qrCopy[k]?.[{en:0,km:1,vi:2,lo:3}[lang]]||tr(k);
const qrInvoices={
 KH:{ref:'KH-1024',provider:'KHQR',amount:10000,currency:'KHR'},
 VN:{ref:'VN-1024',provider:'VietQR',amount:50000,currency:'VND'},
 LA:{ref:'LA-1024',provider:'LaoQR',amount:50000,currency:'LAK'}
};
const publicMachines={
 'SW-TK001':0,'SI-CM002':2,'EV-AE003':5,'WS-PH004':3,'CF-BK005':1,
 'SW-CM007':6,'VM-AE008':4,'SI-RK009':2,'CF-TK010':1,'SW-BK012':0
};
const demoEquipment=['WATER','ICE','EV','WASH','DRYER','DETERGENT','COFFEE','NOODLE','SNACK','BAY','VACUUM','PUMP','GATE','MINI'];
const boardKinds={GPS:'gps',SL:'lock',WF:'filter',SP:'plug'};
// Resolve only known demo actions. Never treat user input as a URL or an amount.
function resolveQR(raw,state,market){
 const error=reason=>({kind:'error',reason});
 if(typeof raw!=='string'||raw.length>1024||/[\u0000-\u001f]/.test(raw))return error('unknown');
 const token=raw.trim(), used=ref=>state.qrRecords?.includes(ref);
 if(token==='SAAT:1:STORE')return {kind:'store'};
 if(market==='KH'&&/^SAAT:1:CARD:(8302|4618|5724)$/.test(token))return {kind:'card',id:token.slice(-4)};
 if(token==='SAAT:1:CARD:8302')return {kind:'card',id:'8302'};
 if(token==='SAAT:1:CONNECT:COUNTER-01')return used('COUNTER-01')?error('used'):{kind:'connect',ref:'COUNTER-01'};
 if(/^SAAT:1:PAY:(KH|VN|LA)-1024$/.test(token)){
   const bill=qrInvoices[market];
   if(token!=='SAAT:1:PAY:'+bill.ref)return error('wrongMarket');
   if(market==='KH')return error('Use an external banking app for payment QR codes.');
   return used(bill.ref)?error('used'):{kind:'pay',...bill};
 }
 if(market==='KH'&&token.startsWith('000201'))return error('Use an external banking app for payment QR codes.');
 if(/^(000201|SAAT SUPPLY-|SAAT DEMO ONLY|SAAT:1:PAY:)/.test(token))return error('invalidPayment');
 const activate=token.startsWith('SAAT:1:ACTIVATE:');
 const id=token.replace(/^(SAAT-DEMO:|SAAT:1:(?:MACHINE|ACTIVATE):)/,'');
 if(!/^[A-Z0-9][A-Z0-9-]{2,48}$/.test(id))return error('unknown');
 if(!activate&&Object.hasOwn(publicMachines,id))return {kind:'machine',id,index:publicMachines[id]};
 const paired=state.devices.find(d=>d.id===id);
 if(paired)return {kind:'device',id,name:paired.name};
 const board=/^(GPS|SL|WF|SP)-\d{4,12}$/.exec(id);
 if(board)return {kind:'pair',id,type:boardKinds[board[1]]};
 if(demoEquipment.includes(id.replace(/^DEMO-/,''))&&id.startsWith('DEMO-'))return {kind:'activate',id};
 return error(id===token?'unknown':'unavailable');
}
function confirmQR(intent,state,market){
 const ref=intent.ref;
 if((market==='KH'&&intent.kind==='pay')||state.qrRecords?.includes(ref))return false;
 if(intent.kind==='pay'?ref!==qrInvoices[market].ref:intent.kind!=='connect'||ref!=='COUNTER-01')return false;
 (state.qrRecords??=[]).push(ref);
 return true;
}

function qrReader(){
 try{return new BarcodeDetector({formats:['qr_code']})}catch{return null}
}
async function decodeQR(input,reader,video=false){
 if(reader){
   try{
     const hits=await reader.detect(input);
     if(hits.length>1)return null;
     if(hits.length)return hits[0].rawValue;
     if(video)return '';
   }catch{/* Use the local decoder if the browser cannot handle this input. */}
 }
 const w=video?input.videoWidth:input.naturalWidth,h=video?input.videoHeight:input.naturalHeight;
 if(!w||!h)return '';
 const scale=Math.min(1,(video?720:1700)/Math.max(w,h));
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(w*scale));
 canvas.height=Math.max(1,Math.round(h*scale));
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(input,0,0,canvas.width,canvas.height);
 if(!window.jsQR)await import('./jsQR.js');
 const read=()=>window.jsQR(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height,
   {inversionAttempts:video?'dontInvert':'attemptBoth'});
 const found=read();
 if(found&&!video){
   const a=found.location;
   ctx.beginPath();
   for(const p of [a.topLeftCorner,a.topRightCorner,a.bottomRightCorner,a.bottomLeftCorner])ctx.lineTo(p.x,p.y);
   ctx.closePath();ctx.fillStyle='white';ctx.fill();
   if(read())return null;
 }
 return found?.data||'';
}


let disposeScan;
function mountScan(){
 const q=qrText, customer=s, account=key(), market=country;
 let generation=0,stream,timer,mode,light=false,action=null;
 const deviceScan=arg==='iot';
 const linking=market==='KH'&&arg==='card';
 const samples=linking?sampleCards.filter(id=>!s.bank.cards[id]?.linked):[];
 const upload=cls=>`<label class="${cls}">${icon('Images')}${q('photo')}<input type="file" accept="image/*"></label>`;
 app.innerHTML=`<main class="uq" aria-label="${q('scan')}">
   <video playsinline autoplay muted></video>
   <div class="uq-top">${ib('back','X',tr('Close'),'')}<h1>${q('scan')}</h1></div>
   <div class="uq-aim"><div class="uq-frame"></div><p aria-live="polite"></p></div>
   <footer class="uq-bottom"><p>${deviceScan?tr('Scan device QR'):linking?tr('Scan the QR on a SAAT NFC card to link it to Asia Weiluy.'):market==='KH'?tr('Scan a device, machine, card or account QR'):q('purposes')}</p><div>
   <button id="torch" hidden aria-pressed="false">${icon('Flashlight')}${q('flash')}</button>
   ${upload('')}</div>
   ${deviceScan?`<div class="awSamples"><button type="button" data-sample="plug"><img width="28" height="28" alt="" src="${samplePlugQR}">${tr('Try demo QR')} · ${tr('Smart plug')}</button></div>`:''}
   ${samples.length?`<div class="awSamples"><span>${tr('Try a sample card')}</span>${samples.map(id=>`<button type="button" data-sample="${id}"><img width="28" height="28" alt="" src="${demoCodes[id]}">${id}</button>`).join('')}</div>`:''}</footer><div class="uq-layer" hidden></div></main>`;
 const root=$('.uq'),video=$('.uq video'),layer=$('.uq-layer'),torch=$('#torch');
 const current=id=>generation===id&&root.isConnected&&s===customer&&key()===account;
 function stop(){
   generation++;clearTimeout(timer);
   stream?.getTracks().forEach(t=>t.stop());
   stream=null;video.srcObject=null;video.className='';
   light=false;torch.hidden=true;torch.setAttribute('aria-pressed','false');
 }
 function show(next){
   mode=next;
   const review=next==='review',blocked=next==='blocked';
   layer.hidden=!review;
   if(!review){layer.innerHTML='';action=null}
   for(const el of root.querySelectorAll('.uq-top,.uq-aim,.uq-bottom'))el.inert=review;
   root.querySelector('footer input').disabled=review||next==='photo';
   $('.uq-frame').innerHTML='<i></i>'.repeat(4)+(next==='reading'?'<div class="uq-beam"></div>':
     blocked?icon('Camera',46)+'<strong>'+q('blocked')+'</strong><button class="uq-enable">'+q('camera')+'</button>':icon('ScanLine',60));
   $('.uq-aim p').textContent=q(blocked?'enable':next==='photo'?'reading':'aim');
 }
 function review(raw,done){
   stop();show('review');
   const result=done||(!raw?{kind:'error',reason:'noCode'}:resolveQR(raw,s,country));
   const {kind,id,ref}=result;
   if(deviceScan&&['pair','activate'].includes(kind)){
     back();return addDevice(result);
   }
   if(linking&&kind==='card'){
     back();return cardScanResult(id);
   }
   const title=q(result.reason||({store:'SAAT Market',card:'SAAT card',pair:'Add device'})[kind]||kind);
   const glyph={connect:'Link2',pay:'WalletCards',store:'Store',error:'CircleAlert',card:'CreditCard'};
   const detail=kind==='machine'?tr(stationIdentity(id).name)+' · '+id+' · '+machineStatusText(machineState(id)):
     kind==='device'?result.name+' · '+id:kind==='pair'?tr(gear[result.type][0])+' · '+id:
     kind==='activate'?id+' · '+code()+' · '+tr(area()):kind==='connect'?ref+' · '+code():
     kind==='card'?'SAAT NFC •• '+id:kind==='pay'?'SAAT · '+result.provider+' · '+ref:result.detail||'';
   const amount=kind==='pay'?result.amount.toLocaleString(lang)+' '+result.currency:'';
   const label=q(kind==='pay'?'simulate':kind==='connect'?'confirm':'next');
   layer.innerHTML=`<div class="uq-sheet" role="dialog" aria-modal="true" aria-labelledby="uq-title">
     <span>${icon(done?'Check':(kind==='machine'&&waterMachines[id]?.model.symbol)||glyph[kind]||'MonitorSmartphone',30)}</span>
     <h2 id="uq-title">${title}</h2>${detail?'<p>'+esc(detail)+'</p>':''}${amount?'<b>'+amount+'</b>':''}
     ${kind!=='error'?'<small>'+q('demo')+'</small>':''}
     ${!done&&kind!=='error'?'<button class="primary" id="qrGo">'+label+'</button>':''}
     ${done?btn('back',q('done'),'primary'):''}
     <button class="secondary" id="again">${q('again')}</button>
     ${kind==='error'?upload('uq-retry'):''}</div>`;
   $('#again').focus({preventScroll:true});
   const session=generation;
   action=()=>{
     if(!current(session))return;
     switch(kind){
       case 'card':
         if(market==='KH'){back();return cardScanResult(id)}
         return go('cards','',true);
       case 'store':return go('market','',true);
       case 'device':return go('device',id,true);
       case 'machine':return go('station',result.id,true);
       case 'activate':case 'pair':back();return addDevice(result);
       case 'connect':case 'pay':{
         if(!confirmQR(result,s,country))return review(null,{kind:'error',reason:'used'});
         const kindDone=kind==='pay'?'paymentDone':'connected';
         const summary=ref+(amount?' · '+amount:'');
         record(qrCopy[kindDone][0],summary);
         return review(null,{kind:kindDone,detail:summary});
       }
     }
   };
 }
 async function start(){
   stop();show('starting');
   if(document.hidden)return;
   const session=generation,reader=qrReader();
   const valid=()=>current(session);
   const blocked=()=>{if(valid()){stop();show('blocked')}};
   async function tick(){
     if(!valid())return;
     try{
       if(video.readyState>=2){
         const value=await decodeQR(video,reader,true);
         if(valid()&&value!=='')return review(value);
       }
     }catch{/* Drop an unreadable frame and try the next one. */}
     if(valid())timer=setTimeout(tick,reader?115:245);
   }
   try{
     const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false});
     if(!valid()){media.getTracks().forEach(t=>t.stop());return}
     stream=media;video.srcObject=media;await video.play();
     if(!valid())return;
     const t=media.getVideoTracks()[0];t.onended=blocked;
     torch.hidden=!t.getCapabilities?.().torch;
     video.className='ready';show('reading');tick();
   }catch{blocked()}
 }
 torch.onclick=async()=>{
   const session=generation;
   try{
     await stream.getVideoTracks()[0].applyConstraints({advanced:[{torch:!light}]});
     if(current(session)){light=!light;torch.setAttribute('aria-pressed',String(light))}
   }catch{if(current(session))torch.hidden=true}
 };
 root.onchange=async e=>{
   const file=e.target.files?.[0];
   if(!file)return;
   e.target.value='';stop();show('photo');
   const session=generation;
   if(file.size>25*1024*1024||file.type==='image/svg+xml')return review(null);
   const url=URL.createObjectURL(file);
   try{
     const img=new Image();img.src=url;await img.decode();
     if(!current(session))return;
     const value=await decodeQR(img,qrReader());
     if(current(session))review(value);
   }catch{if(current(session))review(null)}
   finally{URL.revokeObjectURL(url)}
 };
 root.onclick=async e=>{
   const sample=e.target.closest('[data-sample]');
   if(sample&&mode!=='photo'){
     stop();show('photo');const session=generation;
     try{
       const image=sample.querySelector('img');await image.decode();
       const raw=await decodeQR(image,qrReader());
       if(current(session))review(raw);
     }catch{if(current(session))review(null)}
     return;
   }
   if(e.target===layer||e.target.closest('#again,.uq-enable'))start();
   else if(e.target.closest('#qrGo'))action?.();
 };
 const escape=e=>{if(e.key==='Escape')mode==='review'?start():back()};
 function visibility(){if(mode==='reading'||mode==='starting')document.hidden?stop():start()}
 document.addEventListener('visibilitychange',visibility);
 document.addEventListener('keydown',escape);
 window.addEventListener('pagehide',stop);
 window.addEventListener('pageshow',visibility);
 disposeScan=()=>{
   stop();action=null;disposeScan=null;
   document.removeEventListener('visibilitychange',visibility);
   document.removeEventListener('keydown',escape);
   window.removeEventListener('pagehide',stop);
   window.removeEventListener('pageshow',visibility);
   if(location.hash==='#/scan')history.replaceState(null,'',location.pathname+location.search);
 };
 start();
}
