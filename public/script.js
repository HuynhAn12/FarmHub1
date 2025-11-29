const hero = document.querySelector('.slider');
if (hero) {
  const track = hero.querySelector('.slider-track');
  if (track) {
    let originals = Array.from(track.children);
    if (originals.length > 0) {
      const GAP = parseFloat(getComputedStyle(track).gap) || 12;
      let slides = [];
      let slideWidth = 0;
      let step = 0;
      let index = 0; // 0..n-1
      const n = originals.length;
      let isDragging = false;
      let startX = 0;
      let startTranslate = 0;
      let isAnimating = false;
      let animFallback = null;

      // create single clones at both ends for seamless looping
      const firstClone = originals[0].cloneNode(true);
      const lastClone = originals[originals.length - 1].cloneNode(true);
      firstClone.classList.add('clone');
      lastClone.classList.add('clone');
      track.insertBefore(lastClone, track.firstChild);
      track.appendChild(firstClone);

      function updateCollections() {
        slides = Array.from(track.children);
      }

      function recalc(instant) {
        updateCollections();
        const firstReal = slides[1];
        if (!firstReal) return;
        slideWidth = firstReal.getBoundingClientRect().width;
        step = slideWidth + GAP;
        const translate = -(index + 1) * step;
        if (instant) {
          track.style.transition = 'none';
          track.style.transform = `translateX(${translate}px)`;
          void track.offsetHeight;
          track.style.transition = '';
        } else {
          track.style.transform = `translateX(${translate}px)`;
        }
      }

      function setTranslateX(x, withTransition = true) {
        if (!withTransition) track.style.transition = 'none';
        else track.style.transition = 'transform 360ms cubic-bezier(.22,.9,.32,1)';
        track.style.transform = `translateX(${x}px)`;
      }

      function moveTo(i) {
        if (isAnimating) return;
        isAnimating = true;
        if (animFallback) { clearTimeout(animFallback); animFallback = null; }
        index = i;
        const translate = -(index + 1) * step;
        setTranslateX(translate, true);
        animFallback = setTimeout(() => { isAnimating = false; animFallback = null; }, 520);
      }

      track.addEventListener('transitionend', () => {
        updateCollections();
        // if landing on clones, jump to real equivalent
        const active = slides[index + 1];
        if (active && active.classList.contains('clone')) {
          track.style.transition = 'none';
          if (index < 0) index = n - 1;
          else if (index >= n) index = 0;
          const translate = -(index + 1) * step;
          track.style.transform = `translateX(${translate}px)`;
          void track.offsetHeight;
          track.style.transition = '';
        }
        if (animFallback) { clearTimeout(animFallback); animFallback = null; }
        isAnimating = false;
      });

      // pointer drag handling (mouse & touch)
      hero.addEventListener('pointerdown', (e) => {
        if (e.isPrimary === false) return;
        isDragging = true;
        startX = e.clientX;
        // compute current translateX
        const style = window.getComputedStyle(track);
        const matrix = new WebKitCSSMatrix(style.transform || '');
        startTranslate = matrix.m41 || 0;
        track.setPointerCapture(e.pointerId);
        track.style.transition = 'none';
      });

      hero.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const x = startTranslate + dx;
        track.style.transform = `translateX(${x}px)`;
      });

      function endDrag(e) {
        if (!isDragging) return;
        isDragging = false;
        try { track.releasePointerCapture(e.pointerId); } catch (er) {}
        // decide by delta whether to move next/prev
        const endX = (e && e.clientX) || startX;
        const delta = endX - startX;
        const THRESH = Math.max(40, slideWidth * 0.2);
        if (delta < -THRESH) {
          moveTo(index + 1);
        } else if (delta > THRESH) {
          moveTo(index - 1);
        } else {
          // snap back
          const translate = -(index + 1) * step;
          setTranslateX(translate, true);
        }
      }

      hero.addEventListener('pointerup', endDrag);
      hero.addEventListener('pointercancel', endDrag);

      // expose prev/next if you want buttons later
      // init
      window.addEventListener('resize', () => recalc(true));
      requestAnimationFrame(() => recalc(true));
    }
  }
}

