/* Permanent resident dashboard appearance. */
(() => {
  const root = document.documentElement;
  root.setAttribute('data-reference-layout', '');
  root.dataset.communityUnderline = 'full';
  root.style.setProperty('--reference-banner-image', "url('../assets/hero-condo-courtyard.png')");
  root.style.setProperty('--reference-banner-y', '67%');
})();
