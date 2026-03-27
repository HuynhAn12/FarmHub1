// public/modules/forms.js
// Form handlers: login, register, forgot-password

import { normalizeVnPhone } from './utils.js';

// --- Forgot-password page wiring ---
export function initForgotPassword() {
  const emailInput = document.getElementById('fp-email');
  // prefer phone input id used in forgot-password.html
  const phoneInput = document.getElementById('fp-number-phone') || emailInput;
  const getCodeBtn = document.getElementById('btn-get-otp');
  const codeInput = document.getElementById('fp-code');
  const passInput = document.getElementById('fp-password');
  const passConfirm = document.getElementById('fp-password-confirm');
  const resetBtn = document.getElementById('btn-reset');
  const msg = document.getElementById('fp-msg');
  
  if (!phoneInput || !getCodeBtn) return;

  getCodeBtn.addEventListener('click', async function (e) {
    e.preventDefault();
    const phone = (phoneInput.value || '').trim();
    if (!phone) { 
      if (msg) { msg.textContent = 'Nhập số điện thoại'; msg.className='form-message error'; } 
      return; 
    }
    try {
      if (msg) { msg.textContent = 'Đang gửi mã...'; msg.className='form-message'; }
      const res = await fetch('/api/users/forgot-password', { 
        method: 'POST', 
        headers: {'Content-Type':'application/json'}, 
        body: JSON.stringify({ phone }) 
      });
      const data = await res.json().catch(()=>({}));
      if (res.ok) {
        if (msg) {
          // show standard message
          msg.textContent = data.message || 'Mã đã được gửi nếu email tồn tại';
          msg.className='form-message success';
          // if server returned a debug code (dev mode), also show it so you can test without SMTP
          if (data && data.code) {
            msg.textContent = `${msg.textContent} (DEV CODE: ${data.code})`;
          }
        }
      } else {
        if (msg) { msg.textContent = (data && data.message) || 'Lỗi khi gửi mã'; msg.className='form-message error'; }
      }
    } catch (err) {
      console.error('forgot send error', err);
      if (msg) { msg.textContent = 'Lỗi kết nối'; msg.className='form-message error'; }
    }
  });

  resetBtn && resetBtn.addEventListener('click', async function (e) {
    e.preventDefault();
    const email = (phoneInput.value || '').trim();
    const code = (codeInput && codeInput.value || '').trim();
    const password = (passInput && passInput.value) || '';
    const pass2 = (passConfirm && passConfirm.value) || '';
    if (!email || !code || !password) { 
      if (msg) { msg.textContent='Vui lòng nhập đủ thông tin'; msg.className='form-message error'; } 
      return; 
    }
    if (password !== pass2) { 
      if (msg) { msg.textContent='Mật khẩu xác nhận không khớp'; msg.className='form-message error'; } 
      return; 
    }
    try {
      if (msg) { msg.textContent='Đang xử lý...'; msg.className='form-message'; }
      const res = await fetch('/api/users/reset-password', { 
        method: 'POST', 
        headers: {'Content-Type':'application/json'}, 
        body: JSON.stringify({ phone: email, code, password }) 
      });
      const data = await res.json().catch(()=>({}));
      if (res.ok) {
        if (msg) { msg.textContent = data.message || 'Đặt lại mật khẩu thành công'; msg.className='form-message success'; }
        setTimeout(()=>{ window.location.href = '/login.html'; }, 1000);
      } else {
        if (msg) { msg.textContent = (data && data.message) || 'Lỗi khi đặt lại mật khẩu'; msg.className='form-message error'; }
      }
    } catch (err) {
      console.error('reset error', err);
      if (msg) { msg.textContent = 'Lỗi kết nối'; msg.className='form-message error'; }
    }
  });
}

