# RL Playground

An independent interactive course inspired by [Stanford CS224R, Spring 2026](https://cs224r.stanford.edu/). The 17 original labs illustrate selected ideas from the lectures. Lecture 14 was the exam.

- **Learn** opens at `/#learn/01`. Read the equation, change the example, run MicroPython or implement the function yourself. Complete a challenge and its question to mark the lab complete. Guest progress and Python drafts stay in browser storage. Signed-in lesson completions sync through the server. Saved edits run only when requested.
- **Play** opens at `/#play/01`. Predict how a parameter changes the result and try to meet the target. Switching views keeps the same experiment.
- **3D sandbox** opens at `/?sandbox`. Lesson 06 passes its learning rate and discount to the sandbox trainer. The sandbox runs its own Q-learning implementation. Python edits affect the lesson’s plot.

No login or inference service is required. The earlier community experience remains available at `/?community`, `/#daily` and `/#worlds`.

Run `npm run check` for the model, community and challenge checks. With the dev server running, run `npm run test:study` for the Chromium walkthrough. Set CHROME to a Chromium executable if needed.

## Production

Build the included Dockerfile for a single Node service. Attach a writable persistent volume at `/data` for UID 1000 and back up the SQLite database. Route HTTPS for `rlplayground.com` to the service and preserve the original Host header. The image defaults to port 3000 and accepts a PORT override.

Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET through the host’s secret manager. Register `https://rlplayground.com/api/google/callback` as the Google OAuth web client redirect. Verify that `/api/account` reports configured and matchingHost before testing sign-in and sign-out.

## Run locally

Use Node 24 and npm. Run `npm ci` and `npm run dev`. The default address is http://127.0.0.1:5173.

- **Build** — Pick a piece and tap a square. Drag existing pieces with the pointer tool. Drag to rotate the map in Build, right-drag to pan and scroll to zoom. Clicking a tile with the same piece removes it, except for the required flag and bot. Click the map name for six templates and saved worlds.
- **Teach** — Adjust points for each event. Landing on lava ends the attempt. Completing the goal ends it successfully. These rules apply even with zero rewards. Closer to flag multiplies the change in Manhattan distance by the chosen reward. Negative progress loses points.
- **Play** — Watch up to 16 sample paths drawn from training batches. Each completed step updates the crown, score and camera. Ties keep the current leader and unsuccessful runs drop out while other bots are in play. Use the brain button to inspect rewards or export a short race recording where browser video recording is available. Show how uses your arrow-key route for six initial updates before autonomous play.
- **Bot → Joint workshop** — Set one to three pairs of motorized legs. Evolve tests seven variants per round in Rapier, separately from the grid tasks. The desktop saves include workshop settings, not the evolved controller.
- **Daily** — Tune the rewards on a fixed course. Training and test scores use a reproducible random sequence. There are 400 training episodes with a greedy test every 100. Each successful test earns 200 plus 50 per star minus steps. Failed tests earn zero. The UTC date determines the course. First submission per browser cookie counts.

## Learning model

The main worlds use a discrete grid rendered with Three.js. Q-learning updates run in reverse transition order with a learning rate of 0.38 and discount factor of 0.96. The policy uses position and collected items. Thrusters add jump actions. Sight lines and leg animation on the main grid are visual aids. The exploration reward is history-dependent and the simple policy has no memory of visited cells. Custom tasks can be unsolvable.

The separate walking experiment selects a parent by forward motion, balance, effort and lateral drift. It mutates the amplitude, phase and frequency of oscillating joint targets. This is evolutionary optimization.

## Tests

Run `node check.mjs` for deterministic checks across all maps. For the browser suite, install Chromium with `npx playwright install chromium` or set CHROME to a Chromium executable. Run `npm test` with the dev server running. Override URL to test a production build. Only set TEST_RANK=1 against an isolated disposable database.

## Host a shared leaderboard

Run `npm run build` then `npm start`. The production server serves dist and the daily API. Default bind is 127.0.0.1 on port 3000. Set HOST and PORT as needed. Use a single Node instance with persistent storage at DATA_DIR (default .data). Terminate HTTPS at a reverse proxy, set SECURE_COOKIE=1, and rate-limit at the edge. Static-only hosting cannot share scores. Localhost share links need a reachable host for others to open them.

World links carry compressed world and policy data in the URL fragment. Explicit saves stay in browser storage. Your bot nickname and colors stay in browser storage. The leaderboard stores submitted nicknames (or generated aliases if skipped), cookie IDs, dates and scores in SQLite. Clearing cookies can create another identity, so treat this as casual competition. Server verification retrains the submitted settings and does not accept client scores. Before a broad public launch, address identity abuse, load testing and data retention.

## Worlds and sign-in

Open Worlds to browse published islands. Guests can explore and remix. Publishing and unpublishing require a Google account. A transaction in SQLite allows three successful publications per Google account per UTC day. Deleting a world does not refund a slot. The walkthrough opens before the first destination and is remembered per browser for guests and per account after sign-in. Help can reopen it.

1. Create a Web application OAuth client using [Google’s web server guide](https://developers.google.com/identity/protocols/oauth2/web-server). Register the exact authorized redirect URI `http://127.0.0.1:5173/api/google/callback` for local development. Add the corresponding HTTPS URI for production.
2. Copy .env.example to .env and set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REDIRECT_URI. Restart the server. Use the same host and port in the browser as in the callback. In production set SECURE_COOKIE=1 and forward the original Host header. Keep the client secret in server environment variables only.
3. Test the sign-in button, publication and sign-out with a real account before launch. The server exchanges a single-use authorization code and verifies Google's ID token and nonce and uses a hash of the Google subject for account ownership. This verifies account control only. People with multiple accounts can have multiple quotas.
4. Use a durable private DATA_DIR, back up the database and plan moderation of world titles and bot nicknames before a public launch.

Run npm run check for in-memory quota and ownership tests. Run node worlds.test.mjs against the local server with the same browser setup as npm test.
