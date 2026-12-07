# NearBy — renter tour prototype (HCI final project)

A working React + TypeScript + Vite implementation of the Figma page **“hi-fi iteration 3 - renter only”**
(file `KiT22RabZfFKBx90ajg40v`). A renter on a laptop plans a tour on a floor plan, joins a simulated live
tour, reviews the recording by room, and compares two finished tours. Everything runs in the browser; data is
saved in `localStorage`. The live tour and the recording use the team's real 34-second walkthrough video.

**Live site:** https://nearby-renter.vercel.app — deployed on Vercel from `main` (see `vercel.json`); every push
to `main` redeploys it. Each visitor's tours and notes are saved only in their own browser.

> The renter in the sample data is **Justin**; the guide is **Aisha**.

> **Visual style.** Follows the team's Figma "style guide" frame, with the "ui vibe inspo" section as reference:
> white component cards on a mono-grey page (`#F5F5F5`) with ink text (`#232323`); the navbar shares the page
> colour above a chestnut (`#673C33`) line, sky under the selected section; the NearBy logo in chestnut and sky;
> sky (`#7C9DD2`) for highlights and "pending", ketchup (`#D24C19`) for "urgent", errors and LIVE, olive
> (`#B3AB2C`) for "answered"; sticky yellows only for renter questions; DM Sans throughout; 1px strokes, 14px
> button radius, circular labels and no drop shadows. The live reference is `/hello-styles`.

## Run it

From a fresh checkout (Node 20.19+ or 22.12+, which Vite 8 requires):

```bash
npm ci                   # exact versions from package-lock.json, including Playwright
npm run browsers:install # = npx playwright install chromium — one-time download of the test browser
npm run dev              # http://localhost:5173
npm test                 # Vitest – state, derived counts, persistence, walkthrough data, older saves, search (69 tests)
npm run lint             # oxlint
npm run build            # type-check + production build into dist/
npm run preview          # serve the production build on http://localhost:4173
npm run build:static     # hash-routed build in dist-static/ for hosts without URL rewrites (not needed on Vercel)
```

Browser checks (Playwright + Chromium) need the app running in another terminal:

```bash
npm run test:e2e -- http://localhost:5173   # all five suites below, one after another
npm run test:browser -- <url>               # main flow (e2e/browser-checks.cjs)
npm run test:regressions -- <url>           # fixes from user testing
npm run test:navigation -- <url>            # My tours, Shortlist, schedules
npm run test:walkthrough -- <url>           # the real video, plan, answers, older saves
npm run test:search -- <url>                # Find a place: sample-listing search
```

Routes worth knowing:

| Route | Screen (Figma frame) |
| --- | --- |
| `/` | Apartment + guide + request a tour (3) |
| `/search?q=…` | Find a place — search the sample listings; the query is kept in the URL |
| `/tours` | My tours — every saved tour, newest first |
| `/shortlist` | Shortlist — saved apartments with links to their tours |
| `/tours/:id/plan` | Plan your tour on the floor plan (P1–P5, P3b) |
| `/tours/:id/requested` | Tour request sent (5) |
| `/messages` | Chat with Aisha (4 / 4b) |
| `/tours/:id/live` | Live tour (L1–L4b, leave overlay) |
| `/tours/:id/ended` | Tour ended early (E1) |
| `/tours/:id/review` · `/room/:room` · `/moment/q|o/:id` | Recorded tour by room (R1–R5, R3*) |
| `/compare` · `/compare/view` · `/evidence/:id` | Compare tours (C1, C2, EA, EB1, EB2) |
| `/hello-world`, `/hello-styles` | Assignment technical checks — linked from the demo controls strip at the bottom of every page |

**Reset demo** (bottom “Demo controls” strip, with confirmation) restores the original sample data. Ordinary
navigation and refresh never reset anything.

## Project layout

