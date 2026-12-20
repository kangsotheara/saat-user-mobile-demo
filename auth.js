'use strict';
// U01 · Preserve consent and market boundaries. Registration and recovery
// codes are purpose-bound. A resend invalidates the previous six-digit code.
// SAAT Business 3.13 demo authentication adapted for the customer app.
const access = (() => {

const countryCodes={ KH: '855', VN: '84', LA: '856' };

const termsVersion= 'user-demo-v1';
const resendDelay= 30_000;
const otpLifetime= 180_000;
const otpLength= 6;
function otpDigits(input){
  return input.replace(/[^0-9]/g, '').slice(0, otpLength);
}
function phoneFor(market, raw){
  const prefix= countryCodes[market];
  let n= raw.replace(/[\s().-]/g, '');
  if (n.startsWith('+')){
    if (!n.startsWith('+' + prefix)) return;
    n= n.slice(prefix.length + 1);
  } else if (n.startsWith(prefix) && n.length > 10) n= n.slice(prefix.length);
  n= n.replace(/^0/, '');
  const valid= market=== 'KH' ? /^[1-9]\d{7,8}$/ : market=== 'VN' ? /^[1-9]\d{8,9}$/ : /^[1-9]\d{7,9}$/;
  return valid.test(n) || n=== '12345678' ? '+' + prefix + n : undefined;
}
function randomSalt(){
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (v)=> v.toString(16).padStart(2, '0')).join('');
}
async function hash(password, salt){
  const encoder= new TextEncoder();
  const key= await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits= await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: encoder.encode(salt), iterations: 600000, hash: 'SHA-256' },
    key,
    256,
);
  return Array.from(new Uint8Array(bits), (v)=> v.toString(16).padStart(2, '0')).join('');
}
function accountKey(phone){
  return 'saat-user-test-v1:' + phone;
}
function identity({ id, market, phone, name }){
  return{ id, market, phone, name };
}
function validatePassword(password){
  if (password.trim().length < 8 || password.length > 128) throw Error('weak');
}

function code(previous){
  let result;
  do result= String(crypto.getRandomValues(new Uint32Array(1))[0] % 10 ** otpLength).padStart(otpLength, '0');
  while (result=== previous);
  return result;
}

// Local prototype. The OTP and reset grant live only in this instance and never enter storage.
// Production replaces the whole adapter with authenticated server calls and SMS delivery.
class DemoAuth{

