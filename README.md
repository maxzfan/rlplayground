# RL Playground

Build a 3D island, give a toy robot rewards and watch it learn. All training runs locally without model APIs. Daily submissions are evaluated again on the server.

## Run locally

Use Node 24 and npm. Run `npm ci` and `npm run dev`. The default address is http://127.0.0.1:5173.

- **Build** — Pick a piece and tap a square. Drag existing pieces with the pointer tool. Drag empty ground to orbit, right-drag to pan and scroll to zoom. Click the map name for six templates and saved worlds.
- **Teach** — Adjust points for each event and mark which events end an attempt. Goal progress multiplies the change in Manhattan distance by the chosen reward. Negative progress loses points.
- **Play** — Watch up to 16 sample paths drawn from training batches. Use the brain button to inspect rewards or export a short race recording where browser video recording is available. Show how uses your arrow-key route for six initial updates before autonomous play.
- **Bot → Joint workshop** — Set one to three pairs of motorized legs. Evolve tests seven variants per round in Rapier, separately from the grid tasks. The desktop saves include workshop settings, not the evolved controller.
- **Daily** — Tune the rewards on a fixed course. Training and test scores use a reproducible random sequence. There are 400 training episodes with a greedy test every 100. Each successful test earns 200 plus 50 per star minus steps. Failed tests earn zero. The UTC date determines the course. First submission per browser cookie counts.

## Learning model

The main worlds use a discrete grid rendered with Three.js. Q-learning updates run in reverse transition order with a learning rate of 0.38 and discount factor of 0.96. The policy uses position, ball position and collected items. Thrusters add jump actions. Sight lines and leg animation on the main grid are visual aids. The exploration reward is history-dependent and the simple policy has no memory of visited cells. Custom tasks can be unsolvable.

The separate walking experiment selects a parent by forward motion, balance, effort and lateral drift. It mutates the amplitude, phase and frequency of oscillating joint targets. This is evolutionary optimization.

## Tests

Run `node check.mjs` for deterministic checks across all maps. For the browser suite, install Chromium with `npx playwright install chromium` or set CHROME to a Chromium executable. Run `npm test` with the dev server running. Override URL to test a production build. Only set TEST_RANK=1 against an isolated disposable database.

## Host a shared leaderboard

Run `npm run build` then `npm start`. The production server serves dist and the daily API. Default bind is 127.0.0.1 on port 3000. Set HOST and PORT as needed. Use a single Node instance with persistent storage at DATA_DIR (default .data). Terminate HTTPS at a reverse proxy, set SECURE_COOKIE=1, and rate-limit at the edge. Static-only hosting cannot share scores. Localhost share links need a reachable host for others to open them.

World links carry compressed world and policy data in the URL fragment. Explicit saves stay in browser storage. The leaderboard stores generated aliases, cookie IDs, dates and scores in SQLite. Clearing cookies can create another identity, so treat this as casual competition. Server verification retrains the submitted settings and does not accept client scores. Before a broad public launch, address identity abuse, load testing and data retention.
