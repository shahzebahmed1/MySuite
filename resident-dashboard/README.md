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

The application uses a single Express server, Prisma 6, SQLite, vanilla JavaScript, HTML and CSS. The historical URL prefix `/resident/` now serves all five account experiences. Never open the HTML files directly.
