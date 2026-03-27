// public/modules/captcha.js
// Login Captcha: generate image, realtime validation

export function initCaptcha() {
  // initialize captcha if captcha elements exist on the page
  const canvas = document.getElementById('captcha-canvas');
  if (!canvas) return; // no captcha on this page

  // find enclosing form and elements nearby
  const form = canvas.closest('form') || document.querySelector('form');
  const input = document.getElementById('captcha-input') || (form && form.querySelector('input[name="captcha"]'));
  const refresh = document.getElementById('refresh-captcha');
  const status = document.getElementById('captcha-status');
  const submit = document.getElementById('login-submit') || (form && form.querySelector('button[type="submit"]'));

  // simple state
  let currentCode = '';

  function randChar() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // avoid confusing ones
    return chars.charAt(Math.floor(Math.random() * chars.length));
  }

  function generateCode(len = 5) {
    let s = '';
    for (let i = 0; i < len; i++) s += randChar();
    return s;
  }

  function drawCaptcha(code) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width; const h = canvas.height;
    ctx.clearRect(0,0,w,h);
    // background
    ctx.fillStyle = '#f6f6f6';
    ctx.fillRect(0,0,w,h);
    // noise
    for (let i=0;i<18;i++){
      ctx.fillStyle = `rgba(0,0,0,${Math.random()*0.08})`;
      ctx.beginPath();
      const x = Math.random()*w, y = Math.random()*h, r = Math.random()*2.4;
      ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
    }
    // text
    const gap = w / (code.length + 1);
    for (let i=0;i<code.length;i++){
      const ch = code[i];
      ctx.font = `${18 + Math.floor(Math.random()*8)}px Arial`;
      ctx.fillStyle = `rgb(${50+Math.random()*120|0}, ${50+Math.random()*120|0}, ${50+Math.random()*120|0})`;
      const x = gap*(i+0.9) + (Math.random()*6-3);
      const y = h/2 + (Math.random()*10-2);
      const angle = (Math.random()*30-15) * Math.PI/180;
      ctx.save(); ctx.translate(x,y); ctx.rotate(angle);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    }
  }

  function refreshCaptcha() {
    currentCode = generateCode(5);
    drawCaptcha(currentCode);
    // reset input/status
    if (input) { input.value = ''; input.removeAttribute('data-valid'); }
    if (status) { status.textContent = ''; status.className = 'captcha-status'; }
    if (submit) submit.disabled = true;
  }

  function validateInput() {
    if (!input) return;
    // force uppercase display while preserving caret position
    const orig = input.value || '';
    const up = orig.toUpperCase();
    if (up !== orig) {
      const pos = input.selectionStart || 0;
      input.value = up;
      try { input.setSelectionRange(pos, pos); } catch (e) { /* ignore */ }
    }
    const v = (input.value || '').trim().toUpperCase();
    if (!v) {
      if(status) status.textContent = '';
      if(status) status.className = 'captcha-status';
      if (submit) submit.disabled = true;
      return;
    }
    if (v === currentCode) {
      if(status) status.textContent = 'Mã hợp lệ';
      if(status) status.className = 'captcha-status ok';
      input.setAttribute('data-valid', '1');
      if (submit) submit.disabled = false;
    } else {
      if(status) status.textContent = 'Mã không đúng';
      if(status) status.className = 'captcha-status error';
      input.removeAttribute('data-valid');
      if (submit) submit.disabled = true;
    }
  }

  refresh && refresh.addEventListener('click', refreshCaptcha);
  input && input.addEventListener('input', validateInput);
  // generate initial
  refreshCaptcha();

  // optional: on form submit, ensure captcha valid (extra safety)
  if (form) {
    form.addEventListener('submit', function (ev) {
      const ok = input && input.getAttribute('data-valid') === '1';
      if (!ok) {
        ev.preventDefault();
        validateInput();
        input && input.focus();
      }
    });
  }
}
