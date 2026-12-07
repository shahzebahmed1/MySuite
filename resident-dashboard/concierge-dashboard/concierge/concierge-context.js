/* Shared building-wide context for the concierge prototype. */
const CONCIERGE_ACTIVITY_KEY = 'mysuite-concierge-building-activity-v1';
function conciergeToday() { return new Intl.DateTimeFormat('en-CA', { timeZone:'America/Edmonton', year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date()); }
function getConciergeActivity() {
 try { const saved=JSON.parse(localStorage.getItem(CONCIERGE_ACTIVITY_KEY)); if(saved && Array.isArray(saved.entries) && Array.isArray(saved.notes)) return saved; } catch {}
 return { entries:[], notes:[] };
}
