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

const BUILDING_DOCUMENTS = [
  {
    id: 'doc-bylaws-2026',
    title: '2026 Consolidated Condominium Bylaws & House Rules',
    filename: 'Point_on_the_Bow_Bylaws_2026.pdf',
    category: 'bylaws',
    categoryLabel: 'Bylaws & Rules',
    updatedAt: '2026-10-14',
    updatedLabel: 'Oct 14, 2026',
    size: '1.4 MB',
    pages: 18,
    sharedBy: 'Sarah Wong, Property Manager',
    badge: 'Updated',
    summary: 'Consolidated building bylaws, quiet hours, balcony standards, and short-term rental restrictions for The Point on the Bow.',
    sections: [
      {
        heading: '1. Quiet Hours & Noise',
        paragraphs: [
          'Quiet hours are observed nightly from 10:00 PM to 7:00 AM Sunday through Thursday, and from 11:00 PM to 8:00 AM on Fridays, Saturdays, and statutory holidays.',
          'Residents are responsible for ensuring guests and service providers respect acoustic standards in hallways, balconies, and common areas.'
        ]
      },
      {
        heading: '2. Balconies & Exterior Appearance',
        paragraphs: [
          'Only CSA-approved electric or natural gas barbecues connected to building gas lines are permitted. Charcoal grills and fire pits are prohibited.',
          'Storage of bicycles, tires, or household clutter on balconies is not permitted. Seasonal furniture and planters must be secured against high winds.'
        ]
      }
    ]
  },
  {
    id: 'doc-ev-parking-policy',
    title: 'EV Charger & Underground Parking Policy',
    filename: 'EV_Charger_Parking_Policy_2026.pdf',
    category: 'bylaws-parking',
    categoryLabel: 'Parking & EV Charging',
    updatedAt: '2026-09-10',
    updatedLabel: 'Sep 10, 2026',
    size: '410 KB',
    pages: 4,
    sharedBy: 'Board of Directors',
    summary: 'Guidelines for Level 2 EV charger installations, metered billing, visitor parking passes, and parkade speed limits.',
    sections: [
      {
        heading: 'EV Charger Installation & Metering',
        paragraphs: [
          'Owners wishing to install a dedicated Level 2 charger at their titled stall must submit an Architectural & Electrical Request using an approved building contractor.',
          'All chargers connect to the building load-management panel and are billed quarterly based on metered kWh usage.'
        ]
      },
      {
        heading: 'Visitor Parking Rules',
        paragraphs: [
          'Visitor stalls on P1 are limited to 48 consecutive hours. Overnight guests must register their license plate with the Concierge before 11:00 PM.'
        ]
      }
    ]
  },
  {
    id: 'doc-pets-common-areas',
    title: 'Pet Registration & Common Area Guidelines',
    filename: 'Pet_and_Common_Area_Rules_2026.pdf',
    category: 'bylaws-pets',
    categoryLabel: 'Pets & Common Areas',
    updatedAt: '2026-08-22',
    updatedLabel: 'Aug 22, 2026',
    size: '340 KB',
    pages: 3,
    sharedBy: 'Sarah Wong, Property Manager',
    summary: 'Pet registration requirements, leash rules in elevators and lobbies, and designated pet relief areas.',
    sections: [
      {
        heading: 'Registration & Limits',
        paragraphs: [
          'Up to two household pets (dogs or cats) are permitted per suite with prior registration through the Management Office.',
          'Pets must remain leashed or carried in all interior common areas, including elevators, lobbies, and the underground parkade.'
        ]
      }
    ]
  },
  {
    id: 'doc-agm-minutes-2026',
    title: 'Annual General Meeting Minutes — Oct 2026',
    filename: 'AGM_Minutes_October_2026.pdf',
    category: 'minutes-agm',
    categoryLabel: 'Annual General Meetings',
    updatedAt: '2026-10-29',
    updatedLabel: 'Oct 29, 2026',
    size: '540 KB',
    pages: 5,
    sharedBy: 'Board of Directors',
    summary: 'Official minutes from the October 22, 2026 Annual General Meeting, including board elections, reserve study review, and owner Q&A.',
    sections: [
      {
        heading: 'Call to Order & Quorum',
        paragraphs: [
          'Meeting held October 22, 2026 at 6:30 PM in the Riverview Lounge and via video conference. Quorum was confirmed with 68% of unit factors represented in person or by proxy.'
        ]
      },
      {
        heading: 'Key Motions & Resolutions',
        bullets: [
          'Approved the 2025–2026 audited financial statements as presented.',
          'Ratified the 2026–2027 Reserve Fund Plan, including lobby vestibule glazing upgrades in Spring 2027.',
          'Elected Alex Morgan and Yuki Tanaka to two-year terms on the Board of Directors.'
        ]
      }
    ]
  },
  {
    id: 'doc-board-minutes-sep',
    title: 'Board of Directors Meeting Minutes — Sep 2026',
    filename: 'Board_Meeting_Minutes_Sep_2026.pdf',
    category: 'minutes-board',
    categoryLabel: 'Board Meetings',
    updatedAt: '2026-09-19',
    updatedLabel: 'Sep 19, 2026',
    size: '380 KB',
    pages: 3,
    sharedBy: 'Board of Directors',
    summary: 'Summary of the September board session covering HVAC winterization, parkade pressure washing, and landscaping renewal.',
    sections: [
      {
        heading: 'Operations & Maintenance Updates',
        bullets: [
          'Autumn HVAC switchover and corridor air filter replacement scheduled for October 5–7.',
          'Parkade P1–P3 annual pressure washing and line repainting completed on schedule.',
          'Approved winter snow-clearing and de-icing contract renewal.'
        ]
      }
    ]
  },
  {
    id: 'doc-budget-2026',
    title: '2026–2027 Approved Operating Budget',
    filename: 'Operating_Budget_2026_2027.pdf',
    category: 'financials-budgets',
    categoryLabel: 'Budgets',
    updatedAt: '2026-11-02',
    updatedLabel: 'Nov 2, 2026',
    size: '890 KB',
    pages: 6,
    sharedBy: 'Alex Morgan, Board Treasurer',
    badge: 'New',
    summary: 'Approved fiscal year operating budget, reserve fund contribution schedule, utility allocations, and monthly fee breakdown.',
    sections: [
      {
        heading: 'Executive Summary',
        paragraphs: [
          'The Board of Directors approved the 2026–2027 operating budget following the October Annual General Meeting. Total operating contributions adjust by 2.8% to reflect municipal utility rate updates and scheduled reserve fund transfers.'
        ]
      },
      {
        heading: 'Annual Allocation Highlights',
        table: {
          headers: ['Budget Category', 'Annual Amount', 'Share'],
          rows: [
            ['Building Utilities (Gas, Water, Common Power)', '$312,400', '34%'],
            ['Reserve Fund Contribution', '$229,500', '25%'],
            ['Concierge, Management & Insurance', '$211,200', '23%'],
            ['Preventive Maintenance & Landscaping', '$165,900', '18%']
          ]
        }
      },
      {
        heading: 'Monthly Fee Schedule',
        paragraphs: [
          'Updated monthly condo fee statements take effect January 1, 2027. Residents enrolled in pre-authorized debit will have their amounts adjusted automatically.'
        ]
      }
    ]
  },
  {
    id: 'doc-reserve-study-2026',
    title: '2026–2030 Reserve Fund Study Summary',
    filename: 'Reserve_Fund_Study_Summary_2026.pdf',
    category: 'financials-reserve',
    categoryLabel: 'Reserve Fund Studies',
    updatedAt: '2026-10-05',
    updatedLabel: 'Oct 5, 2026',
    size: '1.2 MB',
    pages: 14,
    sharedBy: 'Alex Morgan, Board Treasurer',
    summary: 'Five-year capital replacement forecast covering roof membrane, elevator modernization, parkade waterproofing, and boiler systems.',
    sections: [
      {
        heading: 'Capital Plan Overview',
        paragraphs: [
          'The 2026 engineering reserve fund study confirms the building reserve balance remains healthy at 84% funded, with no special assessments projected over the five-year horizon.'
        ]
      },
      {
        heading: 'Scheduled Capital Projects',
        table: {
          headers: ['Component', 'Target Year', 'Estimated Cost'],
          rows: [
            ['Lobby Vestibule Glazing Upgrade', '2027', '$48,000'],
            ['Parkade P1 Membrane Recoating', '2028', '$115,000'],
            ['Elevator Cab & Controller Refresh', '2029', '$190,000']
          ]
        }
      }
    ]
  },
  {
    id: 'doc-move-in-form',
    title: 'Move-In & Freight Elevator Booking Form',
    filename: 'Move_In_Elevator_Booking_Form.pdf',
    category: 'forms',
    categoryLabel: 'Forms & Notices',
    updatedAt: '2026-09-28',
    updatedLabel: 'Sep 28, 2026',
    size: '320 KB',
    pages: 2,
    sharedBy: 'Jordan Kim, Concierge Desk',
    summary: 'Required form to reserve the padded freight elevator for moves or large furniture deliveries at least 72 hours in advance.',
    sections: [
      {
        heading: 'Booking Windows & Deposit',
        paragraphs: [
          'Freight elevator bookings are available Monday through Saturday between 8:30 AM and 4:30 PM in 4-hour blocks. Sunday moves are not permitted.',
          'A refundable $250 damage deposit must be submitted to the Concierge Desk before the elevator is reserved.'
        ]
      },
      {
        heading: 'Submission Checklist',
        bullets: [
          'Completed resident and moving company contact details.',
          'Certificate of Insurance ($2M commercial general liability) if using a professional mover.',
          'Signed acknowledgement of hallway and loading bay protection guidelines.'
        ]
      }
    ]
  },
  {
    id: 'doc-renovation-form',
    title: 'Renovation & Alteration Request Form',
    filename: 'Renovation_Alteration_Request_Form.pdf',
    category: 'forms',
    categoryLabel: 'Forms & Notices',
    updatedAt: '2026-07-22',
    updatedLabel: 'Jul 22, 2026',
    size: '275 KB',
    pages: 3,
    sharedBy: 'Sarah Wong, Property Manager',
    summary: 'Application package for flooring, plumbing, electrical, or structural modifications inside residential suites.',
    sections: [
      {
        heading: 'Permitted Work Hours & Acoustic Standards',
        paragraphs: [
          'Approved renovation work is permitted Monday through Friday from 8:00 AM to 5:00 PM only. No noisy work is allowed on weekends or statutory holidays.',
          'Hard-surface flooring replacements require an acoustic underlayment rated IIC 70 or higher, with product specification sheets attached.'
        ]
      }
    ]
  },
  {
    id: 'doc-welcome-guide',
    title: 'Resident Welcome & Emergency Guide',
    filename: 'Resident_Welcome_Emergency_Guide.pdf',
    category: 'guides',
    categoryLabel: 'Building Guides',
    updatedAt: '2026-08-15',
    updatedLabel: 'Aug 15, 2026',
    size: '1.1 MB',
    pages: 8,
    sharedBy: 'Sarah Wong, Property Manager',
    summary: 'Essential building orientation covering suite shut-off valves, fire muster points, parcel pickup, and waste sorting.',
    sections: [
      {
        heading: 'Emergency Contacts & Shut-Offs',
        paragraphs: [
          'For urgent after-hours emergencies such as active water leaks, elevator entrapment, or security incidents, call the 24/7 Emergency Dispatch line at (403) 555-0199.',
          'In-suite main water shut-off valves are located behind the labeled access panel in your laundry closet.'
        ]
      },
      {
        heading: 'Fire Evacuation & Muster Point',
        paragraphs: [
          'Do not use elevators during a fire alarm. Proceed to the nearest stairwell and exit to ground level. The designated muster point is the Bow River Promenade plaza across 1st Street.'
        ]
      }
    ]
  }
];

/* Builds a simple one-page PDF so Open and Download work without a backend. */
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