// Header sticky behavior: once the user scrolls past the header area,
// make the header fixed and keep it fixed until the user scrolls back
// up into the header area. This prevents small upward scrolls from hiding
// the header immediately.
(function() {
  const headerPage = document.getElementById('header-page');
  if (!headerPage) return;

  let stickyActive = false;
  let ticking = false;
  let headerHeight = headerPage.getBoundingClientRect().height || 110;

  function recalcHeader() {
    headerHeight = headerPage.getBoundingClientRect().height || 110;
  }

  window.addEventListener('resize', recalcHeader);

  function activateSticky(){
    headerPage.classList.add('header-fixed');
    // prevent content jump by adding padding to body equal to header height
    try { document.body.style.paddingTop = headerHeight + 'px'; } catch(e){}
  }

  function deactivateSticky(){
    headerPage.classList.remove('header-fixed');
    try { document.body.style.paddingTop = ''; } catch(e){}
  }

  function onScroll() {
    const currentScroll = window.pageYOffset || document.documentElement.scrollTop;

    // If not yet sticky and we've scrolled past the header, activate sticky
    if (!stickyActive && currentScroll > headerHeight) {
      activateSticky();
      stickyActive = true;
    }

    // If sticky and we've scrolled back up into the header area, deactivate
    else if (stickyActive && currentScroll <= headerHeight) {
      deactivateSticky();
      stickyActive = false;
    }

    ticking = false;
  }

  window.addEventListener('scroll', function() {
    if (!ticking) {
      window.requestAnimationFrame(onScroll);
      ticking = true;
    }
  }, { passive: true });
})();

// --- Cart helpers (global) ---
(function cartHelpers(){
  function getCart(){ try { return JSON.parse(localStorage.getItem('cart')||'[]')||[] } catch(e){ return [] } }
  function saveCart(cart){ try{ localStorage.setItem('cart', JSON.stringify(cart)); }catch(e){} }
  function updateCartCount(){
    try{
      const countEl = document.querySelector('.number-Cart');
      const cart = getCart();
      const total = cart.reduce((s,i)=>s + (Number(i.qty)||0), 0);
      if (countEl) {
        if (total>0) { countEl.style.display='block'; countEl.textContent = total; }
        else { countEl.style.display='none'; }
      }
    }catch(e){/*ignore*/}
  }

  function renderCartSidebar(){
    try{
      const container = document.querySelector('.cart-content');
      if (!container) return;
      const cart = getCart();
      container.innerHTML = '';
      let totalPrice = 0;
      cart.forEach(item => {
        const itemEl = document.createElement('div'); itemEl.className='cart-item'; itemEl.style.display='flex'; itemEl.style.gap='12px'; itemEl.style.padding='12px 0';
        const imgWrap = document.createElement('div'); imgWrap.className='item-image'; imgWrap.style.width='64px'; imgWrap.style.height='64px'; imgWrap.style.flex='0 0 64px';
        const img = document.createElement('img'); img.src = item.image || '/assets/img/Farm Hub Logo.png'; img.style.width='64px'; img.style.height='64px'; img.style.objectFit='cover'; imgWrap.appendChild(img);
        const details = document.createElement('div'); details.className='item-details'; details.style.flex='1';
        const name = document.createElement('div'); name.className='item-name'; name.textContent = item.name || ''; name.style.fontWeight='600';
        const store = document.createElement('div'); store.className='item-store'; store.textContent = item.store || ''; store.style.fontSize='13px'; store.style.color='#666';
        const qty = document.createElement('div'); qty.textContent = 'Số lượng: ' + (item.qty||1); qty.style.fontSize='13px'; qty.style.color='#444';
        const price = document.createElement('div'); price.className='item-price'; price.textContent = (item.price!=null? Number(item.price).toLocaleString('vi-VN') + 'đ' : ''); price.style.color='#16a34a'; price.style.fontWeight='700';
        details.appendChild(name); details.appendChild(store); details.appendChild(qty); details.appendChild(price);
        const removeWrap = document.createElement('div'); removeWrap.style.flex='0 0 40px'; const remBtn = document.createElement('button'); remBtn.textContent='×'; remBtn.style.border='none'; remBtn.style.background='transparent'; remBtn.style.cursor='pointer'; remBtn.style.fontSize='18px';
        remBtn.addEventListener('click', ()=>{ const c = getCart().filter(ci=>ci.id !== item.id); saveCart(c); renderCartSidebar(); updateCartCount(); }); removeWrap.appendChild(remBtn);
        itemEl.appendChild(imgWrap); itemEl.appendChild(details); itemEl.appendChild(removeWrap);
        container.appendChild(itemEl);
        totalPrice += (Number(item.price)||0) * (Number(item.qty)||1);
      });
      const totalEl = document.querySelector('.cart-footer .cart-total span:last-child'); if (totalEl) totalEl.textContent = totalPrice.toLocaleString('vi-VN') + 'đ';
      updateCartCount();
    }catch(e){ console.error('renderCartSidebar', e); }
  }

  // expose small API globally
  window._cart = {
    get: getCart,
    save: saveCart,
    renderSidebar: renderCartSidebar,
    updateCount: updateCartCount,
    addItem(item){
      try{
        const cart = getCart();
        const existing = cart.find(i=>i.id === item.id || i.name === item.name);
        if (existing) existing.qty = (existing.qty||0) + (Number(item.qty)||1);
        else cart.push(Object.assign({}, item, { qty: Number(item.qty)||1 }));
        saveCart(cart); renderCartSidebar(); updateCartCount();
      }catch(e){console.error(e)}
    }
  };

  // initialize on DOM ready
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ()=>{ window._cart.renderSidebar(); window._cart.updateCount(); });
  else { window._cart.renderSidebar(); window._cart.updateCount(); }
})();

