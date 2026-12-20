# Headspace

A small, polished head-volleyball game built with React, TypeScript, Vite, and Canvas 2D. Play against a clever AI, a second human on the same device, or a friend on another device over the internet.

## Run

```sh
npm install
npm run dev
```

```sh
npm run build
npm run preview
```

## Play

- Click **Let's play**, then choose **Against AI**, **Two players**, or **Play online**.
- Online: one player chooses **Host a game**, picks a username, and shares the six-character friend code (or invite link). The other player opens the same game, chooses **Join with a code**, enters a username and the code, and waits for the host to serve.
- The online host is Player 1 on the green left side; the guest is Player 2 on the coral right side. Usernames appear on the live scoreboard and in the connection lobby.
- Against AI: move with **A / D** or **Left / Right**; jump with **Space**, **W**, or **Up**.
- Two players: **Player 1 (green)** moves with **A / D** and jumps with **W** or **Space**. **Player 2 (coral)** moves with **Left / Right** and jumps with **Up**.
- One action button gives three moves: **S** or **Down** (Player 1 **S**, Player 2 **Down** with two players), or **Smash** on touch screens.
  - In the air: **smash**. Press within a tenth of a second of contact for a faster **perfect** hit.
  - While running: **dash** to save a low ball. It recharges in about a second.
  - Standing still: **set** the ball high for your own smash.
