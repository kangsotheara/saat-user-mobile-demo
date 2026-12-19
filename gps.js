'use strict';
const gpsText={
 details:['Device details','ព័ត៌មានឧបករណ៍','Chi tiết thiết bị','ລາຍລະອຽດອຸປະກອນ'],
 mine:['My trackers','ឧបករណ៍ GPS របស់ខ្ញុំ','GPS của tôi','GPS ຂອງຂ້ອຍ'],
 add:['Scan your tracker or enter its eight-letter key.','ស្កេនឧបករណ៍ GPS ឬបញ្ចូលលេខកូដសម្ងាត់ ៨ អក្សរ។','Quét mã trên thiết bị GPS hoặc nhập khóa gồm 8 chữ cái.','ສະແກນອຸປະກອນ GPS ຫຼື ໃສ່ລະຫັດ 8 ຕົວອັກສອນ.'],
 center:['Recenter map','កំណត់កណ្ដាលផែនទី','Đưa về giữa bản đồ','ກັບຈຸດກາງແຜນທີ່'],
 directions:['Directions','ទិសដៅ','Chỉ đường','ເສັ້ນທາງ'],
 recent:['Recent stops','ទីតាំងថ្មីៗ','Điểm dừng gần đây','ຈຸດຈອດຫຼ້າສຸດ'],
 earlier:['Earlier stop','ទីតាំងមុន','Điểm dừng trước','ຈຸດຈອດກ່ອນນີ້'],
 latest:['Latest location','ទីតាំងចុងក្រោយ','Vị trí mới nhất','ທີ່ຕັ້ງຫຼ້າສຸດ'],
 back:['Back to latest','ត្រឡប់ទៅទីតាំងចុងក្រោយ','Về vị trí mới nhất','ກັບທີ່ຕັ້ງຫຼ້າສຸດ'],
 none:['Previous stops will appear here.','ទីតាំងមុននឹងបង្ហាញនៅទីនេះ។','Các điểm dừng trước sẽ hiện ở đây.','ຈຸດຈອດກ່ອນໜ້າຈະສະແດງຢູ່ນີ້.']
};
const gpsLabel=k=>gpsText[k][{en:0,km:1,vi:2,lo:3}[lang]];
const gpsDevices=()=>s.devices.filter(d=>d.type==='gps'&&deviceRole(d));
const gpsLast=new Map();
function gpsCurrent(){
 const list=gpsDevices();
 return list.find(d=>d.id===gpsLast.get(key()))||list[0];
}
const gpsDefault=()=>gpsCurrent()?.id||'empty';
const gpsSelected=()=>gpsDevices().find(d=>d.id===arg);
const gpsName=d=>esc(d.custom?d.name:tr(d.name));

// The example observations are fixed to the three existing sample areas per market.
const gpsPoints={
 KH:[[11.5524,104.9259],[11.5815,104.8968],[11.5706,104.9298]],
 VN:[[10.7768,106.7009],[10.7844,106.6846],[10.7341,106.7224]],
 LA:[[17.9686,102.6061],[17.9474,102.6216],[17.9844,102.6343]]
};
function gpsStops(d){
 const previous=(d.trips||[m.areas[0],m.areas[2],m.areas[1]]).slice(1);
 return [d.point,...previous.map(v=>m.areas.indexOf(v)).filter(p=>p>=0)];
}
// Generate sample times once. Going offline or revisiting the map cannot move a fix.
function gpsSeedTimes(d){
 if(d.fixTimes?.length===gpsStops(d).length)return;
 const now=Date.now()-120000;
 d.fixTimes=gpsStops(d).map((_,i)=>now-i*2880000);
}
function gpsAdvance(d){
 gpsSeedTimes(d);
 const past=gpsStops(d);
 d.point=(d.point+1)%3;
 d.trips=[d.point,...past].slice(0,5).map(i=>m.areas[i]);
 d.fixTimes=[Date.now(),...d.fixTimes].slice(0,5);
}
function gpsTime(d,i){
 const at=d.fixTimes[i];
 const date=Intl.DateTimeFormat.supportedLocalesOf([lang]).length
   ?usageDate(at,{day:'numeric',month:'short'})
   :new Intl.DateTimeFormat('en-GB',{timeZone:usageZone[country],day:'2-digit',month:'2-digit'}).format(at);
 return date+' · '+usageTime(at);
}
function gpsPicker(){
 const rows=gpsDevices().map(d=>btn('gpsMine:'+d.id,`${tile('Bike','#1264e8')}<span class="grow"><b data-raw>${gpsName(d)}</b><small>${esc(d.id)} · ${roleName(deviceRole(d))}</small></span>${online(d)}${arg===d.id?icon('Check',18):''}`,'row')).join('');
 sheet(gpsLabel('mine'),rows+primary('add','Add a tracker','Plus'));
}
function gpsScreen(){
 const d=gpsSelected(),backButton=ib('back','ChevronLeft','Back');
 if(!d)return `<header class="gpsTop">${backButton}<h1>GPS tracking</h1></header>
 <main class="gpsEmpty">${gpsDevices().length?primary('gpsPick',gpsLabel('mine'),'List'):`
 <img src="./ride.svg" alt=""><h2>Add a tracker</h2><p>${gpsLabel('add')}</p>${primary('add','Add device','Plus')}${inbox().length?btn('devices',tr('Device invitation'),'secondary'):''}`}</main>`;
 gpsSeedTimes(d);
 const select=`<span class="gpsTitle"><b data-raw>${gpsName(d)}</b>${icon('ChevronDown',17)}</span>
 <span class="gpsReadings">${online(d)}<span>${icon('BatteryFull',17)} ${d.battery}%</span></span>`;
 return `<header class="gpsTop">${backButton}${btn('gpsPick',select,'gpsSelect')}${ib('gpsDevice:'+d.id,'Settings',gpsLabel('details'))}</header>
 <main class="gpsMain"><div class="gpsCanvas">
 <div id="gpsBase" aria-label="${tr('GPS tracking')}"></div>
 <div id="gpsFallback" aria-hidden="true"></div>
 <span class="gpsDemo">Simulated GPS</span>
 ${ib('gpsCenter','LocateFixed',gpsLabel('center'),'gpsCenter')}
 </div><section id="gpsPanel">${gpsPanel(d,0)}</section></main>`;
}
function gpsPanel(d,index){
 const stops=gpsStops(d),p=stops[index],loc=gpsPoints[country][p];
 const stale=!d.online||Date.now()-d.fixTimes[0]>15*60000;
 const title=index?gpsLabel('earlier'):stale?tr('Last known'):gpsLabel('latest');
 const rows=stops.slice(1).map((point,j)=>{
   const i=j+1;
   return `<button class="gpsStop" data-do="gpsStop:${i}" aria-pressed="${index===i}">
   <span class="gpsDot"></span><b>${esc(tr(m.areas[point]))}</b><small>${gpsTime(d,i)}</small>${icon('ChevronRight',16)}</button>`;
 }).join('');
 return `<div class="gpsSummary"><div class="grow" aria-live="polite">
 <span class="gpsCaption">${title}</span><h1>${esc(tr(m.areas[p]))}<span>, ${esc(tr(m.city))}</span></h1>
 <small>${icon('Clock',14)} ${gpsTime(d,index)}</small></div>
 <a class="gpsGo" href="https://www.google.com/maps/dir/?api=1&amp;destination=${loc.join(',')}" target="_blank" rel="noopener noreferrer">${icon('Navigation',18)}${gpsLabel('directions')}</a></div>
 <div class="gpsHeading">${icon('History',19)}<h2>${gpsLabel('recent')}</h2>${index?btn('gpsStop:0',gpsLabel('back'),'link'):''}</div>
 ${rows||`<small>${gpsLabel('none')}</small>`}`;
}

