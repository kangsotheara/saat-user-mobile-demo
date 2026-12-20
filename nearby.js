'use strict';
// The distance order comes from the same demo fixtures as Home and the list.
// Use fixed sample bearings instead of requesting access to the phone's location.
const nearbyCopy={
 in:['Zoom in','ពង្រីក','Phóng to','ຊູມເຂົ້າ'],
 out:['Zoom out','បង្រួម','Thu nhỏ','ຊູມອອກ'],
 center:['Recenter map','ត្រឡប់ទៅទីតាំងគំរូ','Về vị trí mẫu','ກັບໄປຈຸດຕົວຢ່າງ'],
 all:['Show all','បង្ហាញទាំងអស់','Hiện tất cả','ສະແດງທັງໝົດ'],
 group:['Zoom to machines','ពង្រីកមើលម៉ាស៊ីន','Phóng to để xem máy','ຊູມເບິ່ງເຄື່ອງ']
};
const nearText=k=>nearbyCopy[k][{en:0,km:1,vi:2,lo:3}[lang]];
const nearTypes={
 Coffee:['Coffee','#c56016'],Ice:['Snowflake','#0284b4'],
 Laundry:['WashingMachine','#7548cd'],Vending:['ShoppingBag','#bd4a7b'],EV:['Zap','#078865']
};
const nearOrigin=()=>gpsPoints[country][s.area];
function nearCoord(i){
 const [lat,lng]=nearOrigin(),metersNorth=distance(i)/111320;
 const bearing=[-67,48,174,-127,86,-11,154][(i+stations.length-s.area)%stations.length]*Math.PI/180;
 return [lat+metersNorth*Math.cos(bearing),lng+metersNorth*Math.sin(bearing)/Math.cos(lat*Math.PI/180)];
}
function nearbyMap(ids,detail=false,machineId=''){
 if(!ids.length)return '';
 return `<section class="nearMap${detail?' nearDetail':''}" data-raw>
 <div class="nearSurface" data-ids="${ids.join(',')}" data-machine="${esc(machineId)}" aria-label="${tr('Nearby vending')}"></div>
 <span class="nearSample">${tr('Sample map')}</span>
 <div class="nearZoom">${ib('nearIn','Plus',nearText('in'),'') + ib('nearOut','Minus',nearText('out'),'')}</div>
 ${ib('nearCenter','LocateFixed',nearText('center'),'nearCenter')}
 ${detail?'':btn('nearAll',icon('Map',17)+nearText('all')+' ('+ids.length+')','nearAll')}
 </section>`;
}
function nearGroups(ids,project){
 // Group markers that would otherwise hide one another. Keep the original IDs.
 const groups=[];
 for(const id of ids){
   const {x,y}=project(id);
   const group=groups.find(g=>Math.hypot(x-g.x,y-g.y)<43);
   if(group)group.ids.push(id);
   else groups.push({x,y,ids:[id]});
 }
 return groups.map(g=>g.ids);
}
function nearMarker(ids,machineId){
 const i=ids[0],id=machineId||stationCodes[i],multi=ids.length>1;
 const [,,type,,,,,place]=stations[i],model=stationIdentity(id);
 const [symbol,color]=nearTypes[type]||[model.symbol,model.color];
 const state=multi?null:machineState(id);
 const label=multi?nearText('group')+' ('+ids.length+')':
   [tr(model.name),tr(place),meters(i),machineStatusText(state)].join(' · ');
 const badge=multi?'':!state.online?'unknown':state.available?'ready':'blocked';
 const face=multi?ids.length:icon(symbol,20)+`<i class="${badge}" aria-hidden="true"></i>`;
 return {label,html:`<span style="--pin:${multi?'#143e83':!state.online?'#707e91':color}">${face}</span>`};
}
let nearActive=null,nearMemory=null;
function nearLeave(){
 if(!nearActive)return;
 const {map,context,detail}=nearActive;
 if(!detail)nearMemory={context,center:map.getCenter(),zoom:map.getZoom()};
 nearActive=null;
 map.remove();
}
function nearFit(){
 if(!nearActive)return;
 const {map,ids,origin}=nearActive;
 map.fitBounds([origin,...ids.map(nearCoord)],{
   paddingTopLeft:[30,63],paddingBottomRight:[78,84],maxZoom:16,animate:false
 });
}
function nearAction(a){
 if(!nearActive)return;
 const {map,origin}=nearActive;
 if(a==='nearAll')nearFit();
 if(a==='nearCenter'){
   if(nearActive.detail||filter!=='All'||query.trim())nearFit();
   else map.setView(origin,15,{animate:false});
 }
 if(a==='nearIn')map.zoomIn(1);
 if(a==='nearOut')map.zoomOut(1);
}
async function nearMount(){
 const el=$('.nearSurface');
 if(!el)return;
 const shell=el.parentElement;
 try{await gpsLibrary()}catch{gpsAssets=null;if(el.isConnected)shell.hidden=true;return}
 if(!el.isConnected||nearActive)return;
 const ids=el.dataset.ids.split(',').map(Number),detail=shell.classList.contains('nearDetail');
 const origin=nearOrigin(),context=JSON.stringify([key(),s.area,filter,query,ids]);
 const map=L.map(el,{zoomControl:false,attributionControl:false,minZoom:12,maxZoom:19,
    zoomSnap:.25,zoomDelta:1,touchZoom:true,dragging:true,scrollWheelZoom:true,
    maxBounds:L.latLng(origin).toBounds(14000),maxBoundsViscosity:.9});
 nearActive={map,context,ids,origin,detail};
 if(!detail&&nearMemory?.context===context)map.setView(nearMemory.center,nearMemory.zoom);
 else if(detail||filter!=='All'||query.trim())nearFit();
 else map.setView(origin,15);
 L.control.attribution({prefix:false,position:'bottomleft'}).addTo(map);
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
   maxZoom:19,errorTileUrl:'./map.svg',
   attribution:'&copy; <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
 }).addTo(map);
 L.marker(origin,{icon:L.divIcon({className:'nearMe',iconSize:[18,18]}),interactive:false,keyboard:false,zIndexOffset:-1000}).addTo(map);
 if(detail)L.polyline([origin,nearCoord(ids[0])],{weight:4,color:'#1669ef',dashArray:'6 7',interactive:false}).addTo(map);
 const layer=L.layerGroup().addTo(map);
 function draw(){
   layer.clearLayers();
   for(const group of nearGroups(ids,i=>map.latLngToLayerPoint(nearCoord(i)))){
     const {label,html}=nearMarker(group,el.dataset.machine),multi=group.length>1;
     const pos=multi?L.latLngBounds(group.map(nearCoord)).getCenter():nearCoord(group[0]);
     const marker=L.marker(pos,{title:label,keyboard:!detail,interactive:!detail,
       icon:L.divIcon({className:'nearPin'+(multi?' nearGroup':''),html,iconSize:[44,44]})}).addTo(layer);
     marker.getElement().setAttribute('aria-label',label);
     if(!detail)marker.on('click',()=>{
       if(multi)map.setView(pos,Math.min(map.getMaxZoom(),map.getZoom()+1.5));
       else go('station',String(group[0]));
     });
   }
   shell.querySelector('[data-do="nearIn"]').disabled=map.getZoom()>=map.getMaxZoom();
   shell.querySelector('[data-do="nearOut"]').disabled=map.getZoom()<=map.getMinZoom();
 }
 map.on('zoomend',draw);
 draw();
 shell.classList.add('nearReady');
}
function refreshSearchResults(){
 nearLeave();
 const root=$('#results');
 root.innerHTML=results();localize(root);
 if(page==='nearby')nearMount();
}
