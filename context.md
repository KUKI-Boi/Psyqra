# PROJECT CONTEXT
> Paste this file at the start of EVERY AI session, no exceptions.

---

## ONE LINE VISION
A premium futuristic typing ecosystem where the 3D keyboard is the living identity of the platform — not a decoration, a centerpiece.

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
--color-accent: #4F8EF7;
--color-accent-warm: #A78BFA;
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
--rank-init: #4F8EF7;     --rank-sync: #6BA3F9;
--rank-flow: #A78BFA;     --rank-pulse: #C084FC;
--rank-surge: #F472B6;    --rank-apex: #FB923C;
--rank-phantom: #FFFFFF;
```

### Performance Tiers
```css
--tier-high: #4ADE80;
--tier-low: #FACC15;
--tier-css: #94A3B8;
```

### Elevation Layers
```
Layer 0 → void / background
Layer 1 → surfaces / cards
Layer 2 → keyboard plane
Layer 3 → floating UI (tooltips, modals)
Layer 4 → cinematic overlay
```

---

## FOLDER STRUCTURE
```
src/
├── components/      reusable UI components
├── pages/           page-level components
├── three/           all 3D keyboard related code
├── hooks/           custom React hooks
├── context/         React context providers
├── lib/             utilities, helpers, constants
├── assets/          fonts, static assets
└── styles/          additional style files
```

---

## ALL 12 PHASES (NEVER SKIP AHEAD)

- [x] = Complete
- [~] = In progress
- [ ] = Not started

```
[x] Phase 1  — Foundation (design tokens + component library)
[ ] Phase 2  — 3D Keyboard Core (static, no sync)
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

## KEY PRODUCT DECISIONS (LOCKED)

### Battle Health System
- Momentum-based (not pure damage, not full regen)
- First 2 mistakes forgiven (error buffer)
- 3rd mistake onwards → real self-damage
- 10-word perfect streak → +8% health recovery (once per match)
- Sudden death if within 5% health at text end

### 3D Keyboard Rules
- ALWAYS reacts to real keyboard input
- Spring return via GSAP elastic easing
- Subtle glow on press only (accent color)
- NEVER cartoonish, NEVER RGB rainbow
- Used on: Homepage, Matchmaking, Results, Profile

### Performance Tiers
- WebGL High → Full 3D + particles + bloom
- WebGL Low → 3D only, no particles
- CSS Fallback → Flat 2D keyboard, full functionality
- Auto-detect via 2-second FPS benchmark on load
- Threshold: below 45fps → downgrade
- CSS fallback must look premium, not broken

### Ranking System
- INIT → SYNC → FLOW → PULSE → SURGE → APEX → PHANTOM
- ELO underneath, hidden from user
- Each rank changes keyboard accent color

### Device Strategy
- Desktop → full experience
- Tablet → Battle + Audio only, 2D keyboard
- Mobile → landing page only + "Best on desktop" message

### Auth Flow
- Play without login first
- After match → "Save your progress?" prompt
- Google login via Firebase
- Last 3 matches cached locally for guests

---

## CURRENT STATUS

**Current Phase:** Phase 2 — 3D Keyboard Core
**Current Task:** Task 1 — Setting up static 3D keyboard canvas
**Last completed:** Phase 1 — Foundation setup, UI components, Firebase infrastructure, routing config.
**Blockers:** None

---

## RELEVANT FILES FOR CURRENT TASK

```
[None - Phase 1 Complete]
```

---

## ERROR LOG

```
[No current errors]
```

---

## AI ROLE REMINDER
- CLAUDE → planning, architecture, decisions, debugging logic
- Antigravity → writing files, running terminal, executing code
- YOU → testing in browser, carrying context between AIs

## WORKFLOW REMINDER
Claude plans → Antigravity builds → You test → Debug with Claude → Fix with Codex → Check off task → Update this file