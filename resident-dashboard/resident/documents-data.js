/* MySuite - Building documents for The Point on the Bow.
   Replace with API responses later while preserving this shape. */

const DOCUMENT_CATEGORIES = [
  { id: 'all', label: 'All documents' },
  { id: 'bylaws', label: 'Bylaws & Rules' },
  { id: 'minutes', label: 'Meeting Minutes' },
  { id: 'financials', label: 'Financials' },
  { id: 'forms', label: 'Forms & Notices' },
  { id: 'guides', label: 'Building Guides' }
];

/* Folder tree. Nest folders with "children". A document belongs to the folder
   whose id matches its "category" value. Edit freely. */
const DOCUMENT_FOLDERS = [
  { id: 'bylaws', label: 'Bylaws & Rules', children: [
    { id: 'bylaws-parking', label: 'Parking & EV Charging' },
    { id: 'bylaws-pets', label: 'Pets & Common Areas' }
  ] },
  { id: 'minutes', label: 'Meeting Minutes', children: [
    { id: 'minutes-agm', label: 'Annual General Meetings' },
    { id: 'minutes-board', label: 'Board Meetings' }
  ] },
  { id: 'financials', label: 'Financials', children: [
    { id: 'financials-budgets', label: 'Budgets' },
    { id: 'financials-reserve', label: 'Reserve Fund Studies' }
  ] },
  { id: 'forms', label: 'Forms & Notices' },
  { id: 'guides', label: 'Building Guides' }
];

const BUILDING_DOCUMENTS = recordsOf('document').map(doc=>({...doc,updatedAt:doc.updatedAt.slice(0,10),updatedLabel:doc.updatedLabel||doc.updatedAt.slice(0,10),sharedBy:doc.sharedBy||'Management'}));
function buildDocumentPdfBlob(doc) {
  const pdfText = text => String(text || '')
    .replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');

  const wrap = (text, max = 78) => {
    const lines = [];
    let line = '';
    String(text || '').split(/\s+/).filter(Boolean).forEach(word => {
      const next = line ? `${line} ${word}` : word;
      if (next.length > max && line) { lines.push(line); line = word; } else { line = next; }
    });
    if (line) lines.push(line);
    return lines.length ? lines : [''];
  };

  const rows = [
    { text: 'MYSUITE - THE POINT ON THE BOW', size: 10, gap: 18 },
    { text: doc.title, size: 16, gap: 22 },
    { text: `${doc.categoryLabel} | Updated ${doc.updatedLabel} | ${doc.sharedBy}`, size: 10, gap: 22 },
    ...wrap(doc.summary).map(text => ({ text, size: 11, gap: 16 })),
    { text: '', size: 11, gap: 10 }
  ];
  (doc.sections || []).forEach(section => {
    rows.push({ text: section.heading, size: 13, gap: 20 });
    (section.paragraphs || []).forEach(p => {
      wrap(p).forEach(text => rows.push({ text, size: 11, gap: 15 }));
      rows.push({ text: '', size: 11, gap: 8 });
    });
    (section.bullets || []).forEach(b => wrap(`- ${b}`).forEach(text => rows.push({ text, size: 11, gap: 15 })));
    if (section.table) {
      rows.push({ text: section.table.headers.join('  |  '), size: 10, gap: 15 });
      section.table.rows.forEach(r => rows.push({ text: r.join('  |  '), size: 10, gap: 14 }));
      rows.push({ text: '', size: 11, gap: 8 });
    }
  });

  let y = 748;
  const ops = ['BT'];
  rows.forEach(row => {
    if (y < 60) return;
    if (row.text) {
      ops.push(`/F1 ${row.size} Tf`, `1 0 0 1 54 ${y} Tm`, `(${pdfText(row.text)}) Tj`);
    }
    y -= row.gap;
  });
  ops.push('ET');
  const stream = ops.join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n'
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach(obj => { offsets.push(pdf.length); pdf += obj; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach(o => { pdf += `${String(o).padStart(10, '0')} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
}
