// public/modules/cart.js
// Cart helpers (global) - localStorage management and UI rendering

function getCart(){ 
  try { 
    return JSON.parse(localStorage.getItem('cart')||'[]')||[] 
  } catch(e){ 
    return [] 
  } 
}

function saveCart(cart){ 
  try{ 
    localStorage.setItem('cart', JSON.stringify(cart)); 
  }catch(e){}
}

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
export function initCart() {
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
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ()=>{ 
      window._cart.renderSidebar(); 
      window._cart.updateCount(); 
    });
  } else { 
    window._cart.renderSidebar(); 
    window._cart.updateCount(); 
  }
}
