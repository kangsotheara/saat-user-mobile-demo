'use strict';
// Keep the market and language codes aligned with SAAT Business Mobile.
const localLanguage = { KH:'km', VN:'vi', LA:'lo' };
const languageNames = { km:'ខ្មែរ', vi:'Tiếng Việt', lo:'ພາສາລາວ', en:'English' };
const flags = { KH:'🇰🇭', VN:'🇻🇳', LA:'🇱🇦' };
const languagesForMarket = market => [localLanguage[market], 'en'];
const languageForMarket = (market, value) =>
  languagesForMarket(market).includes(value) ? value : localLanguage[market];
const prefsKey='saat.customer.locale.v1';
function loadPrefs(){
  try {return JSON.parse(localStorage.getItem(prefsKey)) || {}} catch {return {}}
}
const preferences=loadPrefs();
function persistLocale(updateUrl=true){
  Object.assign(preferences,loadPrefs());
  preferences.market=country;
  preferences[country]=lang;
  document.documentElement.lang=lang;
  try {localStorage.setItem(prefsKey,JSON.stringify(preferences))} catch {}
  if(updateUrl){
    const url=new URL(location.href);
    url.searchParams.set('market',country);
    url.searchParams.set('lang',lang);
    if(!referral){url.searchParams.delete('ref');url.searchParams.delete('product')}
    try{history.replaceState(null,'',url)}catch{}
  }
}
function languagePicker(){
  return `<label class="languagePicker">${icon('Languages',18)}<select name="lang" aria-label="Language">${languagesForMarket(country).map(k=>`<option value="${k}" lang="${k}" ${k===lang?'selected':''}>${languageNames[k]}</option>`).join('')}</select></label>`
}
// Each entry is English | Khmer | Vietnamese | Lao. IDs and data stay language independent.
const translations = new Map(`
Machine usage|ប្រវត្តិប្រើម៉ាស៊ីន|Lịch sử dùng máy|ປະຫວັດໃຊ້ເຄື່ອງ
Machine type|ប្រភេទម៉ាស៊ីន|Loại máy|ປະເພດເຄື່ອງ
All types|គ្រប់ប្រភេទ|Mọi loại máy|ທຸກປະເພດ
Period|រយៈពេល|Thời gian|ໄລຍະເວລາ
All time|គ្រប់ពេល|Tất cả|ທຸກເວລາ
Last 7 days|៧ ថ្ងៃចុងក្រោយ|7 ngày qua|7 ມື້ຜ່ານມາ
Last 30 days|៣០ ថ្ងៃចុងក្រោយ|30 ngày qua|30 ມື້ຜ່ານມາ
Total spent|ចំណាយសរុប|Tổng chi|ຍອດໃຊ້ຈ່າຍ
Sessions|ចំនួនដង|Số lượt|ຈຳນວນຄັ້ງ
No sessions match these filters.|រកមិនឃើញការប្រើប្រាស់តាមតម្រងនេះទេ។|Không có lượt dùng phù hợp.|ບໍ່ພົບການໃຊ້ງານຕາມຕົວກອງນີ້.
No machine usage yet.|មិនទាន់បានប្រើម៉ាស៊ីនទេ។|Bạn chưa sử dụng máy nào.|ຍັງບໍ່ເຄີຍໃຊ້ເຄື່ອງ.
Demo history · No real payments.|ប្រវត្តិសាកល្បង · គ្មានការទូទាត់ពិតប្រាកដទេ។|Lịch sử thử nghiệm · Không thanh toán thật.|ປະຫວັດທົດລອງ · ບໍ່ມີການຈ່າຍເງິນແທ້.
Usage receipt|បង្កាន់ដៃប្រើម៉ាស៊ីន|Biên nhận sử dụng|ໃບຮັບເງິນການໃຊ້ເຄື່ອງ
Completed|រួចរាល់|Hoàn tất|ສຳເລັດ
Date and time|កាលបរិច្ឆេទ និងម៉ោង|Ngày giờ|ວັນ ແລະ ເວລາ
Machine ID|លេខសម្គាល់ម៉ាស៊ីន|Mã máy|ລະຫັດເຄື່ອງ
Machine owner|ម្ចាស់ម៉ាស៊ីន|Chủ máy|ເຈົ້າຂອງເຄື່ອງ
Last filter change|ប្តូរតម្រងទឹកចុងក្រោយ|Lần thay lõi lọc gần nhất|ປ່ຽນໄສ້ຕອງຄັ້ງລ່າສຸດ
Next filter change|ប្តូរតម្រងទឹកលើកក្រោយ|Lần thay lõi lọc tiếp theo|ປ່ຽນໄສ້ຕອງຄັ້ງຕໍ່ໄປ
Plastic bottles saved|ចំនួនដបប្លាស្ទិកដែលបានកាត់បន្ថយ|Số chai nhựa đã tiết kiệm|ຈຳນວນຂວດພລາສຕິກທີ່ຫຼຸດການໃຊ້
Estimated at 500 mL per bottle|គិតតាមចំណុះ ៥០០ មីលីលីត្រក្នុងមួយដប|Ước tính mỗi chai 500 ml|ຄິດໄລ່ໂດຍປະມານ 500 ມລ ຕໍ່ຂວດ
Machine total|សរុបនៅម៉ាស៊ីននេះ|Tổng tại máy này|ລວມຢູ່ເຄື່ອງນີ້
Saved by you|អ្នកបានកាត់បន្ថយ|Bạn đã tiết kiệm|ທ່ານຫຼຸດການໃຊ້ໄດ້
Unit price|តម្លៃឯកតា|Đơn giá|ລາຄາຕໍ່ໜ່ວຍ
Token credit|ក្រេឌីតថូខឹន|Điểm token|ເຄຣດິດໂທເຄັນ
Token credits|ក្រេឌីតថូខឹន|Điểm token|ເຄຣດິດໂທເຄັນ
My collection|បណ្ដុំរបស់ខ្ញុំ|Bộ sưu tập|ຄັງສະສົມຂອງຂ້ອຍ
Added to your collection|បានបញ្ចូលទៅបណ្ដុំរបស់អ្នក|Đã thêm vào bộ sưu tập|ເພີ່ມເຂົ້າຄັງສະສົມແລ້ວ
Hourly reward balance|សមតុល្យរង្វាន់ប្រចាំម៉ោង|Số dư thưởng theo giờ|ຍອດລາງວັນລາຍຊົ່ວໂມງ
100% per year|100% ក្នុងមួយឆ្នាំ|100% mỗi năm|100% ຕໍ່ປີ
Next credit|រង្វាន់បន្ទាប់|Thưởng kỳ tới|ລາງວັນຄັ້ງຕໍ່ໄປ
Time remaining|ពេលវេលានៅសល់|Thời gian còn lại|ເວລາທີ່ເຫຼືອ
Every hour, you earn 1/8,760 of your lifetime earnings. Hourly rewards stay separate and earn no further rewards.|រាល់ម៉ោង អ្នកទទួលបាន 1/8,760 នៃក្រេឌីតសរុបដែលរកបាន។ រង្វាន់ប្រចាំម៉ោងត្រូវបានរក្សាទុកដាច់ដោយឡែក ហើយមិនបង្កើតរង្វាន់បន្ថែមទេ។|Mỗi giờ, bạn nhận được 1/8.760 tổng số SDG đã tích lũy. Thưởng theo giờ được giữ riêng và không tạo thêm thưởng.|ທຸກຊົ່ວໂມງ ທ່ານຈະໄດ້ຮັບ 1/8,760 ຂອງຍອດສະສົມທັງໝົດ. ລາງວັນລາຍຊົ່ວໂມງຈະຖືກເກັບແຍກ ແລະ ບໍ່ສ້າງລາງວັນເພີ່ມ.
Lifetime earnings|ក្រេឌីតសរុបដែលរកបាន|Tổng tích lũy|ຍອດສະສົມທັງໝົດ
Bonuses|ប្រាក់រង្វាន់ SDG|Thưởng thêm|ໂບນັດ
Medals|មេដាយ|Huy chương|ຫຼຽນລາງວັນ
How to earn|វិធីសន្សំ|Cách tích điểm|ວິທີສະສົມ
Earn by quantity, even for small amounts.|សន្សំតាមបរិមាណ ទោះប្រើតិចក៏ដោយ។|Tích điểm theo lượng sử dụng, dù chỉ một ít.|ສະສົມຕາມປະລິມານທີ່ໃຊ້ ແມ່ນແຕ່ໃຊ້ໜ້ອຍ.
You’ll earn|អ្នកនឹងទទួលបាន|Bạn sẽ nhận|ທ່ານຈະໄດ້ຮັບ
Collected|ទទួលបានហើយ|Đã nhận|ເກັບໄດ້ແລ້ວ
Medal ID|លេខសម្គាល់មេដាយ|Mã huy chương|ລະຫັດຫຼຽນ
Early SAAT member|សមាជិក SAAT ជំនាន់ដំបូង|Thành viên SAAT đời đầu|ສະມາຊິກ SAAT ຮຸ່ນທຳອິດ
Machine categories|ប្រភេទម៉ាស៊ីន|Loại máy|ປະເພດຕູ້
Water refills|ការចាក់ទឹក|Lượng nước đã lấy|ການເຕີມນ້ຳ
Genesis Member|សមាជិកដំបូង|Thành viên tiên phong|ສະມາຊິກບຸກເບີກ
SAAT Explorer|អ្នករុករក SAAT|Nhà khám phá SAAT|ນັກສຳຫຼວດ SAAT
Green Mobility|ការធ្វើដំណើរបៃតង|Di chuyển xanh|ການເດີນທາງສີຂຽວ
Water Champion|ជើងឯកទឹក|Nhà vô địch nước|ແຊ້ມນ້ຳ
Detergent refill|ការបំពេញសាប៊ូបោកខោអាវ|Nạp nước giặt|ເຕີມນ້ຳຢາຊັກຜ້າ
Coming later|នាពេលខាងមុខ|Sắp ra mắt|ຈະມາໃນພາຍຫຼັງ
First machine use|ការប្រើម៉ាស៊ីនលើកដំបូង|Lần đầu dùng máy|ໃຊ້ຕູ້ຄັ້ງທຳອິດ
New machine category|ប្រភេទម៉ាស៊ីនថ្មី|Loại máy mới|ປະເພດຕູ້ໃໝ່
7 active days|ប្រើម៉ាស៊ីន ៧ ថ្ងៃផ្សេងគ្នា|Dùng máy 7 ngày khác nhau|ໃຊ້ຕູ້ 7 ມື້ຕ່າງກັນ
Once per account|ម្តងក្នុងមួយគណនី|Một lần mỗi tài khoản|ຄັ້ງດຽວຕໍ່ບັນຊີ
Once per category|ម្តងក្នុងមួយប្រភេទ|Một lần mỗi loại|ຄັ້ງດຽວຕໍ່ປະເພດ
First referral purchase|ការទិញដំបូងរបស់មិត្តភក្តិ|Đơn đầu của bạn bè|ການຊື້ຄັ້ງທຳອິດຂອງໝູ່
First paid Market order per direct referral|ការបញ្ជាទិញដែលបានបង់ប្រាក់ដំបូងក្នុងផ្សារ សម្រាប់អ្នកដែលអ្នកបានណែនាំផ្ទាល់ម្នាក់ៗ|Đơn đã thanh toán đầu tiên trên Chợ của mỗi người bạn giới thiệu trực tiếp|ຄຳສັ່ງຊື້ທຳອິດທີ່ຈ່າຍແລ້ວໃນຕະຫຼາດຂອງໝູ່ທີ່ແນະນຳໂດຍກົງແຕ່ລະຄົນ
Verified machine report|របាយការណ៍ម៉ាស៊ីនដែលបានផ្ទៀងផ្ទាត់|Báo lỗi máy đã xác minh|ລາຍງານຕູ້ທີ່ຢືນຢັນແລ້ວ
One verified report per machine per day.|របាយការណ៍ដែលបានផ្ទៀងផ្ទាត់មួយក្នុងមួយម៉ាស៊ីនក្នុងមួយថ្ងៃ។|Một báo cáo đã xác minh cho mỗi máy mỗi ngày.|ໜຶ່ງລາຍງານທີ່ຢືນຢັນຕໍ່ຕູ້ຕໍ່ມື້.
Simulate operator verification|សាកល្បងការផ្ទៀងផ្ទាត់ដោយប្រតិបត្តិករ|Mô phỏng xác minh của đơn vị vận hành|ຈຳລອງການຢືນຢັນໂດຍຜູ້ດູແລ
Campaigns and special editions are coming later.|យុទ្ធនាការ និងមេដាយពិសេសនឹងមាននៅពេលក្រោយ។|Chiến dịch và huy chương đặc biệt sẽ ra mắt sau.|ກິດຈະກຳ ແລະ ຫຼຽນລຸ້ນພິເສດຈະມາໃນພາຍຫຼັງ.
Previous credit|ក្រេឌីតពីមុន|Điểm trước đây|ເຄຣດິດເກົ່າ
Includes bonus|រួមបញ្ចូលរង្វាន់|Gồm thưởng|ລວມໂບນັດ
A future surprise|កាដូភ្ញាក់ផ្អើលនាពេលខាងមុខ|Bất ngờ sắp tới|ສິ່ງແປກໃຈໃນອະນາຄົດ
Keep collecting. We’ll reveal more later.|បន្តសន្សំ។ យើងនឹងបង្ហាញព័ត៌មានបន្ថែមនៅពេលក្រោយ។|Hãy tiếp tục tích lũy. Chúng tôi sẽ bật mí sau.|ສະສົມຕໍ່ໄປ. ເຮົາຈະເປີດເຜີຍເພີ່ມໃນພາຍຫຼັງ.
Show more|បង្ហាញបន្ថែម|Xem thêm|ເບິ່ງເພີ່ມ
Your first token starts here|ចាប់ផ្ដើមសន្សំថូខឹនដំបូងនៅទីនេះ|Bắt đầu với token đầu tiên|ເລີ່ມສະສົມໂທເຄັນທຳອິດ
Use a SAAT machine to start your collection.|ប្រើម៉ាស៊ីន SAAT ដើម្បីចាប់ផ្ដើមសន្សំ។|Sử dụng máy SAAT để bắt đầu sưu tập.|ໃຊ້ຕູ້ SAAT ເພື່ອເລີ່ມສະສົມ.
Demo tokens stay in this browser. No blockchain transactions or cash value.|ថូខឹនសាកល្បងរក្សាទុកក្នុងកម្មវិធីរុករកនេះ។ គ្មានប្រតិបត្តិការលើប្លុកឆេន ឬតម្លៃជាសាច់ប្រាក់ទេ។|Token thử nghiệm chỉ lưu trong trình duyệt này, không giao dịch trên blockchain và không có giá trị tiền mặt.|ໂທເຄັນທົດລອງຖືກເກັບໃນບຣາວເຊີນີ້ເທົ່ານັ້ນ. ບໍ່ມີທຸລະກຳບລັອກເຊນ ຫຼື ມູນຄ່າເງິນສົດ.
Token ID|លេខសម្គាល់ថូខឹន|Mã token|ລະຫັດໂທເຄັນ
View receipt|មើលបង្កាន់ដៃ|Xem biên nhận|ເບິ່ງໃບຮັບເງິນ
Receipt ID|លេខបង្កាន់ដៃ|Mã biên nhận|ເລກໃບຮັບເງິນ
Use machine|ប្រើម៉ាស៊ីន|Sử dụng máy|ໃຊ້ເຄື່ອງ
Simulate use|សាកល្បងប្រើ|Mô phỏng sử dụng|ຈຳລອງການໃຊ້ງານ
Language|ភាសា|Ngôn ngữ|ພາສາ
Country|ប្រទេស|Quốc gia|ປະເທດ
Demo country|ប្រទេសសាកល្បង|Quốc gia dùng thử|ປະເທດທົດລອງ
Cambodia|កម្ពុជា|Campuchia|ກຳປູເຈຍ
Vietnam|វៀតណាម|Việt Nam|ຫວຽດນາມ
Laos|ឡាវ|Lào|ລາວ
Phnom Penh|ភ្នំពេញ|Phnôm Pênh|ພະນົມເປັນ
Ho Chi Minh City|ទីក្រុងហូជីមិញ|TP. Hồ Chí Minh|ນະຄອນໂຮ່ຈີມິນ
Vientiane|វៀងចន្ទន៍|Viêng Chăn|ວຽງຈັນ
BKK 1|បឹងកេងកងទី១|BKK 1|BKK 1
Toul Kork|ទួលគោក|Toul Kork|ຕວນກອກ
Riverside|មាត់ទន្លេ|Bờ sông|ແຄມນ້ຳ
District 1|ខណ្ឌទី១|Quận 1|ເຂດ 1
District 3|ខណ្ឌទី៣|Quận 3|ເຂດ 3
District 7|ខណ្ឌទី៧|Quận 7|ເຂດ 7
Chanthabouly|ចន្ទបុរី|Chanthabouly|ຈັນທະບູລີ
Sisattanak|ស៊ីសាត់តាណាក់|Sisattanak|ສີສັດຕະນາກ
Xaysettha|សៃសេដ្ឋា|Xaysettha|ໄຊເສດຖາ
Home|ទំព័រដើម|Trang chủ|ໜ້າຫຼັກ
Nearby|នៅជិត|Gần đây|ໃກ້ຄຽງ
Scan|ស្កេន|Quét|ສະແກນ
Market|ផ្សារ|Chợ|ຕະຫຼາດ
Profile|គណនី|Cá nhân|ໂປຣໄຟລ໌
Demo|សាកល្បង|Dùng thử|ທົດລອງ
Demo sign in|ចូលសាកល្បង|Đăng nhập thử|ເຂົ້າໃຊ້ທົດລອງ
SAAT Home|ទំព័រដើម SAAT|Trang chủ SAAT|ໜ້າຫຼັກ SAAT
Your profile|គណនីរបស់អ្នក|Hồ sơ của bạn|ໂປຣໄຟລ໌ຂອງທ່ານ
Notifications|ការជូនដំណឹង|Thông báo|ການແຈ້ງເຕືອນ
Mini apps|កម្មវិធីតូចៗ|Ứng dụng nhỏ|ແອັບຍ່ອຍ
All apps|ទាំងអស់|Tất cả|ທັງໝົດ
All mini apps|កម្មវិធីតូចៗទាំងអស់|Tất cả ứng dụng nhỏ|ແອັບຍ່ອຍທັງໝົດ
Devices|ឧបករណ៍|Thiết bị|ອຸປະກອນ
GPS tracking|តាមដាន GPS|Theo dõi GPS|ຕິດຕາມ GPS
Vending|ម៉ាស៊ីនលក់|Máy bán hàng|ຕູ້ຂາຍ
Wallet|កាបូបលុយ|Ví|ກະເປົາເງິນ
Cards|កាត|Thẻ|ບັດ
Orders|ការបញ្ជាទិញ|Đơn hàng|ຄຳສັ່ງຊື້
Refer & earn|ណែនាំមិត្ត|Giới thiệu|ແນະນຳໝູ່
Saved places|ទីតាំងបានរក្សាទុក|Địa điểm đã lưu|ສະຖານທີ່ທີ່ບັນທຶກ
Activity|សកម្មភាព|Hoạt động|ກິດຈະກຳ
Payment simulated|បានសាកល្បងការទូទាត់|Đã mô phỏng thanh toán|ຈຳລອງການຊຳລະແລ້ວ
Account connected|បានភ្ជាប់គណនី|Đã liên kết tài khoản|ເຊື່ອມບັນຊີແລ້ວ
Scan QR|ស្កេន QR|Quét QR|ສະແກນ QR
Add device|បន្ថែមឧបករណ៍|Thêm thiết bị|ເພີ່ມອຸປະກອນ
Nearby vending|ម៉ាស៊ីនលក់នៅជិត|Máy bán hàng gần đây|ຕູ້ຂາຍໃກ້ຄຽງ
View map|មើលផែនទី|Xem bản đồ|ເບິ່ງແຜນທີ່
My devices|ឧបករណ៍របស់ខ្ញុំ|Thiết bị của tôi|ອຸປະກອນຂອງຂ້ອຍ
Manage|គ្រប់គ្រង|Quản lý|ຈັດການ
SAAT Market|ផ្សារ SAAT|Chợ SAAT|ຕະຫຼາດ SAAT
See all|មើលទាំងអស់|Xem tất cả|ເບິ່ງທັງໝົດ
View all|មើលទាំងអស់|Xem tất cả|ເບິ່ງທັງໝົດ
Recent activity|សកម្មភាពថ្មីៗ|Hoạt động gần đây|ກິດຈະກຳຫຼ້າສຸດ
Home shortcuts|ផ្លូវកាត់លើទំព័រដើម|Lối tắt trang chủ|ທາງລັດໜ້າຫຼັກ
Customize home|កែទំព័រដើម|Tùy chỉnh trang chủ|ປັບແຕ່ງໜ້າຫຼັກ
Choose eight mini apps to show on Home.|ជ្រើសរើសកម្មវិធីតូចៗ ៨ ដើម្បីបង្ហាញលើទំព័រដើម។|Chọn 8 ứng dụng nhỏ để hiển thị trên trang chủ.|ເລືອກ 8 ແອັບຍ່ອຍເພື່ອສະແດງຢູ່ໜ້າຫຼັກ.
Choose eight apps|ជ្រើសរើសកម្មវិធី ៨|Chọn 8 ứng dụng|ເລືອກ 8 ແອັບ
Save shortcuts|រក្សាទុកផ្លូវកាត់|Lưu lối tắt|ບັນທຶກທາງລັດ
Choose exactly eight apps.|សូមជ្រើសរើសកម្មវិធីឱ្យបាន ៨។|Hãy chọn đúng 8 ứng dụng.|ກະລຸນາເລືອກໃຫ້ຄົບ 8 ແອັບ.
Close|បិទ|Đóng|ປິດ
Back|ត្រឡប់ក្រោយ|Quay lại|ກັບຄືນ
Done|រួចរាល់|Xong|ສຳເລັດ
Trial account|គណនីសាកល្បង|Tài khoản dùng thử|ບັນຊີທົດລອງ
SAAT customer|អតិថិជន SAAT|Khách hàng SAAT|ລູກຄ້າ SAAT
Sign in or create account|ចូល ឬបង្កើតគណនី|Đăng nhập hoặc tạo tài khoản|ເຂົ້າໃຊ້ ຫຼື ສ້າງບັນຊີ
Sign out|ចាកចេញ|Đăng xuất|ອອກຈາກລະບົບ
Try the Business app login flow|សាកល្បងការចូលដូចកម្មវិធីអាជីវកម្ម|Thử cách đăng nhập của ứng dụng Business|ລອງເຂົ້າໃຊ້ແບບແອັບ Business
Demo location|ទីតាំងសាកល្បង|Vị trí dùng thử|ທີ່ຕັ້ງທົດລອງ
Sample location|ទីតាំងគំរូ|Vị trí mẫu|ທີ່ຕັ້ງຕົວຢ່າງ
Reset demo data|កំណត់ទិន្នន័យសាកល្បងឡើងវិញ|Đặt lại dữ liệu mẫu|ຣີເຊັດຂໍ້ມູນທົດລອງ
Reset this demo?|កំណត់ការសាកល្បងឡើងវិញ?|Đặt lại bản dùng thử?|ຣີເຊັດການທົດລອງບໍ?
Restore the original devices, orders and balances for this account.|ស្ដារឧបករណ៍ ការបញ្ជាទិញ និងសមតុល្យដើមនៃគណនីនេះ។|Khôi phục thiết bị, đơn hàng và số dư ban đầu của tài khoản này.|ກູ້ຄືນອຸປະກອນ ຄຳສັ່ງຊື້ ແລະ ຍອດເງິນເດີມຂອງບັນຊີນີ້.
Reset demo|កំណត់ឡើងវិញ|Đặt lại|ຣີເຊັດ
Customer demo · Fictional data. No live orders, payments, SMS or device commands.|កម្មវិធីសាកល្បងប្រើទិន្នន័យគំរូ។ ការបញ្ជាទិញ ការទូទាត់ សារ និងបញ្ជាឧបករណ៍ជាការក្លែងធ្វើ។|Dữ liệu mẫu. Đơn hàng, thanh toán, SMS và lệnh thiết bị đều là mô phỏng.|ຂໍ້ມູນຕົວຢ່າງ. ການສັ່ງຊື້ ຈ່າຍເງິນ ສົ່ງ SMS ແລະ ສັ່ງອຸປະກອນເປັນການຈຳລອງ.
GPS TRACKER|ឧបករណ៍ GPS|ĐỊNH VỊ GPS|ອຸປະກອນ GPS
GPS tracker|ឧបករណ៍តាមដាន GPS|Thiết bị GPS|ອຸປະກອນ GPS
GPS tracker connected|បានភ្ជាប់ឧបករណ៍ GPS|Đã kết nối GPS|ເຊື່ອມຕໍ່ GPS ແລ້ວ
My scooter|ម៉ូតូរបស់ខ្ញុំ|Xe máy của tôi|ລົດຈັກຂອງຂ້ອຍ
My car|ឡានរបស់ខ្ញុំ|Ô tô của tôi|ລົດຂອງຂ້ອຍ
Front door|ទ្វារខាងមុខ|Cửa trước|ປະຕູໜ້າ
Kitchen filter|ចម្រោះទឹកផ្ទះបាយ|Bộ lọc bếp|ເຄື່ອງຕອງນ້ຳໃນຄົວ
Track location|តាមដានទីតាំង|Xem vị trí|ຕິດຕາມທີ່ຕັ້ງ
Add a tracker|បន្ថែម GPS|Thêm GPS|ເພີ່ມ GPS
Online|អនឡាញ|Trực tuyến|ອອນລາຍ
Offline|ក្រៅបណ្ដាញ|Ngoại tuyến|ອອບລາຍ
Locked|បានចាក់សោ|Đã khóa|ລັອກແລ້ວ
Unlocked|បានដោះសោ|Đã mở khóa|ປົດລັອກແລ້ວ
Power on|បើកភ្លើង|Đã bật|ເປີດໄຟ
Power off|បិទភ្លើង|Đã tắt|ປິດໄຟ
On|បើក|Bật|ເປີດ
Off|បិទ|Tắt|ປິດ
% filter life|% អាយុកាលនៅសល់|% tuổi thọ còn lại|% ອາຍຸໃຊ້ງານທີ່ເຫຼືອ
% battery|% ថ្ម|% pin|% ແບັດ
Connected|បានភ្ជាប់|Đã kết nối|ເຊື່ອມຕໍ່ແລ້ວ
Disconnected|ផ្ដាច់ការភ្ជាប់|Đã ngắt kết nối|ຕັດການເຊື່ອມຕໍ່
Simulated GPS|GPS សាកល្បង|GPS mô phỏng|GPS ຈຳລອງ
Moving|កំពុងធ្វើដំណើរ|Đang di chuyển|ກຳລັງເຄື່ອນທີ່
Parked|បានចត|Đã đỗ|ຈອດຢູ່
Last known|ទីតាំងចុងក្រោយ|Vị trí gần nhất|ທີ່ຕັ້ງຫຼ້າສຸດ
Next update|បន្ទាប់|Cập nhật tiếp|ອັບເດດຕໍ່ໄປ
Pause live demo|ផ្អាកការសាកល្បង|Tạm dừng mô phỏng|ຢຸດຈຳລອງຊົ່ວຄາວ
Play live demo|ចាប់ផ្ដើមសាកល្បង|Chạy mô phỏng|ເລີ່ມຈຳລອງ
Trip history|ប្រវត្តិដំណើរ|Lịch sử hành trình|ປະຫວັດການເດີນທາງ
Latest|ថ្មីបំផុត|Mới nhất|ຫຼ້າສຸດ
Stop|ចំណុចឈប់|Điểm dừng|ຈຸດຈອດ
Device settings|ការកំណត់ឧបករណ៍|Cài đặt thiết bị|ຕັ້ງຄ່າອຸປະກອນ
Rename device|ប្ដូរឈ្មោះឧបករណ៍|Đổi tên thiết bị|ປ່ຽນຊື່ອຸປະກອນ
Save name|រក្សាទុកឈ្មោះ|Lưu tên|ບັນທຶກຊື່
Enter a name.|សូមបញ្ចូលឈ្មោះ។|Nhập tên.|ໃສ່ຊື່.
Simulate offline|សាកផ្ដាច់បណ្ដាញ|Mô phỏng ngoại tuyến|ຈຳລອງການອອບລາຍ
Simulate online|សាកភ្ជាប់បណ្ដាញ|Mô phỏng trực tuyến|ຈຳລອງການອອນລາຍ
Demo connection|ការតភ្ជាប់សាកល្បង|Kết nối mô phỏng|ການເຊື່ອມຕໍ່ທົດລອງ
Remove device|លុបឧបករណ៍|Xóa thiết bị|ລຶບອຸປະກອນ
Remove|លុប|Xóa|ລຶບ
Unpair from this account|ផ្ដាច់ចេញពីគណនីនេះ|Hủy ghép nối với tài khoản này|ຍົກເລີກຈັບຄູ່ກັບບັນຊີນີ້
Confirm removal|បញ្ជាក់ការលុប|Xác nhận xóa|ຢືນຢັນການລຶບ
Device removed|បានលុបឧបករណ៍|Đã xóa thiết bị|ລຶບອຸປະກອນແລ້ວ
Device removed.|បានលុបឧបករណ៍។|Đã xóa thiết bị.|ລຶບອຸປະກອນແລ້ວ.
Device paired|បានភ្ជាប់ឧបករណ៍|Đã ghép nối thiết bị|ຈັບຄູ່ອຸປະກອນແລ້ວ
Device name|ឈ្មោះឧបករណ៍|Tên thiết bị|ຊື່ອຸປະກອນ
Device type|ប្រភេទឧបករណ៍|Loại thiết bị|ປະເພດອຸປະກອນ
Board ID|លេខសម្គាល់បន្ទះបញ្ជា|Mã bo mạch|ລະຫັດບອດ
Register device|ចុះឈ្មោះឧបករណ៍|Đăng ký thiết bị|ລົງທະບຽນອຸປະກອນ
Pair your own IoT device using its board ID.|ភ្ជាប់ឧបករណ៍ IoT ដោយប្រើលេខសម្គាល់បន្ទះបញ្ជា។|Ghép nối thiết bị IoT bằng mã bo mạch.|ຈັບຄູ່ອຸປະກອນ IoT ດ້ວຍລະຫັດບອດ.
I own this device or have permission to pair it.|ខ្ញុំជាម្ចាស់ឧបករណ៍នេះ ឬមានសិទ្ធិភ្ជាប់វា។|Tôi sở hữu hoặc được phép ghép nối thiết bị này.|ຂ້ອຍເປັນເຈົ້າຂອງ ຫຼື ໄດ້ຮັບອະນຸຍາດໃຫ້ຈັບຄູ່ອຸປະກອນນີ້.
This device is already paired.|បានភ្ជាប់ឧបករណ៍នេះរួចហើយ។|Thiết bị này đã được ghép nối.|ອຸປະກອນນີ້ຈັບຄູ່ແລ້ວ.
Enter a name and a board ID with 5–24 letters, digits or hyphens.|បញ្ចូលឈ្មោះ និងលេខសម្គាល់ពី ៥ ដល់ ២៤ តួ ដោយប្រើអក្សរ លេខ ឬសហសញ្ញា។|Nhập tên và mã bo mạch gồm 5–24 chữ cái, chữ số hoặc dấu gạch nối.|ໃສ່ຊື່ ແລະ ລະຫັດບອດ 5–24 ຕົວ ເປັນຕົວອັກສອນ ຕົວເລກ ຫຼື ຂີດຕໍ່.
Device is offline. Reconnect in device settings.|ឧបករណ៍ក្រៅបណ្ដាញ។ ភ្ជាប់ឡើងវិញក្នុងការកំណត់។|Thiết bị ngoại tuyến. Kết nối lại trong cài đặt.|ອຸປະກອນອອບລາຍ. ເຊື່ອມຕໍ່ຄືນໃນການຕັ້ງຄ່າ.
Reconnect the tracker to play a route.|ភ្ជាប់ GPS ឡើងវិញដើម្បីមើលដំណើរ។|Kết nối lại GPS để phát lộ trình.|ເຊື່ອມຕໍ່ GPS ຄືນເພື່ອເບິ່ງເສັ້ນທາງ.
No paired devices here.|មិនទាន់មានឧបករណ៍ភ្ជាប់ទេ។|Chưa có thiết bị ghép nối.|ຍັງບໍ່ມີອຸປະກອນທີ່ຈັບຄູ່.
View machine details|មើលព័ត៌មានម៉ាស៊ីន|Xem chi tiết máy|ເບິ່ງລາຍລະອຽດຕູ້
SAAT card|កាត SAAT|Thẻ SAAT|ບັດ SAAT
Check balance|ពិនិត្យសមតុល្យ|Kiểm tra số dư|ກວດຍອດເງິນ
Demo event|ព្រឹត្តិការណ៍សាកល្បង|Sự kiện mẫu|ເຫດການຈຳລອງ
SAAT card ready|កាត SAAT រួចរាល់|Thẻ SAAT đã sẵn sàng|ບັດ SAAT ພ້ອມໃຊ້
Smart lock|សោឆ្លាតវៃ|Khóa thông minh|ກະແຈອັດສະລິຍະ
Smart plug|ព្រីឆ្លាតវៃ|Ổ cắm thông minh|ປັກສຽບອັດສະລິຍະ
Water filter|ចម្រោះទឹក|Bộ lọc nước|ເຄື່ອງຕອງນ້ຳ
Check the door state and review access events.|មើលស្ថានភាពទ្វារ និងប្រវត្តិចេញចូល។|Kiểm tra trạng thái cửa và lịch sử ra vào.|ກວດສະຖານະປະຕູ ແລະ ປະຫວັດເຂົ້າອອກ.
See filter life and plan replacements.|មើលអាយុកាល និងគ្រោងប្ដូរតម្រង។|Xem tuổi thọ và lên lịch thay lõi lọc.|ເບິ່ງອາຍຸໄສ້ຕອງ ແລະ ວາງແຜນປ່ຽນ.
Monitor power and daily usage.|តាមដានថាមពលប្រើប្រចាំថ្ងៃ។|Theo dõi công suất và mức dùng điện mỗi ngày.|ຕິດຕາມກຳລັງໄຟ ແລະ ການໃຊ້ປະຈຳວັນ.
Shop replacement|ទិញតម្រងថ្មី|Mua lõi thay thế|ຊື້ໄສ້ຕອງໃໝ່
Simulate unlock|សាកដោះសោ|Thử mở khóa|ລອງປົດລັອກ
Simulate lock|សាកចាក់សោ|Thử khóa|ລອງລັອກ
Switch power|បើកឬបិទភ្លើង|Bật hoặc tắt điện|ເປີດ ຫຼື ປິດໄຟ
RO System|ប្រព័ន្ធចម្រោះទឹក RO|Hệ thống RO|ລະບົບກອງນ້ຳ RO
Alkaline Water|ទឹកអាល់កាឡាំង|Nước kiềm|ນ້ຳດ່າງ
Water refill|ច្រកទឹក|Máy nước uống|ຕູ້ຕື່ມນ້ຳ
Coffee station|ម៉ាស៊ីនកាហ្វេ|Máy cà phê|ຕູ້ກາເຟ
Ice vending|ម៉ាស៊ីនលក់ទឹកកក|Máy bán đá|ຕູ້ຂາຍນ້ຳກ້ອນ
Wash & dry|បោក និងសម្ងួត|Giặt sấy|ຊັກ ແລະ ອົບ
Snack vending|ម៉ាស៊ីនលក់អាហារ|Máy bán đồ ăn nhẹ|ຕູ້ຂາຍອາຫານຫວ່າງ
Vending machine|ម៉ាស៊ីនលក់ស្វ័យប្រវត្តិ|Máy bán hàng tự động|ຕູ້ຂາຍສິນຄ້າອັດຕະໂນມັດ
Dispensing|កំពុងបញ្ចេញទំនិញ|Đang nhả hàng|ກຳລັງຈ່າຍສິນຄ້າ
View full menu|មើលទំនិញទាំងអស់|Xem toàn bộ sản phẩm|ເບິ່ງສິນຄ້າທັງໝົດ
Product menu|បញ្ជីទំនិញ|Danh sách sản phẩm|ລາຍການສິນຄ້າ
Popular picks|ទំនិញពេញនិយម|Sản phẩm phổ biến|ສິນຄ້າຍອດນິຍົມ
Products|ទំនិញ|Sản phẩm|ສິນຄ້າ
Search products|ស្វែងរកទំនិញ|Tìm sản phẩm|ຄົ້ນຫາສິນຄ້າ
In stock only|តែទំនិញមានស្តុក|Chỉ hiện hàng có sẵn|ສະເພາະທີ່ມີສິນຄ້າ
Drinks|ភេសជ្ជៈ|Đồ uống|ເຄື່ອງດື່ມ
View cart|មើលកន្ត្រក|Xem giỏ hàng|ເບິ່ງກະຕ່າ
Update cart|កែប្រែកន្ត្រក|Cập nhật giỏ hàng|ອັບເດດກະຕ່າ
Clear cart|សម្អាតកន្ត្រក|Xóa giỏ hàng|ລ້າງກະຕ່າ
Report issue|រាយការណ៍បញ្ហា|Báo sự cố|ແຈ້ງບັນຫາ
Item not dispensed|មិនបានទទួលទំនិញ|Máy không nhả hàng|ຕູ້ບໍ່ຈ່າຍສິນຄ້າ
Payment issue|បញ្ហាទូទាត់|Lỗi thanh toán|ບັນຫາການຈ່າຍເງິນ
Machine damaged|ម៉ាស៊ីនខូច|Máy bị hỏng|ຕູ້ເສຍ
Cooling issue|បញ្ហាប្រព័ន្ធត្រជាក់|Lỗi làm lạnh|ລະບົບທຳຄວາມເຢັນມີບັນຫາ
Demo only. Reports stay on this device.|សាកល្បងប៉ុណ្ណោះ។ របាយការណ៍រក្សាទុកលើឧបករណ៍នេះ។|Bản demo. Báo cáo chỉ lưu trên thiết bị này.|ສາທິດເທົ່ານັ້ນ. ບັນທຶກລາຍງານໄວ້ໃນອຸປະກອນນີ້.
No water or slow flow|ទឹកមិនចេញ ឬហូរយឺត|Không có nước hoặc nước chảy yếu|ນ້ຳບໍ່ອອກ ຫຼື ໄຫຼຊ້າ
Wrong water volume|បរិមាណទឹកមិនត្រឹមត្រូវ|Lượng nước không đúng|ປະລິມານນ້ຳບໍ່ຖືກຕ້ອງ
Water taste or smell|រសជាតិ ឬក្លិនទឹក|Mùi hoặc vị của nước|ລົດຊາດ ຫຼື ກິ່ນຂອງນ້ຳ
Leaking machine|ម៉ាស៊ីនលេចទឹក|Máy bị rò nước|ເຄື່ອງມີນ້ຳຮົ່ວ
Filter needs attention|ត្រូវពិនិត្យតម្រងទឹក|Cần kiểm tra bộ lọc|ຕ້ອງກວດໄສ້ກອງ
No drink dispensed|ភេសជ្ជៈមិនចេញ|Máy không ra đồ uống|ເຄື່ອງດື່ມບໍ່ອອກ
Drink quality or temperature|គុណភាព ឬសីតុណ្ហភាពភេសជ្ជៈ|Chất lượng hoặc nhiệt độ đồ uống|ຄຸນນະພາບ ຫຼື ອຸນຫະພູມເຄື່ອງດື່ມ
Missing cup|គ្មានកែវ|Thiếu cốc|ບໍ່ມີຈອກ
Out of ingredients|អស់គ្រឿងផ្សំ|Hết nguyên liệu|ສ່ວນປະສົມໝົດ
No ice dispensed|ទឹកកកមិនចេញ|Máy không ra đá|ນ້ຳກ້ອນບໍ່ອອກ
Wrong amount of ice|បរិមាណទឹកកកមិនត្រឹមត្រូវ|Lượng đá không đúng|ປະລິມານນ້ຳກ້ອນບໍ່ຖືກຕ້ອງ
Ice quality|គុណភាពទឹកកក|Chất lượng đá|ຄຸນນະພາບນ້ຳກ້ອນ
Cycle did not start|ម៉ាស៊ីនមិនចាប់ផ្ដើម|Máy không bắt đầu chu trình|ເຄື່ອງບໍ່ເລີ່ມເຮັດວຽກ
Cycle stopped early|ម៉ាស៊ីនឈប់មុនពេលកំណត់|Máy dừng giữa chừng|ເຄື່ອງຢຸດກ່ອນເວລາ
Door will not open|ទ្វារបើកមិនរួច|Không mở được cửa|ເປີດປະຕູບໍ່ໄດ້
Clothes still wet|ខោអាវនៅសើម|Quần áo vẫn ướt|ເສື້ອຜ້າຍັງປຽກ
Charging will not start|សាកថ្មមិនចូល|Không bắt đầu sạc được|ເລີ່ມສາກໄຟບໍ່ໄດ້
Charging interrupted|ការសាកថ្មបានផ្អាក|Sạc bị gián đoạn|ການສາກໄຟຂາດຕອນ
Cable or connector damaged|ខ្សែ ឬក្បាលសាកខូច|Cáp hoặc đầu sạc bị hỏng|ສາຍ ຫຼື ຫົວສາກເສຍ
Charging space blocked|កន្លែងសាកថ្មត្រូវបានរាំងស្ទះ|Vị trí sạc bị chặn|ບ່ອນສາກໄຟຖືກກີດຂວາງ
Wrong item dispensed|ទំនិញចេញខុស|Máy trả sai sản phẩm|ໄດ້ສິນຄ້າຜິດ
Damaged or expired item|ទំនិញខូច ឬផុតកំណត់|Sản phẩm hỏng hoặc hết hạn|ສິນຄ້າເສຍ ຫຼື ໝົດອາຍຸ
Incorrect price or stock|តម្លៃ ឬស្តុកមិនត្រឹមត្រូវ|Sai giá hoặc tồn kho|ລາຄາ ຫຼື ຈຳນວນສິນຄ້າບໍ່ຖືກຕ້ອງ
Product information|ព័ត៌មានផលិតផល|Thông tin sản phẩm|ຂໍ້ມູນສິນຄ້າ
Product quality|គុណភាពផលិតផល|Chất lượng sản phẩm|ຄຸນນະພາບສິນຄ້າ
Customer service|សេវាអតិថិជន|Dịch vụ khách hàng|ການບໍລິການລູກຄ້າ
Delivery issue|បញ្ហាដឹកជញ្ជូន|Vấn đề giao hàng|ບັນຫາການຈັດສົ່ງ
Wrong or missing items|ទំនិញខុស ឬខ្វះ|Sai hoặc thiếu sản phẩm|ສິນຄ້າຜິດ ຫຼື ບໍ່ຄົບ
Refund request|ស្នើសុំប្រាក់វិញ|Yêu cầu hoàn tiền|ຂໍເງິນຄືນ
Machine unresponsive|ម៉ាស៊ីនមិនឆ្លើយតប|Máy không phản hồi|ເຄື່ອງບໍ່ຕອບສະໜອງ
Wrong location|ទីតាំងមិនត្រឹមត្រូវ|Vị trí không đúng|ສະຖານທີ່ບໍ່ຖືກຕ້ອງ
Needs cleaning|ត្រូវការសម្អាត|Cần vệ sinh|ຕ້ອງທຳຄວາມສະອາດ
Other|ផ្សេងៗ|Khác|ອື່ນໆ
Machine operator|អ្នកគ្រប់គ្រងម៉ាស៊ីន|Đơn vị vận hành máy|ຜູ້ດູແລເຄື່ອງ
Market operator|អ្នកគ្រប់គ្រងផ្សារ|Đơn vị vận hành chợ|ຜູ້ດູແລຕະຫຼາດ
Topic|ប្រធានបទ|Chủ đề|ຫົວຂໍ້
Choose a topic|ជ្រើសរើសប្រធានបទ|Chọn chủ đề|ເລືອກຫົວຂໍ້
Message (optional)|សារ (មិនបាច់បំពេញក៏បាន)|Tin nhắn (không bắt buộc)|ຂໍ້ຄວາມ (ບໍ່ບັງຄັບ)
Message|សារ|Tin nhắn|ຂໍ້ຄວາມ
What happened?|តើមានអ្វីកើតឡើង?|Đã xảy ra chuyện gì?|ເກີດຫຍັງຂຶ້ນ?
Send report|ផ្ញើរបាយការណ៍|Gửi báo cáo|ສົ່ງລາຍງານ
Add one photo (optional)|បន្ថែមរូបមួយ (ស្រេចចិត្ត)|Thêm một ảnh (không bắt buộc)|ເພີ່ມໜຶ່ງຮູບ (ບໍ່ບັງຄັບ)
Attached photo|រូបភាពភ្ជាប់|Ảnh đính kèm|ຮູບທີ່ແນບ
Preparing photo…|កំពុងរៀបចំរូបភាព…|Đang xử lý ảnh…|ກຳລັງກຽມຮູບ…
Describe the issue in 1–500 characters.|សូមពណ៌នាបញ្ហាពី ១ ដល់ ៥០០ តួអក្សរ។|Mô tả sự cố trong 1–500 ký tự.|ກະລຸນາອະທິບາຍບັນຫາ 1–500 ຕົວອັກສອນ.
Reopen the report and try again.|សូមបើករបាយការណ៍ឡើងវិញ ហើយព្យាយាមម្ដងទៀត។|Mở lại báo cáo và thử lại.|ເປີດລາຍງານໃໝ່ແລ້ວລອງອີກຄັ້ງ.
Report not saved. Free up space or remove the photo and try again.|មិនអាចរក្សាទុករបាយការណ៍បានទេ។ សូមបង្កើនទំហំទំនេរ ឬដករូបចេញ ហើយព្យាយាមម្ដងទៀត។|Chưa lưu được báo cáo. Hãy giải phóng dung lượng hoặc xóa ảnh rồi thử lại.|ບັນທຶກລາຍງານບໍ່ໄດ້. ເພີ່ມພື້ນທີ່ວ່າງ ຫຼື ລຶບຮູບແລ້ວລອງອີກຄັ້ງ.
Open in SAAT Business|បើកក្នុង SAAT Business|Mở trong SAAT Business|ເປີດໃນ SAAT Business
Allow pop-ups to open the Business demo.|អនុញ្ញាតបង្អួចលេចឡើង ដើម្បីបើកកម្មវិធីសាកល្បង។|Cho phép cửa sổ bật lên để mở bản demo.|ອະນຸຍາດໜ້າຕ່າງປັອບອັບເພື່ອເປີດສາທິດ.
Could not copy the report to Business. Try again.|មិនអាចចម្លងរបាយការណ៍បានទេ។ សូមព្យាយាមម្ដងទៀត។|Không thể sao chép phản ánh. Vui lòng thử lại.|ສຳເນົາລາຍງານບໍ່ໄດ້. ລອງໃໝ່.
Report sent|បានផ្ញើរបាយការណ៍|Đã gửi báo cáo|ສົ່ງລາຍງານແລ້ວ
Thank you!|សូមអរគុណ!|Cảm ơn bạn!|ຂອບໃຈ!
Your report was sent to the operator’s demo inbox.|បានផ្ញើរបាយការណ៍របស់អ្នកទៅប្រអប់សារសាកល្បងរបស់អ្នកគ្រប់គ្រងហើយ។|Báo cáo đã được gửi đến hộp thư thử nghiệm của đơn vị vận hành.|ສົ່ງລາຍງານຂອງທ່ານໄປທີ່ກ່ອງຂໍ້ຄວາມສາທິດຂອງຜູ້ດູແລແລ້ວ.
View report|មើលរបាយការណ៍|Xem báo cáo|ເບິ່ງລາຍງານ
Bottled water|ទឹកដប|Nước đóng chai|ນ້ຳດື່ມບັນຈຸຂວດ
Still water|ទឹកសុទ្ធគ្មានហ្គាស|Nước không ga|ນ້ຳດື່ມບໍ່ອັດລົມ
Cola|កូឡា|Cola|ໂຄລາ
Sparkling cola|កូឡាមានហ្គាស|Nước ngọt cola có ga|ນ້ຳອັດລົມໂຄລາ
Orange juice|ទឹកក្រូច|Nước cam|ນ້ຳໝາກກ້ຽງ
Orange juice with pulp|ទឹកក្រូចមានសាច់ក្រូច|Nước cam có tép|ນ້ຳໝາກກ້ຽງມີເນື້ອ
Lemon soda|សូដាក្រូចឆ្មា|Soda chanh|ໂຊດາໝາກນາວ
Sparkling lemon drink|ភេសជ្ជៈក្រូចឆ្មាមានហ្គាស|Nước chanh có ga|ນ້ຳໝາກນາວອັດລົມ
Latte|កាហ្វេឡាតេ|Latte|ລາເຕ້
Coffee with milk|កាហ្វេទឹកដោះគោ|Cà phê sữa|ກາເຟນົມ
Milk|ទឹកដោះគោ|Sữa|ນົມ
Whole milk|ទឹកដោះគោពេញជាតិខ្លាញ់|Sữa nguyên kem|ນົມສົດເຕັມໄຂມັນ
Strawberry milk|ទឹកដោះគោស្ត្របឺរី|Sữa dâu|ນົມສະຕໍເບີຣີ
Milk with strawberry flavor|ទឹកដោះគោរសជាតិស្ត្របឺរី|Sữa hương dâu tây|ນົມລົດສະຕໍເບີຣີ
Coconut water|ទឹកដូង|Nước dừa|ນ້ຳໝາກພ້າວ
Young coconut water|ទឹកដូងខ្ចី|Nước dừa non|ນ້ຳໝາກພ້າວອ່ອນ
Peach iced tea|តែទឹកកកផ្លែប៉េស|Trà đào lạnh|ຊາໝາກພີດເຢັນ
Black tea with peach|តែខ្មៅរសជាតិផ្លែប៉េស|Trà đen vị đào|ຊາດຳລົດໝາກພີດ
Cold brew|កាហ្វេឆុងត្រជាក់|Cà phê ủ lạnh|ກາເຟສະກັດເຢັນ
Unsweetened black coffee|កាហ្វេខ្មៅគ្មានស្ករ|Cà phê đen không đường|ກາເຟດຳບໍ່ໃສ່ນ້ຳຕານ
Popcorn|ពោតលីង|Bắp rang|ສາລີຄົ່ວ
Salted popcorn|ពោតលីងដាក់អំបិល|Bắp rang muối|ສາລີຄົ່ວໃສ່ເກືອ
Corn chips|នំពោត|Bánh ngô|ຂະໜົມສາລີ
Spicy corn chips|នំពោតរសជាតិហឹរ|Bánh ngô cay|ຂະໜົມສາລີລົດເຜັດ
Dried mango|ស្វាយក្រៀម|Xoài sấy|ໝາກມ່ວງແຫ້ງ
Dried mango slices|ចំណិតស្វាយសម្ងួត|Xoài sấy lát|ໝາກມ່ວງແຫ້ງເປັນປ່ຽງ
Gummy candy|ស្ករគ្រាប់ទន់|Kẹo dẻo|ເຂົ້າໜົມໜຽວ
Fruit gummies|ស្ករគ្រាប់ទន់រសជាតិផ្លែឈើ|Kẹo dẻo trái cây|ເຂົ້າໜົມໜຽວລົດໝາກໄມ້
Chocolate cookies|ខូគីសូកូឡា|Bánh quy sô cô la|ຄຸກກີ້ຊັອກໂກແລັດ
Cookies with chocolate chips|ខូគីមានគ្រាប់សូកូឡា|Bánh quy nhân hạt sô cô la|ຄຸກກີ້ໃສ່ຊິ້ນຊັອກໂກແລັດ
Instant noodles|មីកញ្ចប់|Mì ăn liền|ໝີ່ສຳເລັດຮູບ
Add hot water before eating.|ចាក់ទឹកក្តៅមុនពេលញ៉ាំ។|Thêm nước nóng trước khi ăn.|ຕື່ມນ້ຳຮ້ອນກ່ອນກິນ.
Seaweed|សារាយសមុទ្រ|Rong biển|ສາຫຼ່າຍທະເລ
Roasted seaweed sheets|សារាយសមុទ្រអាំងជាបន្ទះ|Rong biển nướng dạng lá|ສາຫຼ່າຍທະເລອົບແຜ່ນ
Peanuts|សណ្ដែកដី|Đậu phộng|ຖົ່ວດິນ
Salted roasted peanuts|សណ្ដែកដីលីងដាក់អំបិល|Đậu phộng rang muối|ຖົ່ວດິນຄົ່ວເກືອ
Butter cake|នំខេកប៊ឺ|Bánh bơ|ເຄັກເນີຍ
Soft vanilla cake|នំខេកវ៉ានីឡាទន់|Bánh vani mềm|ເຄັກວານິລານຸ່ມ
Croissant|នំក្រ័រសង់|Bánh sừng bò|ຄົວຊອງ
Flaky butter pastry|នំប៊ឺស្រទាប់ស្រួយ|Bánh bơ ngàn lớp|ເຂົ້າໜົມເນີຍຫຼາຍຊັ້ນ
Menu|មុខទំនិញ|Danh sách sản phẩm|ລາຍການສິນຄ້າ
Availability|ស្ថានភាពស្តុក|Tình trạng hàng|ສະຖານະສິນຄ້າ
Sold out|អស់ស្តុក|Hết hàng|ໝົດແລ້ວ
Unavailable|មិនអាចប្រើបាន|Không khả dụng|ບໍ່ພ້ອມໃຊ້
Availability unknown|មិនដឹងថាអាចប្រើបានឬអត់|Chưa rõ khả năng sử dụng|ບໍ່ຮູ້ວ່າພ້ອມໃຊ້ຫຼືບໍ່
Stock unknown|មិនដឹងចំនួនស្តុក|Chưa rõ tồn kho|ບໍ່ຮູ້ຈຳນວນສິນຄ້າ
Filter replacement in progress|កំពុងប្តូរតម្រងទឹក|Đang thay lõi lọc|ກຳລັງປ່ຽນໄສ້ກອງນ້ຳ
Out of coffee beans|អស់គ្រាប់កាហ្វេ|Hết hạt cà phê|ເມັດກາເຟໝົດ
Out of ice|អស់ទឹកកក|Hết đá|ນ້ຳກ້ອນໝົດ
All machines in use|ម៉ាស៊ីនទាំងអស់កំពុងប្រើប្រាស់|Tất cả máy đang được sử dụng|ທຸກເຄື່ອງກຳລັງຖືກໃຊ້ງານ
All chargers in use|ឧបករណ៍សាកទាំងអស់កំពុងប្រើប្រាស់|Tất cả trụ sạc đang được sử dụng|ທຸກຈຸດສາກກຳລັງຖືກໃຊ້ງານ
Restocking in progress|កំពុងបំពេញទំនិញ|Đang bổ sung hàng|ກຳລັງຕື່ມສິນຄ້າ
All products sold out|ទំនិញទាំងអស់អស់ស្តុក|Tất cả sản phẩm đã hết hàng|ສິນຄ້າໝົດທຸກລາຍການ
No products available|គ្មានទំនិញសម្រាប់លក់|Không có sản phẩm để bán|ບໍ່ມີສິນຄ້າສຳລັບຂາຍ
In stock|មានស្តុក|Còn hàng|ມີສິນຄ້າ
Slot|លេខ|Ô|ຊ່ອງ
Price unavailable|មិនមានតម្លៃ|Chưa có giá|ຍັງບໍ່ມີລາຄາ
No products to show|មិនមានទំនិញបង្ហាញទេ|Không có sản phẩm để hiển thị|ບໍ່ມີສິນຄ້າສະແດງ
Cooling on|ប្រព័ន្ធត្រជាក់បានបើក|Đang làm lạnh|ກຳລັງເຮັດຄວາມເຢັນ
Cooling off|ប្រព័ន្ធត្រជាក់បានបិទ|Đã tắt làm lạnh|ປິດຄວາມເຢັນແລ້ວ
Cooling status unavailable|មិនមានព័ត៌មានអំពីប្រព័ន្ធត្រជាក់|Chưa rõ trạng thái làm lạnh|ບໍ່ຮູ້ສະຖານະຄວາມເຢັນ
Simulated|ទិន្នន័យសាកល្បង|Mô phỏng|ຈຳລອງ
Buy|ទិញ|Mua|ຊື້
Buy now|ទិញឥឡូវនេះ|Mua ngay|ຊື້ດຽວນີ້
Edit quantity|កែចំនួន|Sửa số lượng|ແກ້ໄຂຈຳນວນ
Simulate card tap|សាកល្បងប៉ះកាត|Mô phỏng chạm thẻ|ຈຳລອງການແຕະບັດ
Back to menu|ត្រឡប់ទៅបញ្ជីទំនិញ|Quay lại danh sách sản phẩm|ກັບໄປລາຍການສິນຄ້າ
Collect your items from the tray.|សូមយកទំនិញរបស់អ្នកពីថាសទទួលទំនិញ។|Hãy lấy sản phẩm từ khay nhận hàng.|ກະລຸນາຮັບສິນຄ້າຈາກຖາດຮັບສິນຄ້າ.
The menu changed. Choose your item again.|បញ្ជីទំនិញបានផ្លាស់ប្ដូរ។ សូមជ្រើសរើសទំនិញម្ដងទៀត។|Danh sách sản phẩm đã thay đổi. Vui lòng chọn lại.|ລາຍການສິນຄ້າປ່ຽນແລ້ວ. ກະລຸນາເລືອກສິນຄ້າອີກຄັ້ງ.
Choose another item from the menu.|សូមជ្រើសរើសទំនិញផ្សេងពីបញ្ជី។|Hãy chọn sản phẩm khác trong danh sách.|ກະລຸນາເລືອກສິນຄ້າອື່ນໃນລາຍການ.
Stock is unavailable while this machine is offline.|មិនអាចពិនិត្យស្តុកបានទេ ពេលម៉ាស៊ីននេះក្រៅបណ្ដាញ។|Không thể kiểm tra tồn kho khi máy ngoại tuyến.|ບໍ່ສາມາດກວດສອບສິນຄ້າໄດ້ເມື່ອຕູ້ອອບລາຍ.
Potato chips|ដំឡូងបារាំងបំពង|Khoai tây lát|ມັນຝຣັ່ງທອດ
Green tea|តែបៃតង|Trà xanh|ຊາຂຽວ
Cashew nuts|គ្រាប់ស្វាយចន្ទី|Hạt điều|ໝາກມ່ວງຫິມະພານ
Chocolate wafer|នំវ៉េហ្វឺរសូកូឡា|Bánh xốp sô cô la|ເວເຟີຊັອກໂກແລັດ
Granola bar|នំគ្រាប់ធញ្ញជាតិ|Thanh ngũ cốc|ທັນຍາພືດອັດແທ່ງ
Rice crackers|នំអង្ករស្រួយ|Bánh gạo giòn|ເຂົ້າແຕນ
Thin, crispy potato slices with a pinch of sea salt.|ដំឡូងបារាំងបន្ទះស្តើងស្រួយ រោយអំបិលសមុទ្របន្តិច។|Khoai tây lát mỏng giòn, rắc một chút muối biển.|ມັນຝຣັ່ງແຜ່ນບາງກອບ ໂຮຍເກືອທະເລເລັກນ້ອຍ.
Lightly sweetened green tea in a resealable bottle.|តែបៃតងផ្អែមតិច ក្នុងដបអាចបិទគម្របវិញបាន។|Trà xanh ít đường trong chai có nắp vặn.|ຊາຂຽວຫວານໜ້ອຍໃນຂວດທີ່ປິດຝາຄືນໄດ້.
Roasted cashews with a light coating of salt.|គ្រាប់ស្វាយចន្ទីលីង រោយអំបិលបន្តិច។|Hạt điều rang phủ một lớp muối mỏng.|ໝາກມ່ວງຫິມະພານອົບໃສ່ເກືອເລັກນ້ອຍ.
Crisp wafer layers with a cocoa filling and chocolate coating.|នំវ៉េហ្វឺរស្រួយច្រើនស្រទាប់ ស្នូលកាកាវ ស្រោបសូកូឡា។|Bánh xốp nhiều lớp giòn, nhân ca cao và phủ sô cô la.|ເວເຟີກອບຫຼາຍຊັ້ນ ໄສ້ໂກໂກ້ ເຄືອບຊັອກໂກແລັດ.
A chewy oat bar with raisins and honey.|នំស្រូវអូតទន់ស្វិត លាយទំពាំងបាយជូរក្រៀម និងទឹកឃ្មុំ។|Thanh yến mạch dẻo với nho khô và mật ong.|ເຂົ້າໂອດອັດແທ່ງແບບນຸ່ມ ມີໝາກອະງຸ່ນແຫ້ງ ແລະ ນ້ຳເຜິ້ງ.
Crunchy, lightly salted crackers made from puffed rice.|នំអង្ករស្រួយ ធ្វើពីអង្ករបំពង លាយអំបិលបន្តិច។|Bánh giòn làm từ gạo nổ, thêm chút muối.|ເຂົ້າແຕນກອບເຮັດຈາກເຂົ້າພອງ ໃສ່ເກືອເລັກນ້ອຍ.
EV charging|សាករថយន្តអគ្គិសនី|Sạc xe điện|ສາກລົດໄຟຟ້າ
Water|ទឹក|Nước|ນ້ຳ
Coffee|កាហ្វេ|Cà phê|ກາເຟ
Ice|ទឹកកក|Đá|ນ້ຳກ້ອນ
Laundry|បោកខោអាវ|Giặt ủi|ຊັກເຄື່ອງ
Snacks|អាហារសម្រន់|Ăn nhẹ|ອາຫານຫວ່າງ
Food|អាហារ|Thực phẩm|ອາຫານ
Household|សម្ភារៈផ្ទះ|Gia dụng|ເຄື່ອງໃຊ້ໃນເຮືອນ
All|ទាំងអស់|Tất cả|ທັງໝົດ
cup|កែវ|ly|ຈອກ
cycle|ដង|lượt|ຮອບ
item|មុខ|món|ຊິ້ນ
Market entrance|ច្រកចូលផ្សារ|Cổng chợ|ທາງເຂົ້າຕະຫຼາດ
City plaza|ទីលានក្រុង|Quảng trường|ລານເມືອງ
Community park|សួនសហគមន៍|Công viên cộng đồng|ສວນຊຸມຊົນ
North arcade|អគារខាងជើង|Dãy phía bắc|ອາຄານທາງເໜືອ
Library|បណ្ណាល័យ|Thư viện|ຫໍສະໝຸດ
Parking lot|ចំណតរថយន្ត|Bãi đỗ xe|ບ່ອນຈອດລົດ
South gate|ទ្វារខាងត្បូង|Cổng nam|ປະຕູໃຕ້
Available|អាចប្រើបាន|Sẵn sàng|ພ້ອມໃຊ້
Sample map|ផែនទីគំរូ|Bản đồ mẫu|ແຜນທີ່ຕົວຢ່າງ
Search vending locations|ស្វែងរកទីតាំងម៉ាស៊ីនលក់|Tìm vị trí máy bán hàng|ຊອກຫາຕູ້ຂາຍ
Search|ស្វែងរក|Tìm kiếm|ຄົ້ນຫາ
No machines match your search.|រកមិនឃើញម៉ាស៊ីន។|Không tìm thấy máy phù hợp.|ບໍ່ພົບຕູ້ທີ່ຄົ້ນຫາ.
Clear filters|សម្អាតតម្រង|Xóa bộ lọc|ລ້າງຕົວກອງ
Machine details|ព័ត៌មានម៉ាស៊ីន|Chi tiết máy|ລາຍລະອຽດຕູ້
Out of service|ផ្អាកដំណើរការ|Tạm ngưng|ຢຸດໃຫ້ບໍລິການ
Open 24 hours|បើក ២៤ ម៉ោង|Mở 24 giờ|ເປີດ 24 ຊົ່ວໂມງ
from your sample location|ពីទីតាំងគំរូ|từ vị trí mẫu|ຈາກທີ່ຕັ້ງຕົວຢ່າງ
Remove from saved|លុបពីបញ្ជីរក្សាទុក|Bỏ lưu|ລຶບຈາກລາຍການບັນທຶກ
Save place|រក្សាទុកទីតាំង|Lưu địa điểm|ບັນທຶກສະຖານທີ່
Browse nearby|រកមើលនៅជិត|Xem quanh đây|ເບິ່ງໃກ້ຄຽງ
Illustrative route only. Locations and prices are examples.|ផ្លូវ ទីតាំង និងតម្លៃគ្រាន់តែជាគំរូ។|Tuyến đường, vị trí và giá chỉ để minh họa.|ເສັ້ນທາງ ທີ່ຕັ້ງ ແລະ ລາຄາເປັນພຽງຕົວຢ່າງ.
No saved places yet.|មិនទាន់មានទីតាំងបានរក្សាទុក។|Chưa lưu địa điểm nào.|ຍັງບໍ່ມີສະຖານທີ່ບັນທຶກ.
Find a machine|រកម៉ាស៊ីន|Tìm máy|ຊອກຫາຕູ້
Coffee beans|គ្រាប់កាហ្វេ|Cà phê hạt|ເມັດກາເຟ
Laundry liquid|ទឹកសាប៊ូបោកខោអាវ|Nước giặt|ນ້ຳຢາຊັກເຄື່ອງ
Home tool kit|ប្រអប់ឧបករណ៍|Bộ dụng cụ|ຊຸດເຄື່ອງມື
Cleaning spray|ទឹកបាញ់សម្អាត|Chai xịt vệ sinh|ສະເປທຳຄວາມສະອາດ
A compact filter housing for a home water line. Includes a replaceable cartridge.|តម្រងទឹកសម្រាប់ផ្ទះ មានស្នូលអាចប្ដូរបាន។|Bộ lọc nhỏ gọn cho đường nước gia đình, kèm lõi thay được.|ຊຸດຕອງນ້ຳໃນເຮືອນ ພ້ອມໄສ້ຕອງປ່ຽນໄດ້.
A 500 g bag of whole beans with a balanced, medium roast.|កាហ្វេគ្រាប់លីងកម្រិតមធ្យម ៥០០ ក្រាម។|Gói 500 g cà phê nguyên hạt rang vừa, hương vị cân bằng.|ເມັດກາເຟຂົ້ວປານກາງ 500 ກຣາມ.
One litre of concentrated, low-foam laundry detergent.|សាប៊ូបោកខោអាវខាប់ ពពុះតិច ១ លីត្រ។|Một lít nước giặt đậm đặc ít bọt.|ນ້ຳຢາຊັກເຄື່ອງເຂັ້ມຂຸ້ນ ຟອງໜ້ອຍ 1 ລິດ.
A compact tracker for your own scooter or car. Pair it in Devices to see trips and battery level.|ឧបករណ៍តាមដានម៉ូតូ ឬឡាន។ ភ្ជាប់ក្នុងផ្នែកឧបករណ៍ដើម្បីមើលដំណើរ និងថ្ម។|Bộ định vị cho xe máy hoặc ô tô. Ghép nối trong Thiết bị để xem hành trình và pin.|GPS ສຳລັບລົດຈັກ ຫຼື ລົດໃຫຍ່. ຈັບຄູ່ໃນອຸປະກອນເພື່ອເບິ່ງເສັ້ນທາງ ແລະ ແບັດ.
A connected lock for your front door with an activity log and battery alerts.|សោទ្វារមុខមានកំណត់ហេតុ និងការរំឭកថ្ម។|Khóa cửa trước có nhật ký hoạt động và cảnh báo pin.|ກະແຈປະຕູໜ້າ ມີບັນທຶກ ແລະ ແຈ້ງເຕືອນແບັດ.
A portable case with a driver, bits and pliers for home repairs.|ប្រអប់មានទួណឺវីស ក្បាលវីស និងដង្កាប់សម្រាប់ជួសជុលក្នុងផ្ទះ។|Hộp dụng cụ cầm tay gồm tua vít, đầu vít và kìm dùng trong nhà.|ກ່ອງເຄື່ອງມືພ້ອມໄຂຄວງ ຫົວໄຂຄວງ ແລະ ຄີມສ້ອມແປງເຮືອນ.
A 500 ml refillable spray bottle for washable surfaces.|ដបបាញ់ចំណុះ ៥០០ មល អាចបំពេញឡើងវិញ សម្រាប់ផ្ទៃដែលលាងបាន។|Bình xịt 500 ml có thể châm lại cho bề mặt rửa được.|ຂວດສີດ 500 ມລ ເຕີມໄດ້ ສຳລັບພື້ນຜິວທີ່ລ້າງໄດ້.
Track energy use and switch a connected appliance on or off.|តាមដានអគ្គិសនី និងបើកបិទគ្រឿងប្រើប្រាស់។|Theo dõi điện năng và bật tắt thiết bị được kết nối.|ຕິດຕາມໄຟຟ້າ ແລະ ເປີດປິດເຄື່ອງທີ່ຕໍ່ໄວ້.
Search SAAT Market|ស្វែងរកក្នុងផ្សារ SAAT|Tìm trong chợ SAAT|ຄົ້ນຫາໃນຕະຫຼາດ SAAT
No matching goods.|រកមិនឃើញទំនិញ។|Không tìm thấy sản phẩm.|ບໍ່ພົບສິນຄ້າ.
Product details|ព័ត៌មានទំនិញ|Chi tiết sản phẩm|ລາຍລະອຽດສິນຄ້າ
Quantity|ចំនួន|Số lượng|ຈຳນວນ
Increase quantity|បង្កើនចំនួន|Tăng số lượng|ເພີ່ມຈຳນວນ
Decrease quantity|បន្ថយចំនួន|Giảm số lượng|ຫຼຸດຈຳນວນ
Maximum 99 per item.|អតិបរមា ៩៩ ក្នុងមួយមុខ។|Tối đa 99 mỗi loại.|ສູງສຸດ 99 ຕໍ່ລາຍການ.
Add to cart|ដាក់ក្នុងកន្ត្រក|Thêm vào giỏ|ເພີ່ມໃສ່ກະຕ່າ
added to cart|បានដាក់ក្នុងកន្ត្រក|đã thêm vào giỏ|ເພີ່ມໃສ່ກະຕ່າແລ້ວ
My cart|កន្ត្រករបស់ខ្ញុំ|Giỏ hàng của tôi|ກະຕ່າຂອງຂ້ອຍ
Cart|កន្ត្រក|Giỏ hàng|ກະຕ່າ
Total|សរុប|Tổng cộng|ລວມ
Checkout|បញ្ជាទិញ|Thanh toán|ສັ່ງຊື້
Continue shopping|បន្តទិញ|Tiếp tục mua|ຊື້ຕໍ່
Your cart is empty.|កន្ត្រកទទេ។|Giỏ hàng trống.|ກະຕ່າຫວ່າງ.
Browse products|មើលទំនិញ|Xem sản phẩm|ເບິ່ງສິນຄ້າ
Delivery area|តំបន់ដឹកជញ្ជូន|Khu vực giao hàng|ເຂດຈັດສົ່ງ
Sample address|អាសយដ្ឋានគំរូ|Địa chỉ mẫu|ທີ່ຢູ່ຕົວຢ່າງ
Demo phone|លេខទូរសព្ទគំរូ|Số điện thoại mẫu|ເບີໂທຕົວຢ່າງ
Free demo delivery · Use fictional details only.|ដឹកជញ្ជូនសាកល្បងឥតគិតថ្លៃ។ ប្រើតែព័ត៌មានគំរូ។|Miễn phí giao hàng thử. Chỉ dùng dữ liệu mẫu.|ທົດລອງສົ່ງຟຣີ. ໃຊ້ຂໍ້ມູນຕົວຢ່າງເທົ່ານັ້ນ.
Add a delivery address.|បញ្ចូលអាសយដ្ឋានដឹកជញ្ជូន។|Nhập địa chỉ giao hàng.|ໃສ່ທີ່ຢູ່ຈັດສົ່ງ.
Review payment|ពិនិត្យការទូទាត់|Kiểm tra thanh toán|ກວດການຈ່າຍເງິນ
Payment|ការទូទាត់|Thanh toán|ການຈ່າຍເງິນ
Simulation|សាកល្បង|Mô phỏng|ຈຳລອງ
No money will move. This is a sample QR.|គ្មានការផ្ទេរប្រាក់ពិតទេ។ នេះជា QR គំរូ។|Không chuyển tiền thật. Đây là QR mẫu.|ບໍ່ໂອນເງິນແທ້. ນີ້ແມ່ນ QR ຕົວຢ່າງ.
Simulate successful payment|សាកទូទាត់ជោគជ័យ|Mô phỏng thanh toán thành công|ຈຳລອງການຈ່າຍສຳເລັດ
Cancel payment|បោះបង់ការទូទាត់|Hủy thanh toán|ຍົກເລີກຈ່າຍ
Payment cancelled. Cart kept.|បានបោះបង់ការទូទាត់។ ទំនិញនៅក្នុងកន្ត្រកដដែល។|Đã hủy thanh toán và giữ giỏ hàng.|ຍົກເລີກຈ່າຍແລ້ວ. ສິນຄ້າຍັງຢູ່ໃນກະຕ່າ.
View orders|មើលការបញ្ជាទិញ|Xem đơn hàng|ເບິ່ງຄຳສັ່ງຊື້
Order details|ព័ត៌មានបញ្ជាទិញ|Chi tiết đơn hàng|ລາຍລະອຽດຄຳສັ່ງຊື້
No orders yet.|មិនទាន់មានការបញ្ជាទិញ។|Chưa có đơn hàng.|ຍັງບໍ່ມີຄຳສັ່ງຊື້.
Explore Market|ចូលផ្សារ|Khám phá chợ|ເບິ່ງຕະຫຼາດ
Delivery status|ស្ថានភាពដឹកជញ្ជូន|Trạng thái giao hàng|ສະຖານະຈັດສົ່ງ
Paid|បានទូទាត់|Đã thanh toán|ຈ່າຍແລ້ວ
Order paid|បានទូទាត់ការបញ្ជាទិញ|Đã thanh toán đơn|ຈ່າຍຄ່າສິນຄ້າແລ້ວ
Packed|បានវេចខ្ចប់|Đã đóng gói|ຫຸ້ມຫໍ່ແລ້ວ
Out for delivery|កំពុងដឹក|Đang giao|ກຳລັງສົ່ງ
Delivered|បានដឹកដល់|Đã giao|ສົ່ງແລ້ວ
Simulate next update|សាកល្បងជំហានបន្ទាប់|Mô phỏng bước tiếp|ຈຳລອງຂັ້ນຕໍ່ໄປ
Register a device|ចុះឈ្មោះឧបករណ៍|Đăng ký thiết bị|ລົງທະບຽນອຸປະກອນ
Sign in|ចូលគណនី|Đăng nhập|ເຂົ້າລະບົບ
Create account|បង្កើតគណនី|Tạo tài khoản|ສ້າງບັນຊີ
Forgot password|ភ្លេចពាក្យសម្ងាត់|Quên mật khẩu|ລືມລະຫັດຜ່ານ
Forgot password?|ភ្លេចពាក្យសម្ងាត់?|Quên mật khẩu?|ລືມລະຫັດຜ່ານ?
Verify phone|ផ្ទៀងផ្ទាត់ទូរសព្ទ|Xác minh số điện thoại|ຢືນຢັນເບີໂທ
Set new password|កំណត់ពាក្យសម្ងាត់ថ្មី|Đặt mật khẩu mới|ຕັ້ງລະຫັດຜ່ານໃໝ່
At least 6 characters|យ៉ាងតិច ៦ តួ|Ít nhất 6 ký tự|ຢ່າງໜ້ອຍ 6 ຕົວ
Show password|បង្ហាញពាក្យសម្ងាត់|Hiện mật khẩu|ສະແດງລະຫັດຜ່ານ
I accept the|ខ្ញុំយល់ព្រមតាម|Tôi đồng ý với|ຂ້ອຍຍອມຮັບ
Terms|លក្ខខណ្ឌ|Điều khoản|ເງື່ອນໄຂ
and|និង|và|ແລະ
Privacy Policy|គោលការណ៍ឯកជនភាព|Chính sách bảo mật|ນະໂຍບາຍຄວາມເປັນສ່ວນຕົວ
Mobile number|លេខទូរសព្ទ|Số điện thoại|ເບີໂທລະສັບ
Demo SMS code|លេខកូដ SMS គំរូ|Mã SMS mẫu|ລະຫັດ SMS ຕົວຢ່າງ
Six digit code|លេខកូដ ៦ ខ្ទង់|Mã 6 chữ số|ລະຫັດ 6 ຕົວ
Verify|ផ្ទៀងផ្ទាត់|Xác minh|ຢືນຢັນ
Resend code|ផ្ញើកូដម្ដងទៀត|Gửi lại mã|ສົ່ງລະຫັດຄືນ
New password|ពាក្យសម្ងាត់ថ្មី|Mật khẩu mới|ລະຫັດຜ່ານໃໝ່
Password|ពាក្យសម្ងាត់|Mật khẩu|ລະຫັດຜ່ານ
Confirm password|បញ្ជាក់ពាក្យសម្ងាត់|Xác nhận mật khẩu|ຢືນຢັນລະຫັດຜ່ານ
Save password|រក្សាទុកពាក្យសម្ងាត់|Lưu mật khẩu|ບັນທຶກລະຫັດຜ່ານ
Send verification code|ផ្ញើលេខកូដផ្ទៀងផ្ទាត់|Gửi mã xác minh|ສົ່ງລະຫັດຢືນຢັນ
Use fictional data. Accounts last until this page reloads.|ប្រើព័ត៌មានគំរូ។ គណនីមានសុពលភាពរហូតដល់ផ្ទុកទំព័រឡើងវិញ។|Dùng thông tin giả lập. Tài khoản chỉ tồn tại đến khi tải lại trang.|ໃຊ້ຂໍ້ມູນຕົວຢ່າງ. ບັນຊີຈະຢູ່ຈົນກວ່າໂຫຼດໜ້າໃໝ່.
Sample phone|លេខទូរសព្ទគំរូ|Số mẫu|ເບີໂທຕົວຢ່າງ
Try demo|សាកល្បង|Dùng thử|ລອງໃຊ້
Back to sign in|ត្រឡប់ទៅទំព័រចូល|Quay lại đăng nhập|ກັບໄປເຂົ້າລະບົບ
Code expired. Request another code.|កូដផុតកំណត់។ សូមស្នើកូដថ្មី។|Mã hết hạn. Hãy yêu cầu mã mới.|ລະຫັດໝົດອາຍຸ. ຂໍລະຫັດໃໝ່.
Wrong code.|កូដមិនត្រឹមត្រូវ។|Sai mã.|ລະຫັດບໍ່ຖືກ.
tries left.|ដងទៀត។|lần thử còn lại.|ຄັ້ງທີ່ເຫຼືອ.
Request a new code.|ស្នើកូដថ្មី។|Yêu cầu mã mới.|ຂໍລະຫັດໃໝ່.
Passwords do not match.|ពាក្យសម្ងាត់មិនត្រូវគ្នា។|Mật khẩu không khớp.|ລະຫັດຜ່ານບໍ່ກົງກັນ.
Password changed. Sign in again.|បានប្ដូរពាក្យសម្ងាត់។ សូមចូលម្ដងទៀត។|Đã đổi mật khẩu. Hãy đăng nhập lại.|ປ່ຽນລະຫັດແລ້ວ. ເຂົ້າລະບົບຄືນ.
Account exists. Sign in or recover your password.|គណនីនេះមានរួចហើយ។ សូមចូល ឬស្ដារពាក្យសម្ងាត់។|Tài khoản đã tồn tại. Hãy đăng nhập hoặc khôi phục mật khẩu.|ມີບັນຊີແລ້ວ. ເຂົ້າໃຊ້ ຫຼື ກູ້ລະຫັດຜ່ານ.
Unknown demo account. Try 012345678.|រកមិនឃើញគណនី។ សាកលេខ 012345678។|Không tìm thấy tài khoản. Thử 012345678.|ບໍ່ພົບບັນຊີ. ລອງ 012345678.
Incorrect demo password.|ពាក្យសម្ងាត់មិនត្រឹមត្រូវ។|Sai mật khẩu dùng thử.|ລະຫັດຜ່ານທົດລອງບໍ່ຖືກ.
Demo terms|លក្ខខណ្ឌសាកល្បង|Điều khoản dùng thử|ເງື່ອນໄຂທົດລອງ
Demo privacy|ឯកជនភាពពេលសាកល្បង|Quyền riêng tư khi dùng thử|ຄວາມເປັນສ່ວນຕົວ
This preview is for testing. All orders, messages, device readings and payments are simulated. Use only fictional information.|សម្រាប់សាកល្បងប៉ុណ្ណោះ។ ការបញ្ជាទិញ សារ ទិន្នន័យឧបករណ៍ និងការទូទាត់ជាគំរូ។ សូមកុំប្រើទិន្នន័យពិត។|Chỉ dùng để thử nghiệm. Đơn hàng, tin nhắn, dữ liệu thiết bị và thanh toán đều được mô phỏng. Chỉ dùng thông tin giả lập.|ສຳລັບທົດລອງເທົ່ານັ້ນ. ການສັ່ງຊື້ ຂໍ້ຄວາມ ຄ່າອຸປະກອນ ແລະ ການຈ່າຍເປັນການຈຳລອງ. ໃຊ້ຂໍ້ມູນສົມມຸດ.
Demo changes are stored in this browser. Passwords are held in memory only for this session. Use the reset option in Profile to restore sample data. No real location is requested.|ការកែប្រែរក្សាទុកក្នុងកម្មវិធីរុករកនេះ។ ពាក្យសម្ងាត់រក្សាទុកបណ្ដោះអាសន្ន។ អ្នកអាចស្ដារទិន្នន័យគំរូក្នុងគណនី។ មិនស្នើទីតាំងពិតទេ។|Thay đổi được lưu trong trình duyệt. Mật khẩu chỉ được giữ trong bộ nhớ của phiên này. Đặt lại trong Cá nhân để khôi phục dữ liệu mẫu. Không yêu cầu vị trí thật.|ບັນທຶກການປ່ຽນໃນບຣາວເຊີນີ້. ລະຫັດຜ່ານຢູ່ໃນຄວາມຈຳຊົ່ວຄາວ. ຣີເຊັດໃນໂປຣໄຟລ໌ເພື່ອກູ້ຂໍ້ມູນຕົວຢ່າງ. ບໍ່ຂໍທີ່ຕັ້ງຈິງ.
Refer this product|ណែនាំទំនិញនេះ|Giới thiệu sản phẩm này|ແນະນຳສິນຄ້ານີ້
Refer|ណែនាំ|Giới thiệu|ແນະນຳ
Referral applied|បានប្រើកូដណែនាំ|Đã áp dụng mã giới thiệu|ໃຊ້ລະຫັດແນະນຳແລ້ວ
Referral|ការណែនាំ|Giới thiệu|ການແນະນຳ
Friends can open this product using your link. Test a friend’s purchase to preview your points.|មិត្តអាចបើកទំនិញតាមតំណរបស់អ្នក។ សាកល្បងការទិញដើម្បីមើលពិន្ទុ។|Bạn bè có thể mở sản phẩm qua liên kết. Thử mô phỏng đơn hàng để xem điểm.|ໝູ່ເປີດສິນຄ້າຜ່ານລິ້ງໄດ້. ລອງຈຳລອງການຊື້ເພື່ອເບິ່ງຄະແນນ.
Product link|តំណទំនិញ|Liên kết sản phẩm|ລິ້ງສິນຄ້າ
Copy link|ចម្លងតំណ|Sao chép liên kết|ສຳເນົາລິ້ງ
Copy this link|ចម្លងតំណនេះ|Sao chép liên kết này|ສຳເນົາລິ້ງນີ້
Product link copied|បានចម្លងតំណ|Đã sao chép liên kết|ສຳເນົາລິ້ງແລ້ວ
Simulate a friend’s order|សាកល្បងមិត្តបញ្ជាទិញ|Mô phỏng đơn của bạn bè|ຈຳລອງໝູ່ສັ່ງຊື້
Demo points have no cash value. A private preview requires access.|ពិន្ទុគំរូមិនអាចប្ដូរជាប្រាក់។ ត្រូវមានសិទ្ធិដើម្បីបើកតំណឯកជន។|Điểm thử không có giá trị tiền mặt. Cần quyền truy cập bản riêng tư.|ຄະແນນຈຳລອງແລກເງິນບໍ່ໄດ້. ຕ້ອງມີສິດເບິ່ງຕົວຢ່າງສ່ວນຕົວ.
Referral points|ពិន្ទុណែនាំ|Điểm giới thiệu|ຄະແນນແນະນຳ
pts|ពិន្ទុ|điểm|ຄະແນນ
points|ពិន្ទុ|điểm|ຄະແນນ
simulated purchases|ការទិញសាកល្បង|lượt mua mô phỏng|ການຊື້ຈຳລອງ
Refer a product to earn 100 demo points per completed friend order.|ណែនាំទំនិញដើម្បីទទួល ១០០ ពិន្ទុសាកល្បង រាល់ពេលមិត្តទិញបានជោគជ័យ។|Nhận 100 điểm thử cho mỗi đơn hoàn tất của bạn bè qua giới thiệu.|ແນະນຳສິນຄ້າເພື່ອຮັບ 100 ຄະແນນທົດລອງຕໍ່ການສັ່ງຊື້ສຳເລັດຂອງໝູ່.
Referral history|ប្រវត្តិណែនាំ|Lịch sử giới thiệu|ປະຫວັດແນະນຳ
Choose a product|ជ្រើសទំនិញ|Chọn sản phẩm|ເລືອກສິນຄ້າ
Friend order simulated|បានសាកល្បងការទិញរបស់មិត្ត|Đã mô phỏng đơn của bạn bè|ຈຳລອງໝູ່ສັ່ງຊື້ແລ້ວ
Physical card|កាតរូបវន្ត|Thẻ vật lý|ບັດຈິງ
Card|កាត|Thẻ|ບັດ
Default wallet|កាបូបចម្បង|Ví mặc định|ກະເປົາຫຼັກ
Frozen|ផ្អាក|Đã khóa|ລະງັບແລ້ວ
Active|ដំណើរការ|Hoạt động|ໃຊ້ງານຢູ່
Personal balance|សមតុល្យផ្ទាល់ខ្លួន|Số dư cá nhân|ຍອດເງິນສ່ວນຕົວ
Wallet balance|សមតុល្យកាបូប|Số dư ví|ຍອດເງິນໃນກະເປົາ
Card balance|សមតុល្យកាត|Số dư thẻ|ຍອດເງິນໃນບັດ
Freeze card|ផ្អាកកាត|Khóa thẻ|ລະງັບບັດ
Unfreeze card|ដំណើរការកាតវិញ|Mở khóa thẻ|ເປີດໃຊ້ບັດຄືນ
Card controls|គ្រប់គ្រងកាត|Quản lý thẻ|ຈັດການບັດ
Transfer from wallet to card|ផ្ទេរពីកាបូបទៅកាត|Chuyển từ ví sang thẻ|ໂອນຈາກກະເປົາໃສ່ບັດ
View activity|មើលសកម្មភាព|Xem hoạt động|ເບິ່ງກິດຈະກຳ
Wallet to card|កាបូបទៅកាត|Ví sang thẻ|ກະເປົາໃສ່ບັດ
Amount|ចំនួនទឹកប្រាក់|Số tiền|ຈຳນວນເງິນ
Confirm demo transfer|បញ្ជាក់ការផ្ទេរសាកល្បង|Xác nhận chuyển thử|ຢືນຢັນການໂອນທົດລອງ
Unfreeze your card first.|សូមដំណើរការកាតវិញសិន។|Hãy mở khóa thẻ trước.|ກະລຸນາເປີດໃຊ້ບັດກ່ອນ.
Check the amount and card status.|ពិនិត្យចំនួនប្រាក់ និងស្ថានភាពកាត។|Kiểm tra số tiền và trạng thái thẻ.|ກວດຈຳນວນເງິນ ແລະ ສະຖານະບັດ.
Transfer complete|ផ្ទេរបានជោគជ័យ|Đã chuyển tiền|ໂອນສຳເລັດ
added to card|បានបញ្ចូលទៅកាត|đã thêm vào thẻ|ເພີ່ມໃສ່ບັດແລ້ວ
Temporary session. Changes may disappear on reload.|ការកែប្រែអាចបាត់ពេលផ្ទុកឡើងវិញ។|Thay đổi có thể mất khi tải lại trang.|ການປ່ຽນແປງອາດຫາຍເມື່ອໂຫຼດໃໝ່.
`.trim().split('\n').map(row=>{
  const [key,km,vi,lo] = row.split('|');
  return [key,{km,vi,lo}];
}));
function tr(key){
  return translations.get(key)?.[lang] || key;
}
// Translate complete labels before composing local names, prices, history and units.
function localText(raw){
  if(lang==='en'||!raw)return raw;
  const key=raw.trim();
  if(!key)return raw;
  if(translations.has(key))return raw.replace(key,tr(key));
  if(key.startsWith('Add ')&&key.endsWith(' to cart'))return tr('Add to cart')+' · '+tr(key.slice(4,-8));
  if(key.startsWith('Remove ')&&key.endsWith('?'))return tr('Remove')+' '+tr(key.slice(7,-1))+'?';
  if(key.startsWith('Refer '))return tr('Refer')+' '+tr(key.slice(6));
  if(key.includes(' added to cart'))return tr(key.slice(0,-14))+' '+tr('added to cart');
  if(key.startsWith('Wrong code.'))return tr('Wrong code.')+' '+key.match(/[0-9]+/)[0]+' '+tr('tries left.');
  return raw.split(/( · |, | × | \/ | •• |\s+\(\+?\d{2,3}\)|\s+\([៛₭₫]\))/).map(part=>{
    const k=part.trim();
    if(translations.has(k))return part.replace(k,tr(k));
    return part.replace(/^([\s+0-9]*)(% battery|% filter life|points|pts|simulated purchases)(\s*)$/u,(_,num,t,space)=>num+tr(t)+space)
      .replace(/^Stop (\d+)$/,(_,num)=>tr('Stop')+' '+num)
      .replace(/ (from your sample location|added to card)$/,(_,t)=>' '+tr(t));
  }).join('');
}
// Localize only UI text and accessibility attributes. Form values, action IDs,
// entered addresses and custom device names are independent of the locale.
function localize(root){
  if(lang==='en')return;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  for(let node=walker.nextNode();node;node=walker.nextNode()){
    if(node.parentElement.closest('[data-raw], svg, [name=lang]'))continue;
    const value=localText(node.data);
    if(value!==node.data)node.data=value;
  }
  for(const el of root.querySelectorAll('[placeholder],[aria-label]')){
    for(const attr of ['placeholder','aria-label']){
      if(el.hasAttribute(attr))el.setAttribute(attr,localText(el.getAttribute(attr)));
    }
  }
}
