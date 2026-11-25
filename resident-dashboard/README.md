# Resident dashboard

Standalone MySuite resident portal for condominium updates — home overview plus every sidebar page: community updates, packages, contact directory, amenities, elevator bookings, maintenance, long-term absence, incident reports, and the activity log.

Open a terminal in this folder and run:

```powershell
npm start
```

The server opens the home dashboard at http://127.0.0.1:5174/resident/ . No install step or external packages are needed; Node.js 18 or newer is required. `npm run dev` also works. Stop with Ctrl+C.

Browser preferences and demo edits use localStorage on this server's address, so settings from another port are separate.

To use another port in PowerShell:

```powershell
$env:PORT = '5175'
npm start
```

To start without opening the browser, run `npm start -- --no-open`.

`resident/` contains the pages and their scripts/styles, `shared/` contains common dependencies, and `assets/` contains referenced assets and carrier icons. Keep these folders together when copying this project elsewhere.