// Categories carousel behavior: transform-based slider with infinite looping
document.addEventListener('DOMContentLoaded', function () {
  // --- Login Captcha: generate image, realtime validation ---
  (function initCaptcha() {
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
        status.textContent = '';
        status.className = 'captcha-status';
        if (submit) submit.disabled = true;
        return;
      }
      if (v === currentCode) {
        status.textContent = 'Mã hợp lệ';
        status.className = 'captcha-status ok';
        input.setAttribute('data-valid', '1');
        if (submit) submit.disabled = false;
      } else {
        status.textContent = 'Mã không đúng';
        status.className = 'captcha-status error';
        input.removeAttribute('data-valid');
        if (submit) submit.disabled = true;
      }
    }

    refresh && refresh.addEventListener('click', refreshCaptcha);
    input && input.addEventListener('input', validateInput);
    // generate initial
    refreshCaptcha();

    // optional: on form submit, ensure captcha valid (extra safety)
    form.addEventListener('submit', function (ev) {
      const ok = input && input.getAttribute('data-valid') === '1';
      if (!ok) {
        ev.preventDefault();
        validateInput();
        input && input.focus();
      }
    });
  })();
  // --- Forgot-password page wiring ---
  (function initForgotPassword() {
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
      if (!phone) { if (msg) { msg.textContent = 'Nhập số điện thoại'; msg.className='form-message error'; } return; }
      try {
        if (msg) { msg.textContent = 'Đang gửi mã...'; msg.className='form-message'; }
        const res = await fetch('/api/users/forgot-password', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ phone }) });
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
      if (!email || !code || !password) { if (msg) { msg.textContent='Vui lòng nhập đủ thông tin'; msg.className='form-message error'; } return; }
      if (password !== pass2) { if (msg) { msg.textContent='Mật khẩu xác nhận không khớp'; msg.className='form-message error'; } return; }
      try {
        if (msg) { msg.textContent='Đang xử lý...'; msg.className='form-message'; }
        const res = await fetch('/api/users/reset-password', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ phone: email, code, password }) });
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
  })();
    // --- Registration submit handler (AJAX) ---
    (function initRegisterSubmit() {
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
        // normalize Vietnam local numbers (0325xxx -> +84325xxx)
        function normalizeVnPhone(phoneRaw) {
          if (!phoneRaw) return '';
          let p = String(phoneRaw).trim().replace(/\s+/g, '').replace(/[^+\d]/g, '');
          if (!p) return '';
          if (p.startsWith('+')) return p;
          if (p.startsWith('0')) return '+84' + p.slice(1);
          if (p.startsWith('84')) return '+' + p;
          return '+84' + p;
        }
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
    })();
    // --- Login submit handler (AJAX) ---
    (function initLoginSubmit() {
      const form = document.getElementById('login-form');
      if (!form) return;
      const msg = document.getElementById('login-msg');
      const usernameEl = document.getElementById('username');
      const passwordEl = document.getElementById('password');
      const captchaInput = document.getElementById('captcha-input');
      const remember = document.getElementById('remember-me');

      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        // captcha must be valid if present
        if (captchaInput && captchaInput.getAttribute('data-valid') !== '1') {
          if (msg) { msg.textContent = 'Vui lòng nhập mã captcha hợp lệ'; msg.className = 'form-message error'; }
          captchaInput && captchaInput.focus();
          return;
        }
        const usernameOrEmail = (usernameEl && usernameEl.value || '').trim();
        const password = (passwordEl && passwordEl.value) || '';
        if (!usernameOrEmail || !password) {
          if (msg) { msg.textContent = 'Vui lòng nhập đầy đủ thông tin'; msg.className = 'form-message error'; }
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
          if (res.ok) {
            if (msg) { msg.textContent = data.message || 'Đăng nhập thành công'; msg.className = 'form-message success'; }
            // store token (remember choice controls storage)
            if (data.token) {
              try {
                if (remember && remember.checked) {
                  localStorage.setItem('token', data.token);
                } else {
                  sessionStorage.setItem('token', data.token);
                }
                // also persist username so UI can show it across pages
                if (data.user && data.user.username) {
                  if (remember && remember.checked) localStorage.setItem('username', data.user.username);
                  else sessionStorage.setItem('username', data.user.username);
                }
              } catch (err) { console.warn('Token store failed', err); }
            }
            // redirect to admin dashboard if admin, otherwise to home page
            const role = data.user && data.user.role;
            setTimeout(()=>{
              if (role === 'admin' || role === 'administrator') {
                window.location.href = '/admin.html';
              } else {
                window.location.href = '/home.html';
              }
            }, 600);
          } else {
            if (msg) { msg.textContent = (data && data.message) || 'Đăng nhập thất bại'; msg.className = 'form-message error'; }
          }
        } catch (err) {
          console.error('Login error', err);
          if (msg) { msg.textContent = 'Lỗi kết nối tới server'; msg.className = 'form-message error'; }
        }
      });
    })();
  const carousels = document.querySelectorAll('.category-carousel');
  carousels.forEach(car => {
    const prev = car.querySelector('.cat-prev');
    const next = car.querySelector('.cat-next');
    const viewport = car.querySelector('.carousel-viewport');
    const track = car.querySelector('.carousel-track');
    if (!track || !viewport) return;

    // original slides (before cloning)
    let originals = Array.from(track.children);
    if (originals.length === 0) return;

  const GAP = parseFloat(getComputedStyle(track).gap) || 14;
    let slideWidth = 0;
    let step = 0;
    let index = 0; // index within originals [0 .. n-1]
    const n = originals.length;
  let isAnimating = false;
  let animFallback = null; // fallback timer to clear isAnimating if transitionend missed

    // create single clones at ends for looping
    const firstClone = originals[0].cloneNode(true);
    const lastClone = originals[originals.length - 1].cloneNode(true);
    firstClone.classList.add('clone');
    lastClone.classList.add('clone');
    track.insertBefore(lastClone, track.firstChild);
    track.appendChild(firstClone);

    // use the updated slides collection (including clones)
    let slides = Array.from(track.children);

    // ensure viewport hides overflow and track uses transform for movement
    track.style.transform = 'translateX(0px)';

    function recalcSizes(instant) {
      // recalc widths and step
      slides = Array.from(track.children);
      // the first real slide is at slides[1]
      const firstReal = slides[1];
      if (!firstReal) return;
      slideWidth = firstReal.getBoundingClientRect().width;
      step = slideWidth + GAP;

      // place to the first real slide (index 0 -> translateX = -step)
      const translate = -(index + 1) * step;
      if (instant) {
        track.style.transition = 'none';
        track.style.transform = `translateX(${translate}px)`;
        // force reflow then restore transition
        void track.offsetHeight;
        track.style.transition = '';
      } else {
        track.style.transform = `translateX(${translate}px)`;
      }
    }

    function moveTo(i) {
      if (isAnimating) return; // prevent overlapping transitions
      isAnimating = true;
      // clear any previous fallback
      if (animFallback) { clearTimeout(animFallback); animFallback = null; }

      index = i;
      track.style.transition = 'transform 360ms cubic-bezier(.22,.9,.32,1)';
      const translate = -(index + 1) * step;
      track.style.transform = `translateX(${translate}px)`;

      // fallback: ensure isAnimating is cleared even if transitionend doesn't fire
      animFallback = setTimeout(() => {
        isAnimating = false;
        animFallback = null;
      }, 520);
    }

    // handle transition end to jump when on clones
    track.addEventListener('transitionend', () => {
      slides = Array.from(track.children);
      const active = slides[index + 1];
      if (!active) return;
      if (active.classList.contains('clone')) {
        // jumped to a clone: map to corresponding real index and jump without animation
        track.style.transition = 'none';
        if (index < 0) {
          // we moved left into lastClone -> go to last real
          index = n - 1;
        } else if (index >= n) {
          // moved right into firstClone -> go to first real
          index = 0;
        }
        const translate = -(index + 1) * step;
        track.style.transform = `translateX(${translate}px)`;
        // force reflow then restore transition
        void track.offsetHeight;
        track.style.transition = '';
      }
      // clear animating flag now that movement settled
      if (animFallback) { clearTimeout(animFallback); animFallback = null; }
      isAnimating = false;
    });

    // Wire buttons
    if (prev) prev.addEventListener('click', (e) => {
      e.preventDefault();
      moveTo(index - 1);
    });
    if (next) next.addEventListener('click', (e) => {
      e.preventDefault();
      moveTo(index + 1);
    });

    // on resize recompute sizes and reposition instantly
    window.addEventListener('resize', () => recalcSizes(true));

    // initial measurement
    // small delay to allow layout
    requestAnimationFrame(() => recalcSizes(true));
  });
});

