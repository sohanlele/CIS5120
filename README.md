# NearBy — renter tour prototype (HCI final project)

A working React + TypeScript + Vite implementation of the Figma page **“hi-fi iteration 3 - renter only”**
(file `KiT22RabZfFKBx90ajg40v`). A renter on a laptop plans a tour on a floor plan, joins a simulated live
tour, reviews the recording by room, and compares two finished tours. Everything runs in the browser; data is
saved in `localStorage`.

> The original implementation prompt is kept in [`docs/PROMPT.md`](docs/PROMPT.md); the follow-up fix list from
> user testing is in [`docs/FIXES-PROMPT.md`](docs/FIXES-PROMPT.md), and the navigation / saved-data / schedule
> round is in [`docs/NAVIGATION-PROMPT.md`](docs/NAVIGATION-PROMPT.md). The renter in the sample data is **Justin**;
> the guide is **Aisha**.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # Vitest – state transitions, derived counts, persistence, regressions (36 tests)
npm run build        # type-check + production build into dist/
npm run preview      # serve the production build on http://localhost:4173
npm run test:browser -- http://localhost:5173     # Playwright: main flow checks (needs a running app + Playwright/Chromium)
npm run test:regressions -- http://localhost:5173 # Playwright: checks for the fixes in docs/FIXES-PROMPT.md
npm run test:navigation -- http://localhost:5173  # Playwright: My tours, Shortlist, schedules (docs/NAVIGATION-PROMPT.md)
```

Routes worth knowing:

| Route | Screen (Figma frame) |
| --- | --- |
| `/` | Apartment + guide + request a tour (3) |
| `/tours` | My tours — every saved tour, newest first |
| `/shortlist` | Shortlist — saved apartments with links to their tours |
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
docs/              the prompts this was built from (PROMPT, FIXES-PROMPT, NAVIGATION-PROMPT)
```

## What is implemented

- **My tours** (`/tours`, navbar) – one card per saved tour: drafts, requested, live, ended early and completed,
  including the sample Chestnut St and Pine St tours. Each card shows the apartment, that tour's own date and
  time, its progress and its status chip, and opens wherever that tour is: draft → plan, requested → plan or
  request summary, live → live tour, ended early → the ended summary, completed → the review. Planning another
  tour adds a new card and never replaces an older one; each tour keeps its own questions, answers, evidence,
  follow-ups and recording cutoff. Empty state links to the apartment.
- **Shortlist** (`/shortlist`, navbar) – “Save to shortlist” on the listing, the ended summary and the review all
  toggle the same saved list, so the button always agrees with the page. One card per apartment (saving from
  two tours, or an old duplicate entry, still shows one card), with “Open listing”, links to every tour of that
  apartment, and “Remove from shortlist”. Empty state links to the apartment. Chestnut St and Pine St have no
  listing screen, so they can't be saved and don't get an “Open listing” button.
- **Schedules** – the time picked on the listing belongs to that tour (`Tour.slotId`). The plan, confirmation,
  chat summary, live header (“Thu, Nov 12 · started 4:00 PM”), answer and follow-up clock times, ended summary,
  review header and My tours all read it. Clock times are the tour's start time + elapsed video time;
  recording timestamps (mm:ss) stay elapsed video time. Picking a time for a new tour only changes that draft;
  requested and finished tours keep theirs.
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
  unresolved questions “Not answered” and adds nothing else (no simulated answers, no observation).
  The “Tour ended early” summary keeps that progress; its pins and request rows open the same review screens
  (answer, photo, recording, follow-ups), and unanswered questions keep “Request follow-up”. Its recording is
  cut at the moment you left: playback, seeking and the room timeline stop there, and a question with nothing
  recorded says “No recorded moment for this question” instead of jumping to other footage.
  “Simulate · tour ends” applies the remaining configured sample events (never re-creating deleted questions
  or touching custom text) and opens the recorded review.
