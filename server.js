
// Simple Express server for RKBL (reads/writes JSON files in /data)
// Note: For production on Vercel you'd convert API endpoints to serverless functions.
// Run: npm install && npm start
const express = require('express');
const fs = require('fs');
const path = require('path');
const bodyParser = require('body-parser');
const cors = require('cors');
const { nanoid } = require('nanoid');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

const DATA_DIR = path.join(__dirname, 'data');

function readJSON(name) {
  const p = path.join(DATA_DIR, name);
  if (!fs.existsSync(p)) return [];
  return JSON.parse(fs.readFileSync(p));
}
function writeJSON(name, data) {
  const p = path.join(DATA_DIR, name);
  fs.writeFileSync(p, JSON.stringify(data, null, 2));
}

// --- Public API ---
// Get fighters
app.get('/api/fighters', (req, res) => {
  res.json(readJSON('fighters.json'));
});

// Add fighter
app.post('/api/fighters', (req, res) => {
  const fighters = readJSON('fighters.json');
  const { name, weightClass } = req.body;
  if (!name || !weightClass) return res.status(400).json({ error: 'name & weightClass required' });
  const fighter = {
    id: nanoid(8),
    name,
    weightClass,
    wins: 0,
    losses: 0,
    decisions: 0,
    tkos: 0,
    kos: 0,
    fights: 0,
    ur: true,
    createdAt: new Date().toISOString()
  };
  fighters.push(fighter);
  writeJSON('fighters.json', fighters);
  res.json(fighter);
});

// Get fights
app.get('/api/fights', (req, res) => {
  res.json(readJSON('fights.json'));
});

// Create fight (schedule)
app.post('/api/fights', (req, res) => {
  const fights = readJSON('fights.json');
  const { fighterA, fighterB, weightClass, scheduledAt } = req.body;
  if (!fighterA || !fighterB || !weightClass) return res.status(400).json({ error: 'fighterA, fighterB, weightClass required' });
  const f = {
    id: nanoid(8),
    fighterA,
    fighterB,
    weightClass,
    scheduledAt: scheduledAt || new Date().toISOString(),
    status: 'upcoming',
    result: null,
    createdAt: new Date().toISOString()
  };
  fights.push(f);
  writeJSON('fights.json', fights);
  res.json(f);
});

// Record fight result
app.post('/api/fights/:id/result', (req, res) => {
  const fights = readJSON('fights.json');
  const fighters = readJSON('fighters.json');
  const id = req.params.id;
  const fight = fights.find(x => x.id === id);
  if (!fight) return res.status(404).json({ error: 'fight not found' });
  const { winnerId, method } = req.body; // method = 'Decision'|'TKO'|'KO'
  if (!winnerId || !method) return res.status(400).json({ error: 'winnerId & method required' });

  fight.status = 'completed';
  fight.result = { winnerId, method, recordedAt: new Date().toISOString() };

  // Update fighters stats
  const fighterA = fighters.find(f => f.id === fight.fighterA);
  const fighterB = fighters.find(f => f.id === fight.fighterB);
  if (!fighterA || !fighterB) return res.status(500).json({ error: 'fighters missing' });

  const winner = fighters.find(f => f.id === winnerId);
  const loser = winnerId === fighterA.id ? fighterB : fighterA;

  // increment fights
  winner.fights = (winner.fights || 0) + 1;
  loser.fights = (loser.fights || 0) + 1;

  winner.wins = (winner.wins || 0) + 1;
  loser.losses = (loser.losses || 0) + 1;

  if (method === 'Decision') winner.decisions = (winner.decisions || 0) + 1;
  if (method === 'TKO') winner.tkos = (winner.tkos || 0) + 1;
  if (method === 'KO') winner.kos = (winner.kos || 0) + 1;

  // UR logic: If a fighter has fewer than 2 fights, mark UR true, else false
  fighters.forEach(f => {
    f.ur = (f.fights || 0) < 2;
  });

  writeJSON('fights.json', fights);
  writeJSON('fighters.json', fighters);

  res.json({ fight, winner, loser });
});

// Rankings endpoint - aggregated by class
app.get('/api/rankings', (req, res) => {
  const fighters = readJSON('fighters.json');
  // Group by class
  const classes = {};
  fighters.forEach(f => {
    if (!classes[f.weightClass]) classes[f.weightClass] = [];
    classes[f.weightClass].push(f);
  });
  // For each class, sort by wins desc then KOs desc then fights asc
  Object.keys(classes).forEach(cls => {
    classes[cls].sort((a,b) => {
      if ((b.wins||0) !== (a.wins||0)) return (b.wins||0) - (a.wins||0);
      if ((b.kos||0) !== (a.kos||0)) return (b.kos||0) - (a.kos||0);
      return (a.fights||0) - (b.fights||0);
    });
  });
  res.json(classes);
});

// Serve public folder for single page app
app.get('*', (req, res) => {
  const index = path.join(__dirname, 'public', 'index.html');
  res.sendFile(index);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('RKBL server running on port', PORT));
