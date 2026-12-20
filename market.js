'use strict';
// U09–10 · Review the delivery address, goods, fees and currency before
// confirmation. Save the order snapshot. Requote changed fees before payment.
// Market prices are integer local amounts, or cents for USD. These fixtures
// mirror the Business demo's depot distances and ten-unit delivery bands.
const shopStages=['Awaiting payment','Pending confirmation','Confirmed','Shipping','Delivered'];
const shopDepots={KH:[11.567,104.899],VN:[10.868,106.666],LA:[17.972,102.606]};
const shopRates={KHR:[4000,7000,11000,2000],USD:[100,175,275,50],VND:[20000,32000,50000,10000],LAK:[15000,25000,40000,8000]};
const shopCurrency=()=>country==='KH'?(s.usd?'USD':'KHR'):country==='VN'?'VND':'LAK';
const shopUnit=(price,currency)=>currency==='USD'?Math.round(price/40):price*m.scale;
const shopMoney=(amount,currency=shopCurrency())=>currency==='USD'?'$'+(amount/100).toFixed(2):
 amount.toLocaleString({en:'en-US',vi:'vi-VN',km:'km-KH',lo:'lo-LA'}[lang])+' '+m.unit;
const shopPrice=(price,n=1)=>shopMoney(n*shopUnit(price,shopCurrency()));
const shopPhone=()=>s.deliveryPhone||member(phone)?.[2]||phone;
const shopDate=iso=>iso?new Date(iso).toLocaleString(lang,{month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
const shopNetwork=()=>country==='KH'?'External KHQR':m.pay;
const selectedAddress=()=>s.addresses.find(a=>a.id===s.shipTo)||s.addresses[0];
const shopOrder=()=>s.orders.find(o=>o.id===arg);
function shopInit(){
 if(!s.addresses){
  const street={KH:'12, Street 310',VN:'12 Đường Lê Lợi',LA:'12 ຖະໜົນເຊດຖາທິລາດ'}[country];
  s.addresses=['demo','demo4','demo5','demo6'].includes(phone)?[{id:'a1',name:tr('My home'),street:street+', '+m.areas[0]+', '+m.city,pin:[...m.center]}]:[];
  s.nextAddress=2;
 }
 for(const o of s.orders){
  if(o.lines)continue;
  const currency={KH:'KHR',VN:'VND',LA:'LAK'}[country];
  Object.assign(o,{currency,step:Math.min(4,o.step+1),events:[],fee:0,km:null,
   address:{name:tr('Delivery address'),street:o.address+', '+m.areas[o.zone],pin:null},
   mobile:o.mobile||'',lines:shopLines(o.items,currency),subtotal:o.sum*m.scale});
 }
}
function parseShopPin(raw){
 let text=String(raw||'').trim();
 try{text=decodeURIComponent(text)}catch{return null}
 const match=text.match(/!3d(-?\d+\.?\d*)!4d(-?\d+\.?\d*)(?=!|$|[&#])/i)||
  text.match(/(?:^|[?&](?:q|query|ll|destination)=|@)(-?\d+(?:\.\d+)?)\s*,\s*\+?(-?\d+(?:\.\d+)?)(?:$|[&#]|,\d+(?:\.\d+)?z)/i);
 if(!match||Math.abs(+match[1])>90||Math.abs(+match[2])>180)return null;
 return [+match[1],+match[2]];
}
function shopDelivery(pin,lines,currency){
 const [lat,lng]=shopDepots[country],rad=Math.PI/180;
 const h=Math.sin((pin[0]-lat)*rad/2)**2+Math.cos(lat*rad)*Math.cos(pin[0]*rad)*Math.sin((pin[1]-lng)*rad/2)**2;
 const km=12742*Math.asin(Math.sqrt(Math.min(1,h)));
 const rates=shopRates[currency],units=lines.reduce((n,l)=>n+l.qty,0);
 return {km,fee:rates[km<=5?0:km<=15?1:2]+rates[3]*Math.floor(Math.max(0,units-1)/10)};
}
function shopLines(entries,currency){
 return entries.map(([index,qty])=>({i:+index,qty,unit:shopUnit(goods[index][2],currency),name:goods[index][0]}));
}
function shopQuote(){
 const currency=shopCurrency(),lines=shopLines(Object.entries(s.cart),currency),address=selectedAddress();
 const subtotal=lines.reduce((v,l)=>v+l.qty*l.unit,0);
 return {currency,lines,address,mobile:s.cartPhone||shopPhone(),subtotal,...refTerms(subtotal),
  ...(address?shopDelivery(address.pin,lines,currency):{km:null,fee:null})};
}
const shopTotal=o=>shopMoney(o.subtotal-(o.discount||0)+o.fee,o.currency);
function shopEvent(o,step){
 o.step=step;o.events.push({step,at:new Date().toISOString(),fee:o.fee});
 record(o.id+' · '+tr(shopStages[step]),shopTotal(o));
}
function placeShopOrder(){
 if(!count()||!selectedAddress())return;
 const q=shopQuote(),id='SA-'+(1001+s.orders.length);
 const o={...q,id,address:{...q.address,pin:[...q.address.pin]},events:[],rewardId:q.reward?refUid():null};
 s.orders.unshift(o);s.cart={};delete s.cartPhone;delete s.shipTo;refClear();
 shopEvent(o,0);
 views=[['market','','All','',0],['orders','','All','',0],['order',id,'All','',0]];
 go('payment',id,true);
}
function shopAdvance(o,from){
 if(!o||o.step!==from||from<0||from>=4)return false;
 if(from===0&&!refPayment(o))return false;
 shopEvent(o,from+1);return true;
}
function shopChangeAddress(o,a,approved=false){
 if(!o||o.step>1||!a)return;
 const change=shopDelivery(a.pin,o.lines,o.currency);
 const repay=o.step===1&&o.fee!==change.fee;
 if(repay&&!approved){
  return sheet('Delivery fee changed',`<p>Changing this address requires a new simulated payment.</p>
   <h2>${shopMoney(o.fee,o.currency)} → ${shopMoney(change.fee,o.currency)}</h2>
   <p>${tr('Total')} · ${shopTotal({...o,...change})}</p>${primary('shopApprove:'+a.id,'Change and pay again')}${btn('close','Cancel','secondary')}`);
 }
 Object.assign(o,change,{address:{...a,pin:[...a.pin]}});
 if(repay){refSuspend(o);shopEvent(o,0)}else save();
 render();if(repay)go('payment',o.id);
}
function shopReorder(o){
 if(o?.step!==4)return;
 const next={...s.cart};
 for(const l of o.lines){
  if(!goods[l.i]||goods[l.i][0]!==l.name)return toast('Product unavailable');
  next[l.i]=(next[l.i]||0)+l.qty;
  if(next[l.i]>99)return toast('Maximum 99 per item.');
 }
 s.cart=next;save();go('cart');
}
function shopAddressText(a){
 return `<span class="grow" data-raw><b>${esc(a.name)}</b><small>${esc(a.street)}</small></span>`;
}
const shopMapLink=a=>a.pin?`<a class="shopLink" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(a.pin.join(','))}">${icon('MapPin',16)}Google Maps${icon('ArrowUpRight',15)}</a>`:'';
function shopBook(){
 return (s.addresses.length?s.addresses.map((a,i)=>`<section class="box shopBox">
 <div class="shopLine">${tile(i?'MapPin':'House','#08796b')}${shopAddressText(a)}${ib('shopEdit:'+a.id,'Pencil','Edit address')}</div>
 <div class="shopTools">${i?btn('shopDefault:'+a.id,'Set as default','link'):`<span class="shopBadge">${icon('Check',15)}Default</span>`}
 ${shopMapLink(a)}${ib('shopRemove:'+a.id,'Trash2','Delete address','shopTrash')}</div></section>`).join(''):empty('No saved addresses'))+
 primary('shopEdit','Add address','Plus')+'<p class="note">Demo only. Use fictional delivery details.</p>';
}
function shopPicker(){
 const current=page==='order'?shopOrder()?.address:selectedAddress();
 return sheet('Delivery address',s.addresses.map(a=>btn('shopPick:'+a.id,
  tile('MapPin','#1769ed')+shopAddressText(a)+(JSON.stringify(a)===JSON.stringify(current)?icon('Check'):icon('ChevronRight',17)),'row')).join('')+
 primary('shopEdit','Add address','Plus')+btn('addresses','Address book','secondary'));
}
function shopEditor(a){
 const start=a?.pin||m.center;
 sheet(a?'Edit address':'Add address',`<form id="shopAddress" data-id="${a?.id||''}">
 <label>Address name<input name="label" autocomplete="off" maxlength="50" value="${esc(a?.name||'')}" placeholder="Home or office" required></label>
 <label>Street address<textarea name="street" rows="2" required minlength="6" maxlength="200" autocomplete="off">${esc(a?.street||'')}</textarea></label>
 <label for="shopPin">Map pin</label>
 <div class="shopMap" id="shopMap"><span>${tr('Sample map')} · ${m.city}</span><i>${icon('MapPin',32)}</i></div>
 <small>Tap or drag the pin, or paste coordinates from Google Maps.</small>
 <input id="shopPin" aria-label="Map pin" name="pin" required autocomplete="off" value="${a?start.join(', '):''}" placeholder="${m.center.join(', ')}">
 <div class="shopTools"><button type="button" id="shopCenter" class="link">${icon('LocateFixed',16)}${m.city}</button><span id="shopPreview">${a?shopMapLink(a):''}</span></div>
 <label class="consent"><input type="checkbox" name="preferred" ${!s.addresses.length||a===s.addresses[0]?'checked disabled':''}>Set as default</label>
 <small>Demo only. Use fictional delivery details.</small><button class="primary">Save address</button></form>`);
 const map=$('#shopMap'),field=$('#shopPin'),marker=map.querySelector('i');
 let center=[...start];
 function display(pin){
  field.value=pin.join(', ');$('#shopPreview').innerHTML=shopMapLink({pin});
 }
 function move(e){
  const r=map.getBoundingClientRect(),clip=v=>Math.min(1,Math.max(0,v));
  const x=clip((e.clientX-r.left)/r.width),y=clip((e.clientY-r.top)/r.height);
  marker.style.left=x*100+'%';marker.style.top=y*100+'%';
  display([+(center[0]+(.5-y)*.18).toFixed(6),+(center[1]+(x-.5)*.36).toFixed(6)]);
 }
 $('#shopCenter').onclick=()=>{display(m.center);field.oninput()};
 map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);move(e)};
 map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId))move(e)};
 field.oninput=()=>{
  const pin=parseShopPin(field.value);$('#shopPreview').innerHTML=pin?shopMapLink({pin}):'';
  if(pin){center=pin;marker.style.left=marker.style.top='50%'}
 };
}
function shopChoose(a,approved=false){
 if(!a)return;
 if(page==='order')return shopChangeAddress(shopOrder(),a,approved);
 if(page==='cart'||page==='checkout')s.shipTo=a.id;
 save();render();
}
function shopSubmit(form,f){
 if(form.id==='shopPhone'){
  const mobile=f.mobile.trim().replace(/[\s().-]/g,'');
  if(!/^\+?\d{7,15}$/.test(mobile))return fail('Enter a valid phone number.');
  if(f.preferred)s.deliveryPhone=mobile;
  s.cartPhone=mobile;dlg.close();save();return render();
 }
 const pin=parseShopPin(f.pin),name=f.label.trim(),street=f.street.trim();
 if(!name||name.length>50||street.length<6||street.length>200)return fail('Enter a name and a full street address.');
 if(!pin)return fail('Enter latitude and longitude or a Google Maps link with coordinates.');
 const id=form.dataset.id||'a'+s.nextAddress++;
 const a={id,name,street,pin},index=s.addresses.findIndex(x=>x.id===id);
 if(index>=0)s.addresses.splice(index,1);
 s.addresses.splice(f.preferred||index===0?0:index<0?s.addresses.length:index,0,a);
 dlg.close();save();shopChoose(a);
}

function shopToolbar(){
 return `<div class="shopNav">${btn('orders',icon('Package',18)+'Orders','link')}
 ${btn('addresses',icon('MapPinned',18)+'Address book','link')}
 ${btn('report:market',icon('CircleAlert',17)+'Report issue','link')}
 ${country==='KH'?btn('shopCurrency',shopCurrency()+icon('ChevronDown',14),'shopCurrency'):''}</div>`;
}
function shopDeliveryBox(o,editing=false){
 const choose=o.address?'shopSelect':'shopEdit';
 return `<section class="box shopBox"><div class="shopLine"><b>Delivery address</b>${o.address&&(editing||o.step<2)?btn(choose,'Change','link'):''}</div>
 ${o.address?`<div class="shopLine">${tile('MapPin','#08796b')}${shopAddressText(o.address)}</div>
 ${o.address.pin?`<div class="shopLine">${shopMapLink(o.address)}<small>${o.km.toFixed(1)} km</small></div>`:''}`:primary(choose,'Add address','Plus')}
 ${o.mobile?`<div class="shopLine shopDivider"><span><small>Delivery phone</small><b data-raw>${esc(o.mobile)}</b></span>${editing?ib('shopPhone','Pencil','Edit phone'):''}</div>`:''}</section>`;
}
function shopBill(o,editing=false){
 const fmt=value=>shopMoney(value,o.currency);
 return `<section class="box shopBox">${o.lines.map(l=>`<div class="shopLine shopGoods">${img(goods[l.i][1])}
 <span class="grow"><b>${esc(l.name)}</b><small>${editing?'':l.qty+' × '}${fmt(l.unit)}</small></span>
 ${editing?step(String(l.i),l.qty):`<b>${fmt(l.unit*l.qty)}</b>`}</div>`).join('')}
 <div class="shopLine shopDivider"><span>Subtotal</span><span>${fmt(o.subtotal)}</span></div>
 ${o.discount?`<div class="shopLine refSaving"><span>${o.ref?tr('Coupon')+' · '+esc(o.ref):tr('Automatic discount')} · 5%</span><b>−${fmt(o.discount)}</b></div>`:''}
 <div class="shopLine"><span>Delivery fee</span><span>${o.fee==null?'—':fmt(o.fee)}</span></div>
 <div class="shopLine shopTotal"><b>Total</b><strong>${o.fee==null?'—':shopTotal(o)}</strong></div>
</section>`;
}
function shopCart(){
 if(!count())return empty('Your cart is empty.','market','Browse products');
 const o=shopQuote(),edit=page==='cart';
 return refCoupon(o)+shopDeliveryBox(o,true)+shopBill(o,edit)+
 (edit?primary('checkout','Checkout','ShoppingCart')+btn('market','Continue shopping','secondary'):
 `<div class="shopMethod">${icon('QrCode',19)}<span>${shopNetwork()}</span> · <span>Simulation</span></div>`+
 (o.address?primary('shopPlace',tr('Place order')+' · '+shopTotal(o),'Package'):'<p class="note">Add a delivery address.</p>')+
 btn('back','Edit cart','secondary'));
}
function shopPayment(o){
 return `<section class="box shopBox shopPayment">
 <div class="shopBadge">${shopNetwork()}</div><h1>${shopTotal(o)}</h1><small>${o.id}</small>
 <img alt="Sample QR" src="${shopCodes[country]}"><small>No money will move. This is a sample QR.</small></section>
 ${o.reward?`<div class="refPay">${icon('Ticket',17)}${o.ref||tr('Automatic discount')} · 5% · −${shopMoney(o.discount,o.currency)}</div>`:''}${primary('shopPay','Simulate payment','CircleCheck')}${btn('back','Pay later','secondary')}${shopBill(o)}${shopDeliveryBox(o)}`;
}
function shopHistory(){
 if(!s.orders.length)return empty('No orders yet.','market','Explore Market');
 return s.orders.map(o=>btn('order:'+o.id,`<div class="shopLine"><b>${o.id}</b><span class="shopBadge stage${o.step}">${shopStages[o.step]}</span></div>
 <div class="shopLine">${img(goods[o.lines[0].i][1])}<span class="grow"><b>${esc(o.lines[0].name)}${o.lines.length>1?' +'+(o.lines.length-1):''}</b>
 <small>${shopDate(o.events[0]?.at)}</small></span><b>${shopTotal(o)}</b>${icon('ChevronRight',16)}</div>`,'box shopBox shopHistory')).join('');
}
function shopTracking(o){
 const events=o.events.slice(Math.max(0,o.events.findLastIndex(e=>e.step===0)));
 return `<section class="box shopBox"><div class="shopLine"><b>${o.id}</b><span class="shopBadge stage${o.step}">${shopStages[o.step]}</span></div>
 <ol class="shopSteps">${shopStages.map((stage,i)=>`<li class="${i<=o.step?'done':''}" ${i===o.step?'aria-current="step"':''}>
 <span>${i<=o.step?icon('Check',13):i+1}</span><b>${stage}</b><small>${shopDate(events.find(e=>e.step===i)?.at)}</small></li>`).join('')}</ol>
 <small>${shopNetwork()} · Simulation</small>
 ${events.length!==o.events.length?'<small>Delivery fee changed</small>':''}</section>`;
}
function shopDetails(o){
 let controls='';
 if(o.step===0)controls=primary('payment:'+o.id,'Resume payment','QrCode');
 else if(o.step<4){
  controls=`<details class="box shopBox"><summary>Delivery simulation</summary>
  ${o.step===3?`<label>Delivery photo (optional)<input id="shopProof" type="file" accept="image/jpeg,image/png,image/webp"></label><small>Demo only. Use fictional delivery details.</small>`:''}
  ${primary('shopNext:'+o.step,['','Confirm order','Start shipping','Mark delivered'][o.step],'Truck')}</details>`;
 }else{
  controls=(o.proof?`<section class="box shopBox"><b>Proof of delivery</b><img class="shopProof" alt="Proof of delivery" src="${esc(o.proof)}"></section>`:'')+
   primary('shopAgain','Order again','RefreshCw')+(o.lines.some(l=>group(l.i)==='Devices')?btn('add',icon('Cpu')+'Register a device','secondary'):'');
 }
 return shopTracking(o)+controls+(o.reward?btn('refer',icon('UsersRound',18)+'Refer & earn','secondary'):'')+shopDeliveryBox(o)+shopBill(o)+btn('report:order',icon('CircleAlert',18)+'Report issue','reportLink link')+btn('shopOrders','View orders','secondary');
}
function shopView(){
 shopInit();
 if(['payment','order','orders'].includes(page))refRefreshOrders();
 switch(page){
  case 'market':return shopToolbar()+refMarket()+search('Search SAAT Market',['All','Devices','Household','Food']);
  case 'addresses':return shopBook();
  case 'cart':case 'checkout':return shopCart();
  case 'orders':return shopHistory();
  case 'order':case 'payment':{
   const o=shopOrder();
   if(!o)return empty('No orders yet.','orders','View orders');
   const warning=o.step===0&&o.couponUpdated?'<div class="rfNotice">Your connection changed. Review the updated total before paying.</div>':'';
   return warning+(page==='payment'&&o.step===0?shopPayment(o):shopDetails(o));
  }
 }
}
async function compressedPhoto(file,maxSide){
 if(!file.size||file.size>5*1024**2||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Invalid image');
 const url=URL.createObjectURL(file);
 try{
  const image=new Image();image.src=url;await image.decode();
  const ratio=Math.min(1,maxSide/Math.max(image.width,image.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const photo=canvas.toDataURL('image/jpeg',.73);
  if(!photo.startsWith('data:image/jpeg;base64,'))throw Error('Image conversion failed');
  return photo;
 }finally{URL.revokeObjectURL(url)}
}
async function shopProof(o,file){
 try{
  const photo=await compressedPhoto(file,560);
  if(page!=='order'||shopOrder()!==o||o.step!==3)return;
  o.proof=photo;
  shopAdvance(o,3);render();
 }catch{toast('Choose a JPG, PNG or WebP up to 5 MB.')}
}
function shopAction(action,id){
 const a=s.addresses?.find(x=>x.id===id),o=shopOrder();
 switch(action){
 case 'shopCurrency':return sheet('Currency',['KHR','USD'].map(c=>btn('shopSet:'+c,c+(shopCurrency()===c?icon('Check',17):''),'row')).join(''));
 case 'shopSet':if(country==='KH'){s.usd=id==='USD';save();render()}return;
 case 'shopSelect':return shopPicker();
 case 'shopEdit':return shopEditor(a);
 case 'shopDefault':
  if(a){s.addresses=[a,...s.addresses.filter(x=>x!==a)];save();render()}return;
 case 'shopRemove':
  if(a)return sheet('Delete address?',`<p data-raw>${esc(a.name)} · ${esc(a.street)}</p>`+primary('shopDelete:'+id,'Delete address','Trash2')+btn('close','Cancel','secondary'));
  return;
 case 'shopDelete':
  s.addresses=s.addresses.filter(x=>x!==a);if(s.shipTo===id)delete s.shipTo;save();return render();
 case 'shopApprove':case 'shopPick':return shopChoose(a,action==='shopApprove');
 case 'shopPhone':return sheet('Delivery phone',`<form id="shopPhone">
  <label>Phone number<input type="tel" name="mobile" maxlength="24" required autocomplete="off" value="${esc(s.cartPhone||shopPhone())}"></label>
  <label class="consent"><input type="checkbox" name="preferred">Set as default</label>
  <button class="primary">Save</button></form>`);
 case 'shopPlace':if(page==='checkout')return placeShopOrder();return;
 case 'shopPay':if(page==='payment'&&shopAdvance(o,0))return back();return;
 case 'shopNext':{
  if(page!=='order'||!o||o.step!==+id||o.step<1||o.step>=4)return;
  const photo=$('#shopProof')?.files?.[0];
  if(o.step===3&&photo)return shopProof(o,photo);
  shopAdvance(o,+id);render();return;
 }
 case 'shopOrders':if(views.at(-1)?.[0]==='orders')return back();return go('orders','',true);
 case 'shopAgain':return shopReorder(o);
 }
}


const shopCodes={"KH":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALkAAAC5CAYAAAB0rZ5cAAAFnUlEQVR4Ae3BQY4cwREEQY/C/P/LLp5TOhQaPdxVMsziH1Qtdqha7lC13KFquUPVcoeq5Q5Vyx2qljtULXeoWu5QtdyharlD1XKHquUOVcsdqpY7VC13qFruULXcoWq5Dy9Lwm+hMiXhKZUbSXhKZUrCDZUpCZPKlITfQuVNh6rlDlXLHaqWO1Qt9+EvUPm2JHxbEp5SuZGESWVKwrepfFsSvu1QtdyharlD1XKHquU+/JAkPKXylMqUhEllSsINlW9TmZIwqbwpCU+p/IRD1XKHquUOVcsdqpb78I9JwqTylMqNJNxQeUql/tuharlD1XKHquUOVct9+MeoPKUyJWFSuaEyJWFSuZGEGyr/kkPVcoeq5Q5Vyx2qlvvwQ1T+3yRhUpmSMKlMSbiRhKdU3qTy/+ZQtdyharlD1XKHquU+/AVJ+C2SMKlMSZhUpiRMKlMSJpUpCZPKlIRJZUrCpHIjCRscqpY7VC13qFruULVc/IN/SBJuqHxbEt6kUv/tULXcoWq5Q9Vyh6rlPrwsCZPKlIQbKlMSnlKZkvBUEm6o3FCZkjCp3EjCpDIlYVK5kYRJZUrCDZU3HaqWO1Qtd6ha7lC13IdfRGVKwg2VG0mYVG4k4akkPKUyJeGpJEwqUxLepPITDlXLHaqWO1Qtd6ha7sNfkISnVKYkTEmYVCaVKQmTyptUbiThhsqNJEwqUxImlaeScEPl2w5Vyx2qljtULXeoWi7+wZcl4SmVKQmTypuSMKlMSZhUnkrCpHIjCZPKlIRJZUrCUypTEm6ovOlQtdyharlD1XKHquXiH7woCZPKlIQbKjeS8JTKjSRMKjeScENlgyTcUPm2Q9Vyh6rlDlXLHaqW+/AXJGFSuZGEGyo3kjAlYVKZVKYkTCo3VKYkfJvKjSRMKk+p/IRD1XKHquUOVcsdqpaLf/BlSfgtVKYkTCo3knBDZUrCDZUbSbih8qYkTCpTEm6ovOlQtdyharlD1XKHquU+/AUqUxImlSkJN1SmJExJmFTepDIlYVKZknAjCU8lYVKZkvAmlZ9wqFruULXcoWq5Q9Vy8Q9elIRJZUrCpHIjCTdUbiThhspTSbihMiXhTSrfloRJ5SccqpY7VC13qFruULXch5epTEmYVN6kMiXhKZUpCZPKUypTEiaVG0l4UxImlTclYVJ506FquUPVcoeq5Q5Vy8U/eFESJpUbSZhUbiRhUrmRhEnlqSQ8pXIjCZPKlIRJZUrCm1R+i0PVcoeq5Q5Vyx2qlvvwMpVvS8KkMiXhqSTcUHlKZUrCm1SmJEwqTyVhSsJTKm86VC13qFruULXcoWq5D39BEiaVSeWGypSEp1RuJOHbVG4k4UYSbiThTSo3kvBth6rlDlXLHaqWO1QtF//gH5KEGypTEiaVp5LwlMqNJEwqTyVhUvnNDlXLHaqWO1Qtd6ha7sPLkvBbqNxQmZIwqTyVhEnlRhK+LQmTyo0kPKXybYeq5Q5Vyx2qljtULffhL1D5tiR8WxLelIRJZVKZkjCpPKXylMpTSZhU3nSoWu5QtdyharlD1XIffkgSnlJ5SuXbVL5N5akkvCkJk8qUhEnl2w5Vyx2qljtULXeoWu7DPyYJb1KZkjCp3EjCpHIjCU+pTEmYVG4kYVKZkjCpvOlQtdyharlD1XKHquU+1P+kMiVhSsKNJEwqk8qNJEwqTyXhqST8Zoeq5Q5Vyx2qljtULffhh6j8BJUpCW9SuZGEGyqTyptUpiQ8pTIlYVL5tkPVcoeq5Q5Vyx2qlvvwFyTht0jCjSRMKlMSpiRMKpPKjSS8SeWpJEwqUxJ+i0PVcoeq5Q5Vyx2qlot/ULXYoWq5Q9Vyh6rlDlXLHaqWO1Qtd6ha7lC13KFquUPVcoeq5Q5Vyx2qljtULXeoWu5QtdyharlD1XKHquX+A8TVX3JvBVR9AAAAAElFTkSuQmCC","VN":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALkAAAC5CAYAAAB0rZ5cAAAFcklEQVR4Ae3BQY5bCw4EwSxC979yjtfELB4Eyd2froj4B1WHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHvfiwJPwWKk8k4V0q70rCEypbEp5QeSIJv4XKJw1Vxw1Vxw1Vxw1Vx734C1S+LQlPJGFT2ZLwRBLepbIlYUvCpvJtKt+WhG8bqo4bqo4bqo4bqo578UOS8C6VT0rCEypPJGFT2ZKwqTyRhE3l25LwLpWfMFQdN1QdN1QdN1Qd96JQ+SSVJ1S2JGwqm8oTSdhU/iVD1XFD1XFD1XFD1XEv/jEqWxI+SeWJJDyRhHep/OuGquOGquOGquOGquNe/BCVC1Q+SWVLwqbyE1T+a4aq44aq44aq44aq4178BUn4LZKwqWxJ2FS2JGwqWxI2lS0Jm8qWhE1lS8Km8kQSLhiqjhuqjhuqjhuqjnvxYSr/NUn4CUl4l8onqVw1VB03VB03VB03VB0X/+CDkrCpfFsSNpUtCZvKb5GE30LliSS8S+XbhqrjhqrjhqrjhqrjXnyYypaEJ1SeSMKm8lskYVN5l8qWhCdUtiQ8kYRvS8Km8klD1XFD1XFD1XFD1XEvPiwJm8qWhC0Jm8oTSXhXEjaVT0rCt6k8ofJEEp5Q+c2GquOGquOGquOGquNe/AVJ2FSeSMITKlsSNpUtCVsSNpUtCU+o/GZJeELlXUnYVL5tqDpuqDpuqDpuqDruxYepbEnYkrCpPKGyJWFTeUJlS8K3JeFdKlsSnlD5pCRsKk8kYVP5pKHquKHquKHquKHquBcfloRN5YkkPJGETWVLwqbybSpPqGxJ2FTepfKEyhNJ2FSeUPkJQ9VxQ9VxQ9VxQ9VxLz5MZUvCprKpPJGELQnvSsJvofJEEjaVLQmbypaETeWCoeq4oeq4oeq4oeq4Fz8kCZvKEyrvSsITKt+WhE3lXUnYVJ5Q2ZLwRBI+SeWThqrjhqrjhqrjhqrjXvwiSfgklXclYVP5JJV3qWxJeCIJm8q7VJ5IwqbybUPVcUPVcUPVcUPVcS8+LAmbypaETeW3UNmSsKlsSXhC5V1J2FS2JGwqWxLelYQnVH7CUHXcUHXcUHXcUHXci78gCZvKloQnVLYkbCo/QeWJJHxSEjaVJ1SeSMKmsiXhiSRsKp80VB03VB03VB03VB334i9Q2ZLwhMqWhE1lS8ITKlsSNpUnkrCpbCpbEjaVdyXhCZUtCU8kYVPZkvAThqrjhqrjhqrjhqrjXvwQlXepbEnYVLYkfJvKloRvS8K7kvAulXepfNtQddxQddxQddxQdVz8g39IEp5Q2ZLwhMqWhE3liSRsKk8kYVN5VxI2lS0J71L5pKHquKHquKHquKHquBcfloTfQmVT+QkqWxI2lU1lS8Km8q4kbCpPJGFT+S2GquOGquOGquOGquNe/AUq35aEn6DyRBKeSMKmsqlsSXiXylVD1XFD1XFD1XFD1XEvfkgS3qXySUnYVJ5IwrtUtiRsSdhU3pWET1LZkvAulU8aqo4bqo4bqo4bqo57Uf9XEt6lsiXhk5LwhMqWhE3liSQ8ofJEEr5tqDpuqDpuqDpuqDruRf1fKlsSPikJT6g8kYRPSsK7kvCEyrcNVccNVccNVccNVce9+CEqv4XKu1SeUPk2lS0JTyThCZUtCU+obEnYVD5pqDpuqDpuqDpuqDou/sEHJeG3UNmSsKlsSfgklS0Jm8q7krCpbEnYVK4aqo4bqo4bqo4bqo6Lf1B12FB13FB13FB13FB13FB13FB13FB13FB13FB13FB13FB13FB13FB13FB13FB13FB13FB13FB13FB13P8Af/c9fwZyIw8AAAAASUVORK5CYII=","LA":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALkAAAC5CAYAAAB0rZ5cAAAFWklEQVR4Ae3BQW5jCw4EwSxC979yjtdcPQjSt4ddEfEHVYcNVccNVccNVccNVccNVccNVccNVccNVccNVccNVccNVccNVccNVccNVccNVccNVccNVccNVccNVce9+LAk/BUqTyThCZVPSsITKlsSnlB5Igl/hconDVXHDVXHDVXHDVXHvfgPqHxbEp5IwruSsKlsSXhCZUvCloRN5dtUvi0J3zZUHTdUHTdUHTdUHffilyThXSp/RRKeUNmSsKk8kYRN5duS8C6V3zBUHTdUHTdUHTdUHfeiUNmS8ITKu1S2JGwqm8oTSdhU/iVD1XFD1XFD1XFD1XEv/jEqWxJ+QxKeSMK7VP51Q9VxQ9VxQ9VxQ9VxL36Jyl+m8htUtiRsKr9B5f/NUHXcUHXcUHXcUHXci/9AEv6KJGwqWxI2lS0Jm8qWhE1lS8KmsiVhU9mSsKk8kYQLhqrjhqrjhqrjhqrjXnyYyr9E5V1JeJfKJ6lcNVQdN1QdN1QdN1QdF3/wQUnYVL4tCZvKloRPUvmkJPwVKk8k4V0q3zZUHTdUHTdUHTdUHffiw1S2JDyh8kQSNpV3qWxJeFcSNpV3qWxJeELliSRsSfi2JGwqnzRUHTdUHTdUHTdUHffiw5LwriQ8obIl4QmVLQlPqGxJeCIJ36byG1T+sqHquKHquKHquKHquBf/AZUtCZvKE0nYVLYkvEvlk1T+MpUtCZvKu5KwqXzbUHXcUHXcUHXcUHXci1+isiVhU3kiCe9S2ZKwqXxSEt6lsiXhCZUtCe9KwqbyRBI2lU8aqo4bqo4bqo4bqo6LP/igJHySyruSsKlsSdhUfkMSNpUnkrCpfFISNpW/bKg6bqg6bqg6bqg67sUfl4RPSsKm8leoPJGETWVLwhMqVw1Vxw1Vxw1Vxw1Vx734JSpPJGFT+bYkPKHyriRsKu9KwqayJWFLwruS8EkqnzRUHTdUHTdUHTdUHRd/8GVJeEJlS8K3qVyQhE1lS8KmsiXhCZUnkrCpfNtQddxQddxQddxQdVz8wQcl4QmVdyVhU3kiCZ+ksiXhCZV3JWFT2ZKwqWxJ+DaV3zBUHTdUHTdUHTdUHffilyRhU9mSsKlsSXhCZUvCprIl4QmVJ5LwSUnYVJ5QeSIJm8qWhCeSsKl80lB13FB13FB13FB1XPzBByVhU9mS8EkqTyRhU/mkJGwqTyRhU3lXEp5Q2ZLwLpUtCU+ofNJQddxQddxQddxQddyLX6LyRBI2lS0Jm8qmsiVhU9mS8ITKloRvS8K7kvAulXepfNtQddxQddxQddxQdVz8wT8kCe9SeVcSNpUnkrCpPJGETeVdSdhUtiS8S+WThqrjhqrjhqrjhqrjXnxYEv4KlU3liSQ8kYRNZVPZkrCpbCpbEjaVdyVhU3kiCZvKXzFUHTdUHTdUHTdUHffiP6DybUn4tiS8KwlPJGFT2VS2JLxL5aqh6rih6rih6rih6rgXvyQJ71L5NpV3JeEJlS0JWxI2lXcl4ZNUtiS8S+WThqrjhqrjhqrjhqrjXhRJ2FS2JGwqvyEJT6hsSdhUnkjCEypPJOHbhqrjhqrjhqrjhqrjXhQq36ayJeEJlSeS8ElJeFcSnlD5tqHquKHquKHquKHquBe/ROWvSMK7krCpPKHySSpbEp5IwhMqWxKeUNmSsKl80lB13FB13FB13FB1XPzBByXhr1DZkrCpbEn4JJUtCZvKu5KwqWxJ2FSuGqqOG6qOG6qOG6qOiz+oOmyoOm6oOm6oOm6oOm6oOm6oOm6oOm6oOm6oOm6oOm6oOm6oOm6oOm6oOm6oOm6oOm6oOm6oOm6oOu5/Ct0ve8P0AGcAAAAASUVORK5CYII="};
for(const line of `Awaiting payment|រង់ចាំការទូទាត់|Chờ thanh toán|ລໍຖ້າຊຳລະ
Pending confirmation|រង់ចាំការបញ្ជាក់|Chờ xác nhận|ລໍຖ້າຢືນຢັນ
Confirmed|បានបញ្ជាក់|Đã xác nhận|ຢືນຢັນແລ້ວ
Shipping|កំពុងដឹកជញ្ជូន|Đang giao hàng|ກຳລັງຈັດສົ່ງ
Delivery address|អាសយដ្ឋានដឹកជញ្ជូន|Địa chỉ giao hàng|ທີ່ຢູ່ຈັດສົ່ງ
Delivery fee changed|ថ្លៃដឹកជញ្ជូនបានផ្លាស់ប្ដូរ|Phí giao hàng đã thay đổi|ຄ່າຈັດສົ່ງປ່ຽນແລ້ວ
Changing this address requires a new simulated payment.|ការប្ដូរអាសយដ្ឋាននេះតម្រូវឱ្យសាកល្បងទូទាត់ម្ដងទៀត។|Đổi địa chỉ này cần mô phỏng thanh toán lại.|ການປ່ຽນທີ່ຢູ່ນີ້ຕ້ອງຈຳລອງການຊຳລະໃໝ່.
Change and pay again|ប្ដូរ និងទូទាត់ម្ដងទៀត|Đổi và thanh toán lại|ປ່ຽນ ແລະ ຊຳລະໃໝ່
Product unavailable|មិនមានទំនិញ|Sản phẩm không có sẵn|ບໍ່ມີສິນຄ້າ
Edit address|កែអាសយដ្ឋាន|Sửa địa chỉ|ແກ້ໄຂທີ່ຢູ່
Set as default|កំណត់ជាលំនាំដើម|Đặt làm mặc định|ຕັ້ງເປັນຄ່າເລີ່ມຕົ້ນ
Default|លំនាំដើម|Mặc định|ຄ່າເລີ່ມຕົ້ນ
Delete address|លុបអាសយដ្ឋាន|Xóa địa chỉ|ລຶບທີ່ຢູ່
Delete address?|លុបអាសយដ្ឋាន?|Xóa địa chỉ?|ລຶບທີ່ຢູ່ບໍ?
No saved addresses|មិនមានអាសយដ្ឋានដែលបានរក្សាទុក|Chưa lưu địa chỉ nào|ຍັງບໍ່ມີທີ່ຢູ່
Add address|បន្ថែមអាសយដ្ឋាន|Thêm địa chỉ|ເພີ່ມທີ່ຢູ່
Demo only. Use fictional delivery details.|សម្រាប់សាកល្បងប៉ុណ្ណោះ។ សូមប្រើព័ត៌មានដឹកជញ្ជូនប្រឌិត។|Chỉ dùng thử. Hãy dùng thông tin giao hàng giả định.|ສຳລັບທົດລອງເທົ່ານັ້ນ. ໃຊ້ຂໍ້ມູນຈັດສົ່ງສົມມຸດ.
Address book|បញ្ជីអាសយដ្ឋាន|Sổ địa chỉ|ປຶ້ມທີ່ຢູ່
Address name|ឈ្មោះអាសយដ្ឋាន|Tên địa chỉ|ຊື່ທີ່ຢູ່
Home or office|ផ្ទះ ឬការិយាល័យ|Nhà hoặc văn phòng|ເຮືອນ ຫຼື ຫ້ອງການ
My home|ផ្ទះខ្ញុំ|Nhà riêng|ເຮືອນຂອງຂ້ອຍ
Street address|ផ្ទះលេខ និងផ្លូវ|Số nhà và đường|ເລກເຮືອນ ແລະ ຖະໜົນ
Map pin|ទីតាំងលើផែនទី|Ghim bản đồ|ປັກໝຸດແຜນທີ່
Tap or drag the pin, or paste coordinates from Google Maps.|ចុច ឬអូសម្ជុល ឬបិទភ្ជាប់កូអរដោនេពី Google Maps។|Chạm hoặc kéo ghim, hoặc dán tọa độ từ Google Maps.|ແຕະ ຫຼື ລາກໝຸດ ຫຼື ວາງພິກັດຈາກ Google Maps.
Save address|រក្សាទុកអាសយដ្ឋាន|Lưu địa chỉ|ບັນທຶກທີ່ຢູ່
Enter a valid phone number.|បញ្ចូលលេខទូរសព្ទត្រឹមត្រូវ។|Nhập số điện thoại hợp lệ.|ປ້ອນເບີໂທທີ່ຖືກຕ້ອງ.
Enter a name and a full street address.|បញ្ចូលឈ្មោះ និងអាសយដ្ឋានពេញលេញ។|Nhập tên và địa chỉ đầy đủ.|ປ້ອນຊື່ ແລະ ທີ່ຢູ່ໃຫ້ຄົບ.
Enter latitude and longitude or a Google Maps link with coordinates.|បញ្ចូលរយៈទទឹង និងរយៈបណ្ដោយ ឬតំណ Google Maps ដែលមានកូអរដោនេ។|Nhập vĩ độ và kinh độ hoặc liên kết Google Maps có tọa độ.|ປ້ອນລະຕິຈູດ ແລະ ລອງຈິຈູດ ຫຼື ລິ້ງ Google Maps ທີ່ມີພິກັດ.
Change|ប្ដូរ|Thay đổi|ປ່ຽນ
Delivery phone|លេខទូរសព្ទទទួលទំនិញ|Số điện thoại nhận hàng|ເບີໂທຮັບສິນຄ້າ
Edit phone|កែលេខទូរសព្ទ|Sửa số điện thoại|ແກ້ໄຂເບີໂທ
Phone number|លេខទូរសព្ទ|Số điện thoại|ເບີໂທ
Subtotal|តម្លៃទំនិញ|Tạm tính|ລວມຄ່າສິນຄ້າ
Delivery fee|ថ្លៃដឹកជញ្ជូន|Phí giao hàng|ຄ່າຈັດສົ່ງ
Place order|បញ្ជាទិញ|Đặt hàng|ສັ່ງຊື້
Edit cart|កែកន្ត្រក|Sửa giỏ hàng|ແກ້ໄຂກະຕ່າ
Simulate payment|សាកល្បងទូទាត់|Mô phỏng thanh toán|ຈຳລອງຊຳລະ
Pay later|ទូទាត់ពេលក្រោយ|Thanh toán sau|ຊຳລະພາຍຫຼັງ
Resume payment|បន្តការទូទាត់|Tiếp tục thanh toán|ສືບຕໍ່ຊຳລະ
Delivery simulation|សាកល្បងដឹកជញ្ជូន|Mô phỏng giao hàng|ຈຳລອງການຈັດສົ່ງ
Delivery photo (optional)|រូបថតប្រគល់ទំនិញ (មិនតម្រូវ)|Ảnh giao hàng (không bắt buộc)|ຮູບສົ່ງສິນຄ້າ (ບໍ່ບັງຄັບ)
Confirm order|បញ្ជាក់ការបញ្ជាទិញ|Xác nhận đơn|ຢືນຢັນຄຳສັ່ງຊື້
Start shipping|ចាប់ផ្ដើមដឹកជញ្ជូន|Bắt đầu giao hàng|ເລີ່ມຈັດສົ່ງ
Mark delivered|សម្គាល់ថាបានដឹកដល់|Đánh dấu đã giao|ໝາຍວ່າສົ່ງແລ້ວ
Proof of delivery|ភស្តុតាងប្រគល់ទំនិញ|Bằng chứng giao hàng|ຫຼັກຖານການຈັດສົ່ງ
Order again|បញ្ជាទិញម្ដងទៀត|Mua lại|ສັ່ງຊື້ອີກ
Choose a JPG, PNG or WebP up to 5 MB.|ជ្រើសរូប JPG, PNG ឬ WebP មិនលើស 5 MB។|Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB.|ເລືອກ JPG, PNG ຫຼື WebP ບໍ່ເກີນ 5 MB.
Currency|រូបិយប័ណ្ណ|Tiền tệ|ສະກຸນເງິນ
Cancel|បោះបង់|Hủy|ຍົກເລີກ
Sample QR|QR គំរូ|QR mẫu|QR ຕົວຢ່າງ
Save|រក្សាទុក|Lưu|ບັນທຶກ`.split('\n')){
 const [key,km,vi,lo]=line.split('|');translations.set(key,{km,vi,lo});
}
