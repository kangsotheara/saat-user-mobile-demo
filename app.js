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
previewMachineStatus(params.get('machineStatus'));
const requestedMarket=params.get('market');
let country=Object.hasOwn(markets,requestedMarket)?requestedMarket:
  Object.hasOwn(markets,preferences.market)?preferences.market:'KH';
let lang=languageForMarket(country,params.get('lang') ??
  (params.has('trial') || requestedMarket ? undefined : preferences[country]||'en'));
let phone='demo', m=markets[country], s, page='', arg='', views=[], filter='All', query='', quantity=1, playing, referral=null;
const transient={};
const key=()=> 'saat.customer.v1.'+country+'.'+phone;
function restore(){
 m=markets[country];
 if(phone!=='demo'){s=transient[key()]||seed();openDeviceBook();initUsage();initBank();return}
 try{s=JSON.parse(localStorage.getItem(key()))||seed()}catch{s=seed()}
 openDeviceBook();storeDeviceBook();initUsage();initBank();
}
function save(){
 if(phone!=='demo'){transient[key()]=s;return true}
 try{localStorage.setItem(key(),JSON.stringify({...s,devices:undefined}));return true}
 catch{toast('Temporary session. Changes may disappear on reload.');return false}
}
function record(title,detail){s.activity.unshift([title,detail,new Date().toISOString()]);s.read=false;save()}
const money=n=>(n*m.scale).toLocaleString(({en:'en-US',vi:'vi-VN',km:'km-KH',lo:'lo-LA'})[lang])+' '+m.unit;
const area=()=>m.areas[s.area];
const city=()=>area()+', '+m.city;
const count=()=>Object.values(s.cart).reduce((a,b)=>a+b,0);
const online=d=>`<span class="status ${d.online?'':'offline'}">${d.online?'Online':'Offline'}</span>`;
const cartBtn=()=>btn('cart',icon('ShoppingCart')+(count()?`<sup>${count()}</sup>`:''),'round','Cart');
const tabs=[['home','House','Home'],['nearby','MapPin','Nearby'],['scan','ScanLine','Scan'],['market','ShoppingBag','Market'],['profile','UserRound','Profile']];
// U02 · Routes own state. Reuse these five localized buttons on every width.
// Back restores scroll, filters and selection. A resize must never call go().
function nav(){
 const section=['product','cart','checkout','payment','orders','order'].includes(page)?'market':['saved','station','vmMenu'].includes(page)?'nearby':['sdg','usage','addresses','refer','payout','withdraw','withdrawals'].includes(page)?'profile':page;
 return `<nav>${tabs.map(([a,n,t])=>btn(a,`<span>${icon(n,23)}</span>${t}`,a==='scan'?'scan':section===a?'current':'')).join('')}</nav>`
}
function header(){
 return `<header><div class="top"><div class="inline brand">${btn('home','<img src="./logo.png" alt="">SAAT','logo','SAAT Home')}${btn('login','Demo','badge','Demo sign in')}</div>
 <div class="inline actions">${btn('country',flags[country]+' '+country+icon('ChevronDown',15),'place marketSwitch','Country')}
 ${btn('language',icon('Languages',18)+' '+lang.toUpperCase(),'place langSwitch','Language')}
 ${btn('activity',icon('Bell')+(s.read&&!inbox().length&&!refUnread()?'':'<i></i>'),'round','Notifications')}</div></div></header>`
}
function hero(){
 let d=s.devices.find(d=>d.type==='gps');
 return `<section class="hero"><div class="intro"><div class="eyebrow">${icon('Radio',17)} GPS TRACKER ${d?online(d):''}</div><h1 ${d?.custom?"data-raw":""}>${d?esc(d.name):'Add a tracker'}</h1>
 <div class="address">${icon('MapPin',16)} <span>${d?esc(position(d)):m.city}</span></div>
 ${btn(d?'gpsMine:'+d.id:'add',icon(d?'Navigation':'Plus',17)+(d?'Track location':'Add device'),'track')}</div></section>`
}
function shortcuts(list){return `<div class="grid">${list.map(k=>{let [t,n,c]=mini[k];return btn(k,tile(n,c,26)+t,'shortcut')}).join('')}</div>`}
function deviceRow(d){
 if(d.type==='linked')return item('device:'+d.id,'Cpu',d.name,d.id,'#1769ed',online(d));
 const desc=d.type==='gps'?position(d):d.type==='lock'?(d.active?'Locked':'Unlocked'):d.type==='filter'?d.life+'% filter life':d.active?'Power on':'Power off';
 return item('device:'+d.id,gear[d.type][1],d.name,desc,mini[d.type==='gps'?'gps':d.type==='lock'?'market':'devices'][2],online(d))
}
function home(){
 return `<div class="feed">${refNotice()}${inbox().length?btn('devices',icon('UsersRound',18)+tr('Device invitation')+' · '+inbox().length+icon('ChevronRight',16),'iotAlert'):''}<div class="homeLead">${hero()}${bankHome()}</div><section class="apps">${heading('Mini apps','apps','All apps')}${shortcuts(s.shortcuts)}</section>
 <section>${heading('Nearby vending','nearby','View map')}<div class="nearbyStrip">${sorted().map(stationPreview).join('')}</div></section>
 <section class="homeDevices">${heading('My devices','devices','Manage')}<div class="box">${s.devices.slice(0,3).map(deviceRow).join('')}${btn('add',icon('Plus',18)+'Add device','add')}</div></section>
 <section class="homeMarket">${heading('SAAT Market','market','See all')}<div class="products">${[0,1].map(productCard).join('')}</div></section>
 <section>${heading('Recent activity','activity')}<div class="box">${activity(2)}</div></section></div>`
}
function activity(n=50){
 const rows=[...s.activity,...(phone==='demo'?[['GPS tracker connected','My scooter','Demo event']]:[]),...(country==='KH'?[]:[['SAAT card ready','Card •• 8302','Demo event']])];
 return rows.slice(0,n).map(([a,b,c,report])=>{
   const date=/^\d{4}-/.test(c)?new Date(c).toLocaleString(lang,{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Phnom_Penh'}):c;
   const body=`${tile(report?'CheckCheck':'BellRing',report?'#01845f':'#246bea',21)}<span class="grow"><b>${esc(a)}</b><small>${esc(b)} · ${esc(date)}</small></span>`;
   return report?btn('reportView:'+report,body+icon('ChevronRight',18),'row'):`<article class="row">${body}</article>`;
 }).join('');
}
function profile(){
 return `<section class="box"><div class="row"><span class="avatar big">${esc(member(phone)?.[1][0]||'S')}</span><div><h2>${esc(member(phone)?.[1]||tr('SAAT customer'))}</h2><small>${phone==='demo'?'Trial account':m.code+' ••• '+(member(phone)?.[2]||phone).slice(-3)} · ${m.name}</small></div></div>
 ${sdgHero(true)}
 ${item('login','LogOut',phone==='demo'?'Sign in or create account':'Sign out','')}
 ${item('country','Globe','Country',m.name+' · '+m.unit)}${item('language','Languages','Language',languageNames[lang])}${item('area','MapPin','Demo location',city())}</section>
 <div class="box">${item('addresses','MapPinned','Address book','', '#068574')}${payProfile()}${item('usage','ReceiptText','Machine usage','', '#1769ed')}${['devices','orders','wallet','cards','refer','saved','activity'].map(k=>item(k,mini[k][1],mini[k][0],'',mini[k][2])).join('')}</div>
 ${btn('reset','Reset demo data','secondary')}<p class="note">Customer demo · Fictional data. No live orders, payments, SMS or device commands.</p>`
}
function position(d){return m.areas[d.point%3]+', '+m.city}
function device(){
 const d=s.devices.find(d=>d.id===arg);
 if(!d)return empty('Device removed.','devices','My devices');
 const settings=canOperate(d)?heading('Device settings')+'<div class="box">'+
   item('rename:'+d.id,'Pencil','Rename device',d.name)+
   item('offline:'+d.id,'Radio','Simulate '+(d.online?'offline':'online'),'Demo connection')+
   (d.owner===phone?item('remove:'+d.id,'Trash2','Remove device','Unpair from this account','#d3434b'):'')+'</div>':'';
 const top=switchPanel()+deviceAccess(d);
 if(d.type==='linked')return top+`<div class="box padded">${tile('Cpu','#246bea')}<h2>${d.id}</h2><p>${m.areas[d.point]}</p>${online(d)}<p>${qrText('demo')}</p></div>`+settings;
 const detail=d.type==='gps'?primary('gpsMine:'+d.id,'Track location','Navigation'):`<div class="box padded"><h2>${d.type==='filter'?d.life+'% filter life':d.type==='lock'?(d.active?'Locked':'Unlocked'):(d.active?'Power on · 42 W':'Power off')}</h2><p>${gear[d.type][2]}</p>${!canOperate(d)?'':d.type==='filter'?primary('product:0','Shop replacement'):primary('toggle:'+d.id,d.type==='lock'?(d.active?'Simulate unlock':'Simulate lock'):'Switch power')}</div>`;
 return top+`<div class="box"><div class="row">${tile(gear[d.type][1],'#246bea')}<div class="grow"><b>${gear[d.type][0]}</b><small>${d.id}</small></div>${online(d)}</div><div class="row">${d.type==='filter'?icon('Droplets')+' '+d.life+tr('% filter life'):icon('BatteryFull')+' '+d.battery+tr('% battery')} <span class="push inline">${icon('Signal',18)} ${d.online?'Connected':'Disconnected'}</span></div></div>${detail}${settings}`
}
function scan(context=''){
 if(page==='scan')return;
 if(location.hash!=='#/scan')history.pushState(null,'','#/scan');
 go('scan',context)
}
window.addEventListener('hashchange',()=>{
 if(page==='scan'&&location.hash!=='#/scan')back();
 else if(location.hash==='#/vending'&&!authPages.includes(page)&&!dlg.open)go('station',vendingMachine.id);
 else if(location.hash==='#/network'&&!authPages.includes(page)&&!dlg.open)refAction('refVisit','E');
 else if(['sdg','usage','cards','wallet','receive','devices','gps','nearby','addresses','market','orders','refer'].includes(location.hash.slice(2))&&!authPages.includes(page)&&!dlg.open)go(location.hash.slice(2));
 else if(location.hash==='#/scan'&&!authPages.includes(page)&&!dlg.open)scan();
});
// Vending locations and merchandise
const distance=i=>[180,350,560,810,980,1200,1650][(i+7-s.area)%7];
const sorted=()=>stations.map((_,i)=>i).sort((a,b)=>distance(a)-distance(b));
const meters=i=>distance(i)<1000?distance(i)+' m':(distance(i)/1000).toFixed(1)+' km';

// Swipe to browse nearby machines without leaving the home screen.
function stationPreview(i){
 const [name,,,,,,,place]=stations[i];
 const state=machineState(stationCodes[i]);
 return btn('station:'+i,`
  <span class="previewTop">${stationPhoto(stationCodes[i])}${machineConnection(state)}</span>
  <b>${name}</b>
  <span class="distance">${icon('MapPin',14)} ${meters(i)}</span>
  <small>${place}</small>${machineService(state)}`, 'machinePreview')
}
function stationInfo(id,state){
 const i=publicMachines[id],place=stations[i][7],{name}=stationIdentity(id);
 return `${stationPhoto(id)}<span class="grow"><span class="between"><b>${name}</b><span class="distance">${meters(i)}</span></span>
  <small>${area()} · ${place}</small>${machineStatus(state)}</span>`;
}
function stationRow(i){
 return btn('station:'+i,stationInfo(stationCodes[i],machineState(stationCodes[i])),'row machineRow');
}
const search=(hint,choices)=>`<label class="search">${icon('Search',20)}<input id="search" aria-label="Search" type="search" placeholder="${hint}" value="${esc(query)}"></label><div class="chips">${choices.map(n=>btn('filter:'+n,n,filter===n?'selected':'')).join('')}</div><div id="results">${results()}</div>`;
// U06 · A single filtered list drives map pins and rows. Never copy an index
// into a report as the machine ID. Scan-only locations can share an index.
function results(){
 const normalize=value=>value.toLocaleLowerCase(lang).normalize('NFC').replaceAll('​','').trim();
 const test=(...parts)=>normalize([...parts,...parts.map(tr)].join(' ')).includes(normalize(query));
 if(page==='nearby'){
 const list=sorted().filter(i=>{
   const [name,,type,,,,,place]=stations[i];
   if(filter!=='All'&&type!==filter)return false;
   const water=waterMachines[stationCodes[i]];
   const aliases=water?['Water refill',...water.model.search]:isVending(i)?['Snacks',...vendingItems().map(row=>row.product.name)]:[];
   return test(name,type,place,area(),...aliases);
 });
 return nearbyMap(list)+(list.length?`<div class="box">${list.map(stationRow).join('')}</div>`:empty('No machines match your search.','clear','Clear filters'))
 }
 let list=goods.map((_,i)=>i).filter(i=>test(goods[i][0])&&(filter==='All'||filter===group(i)));
 return list.length?`<div class="products">${list.map(productCard).join('')}</div>`:empty('No matching goods.','clear','Clear filters')
}
function station(ref){
 const id=stationCodes[ref]||ref,i=publicMachines[id];
 const [,,type,price,unit,,,place]=stations[i];
 const state=machineState(id);
 const summary=isVending(i)?vendingView(i):`<div class="box"><div class="row machineRow">${stationInfo(id,state)}</div><div class="row"><b>${money(price)} / ${unit}</b>${state.available?'<span class="push">Open 24 hours</span>':''}</div>
 ${item('usage:'+id,'History','Machine usage',id)}
 ${item('report:'+id,'CircleAlert','Report issue','')}</div>
 ${state.available?primary('vend:'+id,'Use machine','CircleCheck'):'<button class="primary" disabled>Use machine</button>'}
 ${type==='Water'?waterDetails(id):''}`;
 return summary+`${nearbyMap([i],true,id)}
 <h2>${place}</h2><p>${city()} · ${meters(i)} from your sample location</p>
 ${btn('save:'+i,icon('Heart',18)+(s.saved.includes(i)?'Remove from saved':'Save place'),'secondary')}
 ${btn('nearby','Browse nearby','secondary')}<p class="note">Illustrative route only. Locations and prices are examples.</p>`
}
const group=i=>[3,4,7].includes(i)?'Devices':i===1?'Food':'Household';
function productCard(i){
 const [name,pic,price]=goods[i];
 return `<div class="product">${btn('product:'+i,`${img(pic)}<b>${name}</b><strong>${shopPrice(price)}</strong>`,'productBody')}${ib('plus:'+i,'Plus','Add '+name+' to cart','quick')}</div>`
}
const step=(i,n)=>`<div class="step">${ib('minus:'+i,n===1&&i!=='qty'?'Trash2':'Minus','Decrease quantity','')}${n}${ib('plus:'+i,'Plus','Increase quantity','')}</div>`;
function product(i){
 let [name,pic,price,desc]=goods[i];
 return `<div class="largePic">${img(pic)}</div><h1>${name}</h1><h2 class="blue">${shopPrice(price)}</h2><p>${desc}</p>${s.coupon&&refTerms(price).ref===s.coupon?'<p class="notice">Referral applied · '+esc(s.coupon)+'</p>':''}
 <div class="between"><b>Quantity</b>${step('qty',quantity)}</div>
 ${primary('buy:'+i,'Add to cart · '+shopPrice(price,quantity),'ShoppingCart')}
 ${refCode(refMe())?btn('share:'+i,icon('Share2',18)+'Refer this product','secondary'):''}
 ${btn('report:product',icon('CircleAlert',18)+'Report issue','reportLink link')}`
}
const code=()=>phone==='demo'?'DARA24':'SAAT'+country+'26';
function wallet(card){
 return `<div class="balance ${card?'purple':''}">${card?'Physical card · •• 8302':'Default wallet · 0123 4567'}<h1>${money(card?s.card:s.balance)}</h1>${card?(s.frozen?'Frozen':'Active'):'Personal balance'}</div>
 <div class="box">${item(card?'wallet':'cards',card?'Wallet':'CreditCard',card?'Wallet balance':'Card balance',money(card?s.balance:s.card))}${card?item('freeze','Snowflake',s.frozen?'Unfreeze card':'Freeze card','Card controls'):''}</div>
 ${primary('transfer','Transfer from wallet to card','Send')}${btn('activity','View activity','secondary')}`
}
const authPages=['login','create','forgot','verify','password'];
function enter(number='demo'){
 phone=number;restore();bankReview=null;bankHidden=false;views=[];access.cancel();
 go('home','',true);
 if(referral){
  const {product,code}=referral;
  const b=refBook(),me=refMe(),parent=refLookup(code),error=refProblem(b,me,parent);
  referral=null;
  if(!b.parents[me]&&!error){s.coupon=refCode(parent);s.couponRevision=b.revisions[me]||0;save()}
  refCleanLink();
  if(product===null)go('market');else go('product',String(product));
  if(error)toast(error);else if(!b.parents[me])toast('Coupon applied');
 }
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
 case 'devices':return deviceList();
 case 'access':return accessPage(s.devices.find(d=>d.id===arg));
 case 'device':return device();
 case 'nearby':return '<div class="between">'+btn('area',icon('MapPin',17)+city()+icon('ChevronDown',16),'link')+ib('usage','History','Machine usage')+'</div>'+search('Search vending locations',['All',...new Set(stations.map(v=>v[2]))]);
 case 'saved':return s.saved.length?'<div class="box">'+s.saved.map(stationRow).join('')+'</div>':empty('No saved places yet.','nearby','Find a machine');
 case 'station':return station(arg);
 case 'vmMenu':return vendingMenu();
 case 'sdg':return sdgPage();
 case 'usage':return usagePage();
 case 'product':return product(+arg);
 case 'market':case 'addresses':case 'cart':case 'checkout':case 'payment':case 'orders':case 'order':return shopView();
 case 'refer':return referrals();
 case 'payout':return payAccountView();
 case 'withdraw':return payWithdrawalView();
 case 'withdrawals':return payHistoryView();
 case 'ledger':case 'receive':case 'nfc':case 'cards':case 'wallet':return country==='KH'?bankPage():wallet(page==='cards');
 case 'activity':s.read=true;save();return refNotice(true)+invitations()+btn('usage',icon('ReceiptText',19)+'Machine usage','usageQuick')+'<div class="box">'+activity()+'</div>';
 }
}
function render(){
 sdgStopClock?.();
 disposeScan?.();
 nearLeave();
 vendingLeave();
 gpsLeave();
 const routed=['sdg','usage','cards','wallet','receive','devices','gps','nearby','addresses','market','orders','refer'];
 const vending=page==='vmMenu'||page==='station'&&isVending(publicMachines[stationCodes[arg]||arg]);
 const route=vending?'vending':page==='refer'&&phone===refSamples.E?'network':page;
 if((vending||routed.includes(page))&&location.hash!=='#/'+route)history.replaceState(null,'','#/'+route);
 if(!vending&&!routed.includes(page)&&(location.hash==='#/vending'||location.hash==='#/network'||routed.includes(location.hash.slice(2))))history.replaceState(null,'',location.pathname+location.search);
 const previousScroll=$('main')?.scrollTop || 0;
 const previousStrip=$('.nearbyStrip')?.scrollLeft || 0;
 if(playing && (!canOperate(s.devices.find(d=>d.id===arg))||page!=='gps'||playing.id!==arg||!s.devices.find(d=>d.id===arg)?.online)){
  clearInterval(playing.timer);
  playing=null
 }
 if(page==='gps'){gpsMount(previousScroll);return}
 if(page==='scan')return mountScan();
 if(authPages.includes(page)){app.innerHTML=access.form();access.mount();$('main').scrollTop=previousScroll;return}
 const title={sdg:'SAAT SDG',vmMenu:'Product menu',payout:'Bank account',withdraw:'Withdraw',withdrawals:'Withdrawal history',addresses:'Address book',access:'Share device',nfc:'NFC card',ledger:arg?'Card transactions':'Wallet transactions',receive:'My KHQR',usage:'Machine usage',apps:'All mini apps',nearby:'Nearby vending',station:vending?'Vending machine':'Machine details',devices:'My devices',device:s.devices.find(d=>d.id===arg)?.name,profile:'Profile',market:'SAAT Market',cart:'My cart',product:'Product details',order:'Order details',checkout:'Checkout',payment:'Payment'}[page]||mini[page]?.[0]||'SAAT';
 const body=content();
 app.innerHTML=header()+`<main data-view="${esc(page)}" class="${page==='home'?'wide':''}">${page!=='home'?`<div class="pageTitle">${ib('back','ChevronLeft','Back')}<h1 ${page==='device'&&s.devices.find(d=>d.id===arg)?.custom?'data-raw':''}>${esc(title)}</h1>${vending?vendingCartButton():['market','product'].includes(page)?cartBtn():''}</div>`:''}${body}</main>${vending?vendingBar():''}${nav()}`
 localize(app)
 if(page==='sdg')sdgMountClock();
 if(page==='nearby'||page==='station')nearMount();
 if(vending)vendingMount();
 if(page==='cards'&&country==='KH')mountCardDeck();
 $('main').scrollTop=previousScroll;
 if($('.nearbyStrip'))$('.nearbyStrip').scrollLeft=previousStrip;
 const active=$('nav .current');
 if(active)active.setAttribute('aria-current','page');
}
function go(next,id='',replace=false){
 if(page==='payment'&&next!=='order'){replace=true}
 if(!replace&&page&&page!==next)views.push([page,arg,filter,query,$('main')?.scrollTop||0]);
 page=next;arg=id;query='';filter=next==='vmMenu'?{}:'All';quantity=1;
 render();$('main').scrollTop=0
}
function back(){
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
 if(a==='reportBusiness')return openReportBusiness(id);
 const d=s.devices.find(d=>d.id===id);
 if(dlg.open)dlg.close();
 if((a==='shopPlace'||a==='checkout')&&$('#refInput')?.value?.trim())return refApply($('#refInput').value);
 if(['nearIn','nearOut','nearCenter','nearAll'].includes(a))return nearAction(a);
 if(/^po[A-Z]/.test(a))return payAction(a,id);
 if(a.startsWith('ref')&&a!=='refer')return refAction(a,id);
 if(a.startsWith('shop'))return shopAction(a,id);
 if(a.startsWith('iot'))return iotAction(a,id);
 if(['rename','toggle','offline','live','ping'].includes(a)&&!canOperate(d))return;
 if(['remove','unpair'].includes(a)&&deviceRole(d)!=='owner')return;
 if(country==='KH'&&a.startsWith('aw'))return bankAction(a,id);
 if(/^vm[A-Z]/.test(a))return vendingAction(a,id);
 switch(a){
 case 'close':return;
 case 'back':return back();
 case 'login':if(playing){clearInterval(playing.timer);playing=null}views=[];access.cancel();phone='demo';return go('login','',true);
 case 'authUI':return access.action(id);
 case 'country':return sheet('Country',Object.entries(markets).map(([k,v])=>
   btn('switch:'+k,`<span class="flag">${flags[k]}</span><span class="grow"><b>${v.name}</b><small>${k} · ${v.code} · ${languageNames[localLanguage[k]]} / English</small></span>${country===k?icon('Check'):''}`,'row')).join(''));
 case 'language':return sheet('Language',languagesForMarket(country).map(l=>
   btn('choose:'+l,`<span class="grow" lang="${l}" data-raw>${languageNames[l]}</span>${lang===l?icon('Check'):''}`,'row')).join(''));
 case 'choose':return setLanguage(id);
 case 'switch':
   if(country===id)return;
   country=id;m=markets[id];lang=languageForMarket(country,loadPrefs()[country]??preferences[country]);
   referral=null;persistLocale();
   if(!demoMembers[country].some(row=>row[0]===phone))return action('login');
   return enter(phone);
 case 'area':return sheet('Sample location',m.areas.map((v,i)=>item('zone:'+i,'MapPin',v,m.city,'#076ae4',i===s.area?icon('Check'):'')).join(''));
 case 'zone':s.area=+id;save();return render();
 case 'reset':return sheet('Reset this demo?','<p>Restore the original devices, orders and balances for this account.</p>'+primary('resetNow','Reset demo'));
 case 'resetNow':sdgReset();refResetConnection();s=seed();resetDevices();initUsage();initBank();views=[];return go('home','',true);
 case 'edit':return sheet('Choose eight apps','<form id="edit">'+Object.keys(mini).map(k=>`<label class="consent"><input name="${k}" type="checkbox" ${s.shortcuts.includes(k)?'checked':''}>${mini[k][0]}</label>`).join('')+'<button class="primary">Save shortcuts</button></form>');
 case 'report':return reportForm(id);
 case 'reportView':return reportView(id);
 case 'sdgMedal':return sdgMedalDetail(id);
 case 'sdgVerify':return sdgVerify(id);
 case 'sdgToken':return sdgDetail(id);
 case 'sdgTab':filter=id;query='';return render();
 case 'sdgMore':query=String((Number(query)||8)+12);return render();
 case 'receipt':return usageReceipt(id);
 case 'vend':return simulateUsage(id);
 case 'allUsage':return go('usage','',true);
 case 'add':return addDevice();
 case 'scan':return scan();
 case 'gps':if(page!=='gps'||arg)return go('gps');return;
 case 'gpsMine':{
   const active=gpsDevices();
   if(id&&!active.some(x=>x.id===id))return;
   if(page==='device'&&views.at(-1)?.[0]==='gps'&&views.at(-1)[1]===id)return back();
   if(page==='gps'&&arg&&!id)return gpsPicker();
   return go('gps',id||gpsDefault());
 }
 case 'gpsPick':return gpsPicker();
 case 'gpsStop':return gpsSelectStop(+id);
 case 'gpsDevice':return views.at(-1)?.[0]==='device'&&views.at(-1)[1]===id?back():go('device',id);
 case 'gpsOptions':return gpsOptions();
 case 'gpsReload':return render();
 case 'rename':return sheet('Rename device',`<form id="rename"><label>Device name<input name="title" required maxlength="32" value="${esc(d.name)}"></label><button class="primary">Save name</button></form>`);
 case 'remove':return sheet('Remove '+d.name+'?',(d.shares.length?'<p>'+tr('Removing this device ends all shared access.')+'</p>':'')+primary('unpair:'+id,'Confirm removal'));
 case 'unpair':if(!dropDevice(d))return;saveDevices();record('Device removed',d.name);views=[];return go('devices','',true);
 case 'offline':d.online=!d.online;storeDeviceBook();record(d.name,d.online?'Online':'Offline');return render();
 case 'live':
 if(page!=='gps'||d.type!=='gps'||arg!==id)return;
 if(playing){clearInterval(playing.timer);playing=null}
 else if(d.online){playing={id,timer:setInterval(()=>{if(!dlg.open&&!document.hidden)action('ping',id)},4500)}}
 else return toast('Reconnect the tracker to play a route.');
 return gpsRefresh(d);
 case 'toggle':case 'ping':
 if(!d.online)return toast('Device is offline. Reconnect in device settings.');
 if(a==='ping'){d.trips??=[m.areas[d.point],m.areas[2],m.areas[1]];d.point=(d.point+1)%3;d.trips.unshift(m.areas[d.point]);d.trips=d.trips.slice(0,5);record(d.name,position(d))}
 else{d.active=!d.active;record(d.name,d.type==='lock'?(d.active?'Locked':'Unlocked'):(d.active?'On':'Off'))}
 storeDeviceBook();if(a==='ping'&&page==='gps'&&arg===id)return gpsRefresh(d);
 return render();
 case 'filter':filter=id;document.querySelectorAll('.chips button').forEach(el=>el.classList.toggle('selected',el.dataset.do==='filter:'+id));refreshSearchResults();return;
 case 'clear':filter='All';query='';return render();
 case 'save':s.saved=s.saved.includes(+id)?s.saved.filter(i=>i!==+id):[...s.saved,+id];save();return render();
 case 'plus':case 'minus':case 'buy':return changeQty(id,a==='buy'?quantity:a==='plus'?1:-1);
 case 'share':return share(+id);
 case 'freeze':s.frozen=!s.frozen;record('Card •• 8302',s.frozen?'Frozen':'Active');return render();
 case 'transfer':if(country==='KH')return; if(s.frozen)return toast('Unfreeze your card first.');return sheet('Wallet to card',`<p>Available · ${money(s.balance)}</p><form id="transfer"><label>Amount (${m.unit})<input name="amount" type="number" min="${m.scale}" step="${m.scale}" max="${s.balance*m.scale}" value="${5000*m.scale}" required></label><button class="primary">Confirm demo transfer</button></form>`);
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
   if(!input||input.type==='file'||input.name!==old.name)return;
   input.value=value;input.checked=checked;
   if(input.name==='otp')input.dispatchEvent(new Event('input',{bubbles:true}));
 });
}
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='vmStock')return vendingRefreshMenu();
 if(el.name==='paySource'&&el.form?.id==='vmPay')return vendingMethod(el.form);
 if(el.name==='lang')return setLanguage(el.value);
 if(page==='usage'&&(el.name==='period'||el.name==='machineType')){
   if(el.name==='period')query=el.value;else filter=el.value;
   render();$('main').scrollTop=0;return
 }
 if(el.name==='country'&&Object.hasOwn(markets,el.value)){
   country=el.value;m=markets[country];lang=languageForMarket(country,lang);
   access.cancel();referral=null;
   persistLocale();render();
 }
});
document.addEventListener('click',e=>{
 const stepButton=e.target.closest('[data-vm-step]');
 if(stepButton)return vendingAdjust(stepButton);
 const b=e.target.closest('[data-do]');
 if(b){e.preventDefault();action(...b.dataset.do.split(':'))}
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='vmSearch')return vendingRefreshMenu();
 if(el.id==='search'){query=el.value;refreshSearchResults()}
 if(el.closest('#auth'))access.change(el);
});
document.addEventListener('submit',e=>{
 e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
 switch(e.target.getAttribute('id')){
 case 'cardDetails':{
   const id=e.target.dataset.id;
   if(country!=='KH'||page!=='cards'||arg!==id||e.target!==$('#cardDetails')||!setCardDetails(s.bank,id,f.nickname,f.purpose))return;
   save();render();$('main').scrollTop=0;return toast('Card details saved');
 }
 case 'awForm':if(country==='KH')return bankForm(e.target,f);return;
 case 'auth':return access.submit(f);
 case 'vend':return completeUsage(e.target,Number(f.units));
 case 'issueReport':return sendReport(e.target);
 case 'vmOrder':return vendingAdd(e.target);
 case 'vmPay':return vendingPay(e.target);
 case 'pair':case 'iotKey':case 'iotSearch':case 'iotInvite':return iotForm(e.target,f);
 case 'rename':{
   const d=s.devices.find(d=>d.id===arg);if(!canOperate(d))return;
   if(!f.title.trim())return fail('Enter a name.');
   Object.assign(d,{name:f.title.trim(),custom:true});storeDeviceBook();break;
 }
 case 'edit':if(Object.keys(f).length!==8)return fail('Choose exactly eight apps.');s.shortcuts=Object.keys(f);save();dlg.close();return go('home');
 case 'transfer':{if(country==='KH')return;let amount=Number(f.amount)/m.scale;if(s.frozen||amount<=0||amount>s.balance||!Number.isInteger(amount))return fail('Check the amount and card status.');s.balance-=amount;s.card+=amount;record('Wallet to card',money(amount));render();return sheet('Transfer complete',`<p>${money(amount)} added to card •• 8302</p><p>Wallet · ${money(s.balance)}<br>Card · ${money(s.card)}</p>${primary('close','Done')}`)}
 case 'poAccount':case 'poAmount':return payForm(e.target,f);
 case 'refCoupon':return refApply(f.coupon);
 case 'shopAddress':case 'shopPhone':return shopSubmit(e.target,f);
 }
 save();dlg.close();render()
});
const initialPage=location.hash.slice(2);
persistLocale(false);
restore();
if(/^[A-Z0-9]{1,12}$/i.test(params.get('ref')||'')){
 const i=Number(params.get('product'));
 referral={product:params.has('product')&&goods[i]?i:null,code:params.get('ref')};
}
const demoRoutes=['vending','network','scan','sdg','usage','cards','wallet','receive','devices','gps','nearby','addresses','market','orders','refer'];
if(params.has('login')||(!params.has('trial')&&!demoRoutes.includes(initialPage)&&!referral))go('login');
else if(initialPage==='network'&&!referral)refAction('refVisit','E');
else {enter();if(initialPage==='vending')go('station',vendingMachine.id);else if(location.hash==='#/scan')scan();else if(['sdg','usage','cards','wallet','receive','devices','gps','nearby','addresses','market','orders','refer'].includes(initialPage))go(initialPage)}
