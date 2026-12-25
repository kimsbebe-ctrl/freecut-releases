'use strict';
// 프리컷이 보낸 메일의 링크가 여는 페이지. 가입 확인 결과를 알리고 새 비밀번호를 정한다.
// 주소 뒤에 붙어 온 로그인 정보는 읽자마자 주소창에서 지우고 어디에도 저장하지 않는다.
const API = 'https://zlpdqypscxsbcdcmfucb.supabase.co/auth/v1/';
const KEY = 'sb_publishable_xTKl1exUpgLvw57Zco42EA_JR-7OUlE'; // 앱에도 들어 있는 공개용 키
const RULES = { length: pw => pw.length >= 8, upper: pw => /[A-Z]/.test(pw), symbol: pw => /[^A-Za-z0-9\s]/.test(pw) };
const $ = id => document.getElementById(id);

const link = new URLSearchParams(location.hash.slice(1));
if (location.hash) history.replaceState(null, '', location.pathname);
const token = link.get('access_token');

function show(title, text) {
  $('title').textContent = title;
  $('text').textContent = text;
  $('form').hidden = true;
}
function call(path, method, body) {
  return fetch(API + path, {
    method, headers: { apikey: KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body)
  });
}
function checkRules() {
  let good = true;
  for (const li of document.querySelectorAll('#rules [data-rule]')) {
    const ok = RULES[li.dataset.rule]($('pw').value);
    li.classList.toggle('ok', ok);
    good = good && ok;
  }
  return good;
}
function reason(code, status) {
  if (code === 'same_password') return '지금 쓰는 비밀번호와 같습니다. 다른 비밀번호를 정해 주세요.';
  if (code === 'weak_password') return '비밀번호가 너무 쉽습니다. 다른 비밀번호를 정해 주세요.';
  if (status === 401 || status === 403) return '링크의 시간이 지났습니다. 프리컷에서 메일을 다시 받아 주세요.';
  return '비밀번호를 바꾸지 못했습니다. 잠시 뒤 다시 시도해 주세요.';
}

$('pw').addEventListener('input', checkRules);
$('form').addEventListener('submit', async e => {
  e.preventDefault();
  const pw = $('pw').value;
  if (!checkRules()) { $('msg').textContent = '비밀번호 조건을 모두 채워 주세요.'; return; }
  if (pw !== $('again').value) { $('msg').textContent = '두 비밀번호가 서로 다릅니다.'; return; }
  $('save').disabled = true;
  $('msg').textContent = '';
  try {
    const r = await call('user', 'PUT', { password: pw });
    if (r.ok) {
      show('비밀번호를 바꿨습니다', '이 창을 닫고 프리컷에서 새 비밀번호로 로그인해 주세요.');
      call('logout?scope=local', 'POST').catch(() => {});
      return;
    }
    const d = await r.json().catch(() => ({}));
    $('msg').textContent = reason(d.error_code || d.code, r.status);
  } catch {
    $('msg').textContent = '인터넷 연결을 확인한 뒤 다시 시도해 주세요.';
  }
  $('save').disabled = false;
});

if (link.get('error') || link.get('error_code')) {
  show('링크를 쓸 수 없습니다', '이미 쓴 링크이거나 시간이 지났습니다. 가입 확인 메일이었다면 프리컷에서 로그인해 보세요. 비밀번호를 바꾸려면 메일을 다시 받아 주세요.');
} else if (token && link.get('type') === 'recovery') {
  $('title').textContent = '새 비밀번호 정하기';
  $('text').textContent = '프리컷에 로그인할 때 쓸 새 비밀번호를 입력해 주세요.';
  $('form').hidden = false;
  $('pw').focus();
} else if (token) {
  show('가입이 확인되었습니다', '이 창을 닫고 프리컷에서 로그인해 주세요.');
  call('logout?scope=local', 'POST').catch(() => {});
}
