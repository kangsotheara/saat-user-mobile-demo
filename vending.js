'use strict';
// The Business example has six assigned slots. Preview fuller machines with ?slots=24 or 60.
// Empty channels have no menu entry. Product prices use the same scale as Nearby.
const vendingMachine={
 id:'VM-AE008',
 owner:{KH:'Sok Lina',VN:'Trần Minh Anh',LA:'ສົມພອນ ສີສຸກ'},
 ...paramsForVending(),
 schedule:{hours:{on:'08:00',off:'20:00'},closedDays:[]},
};
const vendingBase=[
  {slot:1,stock:8,product:{name:'Potato chips',size:'55 g',price:4000,discountPrice:3500,photo:0,detail:'Thin, crispy potato slices with a pinch of sea salt.'}},
  {slot:2,stock:12,product:{name:'Green tea',size:'500 mL',price:3000,photo:1,detail:'Lightly sweetened green tea in a resealable bottle.'}},
  {slot:3,stock:0,product:{name:'Cashew nuts',size:'45 g',price:5500,photo:2,detail:'Roasted cashews with a light coating of salt.'}},
  {slot:4,stock:2,product:{name:'Chocolate wafer',size:'32 g',price:2500,photo:3,detail:'Crisp wafer layers with a cocoa filling and chocolate coating.'}},
  {slot:5,stock:6,product:{name:'Granola bar',size:'40 g',price:4500,photo:4,detail:'A chewy oat bar with raisins and honey.'}},
  {slot:6,stock:0,product:{name:'Rice crackers',size:'60 g',price:3000,photo:5,detail:'Crunchy, lightly salted crackers made from puffed rice.'}}
 ];
const vendingRange=[
 ['Bottled water','500 mL',1500,'Still water'],
 ['Cola','330 mL',3000,'Sparkling cola'],
 ['Orange juice','250 mL',3500,'Orange juice with pulp'],
 ['Lemon soda','330 mL',3000,'Sparkling lemon drink'],
 ['Latte','240 mL',4500,'Coffee with milk'],
 ['Milk','200 mL',3000,'Whole milk'],
 ['Strawberry milk','200 mL',3500,'Milk with strawberry flavor'],
 ['Coconut water','250 mL',4000,'Young coconut water'],
 ['Peach iced tea','450 mL',3500,'Black tea with peach'],
 ['Cold brew','240 mL',5000,'Unsweetened black coffee'],
 ['Popcorn','45 g',3000,'Salted popcorn'],
 ['Corn chips','50 g',3500,'Spicy corn chips'],
 ['Dried mango','60 g',5500,'Dried mango slices'],
 ['Gummy candy','45 g',2500,'Fruit gummies'],
 ['Chocolate cookies','60 g',3500,'Cookies with chocolate chips'],
 ['Instant noodles','75 g',5000,'Add hot water before eating.'],
 ['Seaweed','12 g',3500,'Roasted seaweed sheets'],
 ['Peanuts','50 g',3000,'Salted roasted peanuts'],
 ['Butter cake','55 g',4000,'Soft vanilla cake'],
 ['Croissant','65 g',5000,'Flaky butter pastry']
];
function vendingChannels(count){
 const initial=vendingBase;
 const products=initial.map(row=>row.product).concat(vendingRange.map(([name,size,price,detail],i)=>({name,size,price,detail,photo:i+6})));
 return Array.from({length:count},(_,i)=>{
   const index=i%products.length;
   const category=[1,6,7,8,9,10,11,12,13,14,15].includes(index)?'Drinks':[21,24,25].includes(index)?'Food':'Snacks';
   const product={...products[index],category,sku:'VM-'+(index+1)};
   const stock=initial[index]?.stock===0||index===18?0:initial[i]?.stock??(2+i%7);
   return {slot:i+1,stock,product};
 });
}
const configuredSlots=Number(new URLSearchParams(location.search).get('slots'));
vendingMachine.channels=vendingChannels(Number.isInteger(configuredSlots)&&configuredSlots>=1&&configuredSlots<=60?configuredSlots:6);
function paramsForVending(){
 const options=new URLSearchParams(location.search);
 return {online:options.get('vending')!=='offline',reason:options.get('vending')==='unavailable'?'Restocking in progress':null,cooling:options.get('cooling')||'on'};
}
const isVending=i=>stations[i]?.[2]==='Vending';
machineSignals[vendingMachine.id]=vendingMachine;
// Older receipts recorded a single slot. A basket can draw each line from several slots.
function vendingLines(receipt){
 if(!receipt.vending)return [];
 return receipt.vending.lines||[{...receipt.vending,rate:receipt.rate,qty:receipt.qty,
   allocations:[{slot:receipt.vending.slot,qty:receipt.qty}]}];
}
function vendingItems(){
 const sold=new Map(),grouped=new Map();
 for(const r of s.usage){
   if(r.id!==vendingMachine.id)continue;
   for(const line of vendingLines(r))for(const {slot,qty} of line.allocations)sold.set(slot,(sold.get(slot)||0)+qty);
 }
 for(const {slot,stock,product} of vendingMachine.channels){
   if(!product)continue;
   // Never combine variants with different pack sizes or prices.
   const key=JSON.stringify([product.sku||product.name,product.size,product.price,vendingRate(product)]);
   if(!grouped.has(key))grouped.set(key,{slot,product,stock:0,slots:[]});
   const item=grouped.get(key),left=Math.max(0,stock-(sold.get(slot)||0));
   item.slots.push({slot,stock:left});
   item.stock+=left;
 }
 return [...grouped.values()];
}
const vendingRate=p=>p.discountPrice>0&&p.discountPrice<p.price?p.discountPrice:p.price;
function vendStatus(row){
 if(!vendingMachine.online)return 'Stock unknown';
 if(row.stock===0)return 'Sold out';
 return row.stock>0&&row.product.price>0?'In stock':'Unavailable';
}
const vendSlot=row=>tr('Slot')+' '+String(row.slot).padStart(2,'0');

