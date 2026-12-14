# TypeBattle

TypeBattle is a competitive typing game with timed practice, bot duels, and live multiplayer. The homepage opens with a 3D mechanical keyboard assembly, then the keyboard reacts to your keystrokes.

![TypeBattle's 3D keyboard assembles and settles into the homepage](docs/typebattle-intro.gif)

## Play modes

- **Practice** — Pick a text pack or bring your own passage. Track speed and accuracy as you type.
- **Battle** — Race a bot or join live matchmaking. Create a private room to challenge a friend by invite link.
- **Reflex** — React to key prompts and measure your response time.
- **Audio** — Listen to a passage and type what you hear.
- **Results and coaching** — Replay keystrokes, review WPM progression and error heatmaps, and get practice drills based on your results.

Google sign-in enables account history and ranked multiplayer when Firebase is configured. Ranked duels update Elo and the leaderboard through the matchmaking server.

## Run locally

1. Install Node.js 22.12+ and run `npm ci`.
2. Copy `.env.example` to `.env` and fill in your Firebase web app configuration. Enable Google sign-in in that Firebase project if you want to use accounts.
3. Run `npm run dev` and open the URL Vite prints.

To run the production build with the WebSocket server:

```sh
npm run build
npm start
```

Open [localhost:4173](http://localhost:4173), or the port set by your environment. To try a private duel locally, create a room from Matchmaking and open its invite link in a second browser session.

Run `npm test` for the automated suite. See [Deployment and emulator setup](DEPLOYMENT.md) for the Firebase-backed ranked test, Hosting configuration, and server credentials. Keep service-account credentials on the server and out of Git.