  constructor(storage){
    this.storage= storage;
  }
  read(phone){
    const text= this.storage.getItem(accountKey(phone));
    if (text) return JSON.parse(text);
    // Preserve the existing fictional SAAT User sample in each market.
    const market= Object.keys(countryCodes).find(k=> phone=== '+' + countryCodes[k] + '12345678');
    if (market) return{ market, phone, id: 'D', salt: 'saat-mobile-sample',
      digest: '8e6249375704d75f463f1a1a9033e5ec134d7e76a9ae9a889404011103bfe13f' };
  }
  cancel(){
    this.current= undefined;
    this.reset= undefined;
  }
  async signIn(market, raw, password, accepted){
    if (!accepted) throw Error('consent');
    const phone= phoneFor(market, raw);
    if (!phone) throw Error('invalid');
    const user= this.read(phone);
    if (!user || user.market !== market || user.digest !== (await hash(password, user.salt)) ||
        this.read(phone)?.digest !== user.digest) throw Error('wrong');
    this.storage.setItem(
      accountKey(phone),
      JSON.stringify({ ...user, acceptedAt: new Date().toISOString(), version: termsVersion }),
    );
    return identity(user);
  }
  async begin(action, market, raw, password= '', accepted= false, name= ''){
    this.cancel();
    const phone= phoneFor(market, raw);
    if (!phone) throw Error('invalid');
    const existing= this.read(phone);
    let registration;
    if (action=== 'create'){
      if (!accepted) throw Error('consent');
      if (existing || lookupMember(phone)) throw Error('exists');
      validatePassword(password);
      const salt= randomSalt();
      registration={
        id: crypto.randomUUID(), name,
        market,
        phone,
        salt,
        digest: await hash(password, salt),
        acceptedAt: new Date().toISOString(),
        version: termsVersion,
      };
    } else if (!existing || existing.market !== market) throw Error('unknown');
    this.current={
      action,
      market,
      phone,
      code: code(),
      created: Date.now(),
      attempts: 0,
      registration,
      target: existing?.digest,
    };
    return this.preview();
  }
  beginDisconnect(market, phone, account, impact){
    this.cancel();
    this.current={action: 'disconnect', market, phone, account, impact, code: code(), created: Date.now(), attempts: 0};
  }
  preview(){
    const{ code, phone, created }= this.current;
    return{ code, phone, created };
  }
  resend(now= Date.now()){
    if (!this.current || now < this.current.created + resendDelay) throw Error('wait');
    this.current={ ...this.current, created: now, attempts: 0, code: code(this.current.code) };
    return this.preview();
  }
  verify(value, purpose, now= Date.now()){
    const challenge= this.current;
    if (!challenge || challenge.action !== purpose || now >= challenge.created + otpLifetime) throw Error('expired');
    if (challenge.attempts >= 5) throw Error('locked');
    if (challenge.code !== value){
      challenge.attempts++;
      throw Error(challenge.attempts >= 5 ? 'locked' : 'badCode');
    }
    this.current= undefined;
    if (purpose=== 'disconnect') return challenge;
    const{ registration, phone, target }= challenge;
    if (registration){
      if (this.read(phone)) throw Error('exists');
      this.storage.setItem(accountKey(phone), JSON.stringify(registration));
      return identity(registration);
    }
    if (!target || this.read(phone)?.digest !== target) throw Error('expired');
    this.reset={ phone, target, until: now + otpLifetime };
  }
  async setPassword(password, now= Date.now()){
    validatePassword(password);
    const grant= this.reset;
    if (!grant || now >= grant.until) throw Error('expired');
    const salt= randomSalt(),
      digest= await hash(password, salt);
    const user= this.read(grant.phone);
    if (grant !== this.reset || Date.now() >= grant.until || user?.digest !== grant.target) throw Error('expired');
    this.reset= undefined;
    this.storage.setItem(accountKey(grant.phone), JSON.stringify({ ...user, salt, digest }));
  }
}

