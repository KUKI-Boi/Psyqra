# TypeBattle multiplayer

The Node service serves the Vite build and accepts WebSockets at `/match-socket`. Public matchmaking and eight-character friend invites run in one process. Active rooms expire when their host disconnects or the service restarts.

## Local checks

Run `npm ci`, `npm test`, and `npm run build`. Use `npm start` to serve that build on port 4173 or the port provided by the host. `GET /healthz` returns `ok`.

For the authenticated integration test, start Firebase Auth and Firestore emulators with `firebase emulators:start --only auth,firestore --project demo-typebattle`. In the test shell set `GCLOUD_PROJECT=demo-typebattle`, `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`, and `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`, then run `npm test`. For a browser smoke test, set `VITE_FIREBASE_PROJECT_ID=demo-typebattle` and `VITE_FIREBASE_EMULATORS=true` in the Vite development shell.

## Render and Firebase

To serve the frontend from Firebase Hosting, build with `VITE_MATCH_SOCKET_URL=wss://<backend-host>/match-socket`. On the backend set `MATCH_ALLOWED_ORIGINS=https://<project-id>.web.app` (comma-separated for additional exact origins). Deploy the build with `firebase deploy --only hosting --project <project-id>`. Auth and Firestore use the Firebase web configuration supplied at build time. Keep the multiplayer service at one instance while rooms live in process memory.

1. Connect the intended TypeBattle repository to Render as a Blueprint using `render.yaml`. The blueprint requests one free Node web service. The build needs the Firebase web configuration for the intended project.
2. In Firebase Authentication, enable Google sign-in and add the service hostname to authorized domains.
3. Compare the project's existing Firestore rules with `firestore.rules` and merge any rules needed by other applications before publishing. The TypeBattle rules give each signed-in player access to their own recordings and permit public reads of the ranked leaderboard. The Node service writes ranked scores using the Admin SDK.
4. For ranked play, set the server environment variable `GCLOUD_PROJECT` to the Firebase project ID. Supply server-side Application Default Credentials. On Render a secret file containing the service account JSON can be referenced by `GOOGLE_APPLICATION_CREDENTIALS=/etc/secrets/<filename>`. Use a service identity authorized to transact in Firestore. Keep these credentials out of Git and all `VITE_` variables.
5. Verify the deployed health endpoint, then use two browser sessions to play through a private invite. For ranked verification use two distinct signed-in accounts, type with both, finish the match, and check the leaderboard. Check history on another device using the same account.

Unranked games and bot practice do not change Elo. Ranked players start at 1000 Elo. A transaction records both ratings and the match receipt with K=32. A disconnect ends the duel. A ranked result requires at least one recorded keystroke from both accounts after countdown. The server validates tokens, tracks time and score, and limits input rate. These checks do not identify all automated typing.