- **Recorded review** – generated from saved data: totals that add up, Needs attention (couldn’t verify +
  not answered, with reasons and a one-time “Request follow-up”), answered items, Aisha’s notes listed
  separately, room rows, clickable room areas and pins. Moment view has real play/pause, speed, scrub, room
  segments from the actual media; clicking a note, pin or moment evidence seeks to its stored timestamp.
  Questions without a saved moment are labelled as such rather than jumping to the room's footage.
- **Compare** – pick exactly two completed tours (Pine St stays disabled), side-by-side table for the six
  Figma categories, listing vs “Checked by Aisha”, explicit *Not asked / Not answered / Couldn’t verify +
  reason*, custom questions under “Unanswered questions”, “Follow-up sent · waiting for Aisha” wherever the
  question appears (only on questions that actually got one), evidence links with “Back to comparison”:
  “View moment mm:ss” for anything with a saved moment in the Baltimore recording — answers, the kitchen
  “couldn’t verify” moment, and live questions at the time they were asked — and “View photo” / “View still”
  for Chestnut St, which has no video. Nothing gets a link if nothing was recorded. No ranking.
- **Call controls** – “Audio” mutes and unmutes the tour video itself (it starts muted so the feed can autoplay).
  The stand-in clip has no sound track, so unmuting is real but silent until footage with audio is added.
  “Mic” is simulated (no call, no microphone access) and says so in its tooltip and accessible description.
- **Persistence** – one state object in `localStorage` (`nearby-demo-state`), seeded only on first use. The
  renter's name is never stored, so sessions saved under the old name show Justin without a reset; older saves
  are filled in with any new fields on load.
- **Demo strip** – the fixed “Demo controls” strip publishes its real height and every page pads its bottom by
  it, so product controls always scroll fully above it (checked at 1280×800 and 1440×900).

## What is simulated

- The **live tour** replays a prerecorded clip; it is labelled “Demo simulation · prerecorded clip” in the
  header and “STAND-IN CLIP … not real tour footage” on the video.
- **Aisha’s actions** (checking, answers, couldn’t verify, observation, tour end) come only from the
  PROTOTYPE chips. Her focus acknowledgement (“Received by Aisha”) appears immediately, as in Figma L2.
- **Sample answers** are attached only to the seeded window/outlets questions and to a kitchen question whose
  text is exactly “Can you check the water pressure?” (the Figma P2 example). Editing that text detaches it.
- Clock times during the live tour are the chosen slot's start time + video time (the simulated tour starts
  exactly at the booked time).
- The second tour (4205 Chestnut St) is completed sample data; the Pine St studio is “not done yet”.

## Media — what is still missing

**Working now:** the video player itself — play/pause, speed, scrubbing, room timeline, seeking to saved
moments, clamping early-ended tours, mute/unmute. **Not done:** real footage. The clip in
`public/media/video/tour-a-standin.mp4` (2:30) is assembled from the Figma stills by
`scripts/make-standin-video.sh`, carries a burned-in “STAND-IN CLIP · not real tour footage” label, has no
sound and never shows the bathroom. It does **not** satisfy the real-prerecorded-tour requirement.

What we need from the team:

1. **Baltimore Ave walkthrough video** — one continuous MP4 (H.264, ≥1280×720, with sound), ideally 3–10 min,
   filmed in this order: entry → living room (both windows on the brick-wall side, then a close-up of the
   lower-left corner of a window frame) → bedroom (hold on the window for ~5 s with the street view, then the
   wall by the desk with both outlets in frame and a charger plugged in) → bathroom (tub, toilet, sink) →
   kitchen (sink and faucet, stove, fridge) → back to the living room.
2. **The timestamps** in that video for: each room entry/exit, the bedroom window, the outlets, the kitchen
   sink, and the window-frame crack.
3. *(Optional)* **Chestnut St** footage of the water-pressure check, if you want “View moment” there instead
   of “View still”.

