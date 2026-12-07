/* One reversible layout choice; existing appearance preferences remain intact. */
(() => {
  const key = 'mysuite-resident-compact-reference-v1';
  const positionKey = 'mysuite-resident-compact-banner-y-v1';
  const imageKey = 'mysuite-resident-compact-banner-image-v1';
  const images = { skyline:'hero-bridge-panorama.png', lighter:'hero-bridge-lighter.png', 'blue-sweep':'hero-blue-sweep.png', 'riverside':'hero-riverside-park.png', 'courtyard':'hero-condo-courtyard.png' };
  const validImage = value => Object.hasOwn(images, value) ? value : 'skyline';
  let image = 'skyline';
  try { image = validImage(localStorage.getItem(imageKey)); } catch {}
  document.documentElement.style.setProperty('--reference-banner-image', `url('../assets/${images[image]}')`);
  const underlineKey = 'mysuite-resident-community-underline-v1';
  const underlineOptions = ['none', 'full', 'blue', 'gray'];
  const validUnderline = value => underlineOptions.includes(value) ? value : 'none';
  let underline = 'none';
  try { underline = validUnderline(localStorage.getItem(underlineKey)); } catch {}
  document.documentElement.dataset.communityUnderline = underline;
  const clampPosition = value => value !== null && value !== '' && Number.isFinite(Number(value)) ? Math.max(0, Math.min(100, Number(value))) : 64;
  let position = 64;
  try { position = clampPosition(localStorage.getItem(positionKey)); } catch {}
  document.documentElement.style.setProperty('--reference-banner-y', `${position}%`);
  let enabled = true;
  try { enabled = localStorage.getItem(key) !== 'off'; } catch {}
  document.documentElement.toggleAttribute('data-reference-layout', enabled);
  function init() {
    const toggle = document.querySelector('#reference-layout-toggle');
    if (!toggle) return;
    toggle.checked = enabled;
    const imageSelect = document.querySelector('#reference-banner-image');
    function applyImage() {
      document.documentElement.style.setProperty('--reference-banner-image', `url('../assets/${images[image]}')`);
      if (imageSelect) imageSelect.value = image;
    }
    applyImage();
    imageSelect?.addEventListener('change', () => {
      image = validImage(imageSelect.value);
      applyImage();
      try { localStorage.setItem(imageKey, image); } catch {}
    });
    const underlineSelect = document.querySelector('#community-underline-style');
    function applyUnderline() {
      document.documentElement.dataset.communityUnderline = underline;
      if (underlineSelect) underlineSelect.value = underline;
    }
    applyUnderline();
    underlineSelect?.addEventListener('change', () => {
      underline = validUnderline(underlineSelect.value);
      applyUnderline();
      try { localStorage.setItem(underlineKey, underline); } catch {}
    });
    const slider = document.querySelector('#reference-banner-y');
    const output = document.querySelector('#reference-banner-y-value');
    function applyPosition() {
      document.documentElement.style.setProperty('--reference-banner-y', `${position}%`);
      if (slider) slider.value = String(position);
      if (output) output.value = `${position}%`;
    }
    applyPosition();
    slider?.addEventListener('input', () => {
      position = clampPosition(slider.value);
      applyPosition();
      try { localStorage.setItem(positionKey, String(position)); } catch {}
    });
    function apply() {
      document.documentElement.toggleAttribute('data-reference-layout', enabled);
      toggle.checked = enabled;
      window.dispatchEvent(new Event('resident-dashboard-layout-change'));
    }
    toggle.addEventListener('change', () => {
      enabled = toggle.checked;
      try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch {}
      apply();
    });
    window.addEventListener('storage', event => {
      if (event.key === imageKey) {
        image = validImage(event.newValue);
        applyImage();
        return;
      }
      if (event.key === underlineKey) {
        underline = validUnderline(event.newValue);
        applyUnderline();
        return;
      }
      if (event.key === positionKey) {
        position = clampPosition(event.newValue);
        applyPosition();
        return;
      }
      if (event.key !== key) return;
      enabled = event.newValue !== 'off';
      apply();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
