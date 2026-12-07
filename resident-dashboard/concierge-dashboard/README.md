# Concierge dashboard design workspace

A separate copy of the current resident portal design, ready for concierge development. The resident project remains unchanged. Layouts, design experiments, editing controls, shared dependencies, images, fonts, and mock-data helpers are included.

Open a terminal in this folder and run:

```powershell
npm start
```

Or double-click **Start Dashboard.cmd**. The server automatically opens http://127.0.0.1:5176/concierge/ . Node.js 18 or newer is required; no install step is needed. Stop with Ctrl+C.

To start without opening a browser: `npm start -- --no-open`.

`concierge/` contains the copied pages and designs; `shared/` and `assets/` contain their dependencies. The copied page content and mock data are the resident starting point, ready to adapt for concierge tasks.

Browser preferences and demo data are separate on this port. Design defaults stored in source files are included; browser-only selections from port 5174 are not automatically copied.
