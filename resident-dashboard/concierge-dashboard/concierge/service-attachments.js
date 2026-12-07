/* Store request file contents separately from the JSON request records. */
function serviceAttachmentStore(mode, operation) {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open('mysuite-service-attachments', 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore('files');
    opening.onerror = () => reject(new Error('File storage is unavailable. Please try again.'));
    opening.onsuccess = () => {
      const db = opening.result;
      const transaction = db.transaction('files', mode);
      let result;
      try { result = operation(transaction.objectStore('files')); }
      catch (error) { db.close(); reject(error); return; }
      transaction.oncomplete = () => { db.close(); resolve(result?.result); };
      transaction.onerror = () => { db.close(); reject(new Error('Files could not be saved. Please try again.')); };
      transaction.onabort = () => { db.close(); reject(new Error('File storage was interrupted. Please try again.')); };
    };
  });
}
