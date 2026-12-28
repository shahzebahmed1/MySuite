/* Permanent resident dashboard appearance. */
(() => {
  const root = document.documentElement;
  root.setAttribute('data-reference-layout', '');
  root.dataset.communityUnderline = 'full';
  const badgeKey = 'mysuite-resident-board-badge-visible';
  if (portal.me.role !== 'board') {
    root.dataset.boardBadgeVisible = 'false';
    return;
  }
  let boardVisible = true;
  try { boardVisible = localStorage.getItem(badgeKey) !== 'false'; } catch {}
  root.dataset.boardBadgeVisible = String(boardVisible);

  function toggleBoardBadge(weather) {
    boardVisible = !boardVisible;
    root.dataset.boardBadgeVisible = String(boardVisible);
    weather.setAttribute('aria-pressed', String(boardVisible));
    try { localStorage.setItem(badgeKey, String(boardVisible)); } catch {}
  }
  document.addEventListener('click', event => {
    const weather = event.target.closest('[data-toggle-board-badge]');
    if (weather) toggleBoardBadge(weather);
  });
  document.addEventListener('keydown', event => {
    const weather = event.target.closest('[data-toggle-board-badge]');
    if (weather && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      toggleBoardBadge(weather);
    }
  });
  root.style.setProperty('--reference-banner-image', "url('../assets/hero-condo-courtyard.png')");
  root.style.setProperty('--reference-banner-y', '67%');
})();
