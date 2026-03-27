// public/modules/sliders.js
// Carousel/slider handling for hero section

export function initSlider() {
  const hero = document.querySelector('.slider');
  if (!hero) return;
  
  const track = hero.querySelector('.slider-track');
  if (!track) return;
  
  let originals = Array.from(track.children);
  if (originals.length === 0) return;
  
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
