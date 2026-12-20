'use strict';
// U05 · Keep the vehicle simulator isolated from paired trackers. Forward
// no SAAT credentials or tracker records. View-only users cannot simulate movement.
// This is a separate public simulator. Only the SAAT tab reads the device book.
const vehicleDemo='https://vehicle-gps-map-7h3m.embedded-engineer.chatgpt.site/';
const gpsText={
 details:['Device details','ព័ត៌មានឧបករណ៍','Chi tiết thiết bị','ລາຍລະອຽດອຸປະກອນ'],
 fleet:['Vehicle demo','យានយន្តសាកល្បង','Xe mẫu','ລົດຕົວຢ່າງ'],
 mine:['My trackers','ឧបករណ៍ខ្ញុំ','GPS của tôi','GPS ຂອງຂ້ອຍ'],
 open:['Open in browser','បើកក្នុងកម្មវិធីរុករក','Mở trong trình duyệt','ເປີດໃນບຣາວເຊີ'],
 loading:['Loading vehicle map…','កំពុងផ្ទុកផែនទី…','Đang tải bản đồ…','ກຳລັງໂຫຼດແຜນທີ່…'],
 retry:['Reload map','ផ្ទុកផែនទីឡើងវិញ','Tải lại bản đồ','ໂຫຼດແຜນທີ່ຄືນ'],
 demo:['The sample fleet runs separately from your SAAT trackers.','យានយន្តគំរូដំណើរការដាច់ដោយឡែកពីឧបករណ៍ SAAT របស់អ្នក។','Đội xe mẫu hoạt động độc lập với thiết bị SAAT của bạn.','ລົດຕົວຢ່າງແຍກຈາກອຸປະກອນ SAAT ຂອງທ່ານ.'],
 map:['Vehicle map','ផែនទីយានយន្ត','Bản đồ xe','ແຜນທີ່ລົດ']
};
const gpsLabel=k=>gpsText[k][{en:0,km:1,vi:2,lo:3}[lang]];
const gpsDevices=()=>s.devices.filter(d=>d.type==='gps'&&deviceRole(d));
function gpsScreen(){
 const mode=arg?'mine':'fleet';
 const tab=(k,a)=>`<button data-do="${a}" aria-pressed="${mode===k}" class="${mode===k?'chosen':''}">${gpsLabel(k)}</button>`;
 const top=`<header class="gpsTop">${ib('back','ChevronLeft','Back')}<div class="gpsTabs">${tab('fleet','gps')}${tab('mine','gpsMine')}</div>${mode==='fleet'?ib('gpsOptions','Info','GPS tracking'):ib('add','Plus','Add device')}</header>`;
 if(arg){
   const d=gpsDevices().find(x=>x.id===arg);
   return top+`<main class="gpsMine">${d?gpsPaired(d):deviceList()}</main>`;
 }
 return top+`<main class="gpsFleet"><div class="gpsLoading" role="status">${icon('Radar',42)}${gpsLabel('loading')}</div>
 <iframe title="${gpsLabel('map')}" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-downloads" src="${vehicleDemo}"></iframe></main>`;
}
function gpsOptions(){
 sheet(gpsLabel('map'),`<p>${gpsLabel('demo')}</p>${item('gpsReload','RefreshCw',gpsLabel('retry'),'')}<a class="row" href="${vehicleDemo}" target="_blank" rel="noopener noreferrer">${tile('ArrowUpRight','#1264e8')}<b>${gpsLabel('open')}</b></a>`);
}
// Fictional positions for the three existing sample stops in each market.
const gpsPoints={
 KH:[[11.5524,104.9259],[11.5815,104.8968],[11.5706,104.9298]],
 VN:[[10.7768,106.7009],[10.7844,106.6846],[10.7341,106.7224]],
 LA:[[17.9686,102.6061],[17.9474,102.6216],[17.9844,102.6343]]
};
function gpsStops(d){
 const xs=d.trips?.length?d.trips:[m.areas[d.point],m.areas[2],m.areas[1]];
 return xs.map(v=>m.areas.indexOf(v)).filter(i=>i>=0);
}
function gpsPicker(){
 const rows=gpsDevices().map(d=>btn('gpsMine:'+d.id,`${tile('Bike','#1264e8')}<span class="grow"><b ${d.custom?'data-raw':''}>${esc(d.name)}</b><small>${esc(d.id)} · ${roleName(deviceRole(d))}</small></span>${online(d)}${arg===d.id?icon('Check',18):''}`,'row')).join('');
 sheet(gpsLabel('mine'),rows+primary('add','Add device','Plus'));
}
function gpsPaired(d){
 return `<div class="gpsCanvas">
 <div class="gpsBase" id="gpsBase" aria-label="${gpsLabel('map')}"></div>
 <div id="gpsFallback"></div>
 ${btn('gpsPick',icon('Bike',20)+`<b ${d.custom?'data-raw':''}>${esc(d.name)}</b>`+icon('ChevronDown',16),'gpsPicker')}
 <span class="gpsSim">Simulated GPS</span>
 </div><section id="gpsPanel">${gpsPanel(d,0)}</section>`;
}
function gpsPanel(d,index){
 const stops=gpsStops(d),point=stops[index],loc=gpsPoints[country][point];
 const moving=playing?.id===d.id;
 const name=position({...d,point});
 const status=index?'Stop '+(index+1):!d.online?'Last known':moving?'Moving':'Parked';
 const controls=canOperate(d)&&d.online?`<div class="gpsActions">${primary('live:'+d.id,moving?'Pause live demo':'Play live demo','Radio')}${btn('ping:'+d.id,'Next update','secondary')}</div>`:'';
 const rows=stops.map((p,i)=>btn('gpsStop:'+i,icon(i===index?'LocateFixed':'MapPin',19)+`<b>${esc(m.areas[p])}</b><small class="push">${i?'Stop '+(i+1):'Latest'}</small>`,'row'+(i===index?' gpsCurrent':''))).join('');
 return `<div class="between gpsInfo"><div class="grow"><h2>${esc(name)}</h2><small>${loc.map(n=>n.toFixed(5)).join(', ')} · ${localText(status)}</small></div>${online(d)}</div>
 <div class="gpsMeta"><span>${icon('BatteryFull',18)} ${d.battery}${tr('% battery')}</span><span>${icon('UsersRound',17)} ${roleName(deviceRole(d))}</span></div>
 ${controls}
 ${btn('gpsDevice:'+d.id,icon('Cpu',19)+`<b>${gpsLabel('details')}</b><small class="push">${esc(d.id)}</small>`+icon('ChevronRight',16),'row gpsDetails')}
 ${heading('Trip history')}<div class="box">${rows}</div>`;
}