// --- Auth UI: show username in header and handle logout ---
(function manageAuthUI() {
  function getStoredUsername() {
    return localStorage.getItem('username') || sessionStorage.getItem('username') || null;
  }
  function clearAuth() {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('username');
    } catch (e) { /* ignore */ }
  }

  function makeProfileElement(name) {
    const wrap = document.createElement('div');
    wrap.className = 'user-profile';
    const a = document.createElement('a');
    a.href = '/progfile.html';
    a.className = 'item-right-header profile-link';
    a.innerHTML = `<i class="far fa-user"></i><span>${name}</span>`;
    // Only show profile link in header; logout handled in profile page
    wrap.appendChild(a);
    return wrap;
  }

  function render() {
    const name = getStoredUsername();
    document.querySelectorAll('.right-header').forEach(rh => {
      // find the login anchor that typically links to login.html or shows 'Đăng nhập'
      const anchors = rh.querySelectorAll('a.item-right-header');
      let loginAnchor = null;
      anchors.forEach(a => {
        const txt = (a.textContent || '').trim();
        if (/đăng nhập/i.test(txt) || (a.getAttribute('href')||'').includes('login')) loginAnchor = a;
      });
      // fallback to first anchor
      if (!loginAnchor) loginAnchor = anchors[0];
      if (!loginAnchor) return;

      if (name) {
        // replace login anchor with profile element
        const profileEl = makeProfileElement(name);
        loginAnchor.replaceWith(profileEl);
      } else {
        // ensure anchor is a login link (if it's a profile div from previous render, recreate)
        if (loginAnchor.tagName.toLowerCase() !== 'a') {
          const a = document.createElement('a');
          a.href = '/login.html';
          a.className = 'item-right-header';
          a.innerHTML = '<i class="far fa-user"></i><span>Đăng nhập</span>';
          loginAnchor.replaceWith(a);
        }
      }
    });
  }

  // run on DOM ready
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
})();

