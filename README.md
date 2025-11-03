
RKBL — Karma Boxing League
=========================

This project is a minimal functional site to manage RKBL (fighters, fights, rankings) using JSON files as storage.

Structure:
- server.js               -- Express server + simple API endpoints
- public/                 -- Static frontend (home, live, rankings, admin)
- data/                   -- JSON storage (fighters.json, fights.json)
- package.json

Quick start:
1. unzip the project
2. cd rkbl_rkbl_site
3. npm install
4. npm start
5. Open http://localhost:3000

Notes:
- This uses server-side file writes (Express). Vercel does not run long-lived Express servers; to deploy on Vercel you'd convert API routes to serverless functions or use another host like Render, Fly, or a VPS.
- Alternatively, keep the repo in GitHub and run on Render or Railway (they support Node apps easily).
- The API endpoints:
  GET  /api/fighters
  POST /api/fighters
  GET  /api/fights
  POST /api/fights
  POST /api/fights/:id/result
  GET  /api/rankings

- Rankings are computed server-side from fighters.json.

If you want, I can:
- Convert this into Next.js API routes (Vercel-friendly)
- Add authentication for the admin panel
- Add pagination, search, or CSV export
