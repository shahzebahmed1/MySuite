# MySuite local community portal

Read [PROGRESS.md](PROGRESS.md) first for the agreed product, implementation status, known gaps, manual checks and next steps. This is a local development checkpoint with fictional data. Anyone who can reach the demo sign-in screen can choose any listed account. Keep it on localhost and use fictional information only.

## Start from a clean checkout

Use a current Node.js 22 or 24 release. This checkpoint was developed with Node 24.15.0, npm 11.12.1 and Windows PowerShell. From the root of the repository run

```powershell
Set-Location resident-dashboard
npm ci
npm run setup
npm test
npm start -- --no-open
```

Open [the demo sign-in screen](http://127.0.0.1:5174/login). Use `npm start` to open the browser automatically. If the port is busy, set `$env:PORT = '5188'` before starting and open [port 5188](http://127.0.0.1:5188/login). Stop with Ctrl+C.

- Install and run inside this folder. The root lockfile and nested concierge prototype are separate.
- Setup applies the Prisma schema and generates the client. The initial install and setup may need network access for npm and Prisma engines.
- The first server start seeds an empty database automatically. The SQLite file is `prisma/mysuite.db` and stays out of Git.
- Sign out before selecting another demo account. Use separate browser profiles for simultaneous sessions. Tabs in one profile share cookies, including across ports on the same hostname.
- `npm test` reads the initialized database schema and uses a disposable test database with its own fictional records.
- To intentionally return to the fictional starting data, stop the server and run `npm run reset-demo`. It renames the current database to a timestamped local backup, applies the schema and seeds a new database. Keep backups private. Do not reset to troubleshoot ordinary startup errors.
- Payments, payment labels and account security preferences are simulations. There is no real payment, email, SMS or production identity provider.

The application uses a single Express server, Prisma 6, SQLite, vanilla JavaScript, HTML and CSS. The historical URL prefix `/resident/` serves five membership roles and six account experiences, including the appointed board manager. Never open the HTML files directly.

## Audit status

The [C1 audit and handoff](PROGRESS.md#11-phase-c1-audit-and-handoff) records reproducible issues and remaining checks. The fixes are pending review. Use the account menu’s Log out button. The lower duplicate link on the resident My Account page leaves you signed in. Save profile changes from one tab at a time. Refresh Analytics after changing properties and confirm the community in the workbook. See [Resume here](PROGRESS.md#12-resume-here) before starting work.

## Self-managed communities

A fresh demo includes Cedar Court. Sign in as **Sam Patel** to try the role. Sam’s single account keeps personal pages and Board Business. **Property Operations** opens the building’s requests, packages, absences, bookings, attendance, documents and directory. Use Financial Overview for resident accounts. Payments remains personal.

In **Property & People → Self-management**, choose **Nora Bell**, select **Transfer management** and confirm. Sam keeps his owner and board access. Sign in as Nora to see the management tools and transfer the appointment back. A board manager can see the property’s individual charges and private PDFs. Granting limited admin access does not include these rights.

One eligible board member can serve as manager in each property. An existing professional manager can appoint, replace or remove that person. Professional manager memberships stay active. Without a separate manager, transfer the role before ending the current appointee’s board term. This protects the community from losing its last manager.

### Existing demo databases

Stop this app and back up the database before applying schema changes. Run `npm run setup` to add the optional appointment field and regenerate Prisma. Existing limited delegations remain limited. Startup only seeds a new database. Use an existing manager’s **Property & People** page to appoint a board member in an existing property. A reset is unnecessary.

### Initial appointment and recovery for the local demo

If there is no professional manager, a trusted local operator can provision the first appointment or recover a lost account. Stop the server first. Confirm the intended community and the IDs of its board memberships. From `resident-dashboard/` run the following command with the appropriate values.

```text
node backend/appoint-board-manager.mjs <property-id> <current-member-id-or-none> <next-member-id>
```

Use `none` only for an empty appointment. For example, `node backend/appoint-board-manager.mjs cedar cedar-1204 cedar-803` transfers Cedar Court from Sam to Nora if Sam is still appointed. The command checks the current appointment and requires an active board owner with demo access in that community. Restart the server after recovery. There is no public recovery endpoint. Production identity verification and recovery procedures remain open.