Where it goes (all in one file, `src/data/media.ts`):

| Field | What to set |
| --- | --- |
| `TOUR_A_VIDEO.src` | the new file, e.g. `${base}media/video/tour-a.mp4` (put the file in `public/media/video/`) |
| `TOUR_A_VIDEO.duration` | the video's real length in seconds (the player warns if it doesn't match the file) |
| `TOUR_A_VIDEO.standIn` / `standInNote` | set `standIn: false` and remove the note once it's real footage |
| `TOUR_A_VIDEO.shots` | one entry per continuous shot: `start`, `end`, `roomId`, `label`, `poster` — room segments, the live “Aisha is in” chip and the review timeline all come from this |
| `MOMENTS.window / outlets / kitchen / windowCrack` | `time` (seconds) and `video` (x/y from 0–1 on the picture) of each moment; `checkFrom` is where the camera reaches that spot |

Use the real video's times. The Figma times (08:41, 16:12, 18:40, 24:05 of 32:40) are only placeholders and
should not be kept unless they exist in the footage; the stand-in currently uses 00:30 / 01:05 / 01:30 / 02:00
of 2:30. For a Chestnut St clip, give the sample tour a `mediaId` and a `TourVideo` entry the same way (its
evidence currently opens stills, labelled “View still” / “View photo”).

Other asset notes: the Figma screenshot export only gives the photos at 480 px wide, so they are soft when
enlarged; the window-frame crack photo is a crop of the living-room photo (as in Figma). There is no bathroom
or entry-hall photo in the design, so the stand-in uses the building exterior for “Entry” and never shows the
bath.

## Decisions / conflicts to confirm (flagged, not silently changed)

1. **Seed text** – the prompt says “which direction does this window face?”; Figma says “Which direction does
   this face?”. The app uses the Figma text.
2. **“Not checked” vs “Not answered”** – Figma’s leave overlay and E1 say “Not checked”; the prompt asks for
   “Not answered”. The app uses “Not answered” everywhere, including the leave overlay copy.
3. **Navbar** – “Find a place” opens the apartment, “My tours” opens the list of tours, “Messages” opens chat,
   “Shortlist” opens saved apartments. **“Back to recommendations” and “View all 31 reviews” are still not
   interactive** (no screens exist in scope). My tours and Shortlist have no Figma frames; they reuse the
   existing cards, type styles and status chips.
4. **Plan another tour** (E1, or “Plan your tour” on the listing after a tour is over) starts a new, empty plan
   for the same apartment at the time selected on the listing; the older tour stays in My tours.
5. **Zero-request plan** – “Send marked plan” is disabled with no pins; the zero path is “Request tour without
   a plan” (as in Figma).
6. Added small labels for honesty: “Demo simulation · prerecorded clip”, a “Recorded” pill on recorded-tour
   headers, a “Demo controls · not part of the product” strip, and an explicit message when the video fails
   to load.
7. **Save to shortlist on the listing** – Figma only has it on tour screens; it was added next to the listing
   title so the Shortlist empty state leads somewhere you can save from.
8. **Seeded chat** used to say “Sat 10 AM works”, which contradicted other times; it now says any open time works.

## Requirement mapping (research doc → app)

