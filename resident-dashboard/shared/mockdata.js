// Adapter for the existing resident views. The server supplies only authorized records.
const MOCK_DATA = window.portal;
const DEMO_RESIDENTS = portal.people;
function getSessionAccount() {
  return portal.me;
}
function getCurrentResident() {
  return portal.me;
}
function accountFirstName(account) {
  if (!account?.name) return '';
  return account.name.split(/\s+/)[0];
}

function accountSubtitle(account) {
  if (!account) return '';
  if (account.role === 'resident' || account.role === 'board') {
    const bits = [account.title];
    if (account.suite) bits.push(`Suite ${account.suite}`);
    return bits.join(' · ');
  }
  if (account.role === 'staff') {
    return [account.title, account.station].filter(Boolean).join(' · ');
  }
  return account.title || '';
}

function accountPortalLine(account) {
  if (!account) return '';
  if (account.suite) return `${account.name} · Suite ${account.suite}`;
  if (account.station) return `${account.name} · ${account.station}`;
  if (account.title) return `${account.name} · ${account.title}`;
  return account.name;
}

function fillText(el, value) {
  if (!el) return;
  el.textContent = value == null ? '' : String(value);
}

/* Fills sidebar / greeting / avatar hooks from MOCK_DATA.session */
function applyLoggedInUser(roleKey) {
  const account = getSessionAccount(roleKey);
  if (!account) return account;

  const first = accountFirstName(account);
  const subtitle = accountSubtitle(account);
  const building = MOCK_DATA.building.name;

  document.querySelectorAll('[data-user-name]').forEach((el) => fillText(el, account.name));
  document.querySelectorAll('[data-user-initials]').forEach((el) => fillText(el, account.initials));
  document.querySelectorAll('[data-user-subtitle]').forEach((el) => fillText(el, subtitle));
  document.querySelectorAll('[data-user-suite]').forEach((el) => {
    fillText(el, account.suite ? `Suite ${account.suite}` : '');
  });
  document.querySelectorAll('[data-user-station]').forEach((el) => fillText(el, account.station || ''));
  document.querySelectorAll('[data-user-title]').forEach((el) => fillText(el, account.title || ''));
  document.querySelectorAll('[data-user-building]').forEach((el) => fillText(el, building));
  document.querySelectorAll('[data-user-greeting]').forEach((el) => {
    const template = el.dataset.userGreeting || 'Hello, {first}';
    fillText(el, template.replace('{first}', first).replace('{name}', account.name));
  });
  document.querySelectorAll('[data-user-profile-label]').forEach((el) => {
    el.setAttribute('aria-label', `View ${first || account.name}'s profile`);
  });

  return account;
}