let gpsMap=null,gpsLayer=null,gpsAssets=null;
const gpsLast=new Map();
function gpsDefault(){
 const list=gpsDevices(),last=gpsLast.get(key());
 return list.find(x=>x.id===last)?.id||list[0]?.id||'empty';
}
function gpsLeave(){
 if(gpsMap)gpsMap.remove();
 gpsMap=gpsLayer=null;
}
function gpsMount(scroll){
 app.innerHTML=gpsScreen();
 localize(app);
 $('main').scrollTop=scroll;
 const frame=$('.gpsFleet iframe');
 if(frame){
   frame.addEventListener('load',()=>frame.parentElement?.querySelector('.gpsLoading')?.remove(),{once:true});
   return;
 }
 const d=gpsDevices().find(x=>x.id===arg);
 if(d){gpsLast.set(key(),d.id);gpsPlot(d,0)}
}
function gpsRefresh(d,index=0){
 const panel=$('#gpsPanel');
 if(!panel)return;
 panel.innerHTML=gpsPanel(d,index);localize(panel);
 gpsPlot(d,index);
}
function gpsSelectStop(index){
 const d=gpsDevices().find(x=>x.id===arg);
 if(!d||!Number.isInteger(index)||index<0||index>=gpsStops(d).length)return;
 if(playing){clearInterval(playing.timer);playing=null}
 gpsRefresh(d,index);$('main').scrollTop=0;
}
// Load the local map library only for paired devices.
function gpsLibrary(){
 if(!gpsAssets)gpsAssets=Promise.all(['css','js'].map(ext=>new Promise((resolve,reject)=>{
   const node=document.createElement(ext==='js'?'script':'link');
   if(ext==='js')node.src='./leaflet/leaflet.js';
   else {node.rel='stylesheet';node.href='./leaflet/leaflet.css'}
   node.onload=resolve;node.onerror=reject;document.head.append(node);
 })));
 return gpsAssets;
}
async function gpsPlot(d,index){
 const el=$('#gpsBase'),fallback=$('#gpsFallback');
 const stops=gpsStops(d),selected=stops[index];
 const simple=[[33,62],[58,42],[78,66]];
 const [x,y]=simple[selected];
 fallback.innerHTML=`<svg class="trail" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${stops.map(p=>simple[p].join(',')).join(' ')}" fill="none" stroke="#1264e8" stroke-width="1" stroke-dasharray="2 1"/></svg><div class="marker" style="left:${x}%;top:${y}%">${icon('Bike')}</div>`;
 const points=stops.map(i=>gpsPoints[country][i]);
 const version=el.dataset.plot=String(+(el.dataset.plot||0)+1);
 try{await gpsLibrary()}catch{gpsAssets=null;return}
 if(!el.isConnected||el.dataset.plot!==version)return;
 if(!gpsMap){
   const map=gpsMap=L.map(el,{zoomControl:false,scrollWheelZoom:false,attributionControl:false});
   L.control.attribution({prefix:false}).addTo(map);
   L.control.zoom({position:'topright'}).addTo(map);
   const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
     maxZoom:19,attribution:'&copy; <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
   });
   tiles.on('tileload',()=>{el.classList.add('ready');fallback.hidden=true});
   tiles.addTo(map);
   gpsLayer=L.layerGroup().addTo(map);
 }
 gpsLayer.clearLayers();
 gpsMap.fitBounds(points,{paddingTopLeft:[40,90],paddingBottomRight:[56,65],maxZoom:15,animate:false});
 if(points.length>1)L.polyline(points,{color:'#196ced',weight:4,dashArray:'6 7'}).addTo(gpsLayer);
 for(const p of new Set(stops)){
   if(p===selected)continue;
   L.circleMarker(gpsPoints[country][p],{radius:8,weight:3,color:'#fff',fillColor:'#1167ec',fillOpacity:1})
    .on('click',()=>gpsSelectStop(stops.indexOf(p))).addTo(gpsLayer);
 }
 const marker=L.divIcon({className:'gpsPin',html:icon('Bike',23),iconSize:[42,42]});
 L.marker(points[index],{icon:marker,title:tr(m.areas[selected])}).addTo(gpsLayer);
}
