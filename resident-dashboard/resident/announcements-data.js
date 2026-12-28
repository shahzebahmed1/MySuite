const ANNOUNCEMENT_STORAGE_KEY='announcements';
function getAnnouncements(){return recordsOf('announcement');}
function canPublishAnnouncements(){return portal.me.insights;}
async function publishAnnouncement(values){
  portal.items.unshift(await sendAction('publish',{...values,type:'announcement',note:values.body}));
}
function escapeAnnouncementHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function sortAnnouncementsNewestFirst(list) {
  return [...list].sort((a, b) => new Date(b.postedAt) - new Date(a.postedAt));
}

function formatAnnouncementWhen(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (sameDay) {
      return d.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' });
    }
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

function findAnnouncementById(id) {
  return getAnnouncements().find(a => a.id === id) || null;
}

function renderAnnouncementRow(item, options = {}) {
  const when = formatAnnouncementWhen(item.postedAt);
  const meta = [options.showCategory === false ? null : item.category, when].filter(Boolean).join(' · ');
  const icon = ['pool', 'users', 'building', 'megaphone'].includes(item.icon) ? item.icon : 'megaphone';
  return `<button type="button" class="announcement" data-announcement="${escapeAnnouncementHtml(item.id)}">
    <span class="tile-icon"><i data-icon="${icon}"></i></span>
    <span>
      <strong>${escapeAnnouncementHtml(item.title)}${options.showAttachment ? ' <i data-icon="paperclip"></i>' : ''}</strong>
      <small>${escapeAnnouncementHtml(item.summary)}</small>
      <em>${escapeAnnouncementHtml(meta)}</em>
    </span>
    <i data-icon="chevron"></i>
  </button>`;
}

function announcementBodyHtml(item) {
  if (!Array.isArray(item.paragraphs)) {
    const paragraphs = String(item.body || item.summary || '')
      .split(/\n{2,}/)
      .map(paragraph => paragraph.trim())
      .filter(Boolean);
    return paragraphs.map(paragraph => `<p>${escapeAnnouncementHtml(paragraph)}</p>`).join('');
  }
  const list = Array.isArray(item.bullets) && item.bullets.length
    ? `<ul>${item.bullets.map(point => `<li>${escapeAnnouncementHtml(point)}</li>`).join('')}</ul>`
    : '';
  const closing = (item.closingParagraphs || [])
    .map(paragraph => `<p>${escapeAnnouncementHtml(paragraph)}</p>`)
    .join('');
  const signature = Array.isArray(item.signature) && item.signature.length
    ? `<p class="announcement-signature">${item.signature.map(line => escapeAnnouncementHtml(line)).join('<br>')}</p>`
    : '';
  return item.paragraphs.map(paragraph => `<p>${escapeAnnouncementHtml(paragraph)}</p>`).join('') + list + closing + signature;
}

function announcementDetailHtml(item, options = {}) {
  trackView('announcement',item.id);
  if (options.readable) {
    const date = new Date(item.postedAt);
    const validDate = item.postedAt && !Number.isNaN(date.getTime());
    const posted = validDate ? date.toLocaleString('en-US', {timeZone:'America/Edmonton', month:'long', day:'numeric', year:'numeric', hour:'numeric', minute:'2-digit'}) : '';
    const category = item.category ? `<span class="announcement-category">${escapeAnnouncementHtml(item.category)}</span>` : '';
    const details = [
      posted ? `<div><dt>Posted</dt><dd><time datetime="${escapeAnnouncementHtml(date.toISOString())}">${escapeAnnouncementHtml(posted)}</time></dd></div>` : '',
      item.postedBy ? `<div><dt>From</dt><dd>${escapeAnnouncementHtml(item.postedBy)}</dd></div>` : ''
    ].filter(Boolean).join('');
    return `<div class="announcement-detail-meta">${category}${details ? `<dl>${details}</dl>` : ''}</div><div class="announcement-message">${announcementBodyHtml(item)}</div>`;
  }
  const when = formatAnnouncementWhen(item.postedAt);
  const meta = [item.category, when, item.postedBy].filter(Boolean).join(' · ');
  return `<div class="dialog-info">${escapeAnnouncementHtml(meta)}</div><div class="announcement-message">${announcementBodyHtml(item)}</div>`;
}
