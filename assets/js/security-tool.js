// Local password strength analyser. Everything runs in this tab: no fetch, no
// XHR, no beacon, no storage. The list below ships with the page; nothing is
// compared against any online service.
const COMMON = ['password','123456','123456789','qwerty','111111','12345678','abc123','password1','1234567','iloveyou','admin','welcome','monkey','letmein','dragon','football','master','sunshine','princess','azerty','000000','654321','qwerty123','1q2w3e4r','passw0rd','zaq12wsx','superman','batman','trustno1','hello123','whatever','starwars','freedom','computer','michael','jennifer','shadow','baseball','mohamed','ahmed','123123','1qaz2wsx','asdfgh','zxcvbn','egypt123'];

const SEQ = ['abcdefghijklmnopqrstuvwxyz','0123456789','qwertyuiop','asdfghjkl','zxcvbnm'];

export function analyse(pw, L) {
  const hints = [];
  if (!pw) return { score: -1, hints };
  const lower = /[a-z]/.test(pw), upper = /[A-Z]/.test(pw), digit = /\d/.test(pw), sym = /[^A-Za-z0-9]/.test(pw);
  let pool = 0;
  if (lower) pool += 26;
  if (upper) pool += 26;
  if (digit) pool += 10;
  if (sym) pool += 33;
  let bits = pw.length * Math.log2(pool || 1);
  const low = pw.toLowerCase();
  if (COMMON.some(c => low === c)) { bits = Math.min(bits, 12); hints.push(L.hCommon); }
  else if (COMMON.some(c => c.length > 4 && low.includes(c))) { bits -= 14; hints.push(L.hCommon); }
  if (/(.)\1{2,}/.test(pw)) { bits -= 10; hints.push(L.hRepeat); }
  if (SEQ.some(s => { for (let i = 0; i + 3 <= s.length; i++) { const run = s.slice(i, i + 3); if (low.includes(run) || low.includes([...run].reverse().join(''))) return true; } return false; })) { bits -= 10; hints.push(L.hSeq); }
  if (pw.length < 8) { bits -= 8; hints.push(L.hShort); }
  bits = Math.max(0, bits);
  const raw = bits >= 80 ? 4 : bits >= 60 ? 3 : bits >= 40 ? 2 : bits >= 25 ? 1 : 0;
  const score = hints.includes(L.hCommon) ? Math.min(1, raw) : hints.length ? Math.min(2, raw) : raw;
  return { score, hints: [...new Set(hints)].slice(0, 3) };
}

export function initSecurityTool(root, L) {
  const wrap = document.createElement('div');
  wrap.className = 'tool-box';
  wrap.innerHTML = `
    <label class="tool-lab" for="pw">${L.label}</label>
    <div class="tool-row">
      <input id="pw" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="128" placeholder="${L.placeholder}" aria-describedby="pwm">
      <button type="button" class="btn sm tool-eye" aria-pressed="false">${L.show}</button>
    </div>
    <div class="meter" id="pwm" role="img" aria-label="${L.labels[0]}"><i></i><i></i><i></i><i></i><i></i></div>
    <p class="tool-score" aria-live="polite"></p>
    <ul class="tool-hints"></ul>
    <p class="tool-note small">${L.note}</p>`;
  root.replaceChildren(wrap);

  const input = wrap.querySelector('#pw'), eye = wrap.querySelector('.tool-eye'),
        meter = wrap.querySelector('.meter'), segs = [...meter.querySelectorAll('i')],
        scoreEl = wrap.querySelector('.tool-score'),
        hintEl = wrap.querySelector('.tool-hints');

  eye.addEventListener('click', () => {
    const on = input.type === 'password';
    input.type = on ? 'text' : 'password';
    eye.setAttribute('aria-pressed', String(on));
    eye.textContent = on ? L.hide : L.show;
  });

  const paint = () => {
    const r = analyse(input.value, L);
    segs.forEach((s, i) => s.classList.toggle('on', r.score >= i && r.score >= 0));
    meter.className = 'meter s' + Math.max(0, r.score);
    meter.setAttribute('aria-label', L.labels[Math.max(0, r.score)]);
    scoreEl.textContent = r.score < 0 ? '' : L.labels[r.score];
    scoreEl.className = 'tool-score s' + r.score;
    hintEl.replaceChildren(...r.hints.map(h => { const li = document.createElement('li'); li.textContent = h; return li; }));
  };
  input.addEventListener('input', paint);
  paint();
}