| Technical requirement | Where it works |
| --- | --- |
| Hello world | `/hello-world` |
| Hello styles | `/hello-styles` – all text styles, colors, 41 icons, buttons, status/source treatments |
| Tour video & playback (live vs recorded, pause/seek, prerecorded simulation) | Live: `/tours/:id/live` (LIVE chip, demo disclosure, real `<video>`). Recorded: moment view with play/pause, speed, scrub, room timeline |
| Floor plan & sticky notes (pin to spots, point at video → sticky, keep room/location/timestamp, survives resize) | Plan editor; live “Look here” → “Save as question”; data in `Question.plan / roomId / spotLabel / video`; normalized coordinates (resize checks pass) |
| Requests & answers (to check → checking → answered / couldn’t verify, evidence, follow-up, simulated guide matching question/location) | Live request panel + PROTOTYPE chips; `SAMPLE_GUIDE_EVENTS` keyed to specific questions; evidence thumbnails; follow-up threads |
| Finding saved work (several tours, reopen any of them, saved apartments) | `/tours` lists every tour and opens it at its current state; `/shortlist` lists saved apartments with links to the listing and their tours; all in `localStorage` |
| Reviewing a tour (end, refresh, reopen, note → recording, unanswered flagged) | Leave/End → `/tours/:id/ended` (pins and rows open answers, photos and the recording up to the end time; follow-ups on unanswered questions); finished tours: `/tours/:id/review` (Needs attention, room rows), pins/notes → moment view seeks |
| Comparing apartments (two tours, light/outlets/water, evidence, missing info) | `/compare` → `/compare/view` → moment (answers, couldn’t-verify and live-question moments) or photo/still → Back to comparison |

## Tests (what was run)

- `npm test` → 36/36 Vitest tests: the original 16 (seed, room derivation, outside clicks, pin numbering after
  deletion, undo, exact-text sample matching, no-plan, focus vs checking, custom questions stay pending,
  observation counts, end early, finish-tour without recreating deletions, follow-up dedupe, comparison labels,
  persistence/reset) plus 11 regressions in `src/state/regressions.test.ts` (Justin, migrating an older save
  with notes/answers/follow-ups, early-end progress, recording clamp, no invented moments, unresolved-question
  moment links, “View still”, follow-up labels per question, counts ignoring follow-ups and observations), plus
  9 in `src/state/navigation.test.ts` (a second tour never changes the first one's data or cutoff, both survive
  save/load, clocks come from each tour's own slot for all three slots, picking a time for a new tour leaves
  older tours alone, migration of older saves, shortlist toggling without duplicates).
- `npm run test:browser` → 90/90 checks of the main flow (`e2e/browser-checks.cjs`).
- `npm run test:regressions` → 45/45 checks of the fixes (`e2e/regression-checks.cjs`): Justin in the header,
  chat and a saved session; answer → end early → refresh → reopen answer, photo and recording; clamped seeking
  and playback; “No recorded moment”; follow-ups after ending early; kitchen and live-question moments from the
  comparison and back; one follow-up showing on one question only; Audio vs. the real `muted` state; stale
  plan warnings clearing on valid spot / save / cancel / dismiss; every control on 10 screens reachable above
  the demo strip at 1280×800 and 1440×900; `/hello-world` and `/hello-styles`.
- `npm run test:navigation` → 41/41 checks (`e2e/navigation-checks.cjs`): each of the three times through plan,
  confirmation, chat, live header, live answer, review and My tours; finish a tour → plan another → reopen the
  first from My tours → refresh → both keep their own data; end early → plan another → reopen the ended tour's
  answer, photo, follow-up and recording, which still stops at the cutoff; Shortlist empty state → save →
  refresh → Open listing → open tour → remove → refresh; saving from two tours (and a duplicate entry) shows one
  card linking to both tours; comparison evidence and Back to comparison keep the selection; My tours empty
  state; no horizontal overflow at 1280 and 1440.
- All three browser suites were run against the dev server and against the production build (`npm run preview`).

## AI code attribution

This codebase was written by **Claude (Anthropic), via Claude Code**, from the group’s Figma design and the
prompts in `docs/PROMPT.md`, `docs/FIXES-PROMPT.md` and `docs/NAVIGATION-PROMPT.md`. Design tokens, icon paths, floor plan geometry, copy and photos were extracted from
the Figma file with read-only Figma MCP calls; the Figma file was not modified. The stand-in video was generated
with ffmpeg from those photos. The group owns all product and design decisions; review the code before
submitting it as part of the assignment.
