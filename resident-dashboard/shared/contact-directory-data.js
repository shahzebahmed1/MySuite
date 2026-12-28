const CONTACT_RESIDENT_SEED=portal.people.filter(m=>m.suite&&m.active!==false).map(m=>({...m,id:'cr-'+m.suite,kind:'owner',board:m.role==='board',initials:contactInitials(m.name),phone:'',email:''}));
const CONTACT_BUILDING_SEED=recordsOf('contact');
const CONTACT_CONTRACTOR_SEED=recordsOf('vendor').map(r=>({...r,kind:'contractor'}));
function contactInitials(name) {
  return String(name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join('') || '?';
}

function getDirectoryResidents() {
  return CONTACT_RESIDENT_SEED.map(r => ({ ...r }));
}

function getDirectoryBuildingContacts() {
  const staff = CONTACT_BUILDING_SEED.map(c => ({ ...c }));
  const boardMembers = CONTACT_RESIDENT_SEED
    .filter(r => r.board)
    .map(r => ({
      ...r,
      kind: 'building',
      roleLabel: 'Board member'
    }));
  return [...staff, ...boardMembers];
}

function getDirectoryContractors() {
  const contractors = CONTACT_CONTRACTOR_SEED;
  return contractors.map(c => ({
    ...c,
    documents: (c.documents || []).map(d => ({ ...d }))
  }));
}

function getContractorById(id) {
  const found = getDirectoryContractors().find(c => c.id === id);
  if (!found) return null;
  return {
    ...found,
    documents: (found.documents || []).map(d => ({ ...d }))
  };
}

/* Local demo only. Production requires authenticated manager APIs and private
   document storage; a browser role is not an authorization boundary. */
function saveDirectoryContractor(contractor) {
  if (document.body.dataset.portalRole !== 'manager') throw new Error('Manager access required.');
  const rows = getDirectoryContractors();
  const index = rows.findIndex(row => row.id === contractor.id);
  if (index < 0) rows.push(contractor);
  else rows[index] = contractor;
  try {
    localStorage.setItem('mysuite-approved-contractors', JSON.stringify(rows));
  } catch {
    throw new Error('Could not save in this browser. Storage may be full or disabled. Try fewer or smaller PDFs.');
  }
}

/* Store large PDFs as binary objects, keeping only metadata in localStorage. */
function contractorPdfTransaction(mode, operation) {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('PDF storage is unavailable in this browser. Try a regular browser window.'));
      return;
    }
    let blocked = false;
    const opening = indexedDB.open('mysuite-contractor-pdfs', 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore('pdfs');
    opening.onerror = () => reject(new Error('Could not access PDF storage in this browser.'));
    opening.onblocked = () => {
      blocked = true;
      reject(new Error('Close other portal tabs and try saving again.'));
    };
    opening.onsuccess = () => {
      const db = opening.result;
      if (blocked) { db.close(); return; }
      db.onversionchange = () => db.close();
      let transaction;
      let result;
      try {
        transaction = db.transaction('pdfs', mode);
        const request = operation(transaction.objectStore('pdfs'));
        if (request) request.onsuccess = () => { result = request.result; };
      } catch (error) {
        transaction?.abort();
        db.close();
        reject(error);
        return;
      }
      transaction.oncomplete = () => { db.close(); resolve(result); };
      transaction.onabort = () => {
        db.close();
        reject(new Error('Could not store PDFs. Browser storage may be full or disabled. Try fewer files.'));
      };
      transaction.onerror = () => { /* The abort handler reports transaction failures. */ };
    };
  });
}

async function saveDirectoryContractorWithFiles(contractor, files) {
  if (document.body.dataset.portalRole !== 'manager') throw new Error('Manager access required.');
  const retainedIds = new Set((contractor.documents || []).map(doc => doc.id));
  const removedFiles = (getContractorById(contractor.id)?.documents || [])
    .filter(doc => doc.blobStored && !retainedIds.has(doc.id));
  if (files.length) {
    await contractorPdfTransaction('readwrite', store => {
      files.forEach(({ id, file }) => store.put(file, id));
    });
  }
  try {
    saveDirectoryContractor(contractor);
  } catch (error) {
    if (files.length) {
      try {
        await contractorPdfTransaction('readwrite', store => {
          files.forEach(({ id }) => store.delete(id));
        });
      } catch { /* Metadata was not saved; never report this upload as successful. */ }
    }
    throw error;
  }
  // Clear removed binary files only after the updated document list is saved.
  // A failed save must leave existing PDFs available to the contractor.
  if (removedFiles.length) {
    try {
      await contractorPdfTransaction('readwrite', store => {
        removedFiles.forEach(doc => store.delete(doc.id));
      });
    } catch {
      return { cleanupFailed: true };
    }
  }
  return { cleanupFailed: false };
}

async function readContractorPdf(id) {
  const blob = await contractorPdfTransaction('readonly', store => store.get(id));
  if (!(blob instanceof Blob)) throw new Error('This PDF is no longer stored in this browser.');
  return blob;
}

/** All uploaded contractor documents are available to every portal role. */
function getContractorDocuments(contractor) {
  const list = contractor?.documents || [];
  return list
    .map(d => ({ ...d, status: 'on_file' }));
}

function formatDirectoryDate(dateStr) {
  if (!dateStr) return '—';
  try {
    const [y, mo, d] = String(dateStr).split('-').map(Number);
    return new Date(y, mo - 1, d).toLocaleDateString('en-CA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

/**
 * Demo stand-in for a secured document API.
 * Swap for fetch(`/api/contractors/${id}`) with server-side permission checks.
 */
function fetchDirectoryContractorDetails(id) {
  return new Promise((resolve, reject) => {
    window.setTimeout(() => {
      const contractor = getContractorById(id);
      if (!contractor) {
        reject(new Error('Contractor not found.'));
        return;
      }
      resolve({
        ...contractor,
        documents: getContractorDocuments(contractor)
      });
    }, 280);
  });
}