// --- Registration submit handler (AJAX) ---
export function initRegisterSubmit() {
  const regForm = document.getElementById('register-form');
  if (!regForm) return;

  const msg = document.getElementById('register-msg');
  const usernameEl = document.getElementById('reg-username');
  const emailEl = document.getElementById('reg-email');
  const passwordEl = document.getElementById('reg-password');
  const passwordConfirmEl = document.getElementById('reg-password-confirm');
  const captchaInput = document.getElementById('captcha-input');

  regForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    // basic client validation
    const username = (usernameEl && usernameEl.value || '').trim();
    const email = (emailEl && emailEl.value || '').trim();
    // prefer phone field if present
    const phoneEl = document.getElementById('reg-phone');
    let phone = phoneEl ? (phoneEl.value || '').trim() : email;
    phone = normalizeVnPhone(phone);
    
    const password = (passwordEl && passwordEl.value) || '';
    const pass2 = (passwordConfirmEl && passwordConfirmEl.value) || '';
    
    if (!username || !phone || !password) {
      if (msg) { msg.textContent = 'Vui lòng nhập đầy đủ thông tin'; msg.className='form-message error'; }
      return;
    }
    if (password !== pass2) {
      if (msg) { msg.textContent = 'Mật khẩu xác nhận không khớp'; msg.className='form-message error'; }
      return;
    }
    // captcha (if present) must be valid
    if (captchaInput && captchaInput.getAttribute('data-valid') !== '1') {
      if (msg) { msg.textContent = 'Vui lòng nhập mã captcha hợp lệ'; msg.className='form-message error'; }
      captchaInput && captchaInput.focus();
      return;
    }

    try {
      if (msg) { msg.textContent = 'Đang gửi...'; msg.className='form-message'; }
      const res = await fetch('/api/users/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, phone, password })
      });
      const data = await res.json().catch(()=>({}));
      if (res.ok) {
        // success
        if (msg) { msg.textContent = data.message || 'Đăng ký thành công'; msg.className='form-message success'; }
        // optional: redirect to login after short delay
        setTimeout(()=>{ window.location.href = '/login.html'; }, 1200);
      } else {
        if (msg) { msg.textContent = (data && data.message) || 'Lỗi khi đăng ký'; msg.className='form-message error'; }
      }
    } catch (err) {
      console.error('Register error', err);
      if (msg) { msg.textContent = 'Lỗi kết nối tới server'; msg.className='form-message error'; }
    }
  });
}

// --- Login submit handler (AJAX) ---
export function initLoginSubmit() {
  const loginForm = document.getElementById('login-form');
  if (!loginForm) return;

  const msg = document.getElementById('login-msg');
  const usernameEl = document.getElementById('login-username') || document.getElementById('login-email');
  const passwordEl = document.getElementById('login-password');

  loginForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const usernameOrEmail = (usernameEl && usernameEl.value || '').trim();
    const password = (passwordEl && passwordEl.value) || '';

    if (!usernameOrEmail || !password) {
      if (msg) { msg.textContent = 'Vui lòng nhập thông tin'; msg.className = 'form-message error'; }
      return;
    }

    try {
      if (msg) { msg.textContent = 'Đang đăng nhập...'; msg.className = 'form-message'; }
      const res = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernameOrEmail, password })
      });
      const data = await res.json().catch(()=>({}));
      if (res.ok && data.token) {
        if (msg) { msg.textContent = data.message || 'Đăng nhập thành công'; msg.className = 'form-message success'; }
        // store token in localStorage
        try { localStorage.setItem('authToken', data.token); } catch (e) {}
        // redirect to home/dashboard
        setTimeout(()=>{ window.location.href = '/'; }, 800);
      } else {
        if (msg) { msg.textContent = (data && data.message) || 'Lỗi khi đăng nhập'; msg.className = 'form-message error'; }
      }
    } catch (err) {
      console.error('Login error', err);
      if (msg) { msg.textContent = 'Lỗi kết nối'; msg.className = 'form-message error'; }
    }
  });
}
