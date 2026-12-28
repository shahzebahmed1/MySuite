(() => {
  const TABS = [
    { id: 'user', label: 'Profile' },
    { id: 'emergency-contacts', label: 'Emergency Contacts' },
    { id: 'fobs', label: 'FOBs, Remotes, Keys and Buzzer Codes' },
    { id: 'vehicles', label: 'Vehicles' },
    { id: 'pets', label: 'Pets' },
    { id: 'assets', label: 'Assets' },
    { id: 'authorizations', label: 'Authorizations' }
  ];

  const tabsEl = document.querySelector('#acct-tabs');
  const contentEl = document.querySelector('#acct-content');
  if (!tabsEl || !contentEl) return;

  const esc = v => String(v ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const account = typeof getCurrentResident === 'function' ? getCurrentResident() : null;
  const fullName = account?.name || '';
  const [defaultFirst, ...restName] = fullName.split(/\s+/);
  const defaultLast = restName.join(' ') || '';
  const suite = account?.suite || '';
  const buildingName = (typeof MOCK_DATA !== 'undefined' && MOCK_DATA.building?.name) || '';

  let state = portal.profile || {
    profile:{unit:suite,firstName:defaultFirst,lastName:defaultLast,company:'',dob:'',userGroup:account.title,email:'',notifications:'Subscribed',assistance:'No',hideLobby:'No',language:'English'},
    phones:[],consents:[],emergencyContacts:[],vehicles:[],pets:[],authorizations:[],twoFactor:{smsEnabled:false,appEnabled:false,phone:''}
  };
  state.profile.userGroup=account.title;
  async function saveState() {
    try { await sendAction('profile',{state}); }
    catch(error){alert(error.message);location.reload();throw error;}
  }

  function activeTabFromHash() {
    const h = location.hash.replace(/^#/, '');
    return TABS.some(t => t.id === h) ? h : 'user';
  }

  let currentTab = activeTabFromHash();

  function renderTabs() {
    tabsEl.innerHTML = TABS.map(tab => `
      <button type="button" class="acct-tab${tab.id === currentTab ? ' is-active' : ''}" data-acct-tab="${tab.id}" role="tab" aria-selected="${tab.id === currentTab}">
        ${esc(tab.label)}
      </button>
    `).join('');
  }

  function renderUserTab() {
    const p = state.profile;
    return `
      <div class="acct-panel-grid">
        <div class="acct-stack">
          <section class="page-panel">
            <div class="acct-card-head">
              <h2>User Profile</h2>
              <button type="button" class="acct-btn" data-acct-action="edit-profile">Edit</button>
            </div>
            <div class="acct-kv-list">
              <div class="acct-kv-row"><span>My Unit(s)</span><strong>Suite ${esc(p.unit)} · ${esc(buildingName)}</strong></div>
              <div class="acct-kv-row"><span>First Name</span><strong>${esc(p.firstName)}</strong></div>
              <div class="acct-kv-row"><span>Last Name</span><strong>${esc(p.lastName)}</strong></div>
              <div class="acct-kv-row"><span>Company Name</span><strong>${esc(p.company || '—')}</strong></div>
              <div class="acct-kv-row"><span>Date of Birth</span><strong>${esc(p.dob)}</strong></div>
              <div class="acct-kv-row"><span>User Group</span><strong>${esc(p.userGroup)}</strong></div>
              <div class="acct-kv-row"><span>Email Address</span><strong>${esc(p.email)}</strong></div>
              <div class="acct-kv-row"><span>Email Notifications</span><strong>${esc(p.notifications)}</strong></div>
              <div class="acct-kv-row"><span>Require Assistance</span><strong>${esc(p.assistance)}</strong></div>
              <div class="acct-kv-row"><span>Hide Unit From Lobby Display</span><strong>${esc(p.hideLobby)}</strong></div>
              <div class="acct-kv-row"><span>Language Preference</span><strong>${esc(p.language)}</strong></div>
            </div>
          </section>
          ${renderCommonElements()}
        </div>

        <div class="acct-stack">
          <section class="page-panel">
            <div class="acct-card-head">
              <h2>Phone Numbers</h2>
              <button type="button" class="acct-btn" data-acct-action="add-phone">+ New</button>
            </div>
            <div class="acct-table-wrap">
              <table class="acct-table">
                <thead><tr><th>Type</th><th>Phone Number</th><th>Notes</th></tr></thead>
                <tbody>
                  ${state.phones.map(ph => `<tr><td><strong>${esc(ph.type)}</strong></td><td>${esc(ph.number)}</td><td>${esc(ph.notes || '—')}</td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          </section>

          <section class="page-panel">
            <div class="acct-card-head">
              <h2>Electronic Consent</h2>
            </div>
            <div class="acct-table-wrap">
              <table class="acct-table">
                <thead><tr><th>Response</th><th>Date Signed</th><th>Consent Form</th></tr></thead>
                <tbody>
                  ${state.consents.map(c => `<tr><td><span class="acct-pill is-done">${esc(c.response)}</span></td><td>${esc(c.date)}</td><td>${esc(c.form)}</td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          </section>

          ${renderTwoFactor()}
        </div>
      </div>`;
  }

  function renderEmergencyContacts() {
    return `
      <section class="page-panel">
        <div class="acct-card-head">
          <h2>Emergency Contacts</h2>
          <button type="button" class="acct-btn" data-acct-action="add-contact">+ Add Contact</button>
        </div>
        <div class="acct-table-wrap">
          <table class="acct-table">
            <thead><tr><th>Name</th><th>Relationship</th><th>Phone</th><th>Email</th><th>Notes</th></tr></thead>
            <tbody>
              ${state.emergencyContacts.map(c => `
                <tr>
                  <td><strong>${esc(c.name)}</strong></td>
                  <td>${esc(c.relation)}</td>
                  <td>${esc(c.phone)}</td>
                  <td>${esc(c.email || '—')}</td>
                  <td>${esc(c.notes || '—')}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </section>`;
  }

  function renderFobs() {
    const fobs = (typeof MOCK_DATA !== 'undefined' && Array.isArray(MOCK_DATA.activeFobs))
      ? MOCK_DATA.activeFobs
      : [];
    const items = fobs.map(num=>({type:'Key Fob',code:`Fob #${num}`,access:'Main Lobby, Elevator, Amenities',holder:fullName,status:'Active'}));
    return `
      <section class="page-panel">
        <div class="acct-card-head">
          <h2>FOBs, Remotes, Keys and Buzzer Codes</h2>
        </div>
        <div class="acct-table-wrap">
          <table class="acct-table">
            <thead><tr><th>Type</th><th>Identifier</th><th>Access / Details</th><th>Assigned To</th><th>Status</th></tr></thead>
            <tbody>
              ${items.map(i => `<tr><td><strong>${esc(i.type)}</strong></td><td>${esc(i.code)}</td><td>${esc(i.access)}</td><td>${esc(i.holder)}</td><td><span class="acct-pill is-done">${esc(i.status)}</span></td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </section>`;
  }

  function renderVehicles() {
    return `
      <section class="page-panel">
        <div class="acct-card-head">
          <h2>Registered Vehicles</h2>
          <button type="button" class="acct-btn" data-acct-action="add-vehicle">+ Add Vehicle</button>
        </div>
        <div class="acct-table-wrap">
          <table class="acct-table">
            <thead><tr><th>Make &amp; Model</th><th>Color</th><th>License Plate</th><th>Assigned Stall</th></tr></thead>
            <tbody>
              ${state.vehicles.map(v => `<tr><td><strong>${esc(v.makeModel)}</strong></td><td>${esc(v.color)}</td><td>${esc(v.plate)}</td><td>${esc(v.stall)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </section>`;
  }

  function renderCommonElements() {
    return `
      <section class="page-panel">
        <div class="acct-card-head"><h2>Common Elements &amp; Exclusive-Use Allocations</h2></div>
        <div class="acct-kv-list">
          <div class="acct-kv-row"><span>Parking Stall</span><strong>${esc(portal.suiteDetails?.parking || 'Unassigned')}</strong></div>
          <div class="acct-kv-row"><span>Storage Locker</span><strong>${esc(portal.suiteDetails?.storage || 'Unassigned')}</strong></div>
        </div>
      </section>`;
  }

  function renderPets() {
    return `
      <section class="page-panel">
        <div class="acct-card-head">
          <h2>Registered Pets</h2>
          <button type="button" class="acct-btn" data-acct-action="add-pet">+ Register Pet</button>
        </div>
        <div class="acct-table-wrap">
          <table class="acct-table">
            <thead><tr><th>Name</th><th>Species &amp; Breed</th><th>Age</th><th>Building Tag</th><th>Status</th></tr></thead>
            <tbody>
              ${state.pets.map(pt => `<tr><td><strong>${esc(pt.name)}</strong></td><td>${esc(pt.species)}</td><td>${esc(pt.age)}</td><td>${esc(pt.tag)}</td><td><span class="acct-pill is-done">${esc(pt.status)}</span></td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </section>`;
  }

  function renderAssets() {
    return `
      <section class="page-panel">
        <div class="acct-card-head"><h2>Suite Assets &amp; Equipment</h2></div>
        <div class="acct-table-wrap">
          <table class="acct-table">
            <thead><tr><th>Asset</th><th>Location</th><th>Model / Serial</th><th>Last Inspected</th></tr></thead>
            <tbody>
              <tr><td colspan="4">No equipment records for this suite.</td></tr>
            </tbody>
          </table>
        </div>
      </section>`;
  }

  function renderAuthorizations() {
    return `
      <section class="page-panel">
        <div class="acct-card-head">
          <h2>Entry &amp; Parcel Authorizations</h2>
          <button type="button" class="acct-btn" data-acct-action="add-auth">+ Add Authorization</button>
        </div>
        <div class="acct-table-wrap">
          <table class="acct-table">
            <thead><tr><th>Authorized Person / Company</th><th>Role</th><th>Permissions</th><th>Valid Through</th></tr></thead>
            <tbody>
              ${state.authorizations.map(a => `<tr><td><strong>${esc(a.person)}</strong></td><td>${esc(a.role)}</td><td>${esc(a.access)}</td><td>${esc(a.valid)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </section>`;
  }

  function renderTwoFactor() {
    const tf = state.twoFactor;
    return `
      <section class="page-panel">
        <div class="acct-card-head"><h2>Two-Factor Authentication (2FA)</h2></div>
        <div class="acct-switch-row">
          <div class="acct-switch-copy">
            <strong>SMS Verification</strong>
            <span>Send a 6-digit verification code to ${esc(tf.phone)} when signing in from a new device.</span>
          </div>
          <button type="button" class="acct-btn ${tf.smsEnabled ? '' : 'is-ghost'}" data-acct-action="toggle-sms">${tf.smsEnabled ? 'Enabled' : 'Enable SMS'}</button>
        </div>
        <div class="acct-switch-row">
          <div class="acct-switch-copy">
            <strong>Authenticator App</strong>
            <span>Use an authenticator app (Google Authenticator, 1Password, Authy) for time-based codes.</span>
          </div>
          <button type="button" class="acct-btn ${tf.appEnabled ? '' : 'is-ghost'}" data-acct-action="toggle-app">${tf.appEnabled ? 'Enabled' : 'Set Up App'}</button>
        </div>
      </section>`;
  }

  const RENDERERS = {
    'user': renderUserTab,
    'emergency-contacts': renderEmergencyContacts,
    'fobs': renderFobs,
    'vehicles': renderVehicles,
    'pets': renderPets,
    'assets': renderAssets,
    'authorizations': renderAuthorizations
  };

  function render() {
    renderTabs();
    const fn = RENDERERS[currentTab] || renderUserTab;
    contentEl.innerHTML = fn();
  }

  function showToast(msg) {
    const toast = document.querySelector('#toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  tabsEl.addEventListener('click', event => {
    const btn = event.target.closest('[data-acct-tab]');
    if (!btn) return;
    currentTab = btn.dataset.acctTab;
    history.replaceState(null, '', `#${currentTab}`);
    render();
  });

  window.addEventListener('hashchange', () => {
    currentTab = activeTabFromHash();
    render();
  });

  contentEl.addEventListener('click', async event => {
    const toastBtn = event.target.closest('[data-acct-toast]');
    if (toastBtn) {
      showToast(toastBtn.dataset.acctToast);
      return;
    }
    const actionBtn = event.target.closest('[data-acct-action]');
    if (!actionBtn) return;
    const action = actionBtn.dataset.acctAction;

    if (action === 'toggle-sms') {
      state.twoFactor.smsEnabled = !state.twoFactor.smsEnabled;
      await saveState();
      render();
      showToast(state.twoFactor.smsEnabled ? 'SMS 2FA enabled.' : 'SMS 2FA disabled.');
    } else if (action === 'toggle-app') {
      state.twoFactor.appEnabled = !state.twoFactor.appEnabled;
      await saveState();
      render();
      showToast(state.twoFactor.appEnabled ? 'Authenticator app enabled.' : 'Authenticator app disabled.');
    } else if (action === 'edit-profile' && typeof openModal === 'function') {
      const p = state.profile;
      openModal('Edit User Profile', `
        <form class="acct-form" id="acct-profile-form">
          <div class="acct-field"><label>Email Address</label><input name="email" type="email" value="${esc(p.email)}" required/></div>
          <div class="acct-field"><label>Language Preference</label><select name="language"><option${p.language === 'English' ? ' selected' : ''}>English</option><option${p.language === 'French' ? ' selected' : ''}>French</option><option${p.language === 'Spanish' ? ' selected' : ''}>Spanish</option></select></div>
          <div class="acct-field"><label>Require Assistance</label><select name="assistance"><option${p.assistance === 'No' ? ' selected' : ''}>No</option><option${p.assistance === 'Yes' ? ' selected' : ''}>Yes</option></select></div>
          <div class="acct-field"><label>Hide Unit From Lobby Display</label><select name="hideLobby"><option${p.hideLobby === 'No' ? ' selected' : ''}>No</option><option${p.hideLobby === 'Yes' ? ' selected' : ''}>Yes</option></select></div>
          <button type="submit" class="acct-btn">Save Changes</button>
        </form>
      `);
      document.querySelector('#acct-profile-form')?.addEventListener('submit', async e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        state.profile.email = String(fd.get('email') || p.email);
        state.profile.language = String(fd.get('language') || p.language);
        state.profile.assistance = String(fd.get('assistance') || p.assistance);
        state.profile.hideLobby = String(fd.get('hideLobby') || p.hideLobby);
        await saveState();
        document.querySelector('#modal')?.close();
        render();
        showToast('Profile updated.');
      });
    } else if (action === 'add-phone' && typeof openModal === 'function') {
      openModal('Add Phone Number', `
        <form class="acct-form" id="acct-phone-form">
          <div class="acct-field"><label>Type</label><select name="type"><option>Cell / Mobile</option><option>Home</option><option>Work</option></select></div>
          <div class="acct-field"><label>Phone Number</label><input name="number" type="tel" placeholder="(403) 555-0100" required/></div>
          <div class="acct-field"><label>Notes</label><input name="notes" type="text" placeholder="Optional"/></div>
          <button type="submit" class="acct-btn">Add Phone</button>
        </form>
      `);
      document.querySelector('#acct-phone-form')?.addEventListener('submit', async e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        state.phones.push({ type: String(fd.get('type')), number: String(fd.get('number')), notes: String(fd.get('notes') || '') });
        await saveState();
        document.querySelector('#modal')?.close();
        render();
        showToast('Phone number added.');
      });
    } else if (typeof openModal === 'function') {
      const config={
        'add-contact':['Emergency contact','emergencyContacts',{name:'Name',relation:'Relationship',phone:'Phone',email:'Email',notes:'Notes'}],
        'add-vehicle':['Vehicle','vehicles',{makeModel:'Make and model',color:'Colour',plate:'Licence plate',stall:'Parking stall'}],
        'add-pet':['Pet','pets',{name:'Name',species:'Species and breed',age:'Age',tag:'Tag'}],
        'add-auth':['Authorization','authorizations',{person:'Name',role:'Relationship',access:'Access details',valid:'Valid until'}]
      }[action];
      if(!config)return;
      const [label,key,fields]=config;
      openModal(label,`<form class="acct-form" id="account-record">${Object.entries(fields).map(([k,v])=>`<label class="acct-field">${v}<input name="${k}" maxlength="180" ${['notes','email','tag','stall'].includes(k)?'':'required'}></label>`).join('')}<button class="acct-btn">Save</button></form>`);
      document.querySelector('#account-record').onsubmit=async e=>{
        e.preventDefault();
        const row=Object.fromEntries(new FormData(e.target));
        if(key==='pets')row.status='Registered';
        state[key].push(row);
        await saveState();
        document.querySelector('#modal').close();render();showToast(label+' saved.');
      };
    }
  });

  render();

  const TAB_STYLE_KEY = 'mysuite-my-account-tab-style-v1';
  const TAB_STYLE_VALID = ['fit', 'spread', 'underline'];
  const tabStyleRadios = document.querySelectorAll('input[name="acct-tab-style"]');
  const savedTabStyle = (() => {
    try { return localStorage.getItem(TAB_STYLE_KEY) || 'fit'; } catch (_) { return 'fit'; }
  })();
  let activeTabStyle = TAB_STYLE_VALID.includes(savedTabStyle) ? savedTabStyle : 'fit';

  function applyTabStyle(style) {
    activeTabStyle = TAB_STYLE_VALID.includes(style) ? style : 'fit';
    document.body.dataset.acctTabStyle = activeTabStyle;
    tabStyleRadios.forEach(r => { r.checked = r.value === activeTabStyle; });
    try { localStorage.setItem(TAB_STYLE_KEY, activeTabStyle); } catch (_) {}
  }

  tabStyleRadios.forEach(r => {
    r.addEventListener('change', () => {
      if (r.checked) applyTabStyle(r.value);
    });
  });
  applyTabStyle(activeTabStyle);
})();
