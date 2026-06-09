# PROJECT CONTEXT
> Paste this file at the start of EVERY AI session, no exceptions.

---

## ONE LINE VISION
A premium futuristic typing ecosystem where the 3D keyboard is the 
living identity of the platform — not a decoration, a centerpiece.

---

## PRODUCT FEEL
✅ Premium futuristic machine
✅ Living intelligent system
✅ Intentional and controlled
✅ Minimal futuristic premium

❌ Generic typing website
❌ RGB gaming setup
❌ Cluttered cyberpunk interface
❌ Chaotic or noisy

---

## TECH STACK
| Layer | Technology |
|---|---|
| UI Framework | React + Tailwind CSS |
| UI Animation | Framer Motion |
| 3D Rendering | React Three Fiber + Three.js |
| Animation/Timeline | GSAP only (no react-spring) |
| Realtime | Socket.io |
| Auth + Database | Firebase (Auth + Firestore) |
| Deployment | Firebase Hosting (frontend) + Render/Railway (backend) |

---

## DESIGN TOKENS (NEVER CHANGE)

### Colors
```css
--color-void: #080A0F;
--color-surface: #0F1117;
--color-border: #1C2030;
--color-accent: #7C6EF7;
--color-accent-warm: #A78BFA;
--color-underglow: #00D4FF;
--color-text-primary: #E8EAF0;
--color-text-muted: #4A5068;
```

### Typography
```css
--font-sans: 'Inter', system-ui, sans-serif;
--font-mono: 'JetBrains Mono', monospace;
```

### Spacing
```css
--space-1: 4px;   --space-2: 8px;   --space-3: 12px;
--space-4: 16px;  --space-5: 24px;  --space-6: 32px;
--space-7: 48px;  --space-8: 64px;  --space-9: 96px;
--space-10: 128px;
```

### Border Radius
```css
--radius-sm: 4px;   --radius-md: 8px;
--radius-lg: 12px;  --radius-xl: 20px;
--radius-full: 9999px;
```

### Motion Easing
```css
--ease-cinematic: cubic-bezier(0.16, 1, 0.3, 1);
--ease-snap: cubic-bezier(0.4, 0, 0.2, 1);
--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
```

### Durations
```css
--duration-instant: 80ms;
--duration-quick: 200ms;
--duration-smooth: 400ms;
--duration-cinematic: 1200ms;
```

### Rank Colors
```css
--rank-init: #7C6EF7;     --rank-sync: #9D8EF9;
--rank-flow: #A78BFA;     --rank-pulse: #C084FC;
--rank-surge: #E879F9;    --rank-apex: #FB923C;
--rank-phantom: #FFFFFF;
```

---

## FOLDER STRUCTURE
```
src/
├── components/
│   ├── Button.jsx          ✅ complete
│   ├── Card.jsx            ✅ complete
│   ├── Input.jsx           ✅ complete
│   └── ProtectedRoute.jsx  ✅ complete
├── pages/
│   ├── HomePage.jsx        ✅ placeholder
│   ├── BattlePage.jsx      ✅ placeholder
│   ├── MatchmakingPage.jsx ✅ placeholder
│   ├── ResultsPage.jsx     ✅ placeholder
│   ├── ReflexPage.jsx      ✅ placeholder
│   ├── AudioPage.jsx       ✅ placeholder
│   └── ProfilePage.jsx     ✅ placeholder
├── three/
│   ├── KeyboardScene.jsx   ✅ complete
│   ├── KeyboardModel.jsx   ✅ complete
│   ├── KeyMesh.jsx         ✅ complete
│   └── usePerformanceTier.js ✅ complete
├── hooks/
├── context/
│   └── AuthContext.jsx     ✅ complete
├── lib/
│   ├── firebase.js         ✅ complete
│   ├── authService.js      ✅ complete
│   ├── firestoreService.js ✅ complete
│   ├── sessionStorage.js   ✅ complete
│   └── constants.js        ✅ complete
├── assets/
└── styles/
```

---

## PHASE PROGRESS
```
✅ Phase 1  Task 1 — Project setup + Vite config
✅ Phase 1  Task 2 — Design tokens + font verification
✅ Phase 1  Task 3 — Button component
✅ Phase 1  Task 4 — Card component
✅ Phase 1  Task 5 — Input component
✅ Phase 1  Task 6 — Firebase + Auth + Firestore
✅ Phase 1  Task 7 — Routing + cleanup + constants
✅ PHASE 1 COMPLETE

✅ Phase 2  Task 1 — Install 3D dependencies + scene setup
✅ Phase 2  Task 2 — Static keyboard model (layout + geometry)
✅ Phase 2  Task 3 — Key materials + lighting
✅ Phase 2  Task 4 — Performance tier detection & latency fix
[ ] Phase 2  Task 5 — CSS 2D fallback keyboard
[ ] Phase 2  Task 6 — Ambient idle motion
[ ] Phase 2  Task 7 — Verification

[ ] Phase 3  — Homepage + Boot Sequence
[ ] Phase 4  — Keyboard Real-Time Sync
[ ] Phase 5  — Battle System
[ ] Phase 6  — Matchmaking Flow
[ ] Phase 7  — Results + Replay
[ ] Phase 8  — Reflex Mode
[ ] Phase 9  — Audio Mode
[ ] Phase 10 — Profile + Analytics
[ ] Phase 11 — AI Insight System
[ ] Phase 12 — Integration + Polish
```

---

## KEY DECISIONS (LOCKED)

### 3D Keyboard Rules
- Hybrid mechanical + futuristic style
- Always reacts to real keyboard input (Phase 4)
- Spring return via GSAP elastic easing
- Subtle glow on press — accent color only
- NEVER cartoonish, NEVER RGB rainbow
- Ambient idle motion always running
- Used on: Homepage, Matchmaking, Results, Profile
- NEVER on active typing gameplay screen

### Performance Tiers
- WebGL High → Full 3D + particles + bloom
- WebGL Low  → 3D only, no particles, no post-processing
- CSS Fallback → Flat 2D keyboard, full functionality
- Auto-detect: 2-second FPS benchmark on load
- Threshold: below 45fps → downgrade
- User can manually override in settings
- CSS fallback must look PREMIUM, not broken

### Camera
- Cinematic angled isometric perspective
- Subtle idle drift
- Smooth easing
- No aggressive movement

### Battle Health System
- Momentum-based
- First 2 mistakes forgiven (error buffer)
- 3rd mistake onwards → real self-damage
- 10-word perfect streak → +8% health (once per match)
- Sudden death if within 5% health at text end

### Ranking
- INIT → SYNC → FLOW → PULSE → SURGE → APEX → PHANTOM
- ELO hidden from user
- Each rank changes keyboard accent color

### Devices
- Desktop → full experience
- Tablet  → Battle + Audio only, 2D keyboard
- Mobile  → landing page only

---

## CURRENT STATUS
Current Phase: Phase 2 — 3D Keyboard Core
Current Task:  Task 5 — CSS 2D fallback keyboard
Last completed: Color palette and key press latency optimization complete

---

## RELEVANT FILES (UPDATE EACH SESSION)
```
src/three/
```

---

## ERROR LOG
```
[No current errors]
```

---

## WORKFLOW
Claude plans → Antigravity builds → You test →
Debug with Claude → Fix with Antigravity →
Check off task → Update this file