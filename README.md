# NearBy — renter tour prototype (HCI final project)

A working React + TypeScript + Vite implementation of the Figma page **“hi-fi iteration 3 - renter only”**
(file `KiT22RabZfFKBx90ajg40v`). A renter on a laptop plans a tour on a floor plan, joins a simulated live
tour, reviews the recording by room, and compares two finished tours. Everything runs in the browser; data is
saved in `localStorage`.

> The original implementation prompt is kept in [`docs/PROMPT.md`](docs/PROMPT.md).

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # Vitest – state transitions, derived counts, persistence (16 tests)
npm run build        # type-check + production build into dist/
npm run preview      # serve the production build on http://localhost:4173
npm run test:browser -- http://localhost:5173   # Playwright browser checks (needs a running app + Playwright/Chromium)
```

Routes worth knowing:

| Route | Screen (Figma frame) |
| --- | --- |
| `/` | Apartment + guide + request a tour (3) |
| `/tours/:id/plan` | Plan your tour on the floor plan (P1–P5, P3b) |
| `/tours/:id/requested` | Tour request sent (5) |
| `/messages` | Chat with Aisha (4 / 4b) |
| `/tours/:id/live` | Live tour (L1–L4b, leave overlay) |
| `/tours/:id/ended` | Tour ended early (E1) |
| `/tours/:id/review` · `/room/:room` · `/moment/q|o/:id` | Recorded tour by room (R1–R5, R3*) |
| `/compare` · `/compare/view` · `/evidence/:id` | Compare tours (C1, C2, EA, EB1, EB2) |
| `/hello-world`, `/hello-styles` | Assignment technical checks (not linked from the main flow) |

**Reset demo** (bottom “Demo controls” strip, with confirmation) restores the original sample data. Ordinary
navigation and refresh never reset anything.

## Project layout

```
src/data/          sample content, floor plan rooms, and media.ts (every video source and timestamp)
src/state/         one shared data model: types, reducer (all state changes), selectors (all counts), persistence
src/components/    shared UI: floor plan, pins, sticky composer, recorded player, chips, dialogs
src/hooks/         video sizing/playback hooks
src/pages/         one folder or file per screen (apartment, plan, live, review, compare, …)
src/styles/        design tokens from Figma, base layout, components, screens
e2e/               Playwright browser checks
scripts/           rebuilds the stand-in tour clip
docs/PROMPT.md     the original implementation prompt
```

## What is implemented

- **Apartment & entry** – listing facts with “Listing says / Not checked yet / Checked by guide” labels (rows
  switch to *Checked by guide* only after Aisha actually answers), time slots, “Plan your tour”, and the no-plan
  path (“Request tour without a plan”) which carries **zero** requests everywhere (confirmation, chat summary,
  live tour).
- **Floor plan editor** – the Figma plan rendered as SVG; click any spot inside the apartment to drop a pin and
  type a question in the yellow sticky composer. Room comes from room boundaries, the spot label (“window”,
  “sink”, “tub”…) from plan landmarks; clicks outside the apartment are refused. Add / edit / cancel / remove,
  with the Figma “Removed … Undo” bar. Seeded bedroom questions are ordinary data. Pin numbers are never reused.
  Blank text can’t be saved; long text wraps. Sending saves the real list; “Edit plan” returns to it.
- **Simulated live tour** – a real `<video>` plays the tour; the “Aisha is in: …” chip and the room highlight
  follow the room/timestamp mapping in `media.ts`. Select a pin (plan or list) to send a focus request (focus ≠
  checked). Click the video for a temporary “Look here” pointer at the click point (click elsewhere moves it,
  click it to dismiss). “Save as question” opens the sticky composer at the pointer; you must click the matching
  spot on the plan before saving. Video coordinates are measured on the visible image (letterbox-aware).
  Annotations only show during their shot; pins and list entries are always there.
- **Simulated guide actions** – dark “PROTOTYPE · Simulate …” chips in a separate demo strip: starts checking
  the *focused* question, sends its configured answer/evidence or couldn’t-verify reason, adds the living-room
  window-frame observation, ends the tour. Only the configured sample questions ever get an answer.
- **Answers, follow-ups, chat** – each question opens its own status, answer, evidence and follow-up thread.
  Follow-ups save only on Send, reject blanks, never change status or the request count, and persist.
  Chat shows the sample conversation, saves renter messages and derives the request summary from the data.
- **Leaving / ending** – “Leave tour” → confirmation (Keep touring / End tour). Ending early marks only the
  unresolved questions “Not answered”. “Simulate · tour ends” applies the remaining configured sample events
  (never re-creating deleted questions or touching custom text) and opens the recorded review.
- **Recorded review** – generated from saved data: totals that add up, Needs attention (couldn’t verify +
  not answered, with reasons and a one-time “Request follow-up”), answered items, Aisha’s notes listed
  separately, room rows, clickable room areas and pins. Moment view has real play/pause, speed, scrub, room
  segments from the actual media; clicking a note, pin or moment evidence seeks to its stored timestamp.
- **Compare** – pick exactly two completed tours (Pine St stays disabled), side-by-side table for the six
  Figma categories, listing vs “Checked by Aisha”, explicit *Not asked / Not answered / Couldn’t verify +
  reason*, custom questions under “Unanswered questions”, “Follow-up sent · waiting for Aisha” wherever the
  question appears, evidence links (recorded moment for the Baltimore tour, photos for Chestnut St) with
  “Back to comparison”. No ranking.
- **Persistence** – one state object in `localStorage` (`nearby-demo-state`), seeded only on first use.

## What is simulated

- The **live tour** replays a prerecorded clip; it is labelled “Demo simulation · prerecorded clip” in the
  header and “STAND-IN CLIP … not real tour footage” on the video.
- **Aisha’s actions** (checking, answers, couldn’t verify, observation, tour end) come only from the
  PROTOTYPE chips. Her focus acknowledgement (“Received by Aisha”) appears immediately, as in Figma L2.
- **Sample answers** are attached only to the seeded window/outlets questions and to a kitchen question whose
  text is exactly “Can you check the water pressure?” (the Figma P2 example). Editing that text detaches it.
- Clock times during the live tour are 10:05 AM + video time.
- The second tour (4205 Chestnut St) is completed sample data; the Pine St studio is “not done yet”.

## Media — what is still missing

The prototype ships with a **stand-in clip** (`public/media/video/tour-a-standin.mp4`, 2:30) assembled from
the Figma stills by `scripts/make-standin-video.sh`. It is playable video so playback, seeking and the room
mapping can be tested, but it is **not real tour footage** and does not satisfy the “real prerecorded tour”
requirement. Needed from the team:

1. **One continuous walkthrough of the Baltimore Ave apartment (MP4/H.264, ≥1280×720, ideally 3–10 min)**
   covering, in order: entry → living room (incl. the windows on the brick-wall side and a close-up of the lower
   left corner of a window frame) → bedroom (window held for a few seconds with the view outside, then the wall
   by the desk with both outlets in frame and a charger test) → bath → kitchen (sink/faucet; water off is fine
   since the sample answer says it was off) → back to the living room.
2. The **timestamps** of those moments, to replace `TOUR_A_VIDEO.shots` and `MOMENTS` in `src/data/media.ts`.
   The Figma times (08:41, 16:12, 18:40, 24:05 in a 32:40 recording) don’t exist in the stand-in, so they are
   currently remapped to 00:30 / 01:05 / 01:30 / 02:00 (2:30 total) — please confirm the real ones.
3. *(Optional)* a clip for the Chestnut St water-pressure moment (“21:30 of 28:10” in Figma). Today that link
   opens a still photo labelled as a still.

Other asset notes: the Figma screenshot export only gives the photos at 480 px wide, so they are soft when
enlarged; the window-frame crack photo is a crop of the living-room photo (as in Figma). There is no bathroom
or entry-hall photo in the design, so the stand-in clip uses the building exterior for “Entry” and never shows
the bath.

## Decisions / conflicts to confirm (flagged, not silently changed)

1. **Seed text** – the prompt says “which direction does this window face?”; Figma says “Which direction does
   this face?”. The app uses the Figma text.
2. **“Not checked” vs “Not answered”** – Figma’s leave overlay and E1 say “Not checked”; the prompt asks for
   “Not answered”. The app uses “Not answered” everywhere, including the leave overlay copy.
3. **Navbar** – “Find a place” opens the apartment, “My tours” opens the current tour stage, “Messages” opens
   chat. **“Shortlist”, “Back to recommendations” and “View all 31 reviews” are not interactive** (no screens
   exist in scope) — tell us if they should do something.
4. **Plan another tour** (E1) starts a new, empty plan for the same apartment.
5. **Zero-request plan** – “Send marked plan” is disabled with no pins; the zero path is “Request tour without
   a plan” (as in Figma).
6. Added small labels for honesty: “Demo simulation · prerecorded clip”, a “Recorded” pill on recorded-tour
   headers, a “Demo controls · not part of the product” strip, and an explicit message when the video fails
   to load.

## Requirement mapping (research doc → app)

| Technical requirement | Where it works |
| --- | --- |
| Hello world | `/hello-world` |
| Hello styles | `/hello-styles` – all text styles, colors, 41 icons, buttons, status/source treatments |
| Tour video & playback (live vs recorded, pause/seek, prerecorded simulation) | Live: `/tours/:id/live` (LIVE chip, demo disclosure, real `<video>`). Recorded: moment view with play/pause, speed, scrub, room timeline |
| Floor plan & sticky notes (pin to spots, point at video → sticky, keep room/location/timestamp, survives resize) | Plan editor; live “Look here” → “Save as question”; data in `Question.plan / roomId / spotLabel / video`; normalized coordinates (resize checks pass) |
| Requests & answers (to check → checking → answered / couldn’t verify, evidence, follow-up, simulated guide matching question/location) | Live request panel + PROTOTYPE chips; `SAMPLE_GUIDE_EVENTS` keyed to specific questions; evidence thumbnails; follow-up threads |
| Reviewing a tour (end, refresh, reopen, note → recording, unanswered flagged) | Leave/End, `/tours/:id/ended`, `/tours/:id/review` (Needs attention, room rows), pins/notes → moment view seeks |
| Comparing apartments (two tours, light/outlets/water, evidence, missing info) | `/compare` → `/compare/view` → evidence/moment → Back to comparison |

## Tests (what was run)

- `npm test` → 16/16 Vitest tests (seed, room derivation, outside clicks, pin numbering after deletion, undo,
  exact-text sample matching, no-plan, focus vs checking, custom questions stay pending, observation counts,
  end early, finish-tour without recreating deletions, follow-up dedupe, comparison labels, persistence/reset).
- `npm run test:browser` → 90/90 Playwright checks in Chromium against the running dev server (full list in
  `e2e/browser-checks.cjs`), covering the prompt’s checklist plus long text, empty input, double clicks,
  deleted-question URLs, back/forward, resize, and a simulated missing video file.

## AI code attribution

This codebase was written by **Claude (Anthropic), via Claude Code**, from the group’s Figma design and the
prompt in `docs/PROMPT.md`. Design tokens, icon paths, floor plan geometry, copy and photos were extracted from
the Figma file with read-only Figma MCP calls; the Figma file was not modified. The stand-in video was generated
with ffmpeg from those photos. The group owns all product and design decisions; review the code before
submitting it as part of the assignment.
