// public/app.js
// Main entry point - initializes all frontend modules

import { initSlider } from './modules/sliders.js';
import { initStickyHeader } from './modules/header.js';
import { initCart } from './modules/cart.js';
import { initCaptcha } from './modules/captcha.js';
import { initForgotPassword, initRegisterSubmit, initLoginSubmit } from './modules/forms.js';

// Initialize all modules when DOM is ready
function initializeApp() {
  console.log('Initializing FarmHub application...');
  
  // Initialize core UI components
  initSlider();
  initStickyHeader();
  initCart();
  
  // Initialize form handlers based on page
  document.addEventListener('DOMContentLoaded', () => {
    initCaptcha();
    initForgotPassword();
    initRegisterSubmit();
    initLoginSubmit();
  });
}

// Start initialization
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}