// All supported markets use UTC+7. Overnight windows start on the previous day after midnight.
function coolingState(machine,now){
 if(!machine.online)return 'unknown';
 if(machine.cooling==='off'||machine.cooling==='on')return machine.cooling;
 const schedule=machine.schedule;
 if(machine.cooling!=='scheduled'||!schedule)return 'unknown';
 const {on,off}=schedule.hours||{},closedDays=schedule.closedDays;
 const days=['sun','mon','tue','wed','thu','fri','sat'];
 const valid=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
 if(!valid(on)||!valid(off)||on===off||!Array.isArray(closedDays)||
    closedDays.length>=7||!closedDays.every(d=>days.includes(d))||new Set(closedDays).size!==closedDays.length)return 'unknown';
 const local=new Date(now+7*3600000),time=local.toISOString().slice(11,16);
 const overnight=off<on;
 const day=local.getUTCDay();
 if(closedDays.includes(days[day]))return 'off';
 if(overnight&&time<off&&closedDays.includes(days[(day+6)%7]))return 'off';
 const active=overnight?time>=on||time<off:time>=on&&time<off;
 return active?'on':'off';
}
const vendingRefresh=5000;
function coolingReading(machine,now=Date.now()){
 const state=coolingState(machine,now);
 if(state!=='on')return {state};
 // Simulated sensor samples only. The Business demo has no live telemetry feed.
 const samples=[5.2,5.4,5.5,5.3,5.1,4.9,4.8,5.0];
 const tick=Math.floor(now/vendingRefresh);
 return {state,celsius:samples[tick%samples.length],at:tick*vendingRefresh};
}
function coolingDisplay(reading){
 if(reading.state!=='on')return '<span>'+tr(reading.state==='off'?'Cooling off':'Cooling status unavailable')+'</span>';
 const value=reading.celsius.toLocaleString(lang,{minimumFractionDigits:1,maximumFractionDigits:1});
 const time=usageDate(reading.at,{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 return `<div><b>${tr('Cooling on')}</b><small>${tr('Simulated')} · ${time}</small></div>
  <strong>${value} °C</strong>`;
}
let vendingTimer=null;
function vendingLeave(){
 if(vendingTimer!==null)clearInterval(vendingTimer);
 vendingTimer=null;
}
function vendingMount(){
 const panel=$('.vmReading');
 if(!panel||!vendingMachine.online||vendingMachine.cooling==='off')return;
 function refresh(){
   if(!panel.isConnected)return vendingLeave();
   if(document.hidden)return;
   const reading=coolingReading(vendingMachine);
   panel.dataset.state=reading.state;
   panel.innerHTML=coolingDisplay(reading);
 }
 vendingTimer=setInterval(refresh,vendingRefresh);
}
function vendingImage(product){
 if(product.photo>=6){
   const i=product.photo-6;
   return `<span class="vmPhoto vmRange" style="background-position:${[0,25,50,74.5,100][i%5]}% ${Math.floor(i/5)*100/3}%" aria-hidden="true"></span>`;
 }
 return `<span class="vmPhoto" style="background-position:${product.photo%3*50}% ${Math.floor(product.photo/3)*100}%" aria-hidden="true"></span>`;
}
function vendingPrice({price,discountPrice}){
 if(!price)return `<span class="muted">${tr('Price unavailable')}</span>`;
 const rate=vendingRate({price,discountPrice});
 return `<span class="vmPrice"><strong>${money(rate)}</strong>${rate<price?'<del>'+money(price)+'</del>':''}</span>`;
}
function vendingCard(row){
 const {product}=row,status=vendStatus(row);
 return btn('vmItem:'+row.slot,`<span class="vmArt">${vendingImage(product)}<span class="vmSlot">${row.slots.length===1?vendSlot(row):tr(product.category)}</span></span>
  <span class="vmText"><b>${tr(product.name)}</b><small>${product.size}</small>
  ${vendingPrice(product)}<span class="vmCardFoot"><span class="vmStock">${tr(status)}</span>
  ${status==='In stock'&&!vendingMachine.reason?'<span class="vmBuy">'+(vendingCart()[row.slot]?icon('ShoppingCart',15)+' '+vendingCart()[row.slot].qty:icon('Plus',18))+'</span>':''}</span></span>`,
  'vmCard'+(status==='In stock'?'':' vmUnavailable'));
}
function vendingGrid(choice){
 const rows=vendingItems().filter(row=>choice==='All'||vendStatus(row)===choice);
 return rows.map(vendingCard).join('')||empty(tr('No products to show'));
}
function vendingFilter(choice){
 const bar=$('.vmFilters'),grid=$('.vmGrid');
 if(!bar||!grid)return;
 filter=choice;
 for(const el of bar.querySelectorAll('button'))el.setAttribute('aria-pressed',el.dataset.do==='vmFilter:'+choice);
 grid.innerHTML=vendingGrid(choice);
}
function vendingDetail(slot){
 const row=vendingItems().find(r=>r.slot===Number(slot));
 if(!row||!['station','vmMenu'].includes(page)||!$('.vmGrid'))return;
 const {product,stock}=row,status=vendStatus(row);
 const qty=Math.min(stock,vendingCart()[row.slot]?.qty||1);
 sheet(tr(product.name),`<div class="vmDetail" data-raw>
  <div class="vmArt">${vendingImage(product)}</div>
  <div class="between">${vendingPrice(product)}<b>${product.size}</b></div>
  <p>${tr(product.detail)}</p>
  <div class="vmInfo between"><b>${row.slots.length===1?vendSlot(row):tr(product.category)}</b><span class="${status==='In stock'?'green':'muted'}">${tr(status)}${status==='In stock'?' · '+stock.toLocaleString(lang):''}</span></div>
  ${status==='In stock'&&!vendingMachine.reason?vendingOrder(row,qty):`<small>${tr(!vendingMachine.online?'Availability unknown':vendingMachine.reason||'Choose another item from the menu.')}</small>`}
 </div>`);
}
function vendingOrder(row,qty){
 const rate=vendingRate(row.product);
 const step=(n,label,glyph,disabled)=>`<button type="button" data-vm-step="${n}" aria-label="${tr(label)}" ${disabled?'disabled':''}>${icon(glyph,18)}</button>`;
 return `<form id="vmOrder" data-slot="${row.slot}">
  <div class="between vmQuantity"><b>${tr('Quantity')}</b><div class="inline">
   ${step(-1,'Decrease quantity','Minus',qty<=1)}
   <output name="qty" aria-live="polite">${qty}</output>
   ${step(1,'Increase quantity','Plus',qty>=row.stock)}
  </div></div>
  <button class="primary">${icon('ShoppingBag',19)}${tr(vendingCart()[row.slot]?'Update cart':'Add to cart')} · <span>${money(qty*rate)}</span></button>
 </form>`;
}
function vendingAdjust(button){
 const form=button.form,row=vendingItems().find(r=>r.slot===Number(form.dataset.slot));
 const qty=Number(form.elements.qty.value)+Number(button.dataset.vmStep);
 if(!row||qty<1||qty>row.stock)return;
 form.elements.qty.value=qty;
 form.querySelector('[data-vm-step="-1"]').disabled=qty===1;
 form.querySelector('[data-vm-step="1"]').disabled=qty===row.stock;
 form.querySelector('.primary span').textContent=money(qty*vendingRate(row.product));
}
// A machine cart is independent of Market delivery orders. Scope it to this demo configuration.
function vendingCart(){
 const scope=vendingMachine.id+'-'+vendingMachine.channels.length+'-'+s.area;
 s.vendingCarts??={};
 return s.vendingCarts[scope]??={};
}
function vendingClearCart(){
 const cart=vendingCart();
 for(const slot of Object.keys(cart))delete cart[slot];
}
function vendingLine(row,qty){
 if(vendingMachine.reason||!row||vendStatus(row)!=='In stock'||!Number.isSafeInteger(qty)||qty<1||qty>row.stock)return;
 const {name,sku,size,photo}=row.product,rate=vendingRate(row.product);
 const allocations=[];
 let left=qty;
 for(const slot of row.slots){
   if(!left)break;
   const take=Math.min(left,slot.stock);
   if(take)allocations.push({slot:slot.slot,qty:take});
   left-=take;
 }
 return {slot:row.slot,sku,name,size,photo,qty,rate,allocations};
}
function vendingQuote(){
 const rows=vendingItems(),lines=[];
 let total=0,qty=0;
 for(const [slot,item] of Object.entries(vendingCart())){
   const line=vendingLine(rows.find(r=>r.slot===Number(slot)),item.qty);
   if(!line||line.rate!==item.rate||line.sku!==item.sku||line.size!==item.size)return;
   lines.push(line);
   total+=line.qty*line.rate;
   qty+=line.qty;
 }
 if(lines.length)return {id:vendingMachine.id,owner:key(),zone:s.area,lines,total,qty};
}
function vendingCartButton(){
 const quote=vendingQuote();
 return btn('vmCart',icon('ShoppingCart',21)+(quote?`<sup>${quote.qty}</sup>`:''),'round vmCartButton',tr('Cart')+(quote?' · '+quote.qty:''));
}
function vendingBar(){
 const quote=vendingQuote();
 if(!quote||!vendingMachine.online)return '';
 return `<div class="vmBar" data-raw>${btn('vmCart',`${icon('ShoppingCart',20)}<span>${tr('View cart')} (${quote.qty})</span><b>${money(quote.total)}</b>${icon('ChevronRight',18)}`,'primary')}</div>`;
}
function vendingStore(slot,qty){
 const cart=vendingCart();
 if(qty===0)delete cart[slot];
 else{
   const line=vendingLine(vendingItems().find(r=>r.slot===slot),qty);
   if(!line)return false;
   const {sku,size,rate}=line;
   cart[slot]={sku,size,rate,qty};
 }
 save();
 return true;
}
function vendingAdd(form){
 if(!dlg.open||form!==dlg.querySelector('#vmOrder'))return;
 const slot=Number(form.dataset.slot),qty=Number(form.elements.qty.value);
 if(!Number.isInteger(qty)||qty<1||!vendingStore(slot,qty))return fail(tr('Product unavailable'));
 dlg.close();render();
}
function vendingLineView(line,edit=false,receipt=false){
 const {slot,qty,name,size,rate,allocations}=line;
 const controls=edit?`<div class="vmLineControls between">
   ${ib('vmRemove:'+slot,'Trash2',tr('Remove')+' · '+tr(name),'vmDelete')}
   <div class="inline">
   <button type="button" data-do="vmLess:${slot}" aria-label="${tr('Decrease quantity')}" ${qty===1?'disabled':''}>${icon('Minus',17)}</button>
   <b>${qty}</b>
   <button type="button" data-do="vmMore:${slot}" aria-label="${tr('Increase quantity')}" ${qty>=vendingItems().find(r=>r.slot===slot).stock?'disabled':''}>${icon('Plus',17)}</button>
   </div></div>`:'';
 return `<div class="vmLine"><div class="inline">${vendingImage(line)}
   <div class="grow"><b>${esc(tr(name))}</b><small>${esc(size)} · ${qty} × ${money(rate)}</small>
    ${receipt?`<small>${allocations.map(a=>vendSlot(a)+' × '+a.qty).join(' · ')}</small>`:''}</div>
   <strong>${money(qty*rate)}</strong></div>${controls}</div>`;
}
function vendingShowCart(){
 const state=machineState(vendingMachine.id);
 if(!state.available)return sheet('Cart',empty(machineStatusText(state),'close',tr('Back to menu')));
 const quote=vendingQuote();
 if(!quote){
   const stale=Object.keys(vendingCart()).length>0;
   return sheet('Cart',empty(tr(stale?'The menu changed. Choose your item again.':'Your cart is empty.'),stale?'vmClearCart':'close',tr(stale?'Clear cart':'Back to menu')));
 }
 sheet('Cart',`<div data-raw>${quote.lines.map(line=>vendingLineView(line,true)).join('')}
  <div class="between vmBill"><b>${tr('Total')}</b><strong>${money(quote.total)}</strong></div>
  ${primary('vmCheckout',tr('Checkout'),'ShoppingBag')}
  ${btn('close',tr('Continue shopping'),'secondary')}</div>`);
}
function vendingChange(a,slot){
 const item=vendingCart()[slot];
 if(!item)return;
 const y=dlg.scrollTop;
 const qty=a==='vmRemove'?0:item.qty+(a==='vmMore'?1:-1);
 if(vendingStore(Number(slot),qty))render();
 vendingShowCart();dlg.scrollTop=y;
}
const vendingReviews=new WeakMap();
function vendingReview(){
 const quote=vendingQuote();
 if(!quote)return vendingShowCart();
 const {id,lines,total}=quote;
 sheet(tr('Review payment'),`<form id="vmPay" data-raw>
   <div class="vmSummaryLine inline">
    <div class="grow"><b>${tr(stations[publicMachines[id]][7])} · ${tr(area())}</b><small>${id}</small></div>
    ${ib('vmCart','Pencil',tr('Edit quantity'),'round')}
   </div>
   ${lines.map(line=>vendingLineView(line)).join('')}
   <div class="between vmBill"><span>${tr('Total')}</span><strong>${money(total)}</strong></div>
   ${machinePaymentOptions()||usageDetail('Payment',tr(shopNetwork()))}
   <div class="vmMethod"></div>
   <button class="primary" type="submit"></button>
   ${btn('close',tr('Cancel payment'),'secondary')}
 </form>`);
 const payment=dlg.querySelector('#vmPay');
 vendingReviews.set(payment,quote);
 vendingMethod(payment);
}
function vendingMethod(form){
 const quote=vendingReviews.get(form);
 if(!quote)return;
 const card=form.elements.paySource?.value;
 form.querySelector('.vmMethod').innerHTML=card?
  `<div class="vmReader">${icon('SmartphoneNfc',36)}<b>${tr('SAAT NFC reader')}</b><small>${tr('Simulation only. No money moves.')}</small></div>`:
  `<img src="${shopCodes[country]}" alt="${tr('Sample QR')}"><small>${tr('No money will move. This is a sample QR.')}</small>`;
 form.querySelector('.primary').textContent=tr(card?'Simulate card tap':'Simulate payment')+' · '+money(quote.total);
 dlg.querySelector('.err')?.remove();
}
function vendingPay(form){
 const quote=vendingReviews.get(form);
 if(!quote||!dlg.open||form!==dlg.querySelector('#vmPay')||!['station','vmMenu'].includes(page))return;
 const {qty,id,lines}=quote;
 const state=machineState(id);
 if(!state.available||JSON.stringify(vendingQuote())!==JSON.stringify(quote)||(stationCodes[arg]||arg)!==id){
   vendingReviews.delete(form);
   form.querySelector('.primary').disabled=true;
   return fail(state.available?tr('The menu changed. Choose your item again.'):machineStatusText(state));
 }
 const source=form.elements.paySource?.value;
 if(source&&country!=='KH')return fail(tr('Unavailable'));
 const receipt=usageRecord(id,qty,s.area,Date.now(),s.usage.length,m.pay);
 receipt.vending={lines};
 receipt.rate=lines.length===1?lines[0].rate:null;
 receipt.sum=quote.total;
 const error=chargeUsageCard(receipt,source);
 if(error)return fail(tr(error));
 vendingReviews.delete(form);
 vendingClearCart();
 finishUsage(receipt);
 vendingDispense(receipt);
}
// The receipt is final. Visualize the machine releasing each unit in slot order.
function vendingDispense(receipt){
 const panel=dlg.querySelector('.vmSuccess .grow');
 if(!panel)return;
 const output=panel.querySelector('small'),pickup=output.textContent;
 const progress=document.createElement('progress');
 progress.max=receipt.qty;
 panel.append(progress);
 let index=0;
 const queue=receipt.vending.lines.flatMap(line=>Array(line.qty).fill(line.name));
 function next(){
   if(!dlg.open||!panel.isConnected)return;
   if(index===queue.length){
     output.textContent=pickup;
     progress.remove();
     return;
   }
   const name=queue[index++];
   output.textContent=tr('Dispensing')+' · '+tr(name)+' ('+index+'/'+queue.length+')';
   progress.value=index;
   setTimeout(next,Math.max(90,Math.min(700,4800/queue.length)));
 }
 next();
}
function vendingView(i){
 const {id,online,owner}=vendingMachine,reading=coolingReading(vendingMachine);
 const rows=vendingItems(),available=rows.filter(r=>vendStatus(r)==='In stock');
 const expanded=rows.length>8;
 const preview=[1,2,8,4,5,9,7].map(slot=>rows.find(r=>r.slot===slot)).filter(Boolean);
 const picks=[...new Set([...preview,...rows])].filter(row=>!online||vendStatus(row)==='In stock').slice(0,4);
 const choices=['All','In stock','Sold out'];
 const controls=online?choices.map(choice=>{
   const count=choice==='All'?rows.length:rows.filter(row=>vendStatus(row)===choice).length;
   return `<button type="button" data-do="vmFilter:${choice}" aria-pressed="${filter===choice}">${tr(choice)} <span>${count}</span></button>`;
 }).join(''):'';
 return `<section class="vm" data-raw>
   <div class="vmSummary box">
    <div class="vmIdentity">${img(stations[i][1])}
      <div class="grow"><b>${tr(stations[i][7])} · ${tr(area())}</b><small>${id} · ${meters(i)}</small>
      ${machineStatus(machineState(id))}</div>
      ${ib('save:'+i,'Heart',tr(s.saved.includes(i)?'Remove from saved':'Save place'),'round vmSave'+(s.saved.includes(i)?' chosen':''))}
    </div>
    <div class="vmOwner between"><span>${tr('Machine owner')}</span><b>${esc(owner[country])}</b></div>
    <div class="vmCooling">${icon('Snowflake',23)}<div class="vmReading" data-state="${reading.state}">${coolingDisplay(reading)}</div></div>
   </div>
   ${expanded?`<div class="between vmCount"><b>${tr('Products')} · ${rows.length}</b>${online?`<span class="vmStock">${tr('In stock')} · ${available.length}</span>`:''}</div>
    ${btn('vmMenu',icon('LayoutGrid',20)+tr('View full menu')+icon('ChevronRight',18),'primary vmOpen')}
    ${picks.length?`<h2 class="vmHeading">${tr('Popular picks')}</h2><div class="vmGrid vmPreview">${picks.map(vendingCard).join('')}</div>`:''}`:
   `<div class="vmHeading between"><h2>${tr('Menu')}</h2></div>
   ${online?`<div class="vmFilters" role="group" aria-label="${tr('Availability')}">${controls}</div>`:''}
   <div class="vmGrid" aria-live="polite">${vendingGrid(online?filter:'All')}</div>`}
   <div class="vmLinks">${btn('usage:'+id,icon('History',19)+tr('Machine usage'),'link')}
   ${btn('vmReport',icon('CircleHelp',19)+tr('Report issue'),'link')}</div>
 </section>`;
}
function vendingMenuResults(){
 const search=query.trim().toLocaleLowerCase(lang).normalize('NFC').replaceAll('​','');
 const list=vendingItems().filter(row=>{
   const {category,name}=row.product;
   return (!filter.category||category===filter.category)&&(!filter.inStock||vendStatus(row)==='In stock')&&
    [name,tr(name)].some(t=>t.toLocaleLowerCase(lang).normalize('NFC').replaceAll('​','').includes(search));
 });
 return `<div class="vmResultHeader between">
  ${vendingMachine.online?`<label class="vmAvailable inline"><input type="checkbox" id="vmStock" ${filter.inStock?'checked':''}>${tr('In stock only')}</label>`:''}
  <div class="vmFound">${tr('Products')} · ${list.length}</div></div>
  <div class="vmGrid">${list.map(vendingCard).join('')||empty(tr('No products to show'),'vmClear',tr('Clear filters'))}</div>`;
}
function vendingMenu(){
 const rows=vendingItems(),categories=['All',...['Drinks','Snacks','Food'].filter(c=>rows.some(r=>r.product.category===c))];
 return `<section class="vm vmFull" data-raw>
  <div class="vmToolbar">
   ${rows.length>=25?`<label class="search">${icon('Search',20)}<input id="vmSearch" type="search" placeholder="${tr('Search products')}" aria-label="${tr('Search products')}" value="${esc(query)}"></label>`:''}
   <div class="vmFilters" role="group" aria-label="${tr('Product menu')}">
    ${categories.map(c=>`<button data-do="vmCategory:${c}" aria-pressed="${(filter.category||'All')===c}">${tr(c)}</button>`).join('')}
   </div>
  </div>
  <div class="vmMenuStatus">${machineStatus(machineState(vendingMachine.id))}</div>
  <div id="vmResults" aria-live="polite">${vendingMenuResults()}</div>
 </section>`;
}
function vendingRefreshMenu(category){
 if(page!=='vmMenu')return;
 filter={category:category==='All'?'':category??filter.category,inStock:!!$('#vmStock')?.checked};
 query=$('#vmSearch')?.value||'';
 for(const b of document.querySelectorAll('.vmFilters button'))b.setAttribute('aria-pressed',b.dataset.do==='vmCategory:'+(filter.category||'All'));
 const active=document.activeElement?.id==='vmStock';
 $('#vmResults').innerHTML=vendingMenuResults();
 if(active)$('#vmStock')?.focus({preventScroll:true});
 $('main').scrollTop=0;
}
const vendingIssues=['Item not dispensed','Payment issue','Machine damaged','Cooling issue'];
function vendingReport(){
 sheet('Report issue',`<div data-raw><p>${vendingMachine.id} · ${tr(area())}</p>
  ${vendingIssues.map((name,i)=>btn('vmIssue:'+i,tr(name)+icon('ChevronRight',17),'row between')).join('')}
  <small>${tr('Demo only. Reports stay on this device.')}</small></div>`);
}
function vendingAction(a,id){
 switch(a){
 case 'vmItem':return vendingDetail(id);
 case 'vmFilter':return vendingFilter(id);
 case 'vmMenu':return go('vmMenu',vendingMachine.id);
 case 'vmCategory':return vendingRefreshMenu(id);
 case 'vmClear':filter={};query='';render();$('main').scrollTop=0;return;
 case 'vmCart':return vendingShowCart();
 case 'vmMore':case 'vmLess':case 'vmRemove':return vendingChange(a,id);
 case 'vmClearCart':vendingClearCart();save();return render();
 case 'vmCheckout':return vendingReview();
 case 'vmReport':return vendingReport();
 case 'vmIssue':
   if(!vendingIssues[id])return;
   record('Report issue',vendingMachine.id+' · '+vendingIssues[id]);
   return toast('Report saved in activity.');
 }
}