const authText={
  welcome: 'Welcome to|សូមស្វាគមន៍មកកាន់|Chào mừng đến|ຍິນດີຕ້ອນຮັບສູ່',
  disconnect: 'Verify to disconnect|ផ្ទៀងផ្ទាត់ដើម្បីផ្ដាច់ការភ្ជាប់|Xác minh để ngắt kết nối|ຢືນຢັນເພື່ອຕັດການເຊື່ອມຕໍ່',
  confirmLeave: 'Verify and disconnect|ផ្ទៀងផ្ទាត់ និងផ្ដាច់ការភ្ជាប់|Xác minh và ngắt kết nối|ຢືນຢັນ ແລະ ຕັດການເຊື່ອມຕໍ່',
  linked: 'Disconnect from|ផ្ដាច់ការភ្ជាប់ពី|Ngắt kết nối với|ຕັດການເຊື່ອມຕໍ່ຈາກ',
  user: 'User|អ្នកប្រើប្រាស់|Người dùng|ຜູ້ໃຊ້',
  changed: 'Your network changed. Review it again.|បណ្ដាញបានផ្លាស់ប្ដូរ។ សូមពិនិត្យម្ដងទៀត។|Mạng lưới đã thay đổi. Vui lòng kiểm tra lại.|ເຄືອຂ່າຍປ່ຽນແລ້ວ. ກວດຄືນອີກຄັ້ງ.',
  name: 'Display name|ឈ្មោះបង្ហាញ|Tên hiển thị|ຊື່ສະແດງ',
  login: 'Sign in|ចូលគណនី|Đăng nhập|ເຂົ້າລະບົບ',
  create: 'Create account|បង្កើតគណនី|Tạo tài khoản|ສ້າງບັນຊີ',
  recover: 'Forgot password?|ភ្លេចពាក្យសម្ងាត់?|Quên mật khẩu?|ລືມລະຫັດຜ່ານ?',
  verify: 'Verify phone number|ផ្ទៀងផ្ទាត់លេខទូរសព្ទ|Xác minh số điện thoại|ຢືນຢັນເບີໂທ',
  reset: 'Reset password|កំណត់ពាក្យសម្ងាត់ឡើងវិញ|Đặt lại mật khẩu|ຕັ້ງລະຫັດໃໝ່',
  phone: 'Phone number|លេខទូរសព្ទ|Số điện thoại|ເບີໂທລະສັບ',
  country: 'Country|ប្រទេស|Quốc gia|ປະເທດ',
  password: 'Password|ពាក្យសម្ងាត់|Mật khẩu|ລະຫັດຜ່ານ',
  newPass: 'New password|ពាក្យសម្ងាត់ថ្មី|Mật khẩu mới|ລະຫັດໃໝ່',
  confirm: 'Confirm password|បញ្ជាក់ពាក្យសម្ងាត់|Xác nhận mật khẩu|ຢືນຢັນລະຫັດ',
  show: 'Show password|បង្ហាញពាក្យសម្ងាត់|Hiện mật khẩu|ສະແດງລະຫັດ',
  hide: 'Hide password|លាក់ពាក្យសម្ងាត់|Ẩn mật khẩu|ເຊື່ອງລະຫັດ',
  agree: 'I have read and accept the|ខ្ញុំបានអាន និងយល់ព្រមតាម|Tôi đã đọc và đồng ý với|ຂ້ອຍໄດ້ອ່ານ ແລະ ຍອມຮັບ',
  terms: 'Terms & Conditions|លក្ខខណ្ឌប្រើប្រាស់|Điều khoản sử dụng|ເງື່ອນໄຂການໃຊ້',
  and: 'and|និង|và|ແລະ',
  privacy: 'Privacy Policy|គោលការណ៍ឯកជនភាព|Chính sách bảo mật|ນະໂຍບາຍຄວາມສ່ວນຕົວ',
  demo: 'Try demo|សាកល្បង|Dùng thử|ລອງໃຊ້',
  warning:
    'Demo only. Use a test phone number and a password you don’t use elsewhere.|គំរូសាកល្បង។ ប្រើលេខទូរសព្ទសាកល្បង និងពាក្យសម្ងាត់ដែលមិនប្រើនៅកន្លែងផ្សេង។|Bản thử nghiệm. Dùng số điện thoại mẫu và mật khẩu chưa dùng ở nơi khác.|ສະບັບທົດລອງ. ໃຊ້ເບີທົດລອງ ແລະ ລະຫັດທີ່ບໍ່ໃຊ້ຢູ່ບ່ອນອື່ນ.',
  send: 'Get verification code|ទទួលលេខកូដផ្ទៀងផ្ទាត់|Nhận mã xác minh|ຮັບລະຫັດຢືນຢັນ',
  resend: 'Resend code|ផ្ញើកូដម្តងទៀត|Gửi lại mã|ສົ່ງລະຫັດໃໝ່',
  code: '6-digit code|លេខកូដ ៦ ខ្ទង់|Mã gồm 6 chữ số|ລະຫັດ 6 ຕົວເລກ',
  testCode: 'Demo OTP · No SMS sent|OTP សាកល្បង · គ្មានសារ SMS|OTP mẫu · Không gửi SMS|OTP ທົດລອງ · ບໍ່ສົ່ງ SMS',
  back: 'Back to sign in|ត្រឡប់ទៅចូលគណនី|Quay lại đăng nhập|ກັບໄປເຂົ້າລະບົບ',
  edit: 'Edit phone number|កែលេខទូរសព្ទ|Sửa số điện thoại|ແກ້ໄຂເບີໂທ',
  success:
    'Password updated. Sign in with your new password.|បានប្តូរពាក្យសម្ងាត់។ សូមចូលដោយប្រើពាក្យសម្ងាត់ថ្មី។|Đã cập nhật. Hãy đăng nhập bằng mật khẩu mới.|ປ່ຽນລະຫັດແລ້ວ. ໃຊ້ລະຫັດໃໝ່ເຂົ້າລະບົບ.',
  invalid:
    'Check the country and phone number.|ពិនិត្យប្រទេស និងលេខទូរសព្ទ។|Kiểm tra quốc gia và số điện thoại.|ກວດປະເທດ ແລະ ເບີໂທ.',
  consent:
    'Please accept both policies to continue.|សូមយល់ព្រមទាំងពីរដើម្បីបន្ត។|Vui lòng đồng ý với cả hai chính sách.|ກະລຸນາຍອມຮັບທັງສອງນະໂຍບາຍ.',
  wrong:
    'Incorrect number or password.|លេខទូរសព្ទ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ។|Sai số điện thoại hoặc mật khẩu.|ເບີໂທ ຫຼື ລະຫັດບໍ່ຖືກ.',
  weak: 'Use at least 8 characters.|ប្រើយ៉ាងតិច ៨ តួអក្សរ។|Dùng ít nhất 8 ký tự.|ໃຊ້ຢ່າງໜ້ອຍ 8 ຕົວອັກສອນ.',
  mismatch: 'Passwords do not match.|ពាក្យសម្ងាត់មិនដូចគ្នា។|Mật khẩu không khớp.|ລະຫັດບໍ່ກົງກັນ.',
  exists:
    'This number is registered on this device. Sign in instead.|លេខនេះបានចុះឈ្មោះរួចហើយ។ សូមចូលគណនី។|Số này đã đăng ký trên thiết bị. Hãy đăng nhập.|ເບີນີ້ລົງທະບຽນແລ້ວ. ກະລຸນາເຂົ້າລະບົບ.',
  unknown:
    'No test account for this number in this browser.|គ្មានគណនីសាកល្បងសម្រាប់លេខនេះក្នុងកម្មវិធីរុករកនេះ។|Trình duyệt này chưa có tài khoản thử cho số này.|ບໍ່ພົບບັນຊີທົດລອງຂອງເບີນີ້ໃນບຣາວເຊີນີ້.',
  badCode: 'Incorrect code. Try again.|កូដមិនត្រឹមត្រូវ។ សូមព្យាយាមម្ដងទៀត។|Mã không đúng. Hãy thử lại.|ລະຫັດບໍ່ຖືກ. ລອງໃໝ່.',
  expired:
    'Verification expired. Request a new code.|កូដផុតកំណត់។ ស្នើកូដថ្មី។|Mã hết hạn. Hãy yêu cầu mã mới.|ລະຫັດໝົດອາຍຸ. ຂໍລະຫັດໃໝ່.',
  locked:
    'Too many attempts. Request a new code.|សាកច្រើនដងពេក។ ស្នើកូដថ្មី។|Đã thử quá nhiều lần. Yêu cầu mã mới.|ລອງຫຼາຍເທື່ອແລ້ວ. ຂໍລະຫັດໃໝ່.',
  storage:
    'Account storage unavailable. Try another browser.|មិនអាចរក្សាទុកបាន។ សូមប្រើកម្មវិធីរុករកផ្សេង។|Không thể lưu tài khoản. Thử trình duyệt khác.|ບັນທຶກບໍ່ໄດ້. ລອງບຣາວເຊີອື່ນ.',
  termsText:
    'This preview is for testing with fictional data. Sales, payments, orders, consultations and machine controls are simulated. No purchases or service contracts are created here. Use test details only.|គំរូនេះប្រើសម្រាប់សាកល្បងជាមួយទិន្នន័យគំរូ។ ការលក់ ការទូទាត់ ការបញ្ជាទិញ ការពិគ្រោះ និងការគ្រប់គ្រងម៉ាស៊ីនជាការសាកល្បង។ គ្មានការទិញ ឬកិច្ចសន្យាពិតទេ។ ប្រើព័ត៌មានសាកល្បងតែប៉ុណ្ណោះ។|Chỉ dùng dữ liệu mẫu để thử nghiệm. Doanh số, thanh toán, đơn hàng, tư vấn và điều khiển máy đều được mô phỏng. Không phát sinh giao dịch mua hay hợp đồng thật.|ໃຊ້ຂໍ້ມູນຕົວຢ່າງເພື່ອທົດລອງ. ການຂາຍ ການຈ່າຍ ການສັ່ງ ການປຶກສາ ແລະ ການຄວບຄຸມເຄື່ອງແມ່ນການຈຳລອງ. ບໍ່ມີການຊື້ ຫຼື ສັນຍາຈິງ.',
  privacyText:
    'This browser stores the test phone number, a salted password hash, consent and account activity. Demo codes appear on screen. Anyone using this browser can reset a test password. Clear site data to remove local records. Social links open external services.|កម្មវិធីរុករករក្សាលេខទូរសព្ទសាកល្បង ហាសពាក្យសម្ងាត់ ការយល់ព្រម និងសកម្មភាព។ កូដបង្ហាញលើអេក្រង់។ អ្នកប្រើកម្មវិធីរុករកនេះអាចកំណត់ពាក្យសម្ងាត់ឡើងវិញ។ លុបទិន្នន័យគេហទំព័រដើម្បីលុបកំណត់ត្រា។ តំណបើកសេវាខាងក្រៅ។|Trình duyệt lưu số mẫu, mã băm mật khẩu có muối, sự đồng ý và hoạt động. Mã hiện trên màn hình. Ai dùng trình duyệt này cũng có thể đặt lại mật khẩu thử. Xóa dữ liệu trang để xóa bản ghi. Liên kết mở dịch vụ bên ngoài.|ບຣາວເຊີເກັບເບີທົດລອງ ຄ່າແຮຊລະຫັດ ການຍອມຮັບ ແລະ ກິດຈະກຳ. ລະຫັດສະແດງໃນຈໍ. ຜູ້ໃຊ້ບຣາວເຊີນີ້ສາມາດຕັ້ງລະຫັດໃໝ່. ລຶບຂໍ້ມູນເວັບເພື່ອລຶບບັນທຶກ. ລິ້ງເປີດບໍລິການພາຍນອກ.',
};
function authWords(lang){
  const index={ en: 0, km: 1, vi: 2, lo: 3 }[lang];
  return (key)=>
    (Object.hasOwn(authText, key) ? authText[key] : authText.storage).split('|')[index];
}

