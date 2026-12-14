'use strict';
const $=q=>document.querySelector(q), app=$('#app'), dlg=$('#dialog');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icon=(n,w=22)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[n]}</svg>`;
const btn=(action,body,cls='',label='')=>`<button type="button" class="${cls}" data-do="${esc(action)}" ${label?'aria-label="'+esc(label)+'"':''}>${body}</button>`;
const ib=(a,n,label,cls='round')=>btn(a,icon(n),cls,label);
const primary=(a,label,n)=>btn(a,(n?icon(n,19):'')+label,'primary');
const heading=(title,action,label='View all')=>`<div class="between heading"><h2>${title}</h2>${action?btn(action,label,'link'):''}</div>`;
const tile=(n,c,size=25)=>`<span class="tile" style="--tone:${c}">${icon(n,size)}</span>`;
const item=(a,n,title,sub,c='#226bea',tail=icon('ChevronRight',18))=>btn(a,`${tile(n,c)}<span class="grow"><b ${a.startsWith('device:')&&s.devices.find(d=>d.id===a.slice(7))?.custom?'data-raw':''}>${esc(title)}</b><small ${a.startsWith('rename:')&&s.devices.find(d=>d.id===a.slice(7))?.custom?'data-raw':''}>${esc(sub)}</small></span>${tail}`,'row');
const empty=(t,a='',label='')=>`<div class="empty">${icon('SearchX',32)}<p>${t}</p>${a?btn(a,label,'link'):''}</div>`;
const img=(i)=>typeof i==='string'?tile(gear[i][1],'#1a72ee',38):`<span class="photo" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100/3}%"></span>`;
let timer;
function toast(s){$('#message').textContent=localText(s);clearTimeout(timer);timer=setTimeout(()=>$('#message').textContent='',3200)}
function sheet(title,html){dlg.innerHTML=`<div class="between"><h2>${esc(title)}</h2>${ib('close','X','Close')}</div>${html}`;localize(dlg);if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
dlg.addEventListener('click',event=>{
 if(event.target!==dlg)return;
 const r=dlg.getBoundingClientRect();
 if(event.clientY<r.top||event.clientX<r.left||event.clientX>r.right||event.clientY>r.bottom)dlg.close();
});
const params=new URLSearchParams(location.search);
const requestedMarket=params.get('market');
let country=Object.hasOwn(markets,requestedMarket)?requestedMarket:
  Object.hasOwn(markets,preferences.market)?preferences.market:'KH';
let lang=languageForMarket(country,params.get('lang') ??
  (params.has('trial') || requestedMarket ? undefined : preferences[country]||'en'));
let phone='demo', m=markets[country], s, page='', arg='', views=[], filter='All', query='', quantity=1, playing, challenge, referral=null;
const transient={};
const key=()=> 'saat.customer.v1.'+country+'.'+phone;
function restore(){
 m=markets[country];
 if(phone!=='demo'){s=transient[key()]||seed();initUsage();initBank();return}
 try{s=JSON.parse(localStorage.getItem(key()))||seed()}catch{s=seed()}
 initUsage();initBank();
}
function save(){if(phone!=='demo'){transient[key()]=s;return}try{localStorage.setItem(key(),JSON.stringify(s))}catch{toast('Temporary session. Changes may disappear on reload.')}}
function record(title,detail){s.activity.unshift([title,detail,new Date().toISOString()]);s.read=false;save()}
const money=n=>(n*m.scale).toLocaleString(({en:'en-US',vi:'vi-VN',km:'km-KH',lo:'lo-LA'})[lang])+' '+m.unit;
const area=()=>m.areas[s.area];
const city=()=>area()+', '+m.city;
const count=()=>Object.values(s.cart).reduce((a,b)=>a+b,0);
const total=()=>Object.entries(s.cart).reduce((t,[i,n])=>t+n*goods[i][2],0);
const online=d=>`<span class="status ${d.online?'':'offline'}">${d.online?'Online':'Offline'}</span>`;
const cartBtn=()=>btn('cart',icon('ShoppingCart')+(count()?`<sup>${count()}</sup>`:''),'round','Cart');
const tabs=[['home','House','Home'],['nearby','MapPin','Nearby'],['scan','ScanLine','Scan'],['market','ShoppingBag','Market'],['profile','UserRound','Profile']];
function nav(){
 const section=['product','cart','checkout','payment','orders','order'].includes(page)?'market':['saved','station'].includes(page)?'nearby':page==='usage'?'profile':page;
 return `<nav>${tabs.map(([a,n,t])=>btn(a,`<span>${icon(n,23)}</span>${t}`,a==='scan'?'scan':section===a?'current':'')).join('')}</nav>`
}
function header(){
 return `<header><div class="top"><div class="inline brand">${btn('home','<img src="./logo.png" alt="">SAAT','logo','SAAT Home')}${btn('login','Demo','badge','Demo sign in')}</div>
 <div class="inline actions">${btn('country',flags[country]+' '+country+icon('ChevronDown',15),'place marketSwitch','Country')}
 ${btn('language',icon('Languages',18)+' '+lang.toUpperCase(),'place langSwitch','Language')}
 ${btn('activity',icon('Bell')+(s.read?'':'<i></i>'),'round','Notifications')}</div></div></header>`
}
function hero(){
 let d=s.devices.find(d=>d.type==='gps');
 return `<section class="hero"><div class="intro"><div class="eyebrow">${icon('Radio',17)} GPS TRACKER ${d?online(d):''}</div><h1 ${d?.custom?"data-raw":""}>${d?esc(d.name):'Add a tracker'}</h1>
 <div class="address">${icon('MapPin',16)} <span>${d?esc(position(d)):m.city}</span></div>
 ${btn(d?'device:'+d.id:'add',icon(d?'Navigation':'Plus',17)+(d?'Track location':'Add device'),'track')}</div></section>`
}
function shortcuts(list){return `<div class="grid">${list.map(k=>{let [t,n,c]=mini[k];return btn(k,tile(n,c,26)+t,'shortcut')}).join('')}</div>`}
function deviceRow(d){
 if(d.type==='linked')return item('device:'+d.id,'Cpu',d.name,d.id,'#1769ed',online(d));
 const desc=d.type==='gps'?position(d):d.type==='lock'?(d.active?'Locked':'Unlocked'):d.type==='filter'?d.life+'% filter life':d.active?'Power on':'Power off';
 return item('device:'+d.id,gear[d.type][1],d.name,desc,mini[d.type==='gps'?'gps':d.type==='lock'?'market':'devices'][2],online(d))
}
function home(){
 return `<div class="feed">${hero()}${bankHome()}<section class="apps">${heading('Mini apps','apps','All apps')}${shortcuts(s.shortcuts)}</section>
 <section>${heading('Nearby vending','nearby','View map')}<div class="nearbyStrip">${sorted().map(stationPreview).join('')}</div></section>
 <section>${heading('My devices','devices','Manage')}<div class="box">${s.devices.slice(0,3).map(deviceRow).join('')}${btn('add',icon('Plus',18)+'Add device','add')}</div></section>
 <section>${heading('SAAT Market','market','See all')}<div class="products">${[0,1].map(productCard).join('')}</div></section>
 <section>${heading('Recent activity','activity')}<div class="box">${activity(2)}</div></section></div>`
}
function activity(n=50){
 return [...s.activity,['GPS tracker connected','My scooter','Demo event'],...(country==='KH'?[]:[['SAAT card ready','Card •• 8302','Demo event']])].slice(0,n).map(([a,b,c])=>`<article class="row">${tile('BellRing','#246bea',21)}<span class="grow"><b>${esc(a)}</b><small>${esc(b)} · ${esc(/^\d{4}-/.test(c)?new Date(c).toLocaleString(lang,{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Phnom_Penh'}):c)}</small></span></article>`).join('')
}
function profile(){
 return `<section class="box"><div class="row"><span class="avatar big">${phone==='demo'?'D':'S'}</span><div><h2>${phone==='demo'?'Dara':'SAAT customer'}</h2><small>${phone==='demo'?'Trial account':m.code+' ••• '+phone.slice(-3)} · ${m.name}</small></div></div>
 ${item('login','LogOut',phone==='demo'?'Sign in or create account':'Sign out','Try the Business app login flow')}
 ${item('country','Globe','Country',m.name+' · '+m.unit)}${item('language','Languages','Language',languageNames[lang])}${item('area','MapPin','Demo location',city())}</section>
 <div class="box">${item('usage','ReceiptText','Machine usage','', '#1769ed')}${['devices','orders','wallet','cards','refer','saved','activity'].map(k=>item(k,mini[k][1],mini[k][0],'',mini[k][2])).join('')}</div>
 ${btn('reset','Reset demo data','secondary')}<p class="note">Customer demo · Fictional data. No live orders, payments, SMS or device commands.</p>`
}
function position(d){return m.areas[d.point%3]+', '+m.city}
function tracker(d){
 const [x,y]=[[33,62],[58,42],[78,66]][d.point];
 let lat=m.center[0]+(50-y)*.0003,lon=m.center[1]+(x-50)*.0003;
 return `<div class="map"><svg viewBox="0 0 400 260" preserveAspectRatio="none" class="trail"><path d="M132 161L112 110 208 79 232 109 255 158 312 172" fill="none" stroke="#2872ff" stroke-width="5" stroke-linejoin="round" stroke-dasharray="7 4"/></svg>
 <span class="marker active" style="left:${x}%;top:${y}%">${icon('Navigation',21)}</span><span class="maplabel">Simulated GPS</span></div>
 <div class="between"><div><b>${position(d)}</b><small>${lat.toFixed(5)}, ${lon.toFixed(5)} · ${d.online?(playing?'Moving':'Parked'):'Last known'}</small></div>${btn('ping:'+d.id,'Next update','link')}</div>
 ${btn('live:'+d.id,icon('Radio',18)+(playing?'Pause live demo':'Play live demo'),'secondary')}${heading('Trip history')}<div class="box">${(d.trips||[m.areas[0],m.areas[2],m.areas[1]]).map((v,i)=>`<div class="row">${icon('MapPin',18)}${esc(v)}<small class="push">${i?'Stop '+(i+1):'Latest'}</small></div>`).join('')}</div>`
}
function device(){
 const d=s.devices.find(d=>d.id===arg);
 if(!d)return empty('Device removed.','devices','My devices');
 if(d.type==='linked')return `<div class="box padded">${tile('Cpu','#246bea')}<h2>${d.id}</h2><p>${code()} · ${m.areas[d.point]}</p>${online(d)}<p>${qrText('demo')}</p></div>
 <div class="box">${item('rename:'+d.id,'Pencil','Rename device',d.name)}${item('remove:'+d.id,'Trash2','Remove device','Unpair from this account','#d3434b')}</div>`;
 let detail=d.type==='gps'?tracker(d):`<div class="box padded"><h2>${d.type==='filter'?d.life+'% filter life':d.type==='lock'?(d.active?'Locked':'Unlocked'):(d.active?'Power on · 42 W':'Power off')}</h2><p>${gear[d.type][2]}</p>${d.type==='filter'?primary('product:0','Shop replacement'):primary('toggle:'+d.id,d.type==='lock'?(d.active?'Simulate unlock':'Simulate lock'):'Switch power')}</div>`;
 return `<div class="box"><div class="row">${tile(gear[d.type][1],'#246bea')}<div class="grow"><b>${gear[d.type][0]}</b><small>${d.id}</small></div>${online(d)}</div><div class="row">${d.type==='filter'?icon('Droplets')+' '+d.life+tr('% filter life'):icon('BatteryFull')+' '+d.battery+tr('% battery')} <span class="push inline">${icon('Signal',18)} ${d.online?'Connected':'Disconnected'}</span></div></div>${detail}
 ${heading('Device settings')}<div class="box">${item('rename:'+d.id,'Pencil','Rename device',d.name)}${item('offline:'+d.id,'Radio','Simulate '+(d.online?'offline':'online'),'Demo connection') }${item('remove:'+d.id,'Trash2','Remove device','Unpair from this account','#d3434b')}</div>`
}
function addDevice(scan){
 const linked=scan?.kind==='activate',id=scan?.id||'';
 const title=linked?id:scan?tr(gear[scan.type][0]):'';
 const types=linked?'<option value="linked">'+id+'</option>':Object.entries(gear).map(([k,v])=>`<option value="${k}" ${k===scan?.type?'selected':''}>${v[0]}</option>`).join('');
 sheet(linked?qrText('activate'):'Add device',`<p>${linked?code()+' · '+tr(area())+'<br>'+qrText('demo'):'Pair your own IoT device using its board ID.'}</p>
 <form id="pair"><label>Device type<select name="type">${types}</select></label>
 <label>Board ID<input name="board" required maxlength="24" placeholder="GPS-2098" value="${esc(id)}" ${id?'readonly':''}></label>
 ${id?'':btn('scan',icon('ScanLine',18)+'Scan QR','link')}
 <label>Device name<input name="title" maxlength="32" required placeholder="My car" value="${esc(title)}"></label>
 <label class="consent"><input type="checkbox" required>I own this device or have permission to pair it.</label><button class="primary">${linked?qrText('activate'):'Register device'}</button></form>`)
}
function scan(){
 if(page==='scan')return;
 if(location.hash!=='#/scan')history.pushState(null,'','#/scan');
 go('scan')
}
window.addEventListener('hashchange',()=>{
 if(page==='scan'&&location.hash!=='#/scan')back();
 else if(['usage','cards','wallet','receive'].includes(location.hash.slice(2))&&!authPages.includes(page)&&!dlg.open)go(location.hash.slice(2));
 else if(location.hash==='#/scan'&&!authPages.includes(page)&&!dlg.open)scan();
});
// Vending locations and merchandise
const distance=i=>[180,350,560,810,980,1200,1650][(i+7-s.area)%7];
const sorted=()=>stations.map((_,i)=>i).sort((a,b)=>distance(a)-distance(b));
const meters=i=>distance(i)<1000?distance(i)+' m':(distance(i)/1000).toFixed(1)+' km';

// Swipe to browse nearby machines without leaving the home screen.
function stationPreview(i){
 const [name,picture,,,,,,place]=stations[i];
 const status = i===4 ? 'Offline' : 'Available';
 return btn('station:'+i,`
  <span class="previewTop">${img(picture)}<span class="status ${i===4?'offline':''}">${status}</span></span>
  <b>${name}</b>
  <span class="distance">${icon('MapPin',14)} ${meters(i)}</span>
  <small>${place}</small>`, 'machinePreview')
}
function stationRow(i){
 const [name,pic,type,price,unit,x,y,place]=stations[i];
 return btn('station:'+i,`${img(pic)}<span class="grow"><b>${name}</b><small>${area()} · ${place}</small></span><span class="distance">${meters(i)}<small class="${i===4?'warn':'green'}">${i===4?'Offline':'Available'}</small></span>`,'row')
}
function nearbyMap(ids,route=false){
 return `<div class="map">${route?`<svg viewBox="0 0 100 100" class="trail" preserveAspectRatio="none"><path d="M43 50L${stations[ids[0]][5]} 50 V${stations[ids[0]][6]}" fill="none" stroke="#1966eb" stroke-width="1.2" stroke-dasharray="2 1"/></svg>`:''}<i class="me"></i>${ids.map(i=>btn('station:'+i,icon(['Droplets','Coffee','Snowflake','WashingMachine','ShoppingBag','Zap','Droplets'][i],18),'marker '+(i===4?'off':''),stations[i][0]).replace('<button',`<button style="left:${stations[i][5]}%;top:${stations[i][6]}%"`)).join('')}<span class="maplabel">Sample map · ${area()}</span></div>`
}
const search=(hint,choices)=>`<label class="search">${icon('Search',20)}<input id="search" aria-label="Search" type="search" placeholder="${hint}" value="${esc(query)}"></label><div class="chips">${choices.map(n=>btn('filter:'+n,n,filter===n?'selected':'')).join('')}</div><div id="results">${results()}</div>`;
function results(){
 const normalize=value=>value.toLocaleLowerCase(lang).normalize('NFC').replaceAll('​','').trim();
 const test=(...parts)=>normalize([...parts,...parts.map(tr)].join(' ')).includes(normalize(query));
 if(page==='nearby'){
 let list=sorted().filter(i=>(filter==='All'||stations[i][2]===filter)&&test(stations[i][0],stations[i][2],stations[i][7],area()));
 return nearbyMap(list)+(list.length?`<div class="box">${list.map(stationRow).join('')}</div>`:empty('No machines match your search.','clear','Clear filters'))
 }
 let list=goods.map((_,i)=>i).filter(i=>test(goods[i][0])&&(filter==='All'||filter===group(i)));
 return list.length?`<div class="products">${list.map(productCard).join('')}</div>`:empty('No matching goods.','clear','Clear filters')
}
function station(ref){
 const id=stationCodes[ref]||ref,i=publicMachines[id];
 let [name,pic,type,price,unit,x,y,place]=stations[i];
 return `<div class="box">${stationRow(i)}<div class="row"><b>${money(price)} / ${unit}</b><span class="push">${i===4?'Out of service':'Open 24 hours'}</span></div>
 ${item('usage:'+id,'History','Machine usage',id)}</div>
 ${i===4?'':primary('vend:'+id,'Use machine','CircleCheck')}
 ${nearbyMap([i],true)}
 <h2>${place}</h2><p>${city()} · ${meters(i)} from your sample location</p>
 ${btn('save:'+i,icon('Heart',18)+(s.saved.includes(i)?'Remove from saved':'Save place'),'secondary')}
 ${btn('nearby','Browse nearby','secondary')}<p class="note">Illustrative route only. Locations and prices are examples.</p>`
}
const group=i=>[3,4,7].includes(i)?'Devices':i===1?'Food':'Household';
function productCard(i){
 const [name,pic,price]=goods[i];
 return `<div class="product">${btn('product:'+i,`${img(pic)}<b>${name}</b><strong>${money(price)}</strong>`,'productBody')}${ib('plus:'+i,'Plus','Add '+name+' to cart','quick')}</div>`
}
const step=(i,n)=>`<div class="step">${ib('minus:'+i,n===1&&i!=='qty'?'Trash2':'Minus','Decrease quantity','')}${n}${ib('plus:'+i,'Plus','Increase quantity','')}</div>`;
function product(i){
 let [name,pic,price,desc]=goods[i];
 return `<div class="largePic">${img(pic)}</div><h1>${name}</h1><h2 class="blue">${money(price)}</h2><p>${desc}</p>${referral?.product==i?'<p class="notice">Referral applied · '+esc(referral.code)+'</p>':''}
 <div class="between"><b>Quantity</b>${step('qty',quantity)}</div>
 ${primary('buy:'+i,'Add to cart · '+money(price*quantity),'ShoppingCart')}
 ${btn('share:'+i,icon('Share2',18)+'Refer this product','secondary')}`
}
function basket(edit=false){
 return `<div class="box">${Object.entries(s.cart).map(([i,n])=>`<div class="row">${img(goods[i][1])}<div class="grow"><b>${goods[i][0]}</b><small>${n} × ${money(goods[i][2])}</small></div>${edit?step(i,n):money(goods[i][2]*n)}</div>`).join('')}<div class="row"><b>Total</b><b class="push">${money(total())}</b></div></div>`
}
function checkout(){
 return basket()+`<form id="delivery"><label>Delivery area<select name="zone">${m.areas.map((a,i)=>`<option value="${i}" ${i===s.area?'selected':''}>${a}</option>`).join('')}</select></label><label>Sample address<input name="address" required maxlength="80" value="${({en:'12, Market Street',km:'ផ្ទះលេខ ១២ ផ្លូវផ្សារ',vi:'12 Đường Chợ',lo:'ເຮືອນເລກ 12 ຖະໜົນຕະຫຼາດ'})[lang]}"></label><label>Demo phone<input name="mobile" type="tel" pattern="[0-9]{8,11}" required value="012345678"></label><p class="note">Free demo delivery · Use fictional details only.</p>${bankPayments(false)}<button class="primary">Review payment${country==='KH'&&s.bank.linked?'':' · '+m.pay}</button></form>`
}
let pending;
function payment(){
 if(country==='KH'&&pending.paySource==='wallet')return `<div class="box padded"><h2>Asia Weiluy · Simulation</h2><h1>${money(total())}</h1><p>${tr('Wallet balance')} · ${money(s.bank.balance)}</p><p>${tr('Simulation only. No money moves.')}</p></div>${basket()}${primary('pay','Simulate successful payment','CircleCheck')}${btn('cancelpay','Cancel payment','secondary')}`;
 return `<div class="box padded"><h2>${m.pay} · Simulation</h2><div class="scanner">${icon('QrCode',90)}</div><h1>${money(total())}</h1><p><span data-raw>${esc(pending.address)}</span>, ${m.areas[pending.zone]}<br>${pending.mobile}</p><small>No money will move. This is a sample QR.</small></div>${basket()}${primary('pay','Simulate successful payment','CircleCheck')}${btn('cancelpay','Cancel payment','secondary')}`
}
const stages=['Paid','Packed','Out for delivery','Delivered'];
function orderRow(o){return item('order:'+o.id,'Package',o.id+' · '+money(o.sum),stages[o.step]+' · '+o.items.map(([i,n])=>goods[i][0]+' × '+n).join(', '))}
function order(o){
 return `<div class="box padded"><h2>${o.id}</h2><p><span data-raw>${esc(o.address)}</span> · ${m.areas[o.zone]}</p>${o.items.map(([i,n])=>`<div class="row">${img(goods[i][1])}${goods[i][0]} × ${n}</div>`).join('')}<b>${o.payment||m.pay} · ${money(o.sum)}</b>${o.ref?'<p>Referral · '+esc(o.ref)+'</p>':''}</div>
 ${heading('Delivery status')}<div class="box">${stages.map((t,i)=>`<div class="row ${i<=o.step?'green':'muted'}">${icon(i<=o.step?'CircleCheck':'Clock',19)}${t}</div>`).join('')}</div>
 ${o.step<3?primary('advance:'+o.id,'Simulate next update','Truck'):o.items.some(([i])=>group(+i)==='Devices')?primary('add','Register a device','Cpu'):primary('market','Continue shopping')}`
}
const code=()=>phone==='demo'?'DARA24':'SAAT'+country+'26';
function share(i){
 const url=new URL(location.href);url.search='';url.hash='';url.searchParams.set('market',country);url.searchParams.set('lang',lang);url.searchParams.set('product',i);url.searchParams.set('ref',code());
 sheet('Refer '+goods[i][0],`<p>Friends can open this product using your link. Test a friend’s purchase to preview your points.</p><label>Product link<input readonly id="url" value="${esc(url.href)}"></label>${primary('copy','Copy link','Copy')}${btn('simulate:'+i,'Simulate a friend’s order','secondary')}<small>Demo points have no cash value. A private preview requires access.</small>`)
}
function referrals(){
 return `<div class="balance"><div>Referral points · ${code()}</div><h1>${s.referrals.length*100} pts</h1>${s.referrals.length} simulated purchases</div><p>Refer a product to earn 100 demo points per completed friend order.</p>
 ${s.referrals.length?heading('Referral history')+'<div class="box">'+s.referrals.map(i=>item('product:'+i,'Gift',goods[i][0],'+100 points')).join('')+'</div>':''}
 ${heading('Choose a product')}<div class="box">${goods.map(([name,pic,price],i)=>btn('share:'+i,`${img(pic)}<span class="grow"><b>${name}</b><small>${money(price)}</small></span>${icon('Share2',18)}`,'row')).join('')}</div>`
}
function wallet(card){
 return `<div class="balance ${card?'purple':''}">${card?'Physical card · •• 8302':'Default wallet · 0123 4567'}<h1>${money(card?s.card:s.balance)}</h1>${card?(s.frozen?'Frozen':'Active'):'Personal balance'}</div>
 <div class="box">${item(card?'wallet':'cards',card?'Wallet':'CreditCard',card?'Wallet balance':'Card balance',money(card?s.balance:s.card))}${card?item('freeze','Snowflake',s.frozen?'Unfreeze card':'Freeze card','Card controls'):''}</div>
 ${primary('transfer','Transfer from wallet to card','Send')}${btn('activity','View activity','secondary')}`
}
// Authentication uses example credentials and disposable in-memory accounts.
const accounts={KH012345678:'Saat2026',VN012345678:'Saat2026',LA012345678:'Saat2026'};
const authPages=['login','create','forgot','verify','password'];
let lastPhone='',sessionId=0;
const countryOptions=()=>Object.keys(markets).map(k=>`<option value="${k}" ${k===country?'selected':''}>${flags[k]} ${tr(markets[k].name)} (${markets[k].code})</option>`).join('');
function auth(){
 const titles={login:'Sign in',create:'Create account',forgot:'Forgot password',verify:'Verify phone',password:'Set new password'};
 const pass=(name,text)=>`<label>${text}<span class="password"><input required name="${name}" minlength="6" maxlength="48" type="password" autocomplete="off" placeholder="At least 6 characters">${ib('show:'+name,'Eye','Show password','')}</span></label>`;
 const policy=`<div class="consent"><input id="accept" type="checkbox" required><div><label for="accept">I accept the </label>${btn('terms','Terms','link')} and ${btn('privacy','Privacy Policy','link')}.</div></div>`;
 const number=`<label>Country<select name="country">${countryOptions()}</select></label><label>Mobile number<input type="tel" name="phone" value="${esc(lastPhone)}" autocomplete="off" required pattern="[0-9]{8,11}" placeholder="012345678"></label>`;
 let fields=page==='verify'?`<p>${m.code} ${lastPhone} · Demo SMS code <b>${challenge.otp}</b></p>
 <div class="otp"><input name="otp" aria-label="Six digit code" maxlength="6" autocomplete="one-time-code" inputmode="numeric" required pattern="[0-9]{6}">${'123456'.split('').map(()=>'<span></span>').join('')}</div>
 <button class="primary" id="verify" disabled>Verify</button>${btn('resend','Resend code','secondary')}`:
 `${page!=='password'?number:''}${page!=='forgot'?pass('pass',page==='password'?'New password':'Password'):''}${['create','password'].includes(page)?pass('repeat','Confirm password'):''}
 ${['login','create'].includes(page)?policy:''}
 <button class="primary">${page==='login'?'Sign in':page==='password'?'Save password':'Send verification code'}</button>`;
 return `<main class="auth"><div class="between accessBar"><div class="inline logo"><img src="./logo.png" alt="">SAAT</div>${languagePicker()}</div><h1>${titles[page]}</h1>
 <small>Use fictional data. Accounts last until this page reloads.</small>${page==='login'?'<p class="notice">Sample phone <b>012345678</b> · Password <b>Saat2026</b></p>':''}
 <form id="auth" autocomplete="off">${fields}</form>
 ${page==='login'?`<div class="between">${btn('create','Create account','link')}${btn('forgot','Forgot password?','link')}</div>${btn('trial','Try demo','secondary')}`:btn('login','Back to sign in','secondary')}</main>`
}
function issue(purpose,password){
 const otp=String((++sessionId*6971+7123)%1000000).padStart(6,'0');
 challenge={purpose,password,otp,end:Date.now()+120000,left:3,id:country+lastPhone};
 go('verify','',true)
}
function sign(f){
 const id=country+lastPhone;
 if(page==='verify'){
 if(!challenge||challenge.id!==id||challenge.left<=0||Date.now()>challenge.end)return fail('Code expired. Request another code.');
 if(f.otp!==challenge.otp){challenge.left--;return fail(challenge.left?'Wrong code. '+challenge.left+' tries left.':'Request a new code.')}
 const {purpose,password}=challenge;challenge=null;
 if(purpose==='create'){accounts[id]=password;return enter(lastPhone)}
 return go('password','',true)
 }
 if(f.repeat!==undefined&&f.pass!==f.repeat)return fail('Passwords do not match.');
 if(page==='password'){accounts[id]=f.pass;go('login','',true);return toast('Password changed. Sign in again.')}
 country=f.country;m=markets[country];lastPhone=f.phone;
 const account=country+lastPhone;
 if(page==='create'&&accounts[account])return fail('Account exists. Sign in or recover your password.');
 if(page!=='create'&&!accounts[account])return fail('Unknown demo account. Try 012345678.');
 if(page==='login')return accounts[account]===f.pass?enter(f.phone):fail('Incorrect demo password.');
 issue(page,f.pass)
}
function enter(number='demo'){
 phone=number;restore();bankReview=null;bankHidden=false;views=[];pending=null;challenge=null;lastPhone='';
 go('home','',true);
 if(referral){go('product',String(referral.product))}
}
function fail(msg){
 const form=dlg.open?dlg:document.querySelector('form');
 if(!form)return toast(msg);
 let e=form.querySelector('.err');
 if(!e){e=document.createElement('p');e.className='err';e.role='alert';form.append(e)}
 e.textContent=localText(msg);e.scrollIntoView({block:'nearest'})
}
function content(){
 switch(page){
 case 'home':return home();
 case 'profile':return profile();
 case 'apps':return shortcuts(Object.keys(mini))+heading('Home shortcuts')+'<p>Choose eight mini apps to show on Home.</p>'+btn('edit','Customize home','secondary');
 case 'gps':case 'devices':{
 const list=s.devices.filter(d=>page==='devices'||d.type==='gps');
 return (list.length?'<div class="box">'+list.map(deviceRow).join('')+'</div>':empty('No paired devices here.'))+primary('add','Add device','Plus')+btn('scan','Scan QR','secondary')}
 case 'device':return device();
 case 'nearby':return '<div class="between">'+btn('area',icon('MapPin',17)+city()+icon('ChevronDown',16),'link')+ib('usage','History','Machine usage')+'</div>'+search('Search vending locations',['All',...new Set(stations.map(v=>v[2]))]);
 case 'saved':return s.saved.length?'<div class="box">'+s.saved.map(stationRow).join('')+'</div>':empty('No saved places yet.','nearby','Find a machine');
 case 'station':return station(arg);
 case 'usage':return usagePage();
 case 'market':return search('Search SAAT Market',['All','Devices','Household','Food'])+btn('orders','View orders','secondary');
 case 'product':return product(+arg);
 case 'cart':return count()?basket(true)+primary('checkout','Checkout')+btn('market','Continue shopping','secondary'):empty('Your cart is empty.','market','Browse products');
 case 'checkout':return checkout();
 case 'payment':return payment();
 case 'orders':return s.orders.length?'<div class="box">'+s.orders.map(orderRow).join('')+'</div>':empty('No orders yet.','market','Explore Market');
 case 'order':return order(s.orders.find(o=>o.id===arg));
 case 'refer':return referrals();
 case 'ledger':case 'receive':case 'nfc':case 'cards':case 'wallet':return country==='KH'?bankPage():wallet(page==='cards');
 case 'activity':s.read=true;save();return btn('usage',icon('ReceiptText',19)+'Machine usage','usageQuick')+'<div class="box">'+activity()+'</div>';
 }
}
function render(){
 disposeScan?.();
 const routed=['usage','cards','wallet','receive'];
 if(routed.includes(page)&&location.hash!=='#/'+page)history.replaceState(null,'','#/'+page);
 if(!routed.includes(page)&&routed.includes(location.hash.slice(2)))history.replaceState(null,'',location.pathname+location.search);
 const previousScroll=$('main')?.scrollTop || 0;
 const previousStrip=$('.nearbyStrip')?.scrollLeft || 0;
 if(playing && (page!=='device'||playing.id!==arg||!s.devices.find(d=>d.id===arg)?.online)){
  clearInterval(playing.timer);
  playing=null
 }
 if(page==='scan')return mountScan();
 if(authPages.includes(page)){app.innerHTML=auth();localize(app);$('main').scrollTop=previousScroll;return}
 const title={nfc:'NFC card',ledger:arg?'Card transactions':'Wallet transactions',receive:'My KHQR',usage:'Machine usage',apps:'All mini apps',nearby:'Nearby vending',station:'Machine details',devices:'My devices',device:s.devices.find(d=>d.id===arg)?.name,profile:'Profile',market:'SAAT Market',cart:'My cart',product:'Product details',order:'Order details',checkout:'Checkout',payment:'Payment'}[page]||mini[page]?.[0]||'SAAT';
 const body=content();
 app.innerHTML=header()+`<main class="${page==='home'?'wide':''}">${page!=='home'?`<div class="pageTitle">${ib('back','ChevronLeft','Back')}<h1 ${page==='device'&&s.devices.find(d=>d.id===arg)?.custom?'data-raw':''}>${esc(title)}</h1>${['market','product'].includes(page)?cartBtn():''}</div>`:''}${body}</main>${nav()}`
 localize(app)
 $('main').scrollTop=previousScroll;
 if($('.nearbyStrip'))$('.nearbyStrip').scrollLeft=previousStrip;
 const active=$('nav .current');
 if(active)active.setAttribute('aria-current','page');
}
function go(next,id='',replace=false){
 if(page==='payment'&&next!=='order'){pending=null;replace=true}
 if(!replace&&page&&page!==next)views.push([page,arg,filter,query,$('main')?.scrollTop||0]);
 page=next;arg=id;query='';filter='All';quantity=1;
 render();$('main').scrollTop=0
}
function back(){
 if(page==='payment')pending=null;
 const [prev,id,f,q,y]=views.pop()||['home','','All','',0];
 page=prev;arg=id;filter=f;query=q;render();$('main').scrollTop=y
}
function changeQty(i,amount){
 if(i==='qty'){quantity=Math.min(99,Math.max(1,quantity+amount));return render()}
 const n=(s.cart[i]||0)+amount;
 if(n>99)return toast('Maximum 99 per item.');
 if(n<1)delete s.cart[i];else s.cart[i]=n;
 save();if(page==='product'||page==='home')go('cart');else{render();if(page==='market')toast(goods[i][0]+' added to cart')}
}
function action(a,id){
 const d=s.devices.find(d=>d.id===id);
 if(a!=='show'&&dlg.open)dlg.close();
 if(country==='KH'&&a.startsWith('aw'))return bankAction(a,id);
 switch(a){
 case 'close':return;
 case 'back':return back();
 case 'login':if(playing){clearInterval(playing.timer);playing=null}views=[];challenge=null;pending=null;phone='demo';return go('login','',true);
 case 'trial':return enter();
 case 'terms':return sheet('Demo terms','<p>This preview is for testing. All orders, messages, device readings and payments are simulated. Use only fictional information.</p>');
 case 'privacy':return sheet('Demo privacy','<p>Demo changes are stored in this browser. Passwords are held in memory only for this session. Use the reset option in Profile to restore sample data. No real location is requested.</p>');
 case 'show':{let el=document.querySelector('[name="'+id+'"]');el.type=el.type==='password'?'text':'password';el.nextElementSibling.innerHTML=icon(el.type==='text'?'EyeOff':'Eye');return}
 case 'resend':return issue(challenge.purpose,challenge.password);
 case 'country':return sheet('Country',Object.entries(markets).map(([k,v])=>
   btn('switch:'+k,`<span class="flag">${flags[k]}</span><span class="grow"><b>${v.name}</b><small>${k} · ${v.code} · ${languageNames[localLanguage[k]]} / English</small></span>${country===k?icon('Check'):''}`,'row')).join(''));
 case 'language':return sheet('Language',languagesForMarket(country).map(l=>
   btn('choose:'+l,`<span class="grow" lang="${l}" data-raw>${languageNames[l]}</span>${lang===l?icon('Check'):''}`,'row')).join(''));
 case 'choose':return setLanguage(id);
 case 'switch':
   if(country===id)return;
   country=id;lang=languageForMarket(country,loadPrefs()[country]??preferences[country]);
   referral=null;persistLocale();return enter(phone);
 case 'area':return sheet('Sample location',m.areas.map((v,i)=>item('zone:'+i,'MapPin',v,m.city,'#076ae4',i===s.area?icon('Check'):'')).join(''));
 case 'zone':s.area=+id;save();return render();
 case 'reset':return sheet('Reset this demo?','<p>Restore the original devices, orders and balances for this account.</p>'+primary('resetNow','Reset demo'));
 case 'resetNow':s=seed();initUsage();initBank();views=[];return go('home','',true);
 case 'edit':return sheet('Choose eight apps','<form id="edit">'+Object.keys(mini).map(k=>`<label class="consent"><input name="${k}" type="checkbox" ${s.shortcuts.includes(k)?'checked':''}>${mini[k][0]}</label>`).join('')+'<button class="primary">Save shortcuts</button></form>');
 case 'receipt':return usageReceipt(id);
 case 'vend':return simulateUsage(id);
 case 'allUsage':return go('usage','',true);
 case 'add':return addDevice();
 case 'scan':return scan();
 case 'gps':{let list=s.devices.filter(d=>d.type==='gps');return list.length===1?go('device',list[0].id):go('gps')}
 case 'rename':return sheet('Rename device',`<form id="rename"><label>Device name<input name="title" required maxlength="32" value="${esc(d.name)}"></label><button class="primary">Save name</button></form>`);
 case 'remove':return sheet('Remove '+d.name+'?',primary('unpair:'+id,'Confirm removal'));
 case 'unpair':s.devices=s.devices.filter(v=>v!==d);record('Device removed',d.name);views=[];return go('devices','',true);
 case 'offline':d.online=!d.online;record(d.name,d.online?'Online':'Offline');return render();
 case 'live':
 if(playing){clearInterval(playing.timer);playing=null}
 else if(d.online){playing={id,timer:setInterval(()=>{if(!dlg.open&&!document.hidden)action('ping',id)},4500)}}
 else return toast('Reconnect the tracker to play a route.');
 return render();
 case 'toggle':case 'ping':
 if(!d.online)return toast('Device is offline. Reconnect in device settings.');
 if(a==='ping'){d.trips??=[m.areas[d.point],m.areas[2],m.areas[1]];d.point=(d.point+1)%3;d.trips.unshift(m.areas[d.point]);d.trips=d.trips.slice(0,5);record(d.name,position(d))}
 else{d.active=!d.active;record(d.name,d.type==='lock'?(d.active?'Locked':'Unlocked'):(d.active?'On':'Off'))}
 return render();
 case 'filter':filter=id;document.querySelectorAll('.chips button').forEach(el=>el.classList.toggle('selected',el.dataset.do==='filter:'+id));$('#results').innerHTML=results();localize($('#results'));return;
 case 'clear':filter='All';query='';return render();
 case 'save':s.saved=s.saved.includes(+id)?s.saved.filter(i=>i!==+id):[...s.saved,+id];save();return render();
 case 'plus':case 'minus':case 'buy':return changeQty(id,a==='buy'?quantity:a==='plus'?1:-1);
 case 'cancelpay':pending=null;views=[];go('cart','',true);return toast('Payment cancelled. Cart kept.');
 case 'pay':{
 if(!pending||!count())return;
 const o={id:'SA-'+(1001+s.orders.length),address:pending.address,zone:+pending.zone,sum:total(),items:Object.entries(s.cart),step:0,ref:referral&&s.cart[referral.product]?referral.code:''};
 if(country==='KH'&&pending.paySource==='wallet'){
   const error=applyBank(s.bank,{kind:'order',amount:o.sum,detail:o.id});
   if(error)return toast(error);
   o.payment='Asia Weiluy';
 }
 s.orders.unshift(o);pending=referral=null;s.cart={};record('Order paid · '+o.id,money(o.sum));views=[['orders','','All','',0]];return go('order',o.id,true)}
 case 'advance':{let o=s.orders.find(o=>o.id===id);if(o.step<3)record(id,stages[++o.step]);return render()}
 case 'share':return share(+id);
 case 'copy':{const url=$('#url').value;navigator.clipboard?.writeText(url).then(()=>toast('Product link copied')).catch(()=>share(+new URL(url).searchParams.get('product')));if(!navigator.clipboard)sheet('Copy this link','<p>'+esc(url)+'</p>');return}
 case 'simulate':s.referrals.unshift(+id);record('Referral · +100 points',goods[id][0]);go('refer');return toast('Friend order simulated · +100 points');
 case 'freeze':s.frozen=!s.frozen;record('Card •• 8302',s.frozen?'Frozen':'Active');return render();
 case 'transfer':if(s.frozen)return toast('Unfreeze your card first.');return sheet('Wallet to card',`<p>Available · ${money(s.balance)}</p><form id="transfer"><label>Amount (${m.unit})<input name="amount" type="number" min="${m.scale}" step="${m.scale}" max="${s.balance*m.scale}" value="${5000*m.scale}" required></label><button class="primary">Confirm demo transfer</button></form>`);
 default:if(a==='home')views=[];go(a,id,a==='home');
 }
}
function setLanguage(value){
 const zone=app.querySelector('[name=zone]')?.value;
 const values=[...app.querySelectorAll('input')].map(el=>[el,el.value,el.checked]);
 lang=languageForMarket(country,value);
 persistLocale();render();
 if(zone!==undefined)app.querySelector('[name=zone]').value=zone;
 const inputs=app.querySelectorAll('input');
 values.forEach(([old,value,checked],i)=>{
   const input=inputs[i];
   if(!input||input.name!==old.name)return;
   input.value=value;input.checked=checked;
   if(input.name==='otp')input.dispatchEvent(new Event('input',{bubbles:true}));
 });
}
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.name==='lang')return setLanguage(el.value);
 if(page==='usage'&&(el.name==='period'||el.name==='machineType')){
   if(el.name==='period')query=el.value;else filter=el.value;
   render();$('main').scrollTop=0;return
 }
 if(el.name==='country'&&Object.hasOwn(markets,el.value)){
   country=el.value;m=markets[country];lang=languageForMarket(country,lang);
   lastPhone='';challenge=null;referral=null;
   persistLocale();render();
 }
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');
 if(b){e.preventDefault();action(...b.dataset.do.split(':'))}
});
document.addEventListener('pointerdown',e=>{
 if(e.target.name!=='otp')return;
 const el=e.target;
 const place=Math.max(0,Math.floor(6*(e.clientX-el.getBoundingClientRect().left)/el.offsetWidth));
 e.preventDefault();el.focus();el.setSelectionRange(place,place+1)
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='search'){query=el.value;$('#results').innerHTML=results();localize($('#results'))}
 if(el.name==='otp'){const clean=el.value.replace(/[^0-9]/g,'').slice(0,6);if(clean!==el.value)el.value=clean;document.querySelectorAll('.otp span').forEach((x,i)=>x.textContent=el.value[i]||'');$('#verify').disabled=el.value.length!==6}
});
document.addEventListener('submit',e=>{
 e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
 switch(e.target.getAttribute('id')){
 case 'awForm':if(country==='KH')return bankForm(e.target,f);return;
 case 'auth':return sign(f);
 case 'vend':return completeUsage(e.target,Number(f.units));
 case 'pair':{
 const id=f.board.trim().toUpperCase();
 if(!/^[A-Z0-9-]{5,24}$/.test(id)||!f.title.trim())return fail('Enter a name and a board ID with 5–24 letters, digits or hyphens.');
 if(s.devices.some(d=>d.id===id))return fail('This device is already paired.');
 s.devices.push({id,custom:true,name:f.title.trim(),type:f.type,online:true,battery:100,life:100,active:true,point:s.area,trips:[area()]});record('Device paired',f.title);dlg.close();return go('device',id)}
 case 'rename':if(!f.title.trim())return fail('Enter a name.');Object.assign(s.devices.find(d=>d.id===arg),{name:f.title.trim(),custom:true});break;
 case 'edit':if(Object.keys(f).length!==8)return fail('Choose exactly eight apps.');s.shortcuts=Object.keys(f);save();dlg.close();return go('home');
 case 'transfer':{let amount=Number(f.amount)/m.scale;if(s.frozen||amount<=0||amount>s.balance||!Number.isInteger(amount))return fail('Check the amount and card status.');s.balance-=amount;s.card+=amount;record('Wallet to card',money(amount));render();return sheet('Transfer complete',`<p>${money(amount)} added to card •• 8302</p><p>Wallet · ${money(s.balance)}<br>Card · ${money(s.card)}</p>${primary('close','Done')}`)}
 case 'delivery':if(!f.address.trim())return fail('Add a delivery address.');pending=f;return go('payment');
 }
 save();dlg.close();render()
});
const initialPage=location.hash.slice(2);
persistLocale(false);
restore();
if(params.has('product')&&goods[Number(params.get('product'))]&&/^[A-Z0-9]{1,12}$/.test(params.get('ref')||''))referral={product:Number(params.get('product')),code:params.get('ref')};
if(params.has('login'))go('login');else {enter();if(location.hash==='#/scan')scan();else if(['usage','cards','wallet','receive'].includes(initialPage))go(initialPage)}
