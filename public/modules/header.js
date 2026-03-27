// public/modules/header.js
// Header sticky behavior

export function initStickyHeader() {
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
}