const service = new DemoAuth({
  getItem: k=>localStorage.getItem(k),
  setItem: (k,v)=>localStorage.setItem(k,v)
});
let number='', display='', clock, success=false;
const leaving=()=>service.current?.action==='disconnect';
function cancel(){
  clearInterval(clock);
  service.cancel();
  number=display='';
  success=false;
}
// The same wordmark, market controls and illustrated card used by the home feed.
function topBar(w,locked){
  const market=`<span aria-hidden="true">${flags[country]}</span>${country}`;
  const picker=locked?`<span class="place marketSwitch fixed-market">${market}</span>`:
    `<label class="place marketSwitch">${market}${icon('ChevronDown',15)}
    <select name="country" id="market" aria-label="${w('country')}">${Object.keys(markets).map(k=>
      `<option value="${k}" ${country===k?'selected':''}>${tr(markets[k].name)} (${markets[k].code})</option>`).join('')}</select></label>`;
  return `<header class="access-top"><div class="top">
    <div class="inline brand"><span class="logo"><img src="./logo.png" alt="">SAAT</span><span class="badge">${tr('Demo')}</span></div>
    <div class="inline actions">${picker}
      <label class="place langSwitch access-lang">${icon('Languages',18)}${lang.toUpperCase()}
        <select name="lang" aria-label="${tr('Language')}">${languagesForMarket(country).map(l=>
          `<option value="${l}" lang="${l}" ${l===lang?'selected':''}>${languageNames[l]}</option>`).join('')}</select>
      </label>
    </div></div></header>`;
}
function banner(w,title,login){
  if(!login)return `<div class="hero access-step"><h1>${title}</h1></div>`;
  const play='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2 L14 8 L4 14 Z" stroke="currentColor" stroke-linejoin="round" fill="none" stroke-width="1.6"/></svg>';
  return `<div class="hero access-welcome">
    <div class="intro"><div class="access-greeting">${w('welcome')} <strong>SAAT</strong></div>
    ${btn('authUI:trial',play+w('demo'),'track')}</div></div>`;
}
function form(){
  const w=authWords(lang), login=page==='login', creating=page==='create', reset=page==='password';
  const verifying=page==='verify', leave=leaving();
  const title=w(leave?'disconnect':reset?'reset':page==='forgot'?'recover':page);
  const link=(id,label,cls='')=>btn('authUI:'+id,label,'access-link '+cls);
  const field=(id,label,inside)=>`<div class="access-field"><div class="between"><label for="${id}">${label}</label>
    ${login&&id==='pass'?link('forgot',w('recover'),'forgot'):''}</div><div class="access-input">${inside}</div></div>`;
  const password=(id,label)=>field(id,w(label),icon('LockKeyhole',18)+
    `<input id="${id}" name="${id}" type="password" autocomplete="${login?'current':'new'}-password" maxlength="128" required>`+
    (id==='pass'?ib('authUI:show','Eye',w('show'),'access-link'):''));
  let fields='';
  if(!verifying&&!reset){
    fields+=field('phone',w('phone'),`${icon("Smartphone",19)}<b>${m.code}</b><input type="tel" id="phone" name="phone" maxlength="25" value="${esc(number)}" autocomplete="tel-national" required>`);
    if(creating)fields+=field('display',w('name'),icon('UserRound',18)+`<input id="display" name="display" value="${esc(display)}" autocomplete="nickname" maxlength="32" required>`);
  }
  if(login||creating||reset)fields+=password('pass',reset?'newPass':'password');
  if(creating||reset)fields+=`<small>${w('weak')}</small>`+password('repeat','confirm');
  if(login||creating)fields+=`<div class="access-consent"><input type="checkbox" id="agree" name="accept" aria-required="true" aria-labelledby="policies"><div id="policies"><label for="agree">${w('agree')} </label>${link('terms',w('terms'))} ${w('and')} ${link('privacy',w('privacy'))}</div></div>`;
  if(verifying){
    const c=service.current;
    if(leave)fields+=`<div class="access-impact">${w('linked')} <strong>${c.parent}</strong><br>${tr('Direct referrals')} · ${c.count}</div>`;
    fields+=`<div class="access-recipient"><b dir="ltr">${leave?m.code+' •••• '+c.phone.slice(-4):esc(c.phone)}</b>${leave?'':link('edit',w('edit'))}</div>
    <div class="access-field"><label for="otp">${w('code')}</label>
    <div class="otp-cells" dir="ltr"><input id="otp" name="otp" required type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" aria-describedby="auth-error">
    ${'<span aria-hidden="true"></span>'.repeat(6)}</div></div>
    ${btn('authUI:fill',w('testCode')+`<b dir="ltr">${c.code}</b>`,'access-code')}
    <button type="button" class="access-link" data-do="authUI:resend" disabled>${w('resend')} <span id="countdown"></span></button>`;
  }
  const submit=leave?w('confirmLeave'):creating||page==='forgot'?w('send'):title;
  return `${topBar(w,verifying||reset)}<main class="access">
  <form id="auth" method="post"><fieldset>
  ${banner(w,title,login)}
  ${login?`<h1>${title}</h1>`:''}
  ${success?`<p class="access-ok" role="status">${w('success')}</p>`:''}
  ${fields}<p class="access-fail" id="auth-error" role="alert"></p>
  <button type="submit" class="primary full ${leave?'access-leave':''}" ${verifying?'id="verify" disabled':''}>${submit}</button>
  ${login?btn('authUI:create',w('create'),'secondary full'):
    leave?link('cancel',tr('Keep connection'),'access-demo'):link('login',w('back'),'access-demo')}
  </fieldset><p class="access-note">${icon('ShieldCheck',16)}${w('warning')}</p></form></main>`;
}
function error(key){
  const el=$('#auth-error');
  el.textContent=key?authWords(lang)(key):'';
  if(key)el.scrollIntoView({block:'nearest'});
}
function digits(input){
  const value=input.value,from=input.selectionStart??value.length,to=input.selectionEnd??from;
  input.parentElement.querySelectorAll('span').forEach((cell,i)=>{
    cell.textContent=value[i]||'';
    cell.dataset.filled=String(!!value[i]);
    cell.dataset.active=String(from===to?i===Math.min(from,5):i>=from&&i<to);
  });
  $('#verify').disabled=input.disabled||value.length!==6;
}
function tick(){
  const c=service.current, input=$('#otp');
  if(!c||!input||page!=='verify'){clearInterval(clock);return}
  const age=Date.now()-c.created;
  const remaining=Math.max(0,Math.ceil((resendDelay-age)/1000));
  $('#countdown').textContent=remaining?'('+remaining+'s)':'';
  $('[data-do="authUI:resend"]').disabled=remaining>0;
  input.disabled=$('[data-do="authUI:fill"]').disabled=age>=otpLifetime||c.attempts>=5;
  if(input.disabled){
    const message=authWords(lang)(c.attempts>=5?'locked':'expired');
    if($('#auth-error').textContent!==message)$('#auth-error').textContent=message;
  }
  digits(input);
}
function mount(){
  clearInterval(clock);
  if(page==='verify'){
    tick();clock=setInterval(tick,500);
    $('#otp').focus({preventScroll:true});
  }
}
function change(input){
  if(input.name!=='otp'){if(page!=='verify')error('');return}
  if(input.disabled)return;
  const pos=otpDigits(input.value.slice(0,input.selectionStart)).length;
  const clean=otpDigits(input.value);
  if(input.value!==clean){input.value=clean;input.setSelectionRange(pos,pos)}
  input.setAttribute('aria-invalid','false');
  error('');digits(input);
}
document.addEventListener('paste',e=>{
  const input=e.target;
  if(input.id!=='otp'||input.disabled)return;
  e.preventDefault();
  const pasted=otpDigits(e.clipboardData.getData('text'));
  if(!pasted)return;
  if(pasted.length===6)input.select();
  const start=input.selectionStart;
  input.value=(input.value.slice(0,start)+pasted+input.value.slice(input.selectionEnd)).slice(0,6);
  const pos=Math.min(start+pasted.length,6);
  input.setSelectionRange(pos,pos);change(input);
});
for(const evt of ['select','focusin','keyup','click'])document.addEventListener(evt,e=>{
  const input=e.target;
  if(input.id!=='otp'||input.disabled)return;
  if(evt==='click'&&e.detail){
    const r=input.getBoundingClientRect();
    const pos=Math.max(0,Math.min(input.value.length,Math.floor(6*(e.clientX-r.left)/r.width)));
    input.setSelectionRange(pos,Math.min(input.value.length,pos+1));
  }
  digits(input);
});

