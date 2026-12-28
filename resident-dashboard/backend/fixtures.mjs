function demoIsoDate(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/* A day in a month relative to today; 0 is the current month. */
function demoMonthDay(monthOffset, day) {
  const now = new Date();
  return demoIsoDate(new Date(now.getFullYear(), now.getMonth() + monthOffset, day));
}

/* A local timestamp a number of days back, so demo recency stays truthful. */
function demoDaysAgo(days, hour = 9, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const pad = (value) => String(value).padStart(2, '0');
  return `${demoIsoDate(date)}T${pad(hour)}:${pad(minute)}:00`;
}

/* A day ahead as a date-only string, for schedules that must stay upcoming. */
function demoDaysAhead(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return demoIsoDate(date);
}

/* Replace with the real statement endpoint; keep the same shape. */
function demoResidentPayments() {
  return [
    {
      id: 'pay-fee-next',
      label: 'Monthly condo fee',
      amountCents: 61200,
      dueDate: demoMonthDay(1, 1),
      status: 'due',
      autopay: false,
      covers: 'Suite 101 fees, parking P2, and locker 2B',
    },
    {
      id: 'pay-fee-last',
      label: 'Monthly condo fee',
      amountCents: 61200,
      dueDate: demoMonthDay(0, 1),
      status: 'paid',
      autopay: false,
      paidOn: demoMonthDay(-1, 28),
    },
    {
      id: 'pay-fee-prior',
      label: 'Monthly condo fee',
      amountCents: 61200,
      dueDate: demoMonthDay(-1, 1),
      status: 'paid',
      autopay: false,
      paidOn: demoMonthDay(-2, 28),
    },
  ];
}

const residents = [
  { suite: '101', name: 'Maria Santos', role: 'Resident' },
  { suite: '204', name: 'David Chen', role: 'Resident' },
  { suite: '312', name: 'Priya Nair', role: 'Resident' },
  { suite: '402', name: 'James Okafor', role: 'Resident' },
  { suite: '501', name: 'Emily Larsson', role: 'Resident' },
  { suite: '709', name: 'Marcus Webb', role: 'Resident' },
  { suite: '803', name: 'Yuki Tanaka', role: 'Resident · Board member' },
  { suite: '1108', name: 'Fatima Al-Rashid', role: 'Resident' },
  { suite: '1204', name: 'Alex Morgan', role: 'Resident · Board member' },
];
const records = {
  notices: [
    {
      id: 'notice-water',
      title: 'Water shut off this Thursday',
      category: 'Building update',
      postedAt: demoDaysAgo(2, 9, 0),
      body: 'Water will be shut off Thursday from 9–11 a.m. for riser repairs. Store water if you will need it during that window.',
    },
    {
      id: 'notice-parking',
      title: 'Visitor parking rules',
      category: 'Community',
      postedAt: demoDaysAgo(5, 15, 30),
      body: 'Visitor passes are now required after 6 p.m. Register guests at the front desk or through MySuite before they arrive.',
    },
    {
      id: 'notice-fire',
      title: 'Annual fire alarm testing',
      category: 'Safety',
      postedAt: demoDaysAgo(9, 8, 0),
      body: 'Alarm testing runs next week between 10 a.m. and noon. Alarms will sound intermittently; no evacuation is required.',
    },
  ],

  /* Violations recorded against the signed-in resident's suite. */
  violations: [
    {
      id: 'vio-1',
      reference: 'V-26-041',
      category: 'Noise',
      issuedOn: '2026-11-09',
      summary: 'Noise complaint from Suite 903 at 10:40 p.m. Quiet hours begin at 10 p.m.',
      status: 'open',
      fineCents: 10000,
      dueOn: '2026-12-01',
    },
    {
      id: 'vio-2',
      reference: 'V-26-037',
      category: 'Parking',
      issuedOn: '2026-10-21',
      summary: 'Vehicle left in a visitor stall overnight without a pass.',
      status: 'paid',
      fineCents: 7500,
      dueOn: '2026-11-05',
      paidOn: '2026-11-03',
    },
    {
      id: 'vio-3',
      reference: 'V-26-029',
      category: 'Amenity',
      issuedOn: '2026-09-30',
      summary: 'Common room occupied after posted hours; lights and chairs left out.',
      status: 'disputed',
      fineCents: 5000,
      dueOn: '2026-10-14',
    },
  ],

  /* What the building holds on file for the signed-in suite. */
  suiteRecord: {
    rows: [
      { label: 'Active Fobs', value: 'Fob #1483, Fob #2948' },
      { label: 'Parking', value: 'P2 · Stall 114' },
      { label: 'Storage', value: 'Locker 2B' },
      { label: 'Insurance', value: 'Wawanesa · expires Mar 15, 2027', pill: 'On file', tone: 'done' },
      { label: 'Emergency contact', value: 'Ana Santos · (403) 555-0188' },
    ],
  },

  /* Dates are generated relative to today so the card always has a live booking.
     Status is derived from the clock in resident/app.js — do not hardcode labels. */
};
function demoEventAt(daysAhead, hour = 15, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(hour)}:${pad(minute)}:00`;
}

function demoEventWhenLabel(daysAhead, rangeLabel) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const day = date.toLocaleDateString('en-CA', { weekday: 'long', month: 'short', day: 'numeric' });
  return rangeLabel ? `${day} · ${rangeLabel}` : day;
}

/* Posted dates are generated relative to today so the sample always reads as
   recent, and each row on the home dashboard states its own age. */
const ANNOUNCEMENT_SEED = [
  {
    id: 'ann-1007',
    title: 'Garbage Disposal & Property Maintenance Reminder',
    summary: 'Please secure garbage bins and keep properties, sidewalks, and landscaping clear.',
    cardPreview:
      'Dear Cornerstone Residents, we would like to remind all homeowners of the importance of maintaining our community standards. Recently, improperly secured garbage has scattered litter across properties, roadways, and common areas, especially during strong winds. This has created an unsightly and potentially unhygienic environment, and some properties have not been regularly tidied. To help maintain the cleanliness, safety, and overall appearance of our community, please secure bins and keep exterior areas clear. Thank you for your cooperation and for helping keep our community clean, safe, and welcoming for everyone.',
    cardBody:
      'Dear Cornerstone Residents, we would like to remind all homeowners of the importance of maintaining our community standards. Recently, improperly secured garbage has scattered litter across properties, roadways, and common areas, especially in strong winds.',
    body: 'Dear Cornerstone Residents,\n\nWe would like to take this opportunity to remind all homeowners of the importance of maintaining our community standards.\n\nRecently, there has been an increase in improperly secured garbage, which has resulted in litter being scattered across properties, roadways, and common areas—particularly during periods of strong wind. This has created an unsightly and potentially unhygienic environment within our neighborhood. Additionally, some properties have not been regularly tidied, leading to visible debris.\n\nTo help maintain the cleanliness, safety, and overall appearance of our community, we kindly ask all residents to secure garbage bins properly, return bins promptly after collection, keep properties clean and free of debris, clear snow and ice from adjacent sidewalks, and maintain lawns and landscaping.\n\nThese responsibilities are outlined in the HOA guidelines and are essential to preserving the quality of life in Cornerstone.\n\nWe appreciate your cooperation and commitment to keeping our community clean, safe, and welcoming for all residents. Should you have any questions or require further information, please refer to the HOA guidelines or contact management. You can access these documents on Condo Café.\n\nThank you for your attention to this matter.\n\nSincerely,\nAstoria Asset Management\nOn behalf of the Board of Directors\nCornerstone HOA',
    paragraphs: [
      'Dear Cornerstone Residents,',
      'We would like to take this opportunity to remind all homeowners of the importance of maintaining our community standards.',
      'Recently, there has been an increase in improperly secured garbage, which has resulted in litter being scattered across properties, roadways, and common areas—particularly during periods of strong wind. This has created an unsightly and potentially unhygienic environment within our neighborhood. Additionally, some properties have not been regularly tidied, leading to visible debris.',
      'To help maintain the cleanliness, safety, and overall appearance of our community, we kindly ask all residents to:',
    ],
    bullets: [
      'Secure garbage bins properly, ensuring lids are fully closed and, if necessary, using bungee cords to prevent them from opening in windy conditions.',
      'Return bins promptly to your property after collection days.',
      'Keep properties clean and free of debris, including regularly tidying exterior areas.',
      'Clear snow and ice from sidewalks adjacent to your property during the winter months. (Please call 311 to report unsafe sidewalk conditions)',
      'Maintain lawns and landscaping, including regular grass cutting during the growing season.',
    ],
    closingParagraphs: [
      'These responsibilities are outlined in the HOA guidelines and are essential to preserving the quality of life in Cornerstone.',
      'We appreciate your cooperation and commitment to keeping our community clean, safe, and welcoming for all residents. Should you have any questions or require further information, please refer to the HOA guidelines or contact management. You can access these documents on Condo Café.',
      'Thank you for your attention to this matter.',
    ],
    signature: [
      'Sincerely,',
      'Astoria Asset Management',
      'On behalf of the Board of Directors',
      'Cornerstone HOA',
    ],
    category: 'Maintenance',
    icon: 'megaphone',
    postedAt: demoDaysAgo(0, 11, 30),
    postedBy: 'Astoria Asset Management',
    postedRole: 'board',
  },
  {
    id: 'ann-1004',
    title: 'Lobby refresh',
    summary: 'New seating arrives next week. The lobby will remain open.',
    body: 'New seating and updated furnishings will arrive in the lobby next week. The lobby will remain open during delivery. Please leave room for the delivery team.',
    category: 'Building update',
    icon: 'building',
    postedAt: demoDaysAgo(0, 8, 0),
    postedBy: 'Building management',
  },
  {
    id: 'ann-1003',
    title: 'Pool maintenance',
    summary: 'Pool will be closed on Friday for scheduled maintenance.',
    body: 'The pool will be closed this Friday for scheduled maintenance. Thank you for your patience while we keep our amenities in great shape.',
    category: 'Building update',
    icon: 'pool',
    postedAt: demoDaysAgo(0, 9, 20),
    postedBy: 'Building management',
  },
  {
    id: 'ann-1002',
    title: 'Community social',
    type: 'event',
    eventDate: demoEventAt(5, 15, 0),
    eventWhen: demoEventWhenLabel(5, '3–5 PM'),
    summary: 'Meet your neighbours in the common room.',
    body: 'Join your neighbours in the common room from 3:00–5:00 PM. Drop by for coffee, conversation, and a chance to meet the community.',
    category: 'Community',
    icon: 'users',
    postedAt: demoDaysAgo(1, 16, 30),
    postedBy: 'Building management',
  },
  {
    id: 'ann-1005',
    title: 'Yoga on the terrace',
    type: 'event',
    eventDate: demoEventAt(9, 9, 0),
    eventWhen: demoEventWhenLabel(9, '9–10 AM'),
    summary: 'Morning stretch session on the 12th-floor terrace.',
    body: 'Join neighbours for a gentle morning yoga session on the terrace. Bring a mat if you have one — a few extras will be available.',
    category: 'Community',
    icon: 'users',
    postedAt: demoDaysAgo(2, 11, 0),
    postedBy: 'Building management',
  },
  {
    id: 'ann-1006',
    title: 'Fire drill briefing',
    type: 'event',
    eventDate: demoEventAt(14, 18, 30),
    eventWhen: demoEventWhenLabel(14, '6:30 PM'),
    summary: 'Optional walkthrough of building emergency procedures.',
    body: 'Building management will host a short briefing covering exits, assembly points, and suite safety tips. All residents are welcome.',
    category: 'Safety',
    icon: 'alert',
    postedAt: demoDaysAgo(3, 10, 15),
    postedBy: 'Building management',
  },
  {
    id: 'ann-1001',
    title: 'Elevator service notice',
    summary: 'Elevator B will be offline Monday morning for inspection.',
    body: 'Elevator B will be offline Monday from 8:00–11:00 AM for a routine safety inspection. Please use Elevator A during that window.',
    category: 'Building update',
    icon: 'building',
    postedAt: demoDaysAgo(5, 9, 15),
    postedBy: 'Building management',
  },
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
    summary:
      'Consolidated building bylaws, quiet hours, balcony standards, and short-term rental restrictions for The Point on the Bow.',
    sections: [
      {
        heading: '1. Quiet Hours & Noise',
        paragraphs: [
          'Quiet hours are observed nightly from 10:00 PM to 7:00 AM Sunday through Thursday, and from 11:00 PM to 8:00 AM on Fridays, Saturdays, and statutory holidays.',
          'Residents are responsible for ensuring guests and service providers respect acoustic standards in hallways, balconies, and common areas.',
        ],
      },
      {
        heading: '2. Balconies & Exterior Appearance',
        paragraphs: [
          'Only CSA-approved electric or natural gas barbecues connected to building gas lines are permitted. Charcoal grills and fire pits are prohibited.',
          'Storage of bicycles, tires, or household clutter on balconies is not permitted. Seasonal furniture and planters must be secured against high winds.',
        ],
      },
    ],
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
    summary:
      'Guidelines for Level 2 EV charger installations, metered billing, visitor parking passes, and parkade speed limits.',
    sections: [
      {
        heading: 'EV Charger Installation & Metering',
        paragraphs: [
          'Owners wishing to install a dedicated Level 2 charger at their titled stall must submit an Architectural & Electrical Request using an approved building contractor.',
          'All chargers connect to the building load-management panel and are billed quarterly based on metered kWh usage.',
        ],
      },
      {
        heading: 'Visitor Parking Rules',
        paragraphs: [
          'Visitor stalls on P1 are limited to 48 consecutive hours. Overnight guests must register their license plate with the Concierge before 11:00 PM.',
        ],
      },
    ],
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
    summary:
      'Pet registration requirements, leash rules in elevators and lobbies, and designated pet relief areas.',
    sections: [
      {
        heading: 'Registration & Limits',
        paragraphs: [
          'Up to two household pets (dogs or cats) are permitted per suite with prior registration through the Management Office.',
          'Pets must remain leashed or carried in all interior common areas, including elevators, lobbies, and the underground parkade.',
        ],
      },
    ],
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
    summary:
      'Official minutes from the October 22, 2026 Annual General Meeting, including board elections, reserve study review, and owner Q&A.',
    sections: [
      {
        heading: 'Call to Order & Quorum',
        paragraphs: [
          'Meeting held October 22, 2026 at 6:30 PM in the Riverview Lounge and via video conference. Quorum was confirmed with 68% of unit factors represented in person or by proxy.',
        ],
      },
      {
        heading: 'Key Motions & Resolutions',
        bullets: [
          'Approved the 2025–2026 audited financial statements as presented.',
          'Ratified the 2026–2027 Reserve Fund Plan, including lobby vestibule glazing upgrades in Spring 2027.',
          'Elected Alex Morgan and Yuki Tanaka to two-year terms on the Board of Directors.',
        ],
      },
    ],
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
    summary:
      'Summary of the September board session covering HVAC winterization, parkade pressure washing, and landscaping renewal.',
    sections: [
      {
        heading: 'Operations & Maintenance Updates',
        bullets: [
          'Autumn HVAC switchover and corridor air filter replacement scheduled for October 5–7.',
          'Parkade P1–P3 annual pressure washing and line repainting completed on schedule.',
          'Approved winter snow-clearing and de-icing contract renewal.',
        ],
      },
    ],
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
    summary:
      'Approved fiscal year operating budget, reserve fund contribution schedule, utility allocations, and monthly fee breakdown.',
    sections: [
      {
        heading: 'Executive Summary',
        paragraphs: [
          'The Board of Directors approved the 2026–2027 operating budget following the October Annual General Meeting. Total operating contributions adjust by 2.8% to reflect municipal utility rate updates and scheduled reserve fund transfers.',
        ],
      },
      {
        heading: 'Annual Allocation Highlights',
        table: {
          headers: ['Budget Category', 'Annual Amount', 'Share'],
          rows: [
            ['Building Utilities (Gas, Water, Common Power)', '$312,400', '34%'],
            ['Reserve Fund Contribution', '$229,500', '25%'],
            ['Concierge, Management & Insurance', '$211,200', '23%'],
            ['Preventive Maintenance & Landscaping', '$165,900', '18%'],
          ],
        },
      },
      {
        heading: 'Monthly Fee Schedule',
        paragraphs: [
          'Updated monthly condo fee statements take effect January 1, 2027. Residents enrolled in pre-authorized debit will have their amounts adjusted automatically.',
        ],
      },
    ],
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
    summary:
      'Five-year capital replacement forecast covering roof membrane, elevator modernization, parkade waterproofing, and boiler systems.',
    sections: [
      {
        heading: 'Capital Plan Overview',
        paragraphs: [
          'The 2026 engineering reserve fund study confirms the building reserve balance remains healthy at 84% funded, with no special assessments projected over the five-year horizon.',
        ],
      },
      {
        heading: 'Scheduled Capital Projects',
        table: {
          headers: ['Component', 'Target Year', 'Estimated Cost'],
          rows: [
            ['Lobby Vestibule Glazing Upgrade', '2027', '$48,000'],
            ['Parkade P1 Membrane Recoating', '2028', '$115,000'],
            ['Elevator Cab & Controller Refresh', '2029', '$190,000'],
          ],
        },
      },
    ],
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
    summary:
      'Required form to reserve the padded freight elevator for moves or large furniture deliveries at least 72 hours in advance.',
    sections: [
      {
        heading: 'Booking Windows & Deposit',
        paragraphs: [
          'Freight elevator bookings are available Monday through Saturday between 8:30 AM and 4:30 PM in 4-hour blocks. Sunday moves are not permitted.',
          'A refundable $250 damage deposit must be submitted to the Concierge Desk before the elevator is reserved.',
        ],
      },
      {
        heading: 'Submission Checklist',
        bullets: [
          'Completed resident and moving company contact details.',
          'Certificate of Insurance ($2M commercial general liability) if using a professional mover.',
          'Signed acknowledgement of hallway and loading bay protection guidelines.',
        ],
      },
    ],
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
    summary:
      'Application package for flooring, plumbing, electrical, or structural modifications inside residential suites.',
    sections: [
      {
        heading: 'Permitted Work Hours & Acoustic Standards',
        paragraphs: [
          'Approved renovation work is permitted Monday through Friday from 8:00 AM to 5:00 PM only. No noisy work is allowed on weekends or statutory holidays.',
          'Hard-surface flooring replacements require an acoustic underlayment rated IIC 70 or higher, with product specification sheets attached.',
        ],
      },
    ],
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
    summary:
      'Essential building orientation covering suite shut-off valves, fire muster points, parcel pickup, and waste sorting.',
    sections: [
      {
        heading: 'Emergency Contacts & Shut-Offs',
        paragraphs: [
          'For urgent after-hours emergencies such as active water leaks, elevator entrapment, or security incidents, call the 24/7 Emergency Dispatch line at (403) 555-0199.',
          'In-suite main water shut-off valves are located behind the labeled access panel in your laundry closet.',
        ],
      },
      {
        heading: 'Fire Evacuation & Muster Point',
        paragraphs: [
          'Do not use elevators during a fire alarm. Proceed to the nearest stairwell and exit to ground level. The designated muster point is the Bow River Promenade plaza across 1st Street.',
        ],
      },
    ],
  },
];

/* Builds a simple one-page PDF so Open and Download work without a backend. */

const BOOKABLE_AMENITIES = {
  'common-area': { name: 'Common area', icon: 'users', feeCents: 2000 },
  pool: { name: 'Pool', icon: 'pool', feeCents: 2000 },
  'daily-rental': {
    name: 'Daily rental',
    icon: 'building',
    feeCents: 12000,
    bookingType: 'daily',
    rateUnit: 'day',
  },
  // Temporary options for previewing a larger amenities grid.
  'guest-suite-test': {
    name: 'Guest suite',
    icon: 'building',
    feeCents: 2000,
    bookingType: 'daily',
    test: true,
  },
  'pool-2-test': { name: 'Pool #2', icon: 'pool', feeCents: 2000, test: true },
  'common-area-2-test': { name: 'Common area #2', icon: 'users', feeCents: 2000, test: true },
  'gym-test': { name: 'Gym', icon: 'activity', feeCents: 2000, test: true },
  'games-room-test': { name: 'Games room', icon: 'users', feeCents: 2000, test: true },
  'meeting-room-test': { name: 'Meeting room', icon: 'users', feeCents: 2000, test: true },
};

const CONTACT_BUILDING_SEED = [
  {
    id: 'cb-1',
    suite: 'Lobby',
    name: 'Front desk',
    phone: '(403) 555-1000',
    email: 'desk@thepoint.example',
    kind: 'building',
    initials: 'FD',
    roleLabel: 'Concierge',
  },
  {
    id: 'cb-2',
    suite: 'Office',
    name: 'Sam Rivera',
    phone: '(403) 555-1001',
    email: 'manager@thepoint.example',
    kind: 'building',
    initials: 'SR',
    roleLabel: 'Property manager',
  },
  {
    id: 'cb-3',
    suite: 'Shop',
    name: 'Morgan Taylor',
    phone: '(403) 555-1002',
    email: 'tech@thepoint.example',
    kind: 'building',
    initials: 'MT',
    roleLabel: 'Building technician',
  },
  {
    id: 'cb-4',
    suite: '—',
    name: 'Emergency after-hours',
    phone: '(403) 555-0911',
    email: 'urgent@thepoint.example',
    kind: 'building',
    initials: 'EM',
    roleLabel: 'Emergency line',
  },
];

const CONTACT_CONTRACTOR_SEED = [
  {
    id: 'cc-1',
    name: 'Prairie Elevator Co.',
    phone: '(403) 555-2201',
    email: 'service@prairieelevator.example',
    kind: 'contractor',
    initials: 'PE',
    roleLabel: 'Elevator',
    documents: [
      {
        id: 'cd-1a',
        filename: 'Liability_Insurance_2026.pdf',
        uploadedAt: '2026-01-12',
        issueAt: '2026-01-01',
        sharedWithResidents: true,
        status: 'on_file',
      },
      {
        id: 'cd-1b',
        filename: 'WCB_Clearance.pdf',
        uploadedAt: '2026-02-03',
        issueAt: '2026-02-01',
        sharedWithResidents: true,
        status: 'on_file',
      },
      {
        id: 'cd-1c',
        filename: 'Service_Info_Elevators.pdf',
        uploadedAt: '2025-11-20',
        issueAt: '2025-11-15',
        sharedWithResidents: true,
        status: 'on_file',
      },
      {
        id: 'cd-1d',
        filename: 'Internal_Rate_Card.pdf',
        uploadedAt: '2026-03-01',
        sharedWithResidents: false,
        status: 'on_file',
      },
    ],
  },
  {
    id: 'cc-2',
    name: 'Bow Valley Plumbing',
    phone: '(403) 555-2202',
    email: 'dispatch@bowvalleyplumbing.example',
    kind: 'contractor',
    initials: 'BV',
    roleLabel: 'Plumbing',
    documents: [
      {
        id: 'cd-2a',
        filename: 'Liability_Insurance.pdf',
        uploadedAt: '2025-06-10',
        issueAt: '2025-06-01',
        sharedWithResidents: true,
        status: 'on_file',
      },
      {
        id: 'cd-2b',
        filename: 'WCB_Clearance.pdf',
        uploadedAt: '2024-09-01',
        issueAt: '2024-09-01',
        sharedWithResidents: true,
        status: 'on_file',
      },
    ],
  },
  {
    id: 'cc-3',
    name: 'Chinook HVAC Systems',
    phone: '(403) 555-2203',
    email: 'jobs@chinookhvac.example',
    kind: 'contractor',
    initials: 'CH',
    roleLabel: 'HVAC',
    documents: [
      {
        id: 'cd-3a',
        filename: 'Service_Information.pdf',
        uploadedAt: '2026-04-18',
        issueAt: '2026-04-18',
        sharedWithResidents: true,
        status: 'on_file',
      },
    ],
  },
  {
    id: 'cc-4',
    name: 'Summit Fire Protection',
    phone: '(403) 555-2204',
    email: 'ops@summitfire.example',
    kind: 'contractor',
    initials: 'SF',
    roleLabel: 'Fire safety',
    documents: [],
  },
  {
    id: 'cc-5',
    name: 'Riverbend Electrical',
    phone: '(403) 555-2205',
    email: 'crew@riverbendelectric.example',
    kind: 'contractor',
    initials: 'RE',
    roleLabel: 'Electrical',
    documents: [
      {
        id: 'cd-5a',
        filename: 'Liability_Insurance.pdf',
        uploadedAt: '2026-03-22',
        issueAt: '2026-03-15',
        sharedWithResidents: true,
        status: 'on_file',
      },
      {
        id: 'cd-5b',
        filename: 'Electrical_Safety_Certificate.pdf',
        uploadedAt: '2026-03-22',
        issueAt: '2026-03-20',
        sharedWithResidents: true,
        status: 'on_file',
      },
    ],
  },
];

export {
  residents,
  records,
  ANNOUNCEMENT_SEED,
  BUILDING_DOCUMENTS,
  BOOKABLE_AMENITIES,
  CONTACT_BUILDING_SEED,
  CONTACT_CONTRACTOR_SEED,
};