- Each side has **three touches** to return the ball. A fourth touch gives the point away. The dots above a player show touches used.
- Hits fill a **power meter**; smashes, perfect hits and saves fill it faster. When it is full, press **E** (Player 2: **/**) or tap **Power**. Each player picks one power before the match, and the bot picks at random:
  - **Fire Smash**: the next hit blazes, even from the ground. Smash, set or dash into it; a plain header gets knocked back.
  - **Freeze**: an ice wave along the floor. Jump over it, or tap fast to thaw.
  - **Giant Head**: a bigger head for 7 seconds. Aim wide, or pop it with a perfect smash.
  - **Curve Ball**: the next hit bends short, or deep if you are running forward. A purple trail gives it away.
  - **Shield**: the floor bounces the ball back. A perfect or fire smash breaks through.
  - **Low Gravity**: your half floats for 7 seconds and every hit in the air blazes.
- Turn **Powers** off in the mode menu for **Classic**: the same game with no meter. Online, the host's setting applies.
- Choose from **eight head-first strikers** (Milo, Ember, Bodo, Moss, Zuri, Toru, Tara, Bolt) and **five courts** (The Courtyard, Sunset Beach, Neon City, Frost Peak, Grand Arena) in the mode menu. War-painted, scarred and armoured, each brings a signature power, which can be changed. Neither choice affects physics.
- **Music** has its own switch in the header. **Sound off** silences everything.
- New players can choose **Learn in 30 seconds** for a playable, unscored tutorial.
- Both players can move and jump simultaneously. Hold jump to jump again on landing.
- Head the ball: automatic on physical contact. Movement and jump timing shape the return.
- Pause or resume: **P** or **Escape**. Leaving the tab also pauses the game.
- Restart: **R**. **Enter** opens the mode choice from the start screen, or starts an immediate rematch after a game. Rematches keep the selected mode.
- On touch screens, use the directional buttons and Jump together. Two-player mode provides a separate, color-coded control pad for each player; online mode provides your own controls at the bottom of the court. Landscape gives you more room.
- Use **Change mode** below the court to pick a different opponent. In an online match it reads **Leave mode**. Opening the choice pauses the current local/AI match; closing it resumes, while choosing a mode starts a fresh match.
- Online pause is shared. Either player can pause or resume for both. When either player asks for a rematch, the host restarts the shared match and a fresh countdown is synchronized to the guest.
- If the host leaves or the connection drops, the remaining player gets a clear disconnection screen and can start a fresh room. `?room=CODE` invite links pre-fill the join form.
- First to **11**, with a **two-point lead**, wins. The centre net and the side nets are solid: clear the tape to score, or the mesh sends the ball back.

Chill, Rally, and Ace change the bot's reaction delay, prediction error, and how often it jumps, smashes, sets, dashes, uses its power, and dodges yours. They do not change its maximum speed, acceleration, jump strength, or the power of any move. In two-player mode, the AI is completely disabled and both humans use the exact same physics.

## Online play

Online matches use **PeerJS**, which establishes a direct, encrypted WebRTC data channel between the two browsers. The free PeerJS signaling broker is used only to introduce the peers and exchange room codes. No match data or accounts are stored on that service. STUN and best-effort TURN servers are used to find a route between different networks; a restrictive school, office, or symmetric-NAT network may block peer-to-peer play. Same-Wi-Fi play usually has the lowest latency.

The **host** is authoritative. It runs the same 240 Hz physics engine and broadcasts sanitized snapshots about 30 times a second. The **guest** sends only left/right/jump input and action presses, never a score or ball position. The guest interpolates host snapshots for smooth rendering. If either player is on a small screen, both play on the same compact court. Messages are schema-checked and numeric values are bounded before use. Room codes are randomly generated and not stored as accounts; players can reuse a save-on-device username.

Online multiplayer is direct peer-to-peer, not a persistent game server. It supports exactly two players per room: the host and one guest. Both must keep the page open. There is no public matchmaking, spectator mode, chat, or cloud leaderboard.

## Implementation

- `src/App.tsx`: application, game-mode choice, online room lifecycle, host/guest synchronization, difficulty, settings, help, and local leaderboard.
- `src/game/network.ts`: PeerJS/WebRTC session, username handshake, random room codes, validated messages, bounded host snapshots, input forwarding, pause and rematch messages, latency reporting, and disconnect cleanup.
- `src/components/OnlineLobby.tsx`: host/join forms, username validation, copyable code/invite link, waiting and connected screens, and recovery states.
- `src/game/engine.ts`: fixed 240 Hz physics, trajectory prediction, shared player movement, circle-circle and circle-rectangle collision resolution, scoring, and state transitions.
- `src/game/characters.ts`: the eight strikers, painted in code and shared by the court and menus. Each is a sculpted bust with its own skull, brow, jaw and gear: a warm key light, a cool shadow side, carved cheekbone and muzzle planes, and an almond eye set in a shaded socket — lid crease, tapered lash line, fibred iris, limbal ring, catchlight, lit lower lid. The brow grows out of the brow bone in three layers, the nose is built from a soft bridge, alar wings and a lit tip, and the mouth is a real lip ring: a seam when closed, a cavity with gum line, teeth and tongue when the mood opens it. Materials stay separated — iron, bronze, ice, stone, cloth, glass and chassis. War paint, scars, tusks and visors carry the identity; strain, charge and frost feed back into the face, and hair, flame, fur, antennae, visor scans and earrings animate every frame.
- `src/game/courts.ts` and `src/game/scenery.ts`: court palettes, music, painted backdrops, moving light, and weather.
- `src/components/Avatar.tsx`: character portraits and court thumbnails.
- `src/game/powers.ts`: power names, descriptions, charge rates, and every balance number.
- `src/components/MatchSetup.tsx` and `src/components/PowerBars.tsx`: character, power, and court choice, Classic switch, and live meters.
- `src/game/renderer.ts`: responsive Canvas renderer, cached court illustration, taped centre net and side netting, a compact athlete rig (shoulder pads, tapered jersey, gloves, shorts, socks, sneakers) drawn in a compact two-and-a-half-dimensional stance with a lit key side, a cool shadow side and a ball-tracking gaze, wet-court reflections drawn as silhouettes for frame rate, ball spin, particles, and impact shake.
- `src/components/GameCourt.tsx`: animation loop, keyboard and multi-pointer controls, fullscreen, live scoreboard, and match overlays.
- `src/components/TutorialCard.tsx`: instructions and progress for the playable tutorial.
- `src/components/TouchControls.tsx`: independent touch controllers for one or two humans, including simultaneous movement and jumps.
- `src/game/audio.ts`: synthesized Web Audio effects and a short music loop for each court. No audio files.
- `src/game/storage.ts`: validated local records and saved preferences, with graceful storage failure handling.

The physics runs independently of display refresh rate. Ball speed is bounded so a ball cannot cross a solid collider between substeps. AI predictions use the live ball integrator, including net and boundary bounces. The net is a solid collider in the same footprint it always had, so mesh bounces behave exactly like the old wall. The illustration is cached at the display resolution and only rebuilt on resize. Rendering caps device pixel ratio at 2, limits particle counts, and respects reduced-motion preferences.

Completed games are saved on the current device, with their mode and winning player. Leaderboard points are 100 per match point, 25 per hit in the best rally, and a 1,000-point win bonus. Against AI, points use the human's result; in two-player and online games, they use the winner's result. Filter the board by two players, online matches, or AI difficulty. Existing records are preserved. There are no accounts, cloud profiles, or fabricated leaderboard entries.

DM Sans, Outfit, and DM Serif Display are bundled in `src/fonts.css`, so typography works without external asset requests. Their SIL Open Font License notices are in `public/fonts/`.

## Verification

```sh
npx tsc --noEmit
npm run build
npx esbuild tests/physics.test.ts --bundle --platform=node --format=esm --outfile=.test-artifacts/physics-tests.mjs
node .test-artifacts/physics-tests.mjs
npx esbuild tests/storage.test.ts --bundle --platform=node --format=esm --outfile=.test-artifacts/storage-tests.mjs
node .test-artifacts/storage-tests.mjs
npx esbuild tests/network.test.ts --bundle --platform=node --format=esm --alias:peerjs=./tests/peerjs-stub.ts --outfile=.test-artifacts/network-tests.mjs
node .test-artifacts/network-tests.mjs
npx esbuild tests/moves.test.ts --bundle --platform=node --format=esm --outfile=.test-artifacts/moves-tests.mjs
node .test-artifacts/moves-tests.mjs
npx esbuild tests/powers.test.ts --bundle --platform=node --format=esm --alias:peerjs=./tests/peerjs-stub.ts --outfile=.test-artifacts/powers-tests.mjs
node .test-artifacts/powers-tests.mjs
npx esbuild tests/look.test.ts --bundle --platform=node --format=esm --alias:peerjs=./tests/peerjs-stub.ts --outfile=.test-artifacts/look-tests.mjs
node .test-artifacts/look-tests.mjs
npx esbuild tests/render.test.ts --bundle --platform=node --format=esm --outfile=.test-artifacts/render-tests.mjs
node .test-artifacts/render-tests.mjs
```

`tests/render.test.ts` draws every character, mood, blink and gaze through a strict
canvas stand-in that rejects the same invalid geometry a browser does, then drives a
full match for six simulated seconds to prove the countdown finishes and play continues.
A single bad frame is caught by the game loop, so art errors can never freeze a match.

For the real-browser tests, run the dev server on port 5173 in another terminal:

```sh
npx playwright install --with-deps chromium
node tests/browser.test.mjs
```

Tests cover net sides and corners, fast-ball collision safety, fair player movement, heading, pause, point resets, deuce, match completion, desktop controls, mobile multi-touch, fullscreen, local persistence, runtime errors, and character rendering at every mood and blink. Browser screenshots are written to `.test-artifacts/`.