let gpsMap=null,gpsPin=null,gpsAssets=null;
function gpsLeave(){
 gpsMap?.remove();
 gpsMap=gpsPin=null;
}
function gpsMount(scroll){
 const d=gpsSelected();
 if(d){
   gpsLast.set(key(),d.id);
   if(!d.fixTimes&&canOperate(d)){gpsSeedTimes(d);storeDeviceBook()}
 }
 app.innerHTML=gpsScreen();
 localize(app);
 $('main').scrollTop=scroll;
 if(d)gpsPlot(d,0);
}
function gpsSelectStop(index){
 const d=gpsSelected();
 if(!d||!Number.isInteger(index)||index<0||index>=gpsStops(d).length)return;
 $('#gpsPanel').innerHTML=gpsPanel(d,index);
 gpsPlot(d,index);
 $('main').scrollTop=0;
}
function gpsLibrary(){
 if(!gpsAssets)gpsAssets=Promise.all(['css','js'].map(ext=>new Promise((resolve,reject)=>{
   const node=document.createElement(ext==='js'?'script':'link');
   if(ext==='js')node.src='./leaflet/leaflet.js';
   else {node.rel='stylesheet';node.href='./leaflet/leaflet.css'}
   node.onload=resolve;node.onerror=reject;document.head.append(node);
 })));
 return gpsAssets;
}
function gpsCenter(){
 if(gpsPin)gpsMap.setView(gpsPin.getLatLng(),16,{animate:false});
}
async function gpsPlot(d,index){
 const el=$('#gpsBase'),fallback=$('#gpsFallback');
 const point=gpsStops(d)[index],coords=gpsPoints[country][point];
 const symbol=icon(index?'MapPin':'Bike',25);
 const [x,y]=[[45,59],[36,42],[65,48]][point];
 fallback.innerHTML=`<div class="gpsPin" style="left:${x}%;top:${y}%">${symbol}</div>`;
 const version=el.dataset.plot=String(+(el.dataset.plot||0)+1);
 try{await gpsLibrary()}catch{gpsAssets=null;return}
 if(!el.isConnected||el.dataset.plot!==version)return;
 if(!gpsMap){
   const map=gpsMap=L.map(el,{zoomControl:false,scrollWheelZoom:true,attributionControl:false});
   L.control.attribution({prefix:false}).addTo(map);
   const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
     maxZoom:19,attribution:'&copy; <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
   });
   tiles.on('tileload',()=>{el.classList.add('ready');fallback.hidden=true});
   tiles.addTo(map);
 }
 gpsPin?.remove();
 gpsMap.setView(coords,16,{animate:false});
 const marker=L.divIcon({className:'gpsPin',html:symbol,iconSize:[50,50]});
 gpsPin=L.marker(coords,{icon:marker,interactive:false,keyboard:false}).addTo(gpsMap);
}