function action(id){
  const w=authWords(lang);
  switch(id){
    case 'show':{
      const show=$('#pass').type==='password',button=$('[data-do="authUI:show"]');
      for(const el of document.querySelectorAll('#pass,#repeat'))el.type=show?'text':'password';
      button.innerHTML=icon(show?'EyeOff':'Eye',20);
      button.setAttribute('aria-label',w(show?'hide':'show'));return;
    }
    case 'terms':case 'privacy':return sheet(w(id),'<p>'+w(id+'Text')+'</p>');
    case 'trial':return enter();
    case 'cancel':cancel();return go('refer','',true);
    case 'fill':{
      const input=$('#otp');
      if(!service.current||input.disabled)return;
      input.value=service.current.code;
      change(input);return;
    }
    case 'resend':
      if(!service.current||Date.now()-service.current.created<resendDelay)return;
      service.resend();return go('verify','',true);
    case 'edit':id=service.current.action==='create'?'create':'forgot';break;
    case 'create':case 'forgot':case 'login':break;
    default:return;
  }
  number=$('#phone')?.value??number;
  display=$('#display')?.value??display;
  success=false;service.cancel();go(id,'',true);
}
function beginLeave(impact){
  const b=refBook(),me=refMe();
  if(page!=='refer'||!b.parents[me])return render();
  if(impact!==refImpactKey(b,me))return refReview();
  const target=member(phone)?.[2];
  if(!target)return toast(authWords(lang)('invalid'));
  service.beginDisconnect(country,m.code+localNumber(target),key(),impact);
  service.current.parent=refFormat(b.parents[me]);
  service.current.count=refChildren(b,me).length;
  go('verify','',true);
}
const otpIsComplete=value=>typeof value==='string'&&/^[0-9]{6}$/.test(value);
function verifyLeave(value,b,me){
  const c=service.current;
  if(page!=='verify'||!leaving()||!otpIsComplete(value))return false;
  if(c.market!==country||c.account!==key()||!b.parents[me]||c.impact!==refImpactKey(b,me)){
    cancel();go('refer','',true);toast(authWords(lang)('changed'));return false;
  }
  service.verify(value,'disconnect');
  cancel();return true;
}
function signedIn(user){
  const local='0'+user.phone.slice(m.code.length);
  if(user.id!=='D'){
    if(!member(local))sessionMembers[country].push([local,user.name,local]);
    refGuests['saat.customer.v1.'+country+'.'+local]='X'+user.id.slice(0,8).toUpperCase();
  }
  enter(local);
}
async function submit(f){
  const fieldset=$('#auth fieldset');
  if(!fieldset||fieldset.disabled)return;
  fieldset.disabled=true;
  document.querySelectorAll('.access-top select').forEach(el=>el.disabled=true);
  error('');
  try{
    if(page==='verify'){
      if(!f.otp||f.otp.length!==6)return;
      if(leaving())return refDisconnect(f.otp);
      const c=service.current;
      if(!c||c.market!==country||c.phone!==phoneFor(country,number))throw Error('expired');
      const user=service.verify(f.otp,c.action);
      if(user)return signedIn(user);
      return go('password','',true);
    }
    if(f.repeat!==undefined&&f.pass!==f.repeat)throw Error('mismatch');
    if(page==='password'){
      await service.setPassword(f.pass);
      success=true;return go('login','',true);
    }
    number=f.phone.trim();
    if(page==='login')return signedIn(await service.signIn(country,number,f.pass,!!f.accept));
    if(page==='create'){
      display=f.display.trim();
      if(!display){$('#auth-error').textContent=tr('Enter a name.');return}
    }
    await service.begin(page==='create'?'create':'recover',country,number,f.pass,!!f.accept,display);
    go('verify','',true);
  }catch(e){
    error(e.message);
    if(page==='verify'){
      tick();
      if(e.message==='badCode'){
        fieldset.disabled=false;
        const input=$('#otp');
        input.setAttribute('aria-invalid','true');input.focus();input.select();
      }
    }
  }finally{
    fieldset.disabled=false;
    document.querySelectorAll('.access-top select').forEach(el=>el.disabled=false);
  }
}
return {form,mount,submit,change,action,cancel,beginLeave,verifyLeave};
})();