```
src/data/          sample content, floor plan rooms, and media.ts (every video source and timestamp)
src/state/         one shared data model: types, reducer (all state changes), selectors (all counts), persistence
src/components/    shared UI: floor plan, pins, sticky composer, recorded player, chips, dialogs
src/hooks/         video sizing/playback and Escape-key hooks
src/lib/           small helpers: clock times and the deterministic “Find a place” search
src/pages/         one folder or file per screen (apartment, plan, live, review, compare, …)
src/styles/        design tokens (tokens.css), base layout, components, screens
e2e/               Playwright browser checks (run-all.cjs runs every suite)
scripts/           prepare-walkthrough.sh (crop + frames from the original video)
vercel.json        Vercel build settings and page-address rewrites for the live site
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
- **Apartment & entry** – the photos are three frames from the walkthrough video (there is no exterior shot,
  so none is shown). Address, rent and distance are fictional sample listing information and labelled so.
  Listing facts carry “Listing says / Not checked yet / Checked by guide” labels (the living-room windows and
  microwave rows switch to *Checked by guide* only after Aisha actually answers), time slots, “Plan your tour”, and the no-plan
  path (“Request tour without a plan”) which carries **zero** requests everywhere (confirmation, chat summary,
  live tour).
- **Floor plan editor** – an *approximate layout* of the spaces the walkthrough shows (labelled “Approximate
  layout · not to scale”), drawn in the Figma plan's style: one open kitchen / dining / living room (dashed
  zones, because the video shows no walls between them) with large windows, a laundry closet and the bedroom
  off its left side, and the door to the building hallway. No measurements, no compass, no bathroom (it is
  only glimpsed through a bedroom doorway, never entered). Placing the bedroom beside the living room on the
  window wall was the team's call; the video doesn't establish it. Click any spot inside a room to drop a pin
  and type a question in the yellow sticky composer. Room comes from room boundaries, the spot label
  (“window”, “stove”, “sink”, “washer & dryer”…) from plan landmarks; clicks outside the drawn rooms are
  refused. Add / edit / cancel / remove, with the Figma “Removed … Undo” bar. The two seeded questions —
  “How big are the windows in the living room?” and “Is there a microwave above the stove?” — are ordinary
  data. Pin numbers are never reused.
  Blank text can’t be saved; long text wraps. Sending saves the real list; “Edit plan” returns to it.
- **Simulated live tour** – the walkthrough video plays as the feed, at its own portrait proportions (side
  bars fill the rest of the player; nothing is stretched or cropped). The playback bar visible *inside* the
  footage is part of the recording, not a control. The “Aisha is in: …” chip and the room highlight follow
  the shots in `media.ts`, including the building hallway at the start and the returns to the kitchen and
  living room. Select a pin (plan or list) to send a focus request (focus ≠ checked). Click the picture for a
  temporary “Look here” pointer (clicks on the side bars are ignored; click elsewhere moves it, click it to
  dismiss). Placing the pointer **holds the feed on that frame**, so the pointer stays on what you pointed
  at; it stays held while you write the question and resumes (only if it was playing) when you save, dismiss
  the pointer or open a request. The question keeps the video time from when the pointer was placed.
  You must click the matching spot on the plan before saving (the building hallway, shown 0:00–0:05, is just
  outside the front door). Pointer and note positions are fractions of the
  visible picture, so they stay put when the window is resized. When the 34-second feed ends, a banner says
  so; you can still point at the last frame, save questions and use the demo controls.
- **Simulated guide actions** – dark “PROTOTYPE · Simulate …” chips in a separate demo strip: starts checking
  the *focused* question (moving the feed forward to where the camera reaches that spot), sends its configured
  answer/evidence or couldn’t-verify reason, adds Aisha's observation (the stacked washer and dryer in the
  laundry closet, 0:15), ends the tour. Only the configured sample questions ever get an answer. The feed never
  jumps backwards, so a question checked after the camera has passed its spot is answered from the moment
  already recorded.
- **Answers, follow-ups, chat** – each question opens its own status, answer, evidence and follow-up thread.
  Follow-ups save only on Send, reject blanks, never change status or the request count, and persist.
  Chat shows the sample conversation, saves renter messages and derives the request summary from the data.
- **Leaving / ending** – “Leave tour” → confirmation (Keep touring / End tour). Ending early marks only the
  unresolved questions “Not answered” and adds nothing else (no simulated answers, no observation).
  The “Tour ended early” summary keeps that progress; its pins and request rows open the same review screens
  (answer, photo, recording, follow-ups), and unanswered questions keep “Request follow-up”. Its recording is
  cut at the moment you left (to the tenth of a second, rounded up): playback, seeking and the room timeline stop there, and a question with nothing
  recorded says “No recorded moment for this question” instead of jumping to other footage.
  “Simulate · tour ends” applies the remaining configured sample events (never re-creating deleted questions
  or touching custom text) and opens the recorded review.
- **Recorded review** – generated from saved data: totals that add up, Needs attention (couldn’t verify +
  not answered, with reasons and a one-time “Request follow-up”), answered items, Aisha’s notes listed
  separately, room rows, clickable room areas and pins. Moment view has real play/pause, speed, scrub, room
  segments from the actual media; clicking a note, pin or moment evidence seeks to its stored timestamp.
  Questions without a saved moment are labelled as such rather than jumping to the room's footage.
- **Compare** – pick exactly two completed tours (Pine St stays disabled). Rows: rent & distance (sample
  listings), then one row per topic either tour asked about — *Windows & natural light*, *Microwave*,
  *Water pressure* (a row nobody asked about, e.g. desk outlets, is left out) — then Aisha's observations and
  unanswered questions. Each cell is listing vs “Checked by Aisha”, or explicit *Not asked / Not answered /
  Couldn’t verify + reason*, plus “Follow-up sent · waiting for Aisha” only on questions that got one.
  Evidence links come back with “Back to comparison” and the same selection: “View moment mm:ss” for anything
  with a saved moment in the walkthrough (answers, the tap “couldn’t verify” moment at 0:09, live questions at
  the time they were asked) and “View photo” / “View still” for Chestnut St, which has no video. Nothing gets
  a link if nothing was recorded. No ranking.
- **Call controls** – “Audio” mutes and unmutes the tour video itself (it starts muted so the feed can autoplay).
  The walkthrough has no audio track; the control's tooltip and accessible description say so, and no sound
  was added.
  “Mic” is simulated (no call, no microphone access) and says so in its tooltip and accessible description.
- **Persistence** – one state object in `localStorage` (`nearby-demo-state`), seeded only on first use. The
  renter's name is never stored, so sessions saved under the old name show Justin without a reset; older saves
  are filled in with any new fields on load. A tour stores which recording it belongs to (`Tour.mediaId`); every
  tour uses the walkthrough (`tour-a-walkthrough-v2`). An early prototype used a stand-in clip built from the
  design stills; it has been removed, and a tour saved with it (`tour-a-recording`) is replaced with a fresh
  start when the save loads, leaving everything else in the save as it was.
- **Sample tours** – Chestnut St (completed) and Pine St (requested) are prebuilt and labelled “Sample tour”
  in My tours, the comparison and their own pages. They have no listing, floor plan, recording or booking:
  Chestnut's page is a “Tour summary” (not “Recorded tour”) showing its photos and stills; Pine's
  request page is read-only.
- **Demo strip** – the fixed “Demo controls” strip publishes its real height and every page pads its bottom by
  it, so product controls always scroll fully above it (checked at 1280×800 and 1440×900).

## What is simulated

- The **live tour** replays the prerecorded walkthrough; the header says “Demo simulation · prerecorded
  walkthrough”.
- **Aisha’s actions** (checking, answers, couldn’t verify, observation, tour end) come only from the
  PROTOTYPE chips. Her focus acknowledgement (“Received by Aisha”) appears immediately, as in Figma L2.
- **Sample answers** are attached only to the two seeded questions and to a kitchen question whose text is
  exactly “Can you check the water pressure?” (the Figma P2 example). Editing that text detaches it, and a
  question with similar words (“Is there a microwave?”) gets no answer. Each reply is limited to what the
  frames show, with a frame and a real timestamp:

  | Question | Aisha's reply | Moment · evidence |
  | --- | --- | --- |
  | How big are the windows in the living room? | Large, nearly floor to ceiling — not measured | 0:20.5 · frames at 0:20.5 and 0:13 |
  | Is there a microwave above the stove? | Yes, a stainless microwave mounted above the stove | 0:18.25 · frame at 0:18.25 |
  | Can you check the water pressure? *(optional)* | **Couldn't verify** — “The clip doesn’t show the tap running.” | 0:09.5 (the tap, off) |
  | Observation (not a question) | Stacked washer and dryer in the closet | 0:15 · frame at 0:15 |
- Clock times during the live tour are the chosen slot's start time + video time (the simulated tour starts
  exactly at the booked time).
- The second tour (4205 Chestnut St) is completed sample data; the Pine St studio is “not done yet”.

## Media

**Connected:** `public/media/video/tour-a-walkthrough.mp4`, made from the team's `My Movie 10.mp4`
(1280×720, 25 fps, 34.52 s, no audio track). The original has the portrait picture in a 607-px strip between
black bars; `scripts/prepare-walkthrough.sh` crops the bars (`crop=608:720:340:0`, every picture column kept),
re-encodes it (H.264, CRF 20, 4.7 MB) and takes the listing / evidence frames (`public/media/photos/wt-*.jpg`).
Re-running it on the original reproduces the files byte for byte. The playback bar inside the footage is
part of the original recording.

Everything time-based is in `src/data/media.ts`:

| Field | Value |
| --- | --- |
| `WALKTHROUGH_VIDEO.duration` | 34.52 s (ffprobe) |
| `WALKTHROUGH_VIDEO.shots` | hallway 0–5 · kitchen 5–11 · dining 11–12.5 · living 12.5–14 · laundry closet 14–16 · living 16–17 · kitchen 17–20 · living 20–23 · bedroom 23–34.52 |
| `MOMENTS` | windows 20.5 · microwave 18.25 · kitchen tap 9.5 · washer/dryer 15 (x/y are fractions of the cropped picture) |
| `FRAMES` | the 12 extracted frames and the time each was taken at |

**Not in the footage** (so the app doesn't claim it): the bathroom (only glimpsed through a doorway), the
building exterior, any measurement, which way the windows face, and running water. The Chestnut St and
Pine St photos are still the generated Figma sample images; Chestnut has no video, so its evidence opens
stills labelled “View photo” / “View still” and says there is no video for that tour.

## Design decisions

Where the build departs from the Figma file or fills a gap it leaves, the choice is recorded here.

1. **Seed questions** – Figma's seeded bedroom questions (window direction, desk outlets) were replaced by the
   two questions the team asked for, because the walkthrough is a different apartment.
2. **“Not checked” vs “Not answered”** – Figma’s leave overlay and E1 say “Not checked”; the team chose
   “Not answered”, which the app uses everywhere, including the leave overlay copy.
3. **Navbar** – “Find a place” opens a search page (a TA request): searching for UPenn, Penn, University of
   Pennsylvania, Philadelphia, Spruce Hill or Baltimore Ave (any case, extra spaces ignored, whole words only)
   finds the Baltimore Ave sample apartment; anything else shows “No sample apartments found for this search”
   with a “Search near UPenn” button. It is deterministic — no backend, AI, external listings or map — and the
   result card keeps the fictional-listing disclosure. The query lives in the URL, so “Back to search results”
   on the apartment, “Find a place” from other pages and browser back/forward return to the last search.
   Searching never changes saved tours, plans, times or the shortlist. The NearBy logo still opens the
   apartment. “Find a place” sits beside the logo; “My tours”, “Messages” and “Shortlist” sit on the right next to
   the profile. “My tours” opens the list of tours, “Messages” opens chat,
   “Shortlist” opens saved apartments. “Back to recommendations” and “View all 31 reviews” were removed
   because those screens don't exist. My tours and Shortlist have no Figma frames; they reuse the existing
   cards, type styles and status chips.
4. **Plan another tour** (E1, or “Plan your tour” on the listing after a tour is over) starts a new, empty plan
   for the same apartment at the time selected on the listing; the older tour stays in My tours.
5. **Zero-request plan** – “Send marked plan” is disabled with no pins; the zero path is “Request tour without
   a plan” (as in Figma).
6. Added small labels for honesty: “Demo simulation · prerecorded walkthrough”, a “Recorded” pill on recorded-tour
   headers, a “Demo controls · not part of the product” strip, and an explicit message when the video fails
   to load.
7. **Save to shortlist on the listing** – Figma only has it on tour screens; it was added next to the listing
   title so the Shortlist empty state leads somewhere you can save from.
8. **Seeded chat** used to say “Sat 10 AM works”, which contradicted other times; it now says any open time works.
9. **Floor plan placement** – the bedroom is drawn beside the living room on the window wall and the laundry
   closet between the dining area and the bedroom door. The video shows the rooms connect that way but not
   their exact positions; the team chose this arrangement.
10. **Aisha's observation** – the large living-room windows were the first idea, but they are already the first
    seeded question, so the observation is the stacked washer and dryer instead (0:15), which the clip shows
    clearly. Change `SAMPLE_OBSERVATIONS.walkthrough` in `sampleData.ts` to swap it.
11. **Listing photos** – the gallery shows three portrait tiles (instead of one wide photo plus two small ones)
    so the portrait video frames lose little to cropping. The listing's laundry line now says in-unit washer
    and dryer, matching the footage.

## Requirement mapping (research doc → app)

| Technical requirement | Where it works |
| --- | --- |
| Hello world | `/hello-world` (demo strip → Hello world) |
| Hello styles | `/hello-styles` – all text styles, colors, 41 icons, buttons, status/source treatments |
| Tour video & playback (live vs recorded, pause/seek, prerecorded simulation) | The team's real walkthrough (34.52 s, no audio) in both. Live: `/tours/:id/live` (LIVE chip, “Demo simulation · prerecorded walkthrough”, feed pauses while a question is written). Recorded: moment view with play/pause, speed, scrub, room timeline that follows the video including returns to rooms |
| Floor plan & sticky notes (pin to spots, point at video → sticky, keep room/location/timestamp, survives resize) | Approximate layout of the filmed spaces; live “Look here” → “Save as question”; data in `Question.plan / roomId / spotLabel / video`; pointer positions are fractions of the visible picture, so they survive resizes (checked at 1280×800, 1440×900) |
| Requests & answers (to check → checking → answered / couldn’t verify, evidence, follow-up, simulated guide matching question/location) | Live request panel + PROTOTYPE chips; `SAMPLE_GUIDE_EVENTS` keyed to the two seeded questions and the exact water-pressure text, each with a video frame and a real timestamp; follow-up threads |
| Finding saved work (several tours, reopen any of them, saved apartments) | `/tours` lists every tour and opens it at its current state; `/shortlist` lists saved apartments with links to the listing and their tours; all in `localStorage` |
| Reviewing a tour (end, refresh, reopen, note → recording, unanswered flagged) | Leave/End → `/tours/:id/ended` (pins and rows open answers, photos and the recording up to the end time; follow-ups on unanswered questions); finished tours: `/tours/:id/review` (Needs attention, room rows), pins/notes → moment view seeks |
| Comparing apartments (two tours, windows/microwave/water, evidence, missing info) | `/compare` → `/compare/view` → moment (answers, couldn’t-verify and live-question moments) or photo/still → Back to comparison |

## Tests (what was run)

Verified from a clean clone of the repo: `npm ci` (no globally installed packages on the module path), then
`npm test`, `npm run lint`, `npm run build`, and `npm run test:e2e` against both `npm run dev` and
`npm run preview`. (In the environment used, the Chromium build matching Playwright 1.63.0 was already present,
so `npm run browsers:install` had nothing to download.)

- `npm test` → 69/69 Vitest tests in five files (`src/lib/search.test.ts` covers the search matching):
  `reducer.test.ts` (seed questions, room/spot derivation, clicks outside the drawn rooms, pin numbering after
  deletion, undo, exact-text sample matching, no-plan, focus vs checking, custom questions stay pending,
  observation counts, end early, finish without recreating deletions, follow-up dedupe, comparison rows,
  persistence/reset); `regressions.test.ts` (Justin, older saves, early-end progress, recording clamp, no
  invented moments, comparison moment links, “View still”, follow-up labels, derived counts);
  `navigation.test.ts` (several tours, per-tour schedules and clocks, shortlist); `walkthrough.test.ts`
  (duration 34.52 / only recording / no audio, contiguous shots ending at the file's end, room order with returns
  and no bathroom, every moment inside the video and in the right room, replies with no measurements or
  old-apartment claims, listing/evidence images are walkthrough frames, seeded pins land on their spots, a full
  tour's results, a save made with the removed stand-in clip loading as a fresh Baltimore tour with everything
  else kept, saves without it left unchanged, and live-question numbering after a no-plan request).
- `npm run test:browser` → 102/102 (`e2e/browser-checks.cjs`): plan editing, no-plan path, chat, live feed
  with the real file, side-bar clicks ignored, pointer placement holding the feed and dismissal resuming it,
  the composer keeping it paused and saving resuming it with the pointer's timestamp, live questions, resize, focus switching, answers, observation, leaving, finishing,
  review totals, comparison, recorded playback (tap moment 0:09.5, Bedroom segment 0:23, 9 room segments, no
  Bathroom, seeking capped at 34.52), follow-ups, missing media, reset.
- `npm run test:regressions` → 48/48 (`e2e/regression-checks.cjs`): earlier fixes re-checked with the new
  footage — answer → end early → refresh → reopen answer, photo and recording; seeking and playback stop at the
  cutoff; comparison moments (0:09 tap, live question) and back; Audio vs. the real `muted` state; plan
  warnings; every control reachable above the demo strip at 1280×800 and 1440×900.
- `npm run test:navigation` → 41/41 (`e2e/navigation-checks.cjs`): every schedule through the whole flow,
  two tours kept apart through refresh, Shortlist, comparison selection, layouts at 1280 and 1440.
- `npm run test:walkthrough` → 49/49 (`e2e/walkthrough-checks.cjs`): listing frames and fictional-info label,
  removed dead links, approximate-layout labels with no measurements/compass/bathroom, the cropped 608×720
  file at 34.52 s with `object-fit: contain`, no stand-in wording, Audio's “no audio track” description, the
  pointer staying on the same picture spot across resizes, each seeded answer with its frame and timestamp,
  water pressure “couldn't verify” with the exact reason, no answer for similar wording, the washer/dryer
  observation, sticky notes after the feed ends, the recorded timeline and answer note position, picture
  proportions and no overflow at 1280×800 and 1440×900, sample-tour labels, Chestnut never being called a
  recorded tour and its stills not claiming a recorded moment, a save made with the removed stand-in clip
  loading cleanly as a fresh tour on the walkthrough plan, a hallway question at 0:01, and a no-plan tour's
  first live question being Request 1.
- `npm run test:search` → 55/55 (`e2e/search-checks.cjs`): Find a place opening the search page from every
  screen, the prefilled query and blue Search button, matching queries in mixed case with extra spaces via
  both Search and Enter, the result card's contents, empty and unmatched messages, the “Search near UPenn”
  button, View apartment opening the existing page, Back to search results and browser back/forward restoring
  the query and results, searching leaving the plan, chosen time, shortlist and tours untouched, and layouts
  at 1280×800 and 1440×900.

## AI code attribution

This codebase was written by **Claude (Anthropic), via Claude Code**, from the group's Figma design and the
group's written prompts: an initial build, then rounds of fixes from user testing, navigation and saved work,
the real walkthrough video, a visual restyle, and the “Find a place” search page (a TA request the group passed
on). Every commit in this repository was made by Claude on the group's behalf.

- **From Figma:** icon paths, copy and the Chestnut St / Pine St sample photos were extracted with read-only
  Figma MCP calls; the Figma file was not modified.
- **Video:** the walkthrough was filmed by the team. Claude cropped and re-encoded it and extracted frames with
  ffmpeg (`scripts/prepare-walkthrough.sh`), and drew the approximate floor plan from what the video shows.
- **Visual style:** the palettes, colour roles and the final direction are the group's; Claude chose a few
  supporting neutrals for contrast (noted in `src/styles/tokens.css`).
- **Decisions:** the group owns all product and design decisions, including those listed under Design decisions.