// wire category tiles to category page (if present)
(function wireCategoryTiles(){
  function wire(){
    try{
      const cards = document.querySelectorAll('.cat-card, .category-item .cat-title');
      cards.forEach(c=>{
        c.style.cursor = 'pointer';
        c.addEventListener('click', function(e){
          // prevent clicks on nested anchors from double-handling
          e.preventDefault && e.preventDefault();
          const el = this;
          // read visible title text
          let title = '';
          if (el.classList.contains('cat-card')) {
            const t = el.querySelector('.cat-title'); if (t) title = t.textContent;
          } else {
            title = el.textContent || el.innerText || '';
          }
          const t = (title||'').trim();
          if (!t) return;
          // if OCOP tile clicked, open categorys page showing all products
          const low = t.toLowerCase();
          if (low.includes('ocop') || low === 'sản phẩm ocop') {
            window.location.href = '/categorys.html';
            return;
          }
          window.location.href = '/categorys.html?category=' + encodeURIComponent(t);
        });
      });
    }catch(e){ /* ignore */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();

// --- Search autocomplete / typeahead (global) ---
(function searchAutocomplete(){
  function debounce(fn, wait){ let t = null; return function(...args){ clearTimeout(t); t = setTimeout(()=>fn.apply(this,args), wait); }; }

  function createSuggestionBox() {
    const styleId = 'search-suggestions-style';
    if (!document.getElementById(styleId)) {
      const s = document.createElement('style'); s.id = styleId;
      s.textContent = `
      .search-suggestions{position:absolute;background:#fff;border:1px solid #e5e7eb;box-shadow:0 6px 18px rgba(15,23,42,0.08);z-index:10050;width:100%;max-width:420px;border-radius:6px;overflow:hidden}
      .search-suggestions .item{display:flex;gap:8px;padding:8px;align-items:center;cursor:pointer}
      .search-suggestions .item:hover{background:#f8fafc}
      .search-suggestions .thumb{width:44px;height:44px;flex:0 0 44px;border-radius:4px;object-fit:cover}
      .search-suggestions .meta{flex:1;min-width:0}
      .search-suggestions .name{font-size:14px;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .search-suggestions .price{font-size:13px;color:#16a34a;font-weight:700}
      .search-suggestions .active{background:#eef2ff}
      `;
      document.head.appendChild(s);
    }
    const box = document.createElement('div'); box.className = 'search-suggestions'; box.style.display = 'none'; box.setAttribute('data-index','-1');
    return box;
  }

  function setupForInput(input){
    if (!input) return;
    if (input._hasTypeahead) return; input._hasTypeahead = true;
    const wrapper = input.parentElement || document.body;
    if (getComputedStyle(wrapper).position === 'static') wrapper.style.position = 'relative';
    const box = createSuggestionBox(); wrapper.appendChild(box);

    // Position the suggestion box directly below the input and keep it aligned.
    function positionBox(){
      try{
        // compute offsets relative to wrapper
        const inputRect = input.getBoundingClientRect();
        const wrapRect = wrapper.getBoundingClientRect();
        const left = inputRect.left - wrapRect.left;
        const top = inputRect.top - wrapRect.top + input.offsetHeight + 6; // 6px gap
        box.style.left = left + 'px';
        box.style.top = top + 'px';
        box.style.width = Math.max(220, input.offsetWidth) + 'px';
      }catch(e){ /* ignore positioning errors */ }
    }

    // update on resize/scroll to handle layout changes
    window.addEventListener('resize', positionBox);
    window.addEventListener('scroll', positionBox, true);

    let items = [];

    async function fetchSuggestions(q){
      if (!q || q.length < 2) { items = []; render(); return; }
      try {
        const res = await fetch('/api/products/search?q=' + encodeURIComponent(q) + '&limit=6');
        if (!res.ok) { items = []; render(); return; }
        const data = await res.json().catch(()=>({}));
        items = (data && data.products) || [];
        render();
      } catch (e){ items = []; render(); }
    }

    function render(){
      box.innerHTML = '';
      box.setAttribute('data-index','-1');
      if (!items || items.length === 0) { box.style.display = 'none'; return; }
      items.forEach((p, idx)=>{
        const it = document.createElement('div'); it.className = 'item'; it.setAttribute('data-idx', idx);
        const img = document.createElement('img'); img.className = 'thumb'; img.src = p.image || '/assets/img/Farm Hub Logo.png';
        const meta = document.createElement('div'); meta.className = 'meta';
        const name = document.createElement('div'); name.className = 'name'; name.textContent = p.name || '';
        const price = document.createElement('div'); price.className = 'price'; price.textContent = (p.price!=null? Number(p.price).toLocaleString('vi-VN') + 'đ' : '');
        meta.appendChild(name); meta.appendChild(price);
        it.appendChild(img); it.appendChild(meta);
        it.addEventListener('click', ()=>{
          const term = p.name || input.value.trim();
          window.location.href = '/categorys.html?search=' + encodeURIComponent(term);
        });
        box.appendChild(it);
      });
      box.style.display = 'block';
      box.style.width = Math.max(220, input.offsetWidth) + 'px';
    }

    function highlight(dir){
      const cur = parseInt(box.getAttribute('data-index')||'-1',10);
      let next = cur + dir;
      if (next < 0) next = items.length - 1;
      if (next >= items.length) next = 0;
      const children = Array.from(box.children);
      children.forEach(c=>c.classList.remove('active'));
      if (children[next]) { children[next].classList.add('active'); box.setAttribute('data-index', next); }
    }

    input.addEventListener('keydown', function(ev){
      if (!box || box.style.display === 'none') return;
      if (ev.key === 'ArrowDown') { ev.preventDefault(); highlight(1); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); highlight(-1); }
      else if (ev.key === 'Enter') {
        const idx = parseInt(box.getAttribute('data-index')||'-1',10);
        if (idx >= 0 && items[idx]) { ev.preventDefault(); window.location.href = '/categorys.html?search=' + encodeURIComponent(items[idx].name); }
      } else if (ev.key === 'Escape') { box.style.display = 'none'; }
    });

    input.addEventListener('input', debounce(function(){ fetchSuggestions(input.value.trim()); }, 250));
    input.addEventListener('blur', function(){ setTimeout(()=>{ box.style.display = 'none'; }, 180); });
    input.addEventListener('focus', function(){ if (items && items.length) render(); });
    input.addEventListener('keyup', function(ev){ if (ev.key === 'Enter') { const v = input.value.trim(); if (v) window.location.href = '/categorys.html?search=' + encodeURIComponent(v); } });
  }

  function init(){
    const inputs = document.querySelectorAll('#search-input, input.search-input, input[name="q"]');
    inputs.forEach(i=>setupForInput(i));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

// intercept header search form submits and redirect to categorys.html?search=...
document.addEventListener('submit', function(e){
  try{
    const form = e.target;
    if (form && form.classList && form.classList.contains('search-form')) {
      e.preventDefault();
      const input = form.querySelector('#search-input') || form.querySelector('input[name="keyword"]') || form.querySelector('input[name="q"]');
      const v = input && (input.value || '').trim();
      if (v) window.location.href = '/categorys.html?search=' + encodeURIComponent(v);
    }
  }catch(err){/*ignore*/}
}, true);

// --- Logo click handler: redirect to home only if logged in ---
(function() {
  function isLoggedIn() {
    // check if token exists in localStorage or sessionStorage
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    return !!token;
  }

  function setupLogoClickHandler() {
    const logoLink = document.querySelector('.logo-page a');
    if (!logoLink) return;

    logoLink.addEventListener('click', function(e) {
      // if not logged in, prevent default and either go back or stay on current page
      if (!isLoggedIn()) {
        e.preventDefault();
        // try to go back; if no history, do nothing (stay on current page)
        if (window.history.length > 1) {
          window.history.back();
        }
        return;
      }
      // if logged in, allow default behavior (navigate to home.html)
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupLogoClickHandler);
  } else {
    setupLogoClickHandler();
  }
})();
