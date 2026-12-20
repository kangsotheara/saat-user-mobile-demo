// Fixtures are fictional. Market prices are independent demo amounts.
const markets={
 KH:{name:'Cambodia',city:'Phnom Penh',areas:['BKK 1','Toul Kork','Riverside'],code:'+855',unit:'៛',pay:'KHQR',scale:1,center:[11.551,104.926]},
 VN:{name:'Vietnam',city:'Ho Chi Minh City',areas:['District 1','District 3','District 7'],code:'+84',unit:'₫',pay:'VietQR',scale:6,center:[10.776,106.701]},
 LA:{name:'Laos',city:'Vientiane',areas:['Chanthabouly','Sisattanak','Xaysettha'],code:'+856',unit:'₭',pay:'Lao QR',scale:5,center:[17.975,102.61]}
};
const mini={
 devices:['Devices','Cpu','#1769ed'],gps:['GPS tracking','Navigation','#069f90'],nearby:['Vending','Store','#f38625'],market:['Market','ShoppingBag','#8852e7'],
 wallet:['Wallet','Wallet','#098ecb'],cards:['Cards','CreditCard','#5163d9'],orders:['Orders','Package','#cd7730'],refer:['Refer & earn','Gift','#eb4768'],
 saved:['Saved places','Heart','#ef4270'],activity:['Activity','History','#4267e4'],scan:['Scan QR','ScanLine','#247caa'],add:['Add device','CirclePlus','#028479']
};
const gear={
 gps:['GPS tracker','Navigation','Track location, trips and battery status.'],
 lock:['Smart lock','LockKeyhole','Check the door state and review access events.'],
 filter:['Water filter','Droplets','See filter life and plan replacements.'],
 plug:['Smart plug','HousePlug','Monitor power and daily usage.']
};
const goods=[
 ['Water filter',8,76000,'A compact filter housing for a home water line. Includes a replaceable cartridge.'],
 ['Coffee beans',10,32000,'A 500 g bag of whole beans with a balanced, medium roast.'],
 ['Laundry liquid',9,18500,'One litre of concentrated, low-foam laundry detergent.'],
 ['GPS tracker','gps',129000,'A compact tracker for your own scooter or car. Pair it in Devices to see trips and battery level.'],
 ['Smart lock','lock',215000,'A connected lock for your front door with an activity log and battery alerts.'],
 ['Home tool kit',13,64000,'A portable case with a driver, bits and pliers for home repairs.'],
 ['Cleaning spray',14,12000,'A 500 ml refillable spray bottle for washable surfaces.'],
 ['Smart plug','plug',42000,'Track energy use and switch a connected appliance on or off.']
];
// Both water models share the Water category, per-litre price and refill flow.
const waterModels={
 ro:{name:'RO System',photo:0,symbol:'Droplets',color:'#1164ed',search:['RO water','Reverse osmosis']},
 alkaline:{name:'Alkaline Water',photo:15,symbol:'AlkalineDrop',color:'#008779',search:[]}
};
// Fictional public owner names, filter service anchors and starting machine counters.
// Scanner-only machines may share a map position but have their own service records.
const waterMachines={
 'SW-TK001':{model:waterModels.ro,owner:{KH:'Sok Dara',VN:'Nguyễn Minh Anh',LA:'ສົມພອນ ວົງສາ'},service:'2026-11-12',bottles:12480},
 'SW-CM007':{model:waterModels.alkaline,owner:{KH:'Chan Sreypov',VN:'Trần Quốc Huy',LA:'ດາວພອນ ພົມມະວົງ'},service:'2026-12-03',bottles:8650},
 'SW-BK012':{model:waterModels.ro,owner:{KH:'Lim Vannak',VN:'Lê Thu Hà',LA:'ວິໄລ ສີສຸກ'},service:'2026-10-06',bottles:22160}
};
const waterStation=(id,x,y,place)=>{
 const {name,photo}=waterMachines[id].model;
 return [name,photo,'Water',100,'L',x,y,place];
};
const stations=[
 waterStation('SW-TK001',28,42,'Market entrance'),
 ['Coffee station',2,'Coffee',4500,'cup',69,29,'City plaza'],
 ['Ice vending',1,'Ice',800,'kg',53,77,'Community park'],
 ['Wash & dry',5,'Laundry',9000,'cycle',82,64,'North arcade'],
 ['Vending machine',4,'Vending',2500,'item',16,72,'Library'],
 ['EV charging',6,'EV',1200,'kWh',48,20,'Parking lot'],
 waterStation('SW-CM007',64,52,'South gate')
];
const seed=()=>({
 devices:[{type:'gps',id:'GPS-1024',name:'My scooter',online:true,battery:86,point:0},{type:'lock',id:'SL-2035',name:'Front door',online:true,battery:72,active:true},{type:'filter',id:'WF-3001',name:'Kitchen filter',online:true,life:68}],
 area:0,cart:{},orders:[],saved:[],activity:[],balance:45000,card:12000,frozen:false,referrals:[],read:false,
 shortcuts:Object.keys(mini).slice(0,8)
});
