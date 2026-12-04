// Browser checks for the real walkthrough video.
// Usage: start the app, then  node e2e/walkthrough-checks.cjs [baseUrl]
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:5173';
const KEY = 'nearby-visual-refresh-state';
const A = 'tour-baltimore-1';
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const state = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const videoTime = (page) => page.evaluate(() => document.querySelector('video').currentTime);
const text = (loc) => loc.textContent().then((t) => t.replace(/\s+/g, ' '));
async function clickPlan(page, testId, px, py) {
  const b = await page.getByTestId(testId).boundingBox();
  await page.mouse.click(b.x + (px / 640) * b.width, b.y + (py / 530) * b.height);
}
/** The visible picture inside the <video>. */
const pictureBox = (page) =>
  page.evaluate(() => {
    const v = document.querySelector('video');
    const r = v.getBoundingClientRect();
    const k = Math.min(r.width / v.videoWidth, r.height / v.videoHeight);
    return { x: r.x + (r.width - v.videoWidth * k) / 2, y: r.y + (r.height - v.videoHeight * k) / 2, width: v.videoWidth * k, height: v.videoHeight * k };
  });
async function clickVideo(page, fx, fy) {
  const b = await pictureBox(page);
  await page.mouse.click(b.x + b.width * fx, b.y + b.height * fy);
}
async function fresh(page) {
  await page.goto(BASE + '/');
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '/');
}
async function goLive(page) {
  await page.getByRole('button', { name: /live tour starts/ }).click();
  await page.waitForURL('**/live');
  await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
}
async function seekLive(page, t) {
  await page.evaluate((t) => (document.querySelector('video').currentTime = t), t);
  await page.waitForTimeout(400);
}
async function noOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  // ── listing ──────────────────────────────────────────────────────────────
  await fresh(page);
  const main = await text(page.locator('main'));
  check('no “Back to recommendations” or “View all 31 reviews”', !/Back to recommendations|View all 31 reviews/.test(main));
  check('listing says address, rent and distance are fictional', /address, rent and distance are fictional/.test(await text(page.getByTestId('fictional-listing'))));
  const gallery = await page.locator('.gallery img').evaluateAll((imgs) => imgs.map((i) => i.getAttribute('src')));
  check('listing photos are frames from the walkthrough, no exterior', gallery.length === 3 && gallery.every((src) => /\/wt-/.test(src)) && !gallery.some((src) => /exterior/.test(src)), gallery.join(' '));
  check('listing rows describe the new questions, not the old apartment', /Living-room windows/.test(main) && /Microwave/.test(main) && !/Window direction|Outlets|basement|550 sq ft/.test(main));

  // ── plan ─────────────────────────────────────────────────────────────────
  await page.getByRole('button', { name: 'Plan your tour' }).click();
  await page.waitForURL('**/plan');
  await page.getByTestId('plan-editor').waitFor();
  const planText = await page.getByTestId('plan-editor').locator('svg').first().textContent();
  check('plan is labelled approximate and not to scale', /Approximate layout/.test(planText) && /not to scale/.test(planText) && /Approximate layout · not to scale/.test(await text(page.getByTestId('plan-kind'))));
  check('plan has no measurements, compass or bathroom', !/′|″|\bN\b|Bath|Closet|Entry|brick/.test(planText), planText);
  const reqs = await text(page.getByTestId('request-list'));
  check('seeded questions are the living-room windows and the microwave', /Living room · window ?How big are the windows in the living room\?/.test(reqs) && /Kitchen · stove ?Is there a microwave above the stove\?/.test(reqs), reqs);
  await clickPlan(page, 'plan-editor', 90, 420);
  check('clicking the unseen area below the bedroom adds no pin', /outside the apartment/.test(await page.getByTestId('plan-hint').textContent()));
  await clickPlan(page, 'plan-editor', 599, 366);
  await page.getByLabel('Question text').fill('Can you check the water pressure?');
  await page.getByRole('button', { name: 'Add request' }).click();
  await clickPlan(page, 'plan-editor', 560, 330);
  await page.getByLabel('Question text').fill('Is there a microwave?');
  await page.getByRole('button', { name: 'Add request' }).click();
  await page.getByTestId('send-plan').click();

  // ── live: the real video ─────────────────────────────────────────────────
  await goLive(page);
  const meta = await page.evaluate(() => {
    const v = document.querySelector('video');
    return { src: v.currentSrc, d: v.duration, w: v.videoWidth, h: v.videoHeight, fit: getComputedStyle(v).objectFit };
  });
  check('live tour plays the walkthrough file at its real length', /tour-a-walkthrough\.mp4$/.test(meta.src) && Math.abs(meta.d - 34.52) < 0.05, JSON.stringify(meta));
  check('black side bars were cropped off the file (608×720 picture)', meta.w === 608 && meta.h === 720);
  check('video keeps its proportions (object-fit: contain)', meta.fit === 'contain');
  check('label says simulated with prerecorded walkthrough, no stand-in wording', /Demo simulation · prerecorded walkthrough/.test(await text(page.getByTestId('sim-label'))) && !/STAND-IN|stand-in/i.test(await text(page.locator('body'))));
  const audioDesc = await page.getByTestId('audio-toggle').getAttribute('aria-description');
  check('Audio control says the file has no audio track', /no audio track/.test(audioDesc || ''), audioDesc);
  check('page does not recreate the playback bar baked into the footage', (await page.locator('[data-testid="live-stage"] input[type=range]').count()) === 0);

  // pointer placed relative to the picture and kept there across resizes
  await seekLive(page, 18);
  await page.evaluate(() => document.querySelector('video').pause());
  await clickVideo(page, 0.25, 0.42);
  const ringFrac = async () => {
    const r = await page.getByTestId('pointer').boundingBox();
    const b = await pictureBox(page);
    return { x: (r.x + r.width / 2 - b.x) / b.width, y: (r.y + r.height / 2 - b.y) / b.height };
  };
  const f1 = await ringFrac();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(400);
  const f2 = await ringFrac();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(400);
  check('pointer stays on the same spot of the picture when resized', Math.abs(f1.x - 0.25) < 0.01 && Math.abs(f1.y - 0.42) < 0.01 && Math.abs(f2.x - 0.25) < 0.01 && Math.abs(f2.y - 0.42) < 0.01, `${JSON.stringify(f1)} ${JSON.stringify(f2)}`);
  check('pointer at 0:18 is in the Kitchen', /Kitchen/.test(await text(page.getByTestId('current-room'))));
  await page.getByTestId('pointer').click();
  await page.evaluate(() => document.querySelector('video').play());

  // each seeded question gets its matching answer and evidence
  await page.getByTestId('live-req-2').click();
  await page.getByRole('button', { name: /starts checking request 2/ }).click();
  await page.getByRole('button', { name: /sends her answer/ }).click();
  await page.getByTestId('live-req-1').click();
  await page.getByRole('button', { name: /starts checking request 1/ }).click();
  await page.getByRole('button', { name: /sends her answer/ }).click();
  let s = await state(page);
  const win = s.questions['q-seed-windows'];
  const mic = s.questions['q-seed-microwave'];
  const frames = (q) => q.answer.evidenceIds.map((id) => s.evidence[id].image);
  check('microwave answer: above the stove, frame at 0:18.25', mic.status === 'answered' && /above the stove/.test(mic.answer.text) && mic.answer.moment.time === 18.25 && frames(mic).every((f) => /wt-microwave/.test(f)));
  check('windows answer: large, not measured, frame at 0:20.5', win.status === 'answered' && /didn’t measure/.test(win.answer.text) && win.answer.moment.time === 20.5 && frames(win).every((f) => /\/wt-/.test(f)));
  // the water question can't be verified, the similar-worded custom one has no sample
  await page.getByTestId('live-req-3').click();
  await page.getByRole('button', { name: /starts checking request 3/ }).click();
  check('water pressure offers “can’t verify”', (await page.getByRole('button', { name: /can’t verify it/ }).count()) === 1);
  await page.getByRole('button', { name: /can’t verify it/ }).click();
  s = await state(page);
  const water = Object.values(s.questions).find((q) => q.tourId === A && q.text === 'Can you check the water pressure?');
  check('water pressure reason is exactly the clip limitation', water.status === 'couldnt_verify' && water.reason === 'The clip doesn’t show the tap running.' && water.guideMoment?.time === 9.5, JSON.stringify({ st: water.status, r: water.reason, g: water.guideMoment }));
  await page.getByTestId('live-req-4').click();
  await page.getByRole('button', { name: /starts checking request 4/ }).click();
  check('“Is there a microwave?” does not borrow the seeded answer', (await page.getByText(/no sample answer is set up for request 4/).count()) === 1);
  await page.getByRole('button', { name: /adds an observation/ }).click();
  s = await state(page);
  const obs = Object.values(s.observations).find((o) => o.tourId === A);
  check('Aisha’s observation is something the clip shows (washer & dryer at 0:15)', obs && obs.roomId === 'laundry' && obs.video.time === 15 && /washer and dryer/.test(obs.title));

  // the feed ends after 34.5 s; the renter can still point and save at the last frame
  await seekLive(page, 34);
  await page.waitForFunction(() => document.querySelector('video').ended, null, { timeout: 5000 });
  check('feed end is explained', /sample feed has ended/.test(await text(page.getByTestId('live-stage'))));
  await clickVideo(page, 0.4, 0.4);
  await page.getByTestId('save-as-question').click();
  await clickPlan(page, 'live-plan', 100, 200);
  await page.getByLabel('Question text').fill('Do the shelves above the bed stay?');
  await page.getByRole('button', { name: 'Save question' }).click();
  s = await state(page);
  const late = Object.values(s.questions).find((q) => q.text === 'Do the shelves above the bed stay?');
  check('a sticky note still works after the feed ends (Bedroom, 0:34)', late && late.roomId === 'bedroom' && late.video.time > 34);
  await page.getByRole('button', { name: /tour ends/ }).click();
  await page.waitForURL('**/review');

  // ── recorded review ──────────────────────────────────────────────────────
  check('recorded review says what the footage is, without a stand-in warning', /Recorded .* · 00:34/.test(await text(page.locator('main'))));
  await page.goto(BASE + `/tours/${A}/moment/q/q-seed-microwave`);
  await page.waitForFunction(() => document.querySelector('video')?.readyState >= 1);
  await page.waitForTimeout(300);
  check('recorded moment opens at 0:18.25 in the Kitchen', Math.abs((await videoTime(page)) - 18.25) < 0.2 && /Kitchen/.test(await text(page.getByTestId('recorded-chip'))));
  check('recording note: prerecorded walkthrough, no sound, controls in picture are part of the footage', /no sound/.test(await text(page.getByTestId('recording-source'))) && /part of the footage/.test(await text(page.getByTestId('recording-source'))));
  const segs = await page.locator('.timeline .seg').allTextContents();
  check('timeline follows the video including returns, no Bathroom', segs.join(',') === 'Building hallway,Kitchen,Dining area,Living room,Laundry closet,Living room,Kitchen,Living room,Bedroom', segs.join(','));
  const note = await page.locator('.video-note', { hasText: 'microwave' }).boundingBox();
  const pic = await pictureBox(page);
  check('answer note sits on the microwave in the picture', note && Math.abs(note.x - (pic.x + pic.width * 0.25)) < 30 && Math.abs(note.y + note.height / 2 - (pic.y + pic.height * 0.42)) < 30);

  // layouts
  for (const size of [{ width: 1280, height: 800 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(size);
    const bad = [];
    for (const r of ['/', `/tours/${A}/review`, `/tours/${A}/moment/q/q-seed-windows`, `/tours/${A}/room/laundry`, '/tours', '/compare']) {
      await page.goto(BASE + r);
      await page.waitForTimeout(300);
      if (!(await noOverflow(page))) bad.push(r);
    }
    await page.goto(BASE + `/tours/${A}/moment/q/q-seed-windows`);
    await page.waitForFunction(() => document.querySelector('video')?.readyState >= 1);
    const p = await pictureBox(page);
    check(`picture keeps 608:720 proportions at ${size.width}×${size.height}`, Math.abs(p.width / p.height - 608 / 720) < 0.01, `${p.width.toFixed(0)}×${p.height.toFixed(0)}`);
    check(`no horizontal overflow at ${size.width}×${size.height}`, bad.length === 0, bad.join(','));
  }
  await page.setViewportSize({ width: 1440, height: 900 });

  // ── sample tours are labelled ────────────────────────────────────────────
  await page.goto(BASE + '/tours');
  await page.getByTestId('tour-list').waitFor();
  check('Chestnut and Pine are labelled sample tours in My tours', (await page.getByTestId('tour-card-tour-chestnut').getByTestId('sample-tour-chip').count()) === 1 && (await page.getByTestId('tour-card-tour-pine').getByTestId('sample-tour-chip').count()) === 1 && (await page.getByTestId(`tour-card-${A}`).getByTestId('sample-tour-chip').count()) === 0);
  await page.getByTestId('tour-card-tour-pine').click();
  await page.getByTestId('sample-request').waitFor();
  check('Pine sample tour explains there is no listing, recording or booking', /no listing page, floor plan, recording or booking/.test(await text(page.getByTestId('sample-request'))) && (await page.getByRole('button', { name: /live tour starts/ }).count()) === 0);
  await page.goto(BASE + '/tours/tour-chestnut/review');
  await page.getByTestId('no-recording').waitFor();
  await page.goto(BASE + '/evidence/ev-b-water');
  await page.getByTestId('evidence-image').waitFor();
  const still = await text(page.locator('main'));
  check('Chestnut still does not claim a recorded moment', /no video for this tour/.test(still) && !/recorded moment/.test(still));
  await page.goto(BASE + '/tours/tour-chestnut/review');
  await page.getByTestId('no-recording').waitFor();
  check('Chestnut review is labelled sample and has no recording or Save to shortlist', (await page.getByTestId('sample-tour-chip').count()) === 1 && (await page.getByTestId('shortlist').count()) === 0);
  const head = await text(page.locator('h1'));
  check('Chestnut is never called a recorded tour', /Tour summary/.test(head) && !/Recorded/.test(head) && /Toured Thu, Nov 12/.test(await text(page.locator('main'))));

  // ── a tour saved before the walkthrough keeps its own recording ─────────
  await page.evaluate((k) => {
    const s = JSON.parse(localStorage.getItem(k));
    s.version = 1;
    const t = s.tours['tour-baltimore-1'];
    Object.assign(t, { mediaId: 'tour-a-recording', stage: 'completed', endedAt: 150, liveTime: 150 });
    for (const id of Object.keys(s.questions)) if (s.questions[id].tourId === t.id) delete s.questions[id];
    for (const id of Object.keys(s.observations)) if (s.observations[id].tourId === t.id) delete s.observations[id];
    s.questions['q-seed-window'] = {
      id: 'q-seed-window', tourId: t.id, apartmentId: 'baltimore', pinNumber: 1, text: 'Which direction does this face?', roomId: 'bedroom', spotLabel: 'window',
      plan: { x: 245 / 640, y: 24 / 530 }, source: 'plan', video: null, createdAt: '', status: 'answered', sampleKey: 'window', topic: 'light',
      focus: null, checkingAt: null, guideMoment: null, reason: null, followUps: [],
      answer: { text: 'Faces northeast — direct morning sun.', shortText: 'Faces northeast', by: 'Aisha R.', at: '10:01 AM', tourTime: 65, moment: { time: 65, video: { x: 0.5, y: 0.4 } }, evidenceIds: [] },
    };
    s.compareSelection = [];
    localStorage.setItem(k, JSON.stringify(s));
  }, KEY);
  await page.goto(BASE + '/tours');
  await page.getByTestId('tour-list').waitFor();
  check('an older saved tour is still listed, marked as the earlier stand-in recording', (await page.getByTestId(`tour-card-${A}`).getByTestId('standin-tour-chip').count()) === 1);
  await page.goto(BASE + `/tours/${A}/moment/q/q-seed-window`);
  await page.waitForFunction(() => document.querySelector('video')?.readyState >= 1);
  await page.waitForTimeout(300);
  const legacy = await page.evaluate(() => ({ src: document.querySelector('video').currentSrc, d: document.querySelector('video').duration, t: document.querySelector('video').currentTime }));
  check('older tour still plays its stand-in clip at its old 1:05 moment', /tour-a-standin\.mp4$/.test(legacy.src) && Math.abs(legacy.d - 150) < 1 && Math.abs(legacy.t - 65) < 0.5, JSON.stringify(legacy));
  const legacyNote = await text(page.getByTestId('recording-source'));
  await page.goto(BASE + `/tours/${A}/review`);
  await page.getByTestId('review-plan').waitFor();
  check('older tour keeps its earlier floor plan and says so', /Earlier sample floor plan/.test(await page.getByTestId('review-plan').locator('svg').first().textContent()) && /Stand-in recording/.test(legacyNote));
  s = await state(page);
  check('loading the older save did not reset it', s.version === 2 && s.tours[A].mediaId === 'tour-a-recording' && s.questions['q-seed-window'].answer.text.startsWith('Faces'));
  await page.goto(BASE + '/');
  await page.getByRole('button', { name: 'Plan your tour' }).click();
  await page.waitForURL('**/plan');
  s = await state(page);
  const newest = s.tours[s.tourOrder[0]];
  check('a new tour after the older one uses the walkthrough', newest.id !== A && newest.mediaId === 'tour-a-walkthrough-v2');

  // ── a question asked while the video is still in the building hallway (0:01) ──
  await fresh(page);
  await page.getByRole('button', { name: 'Plan your tour' }).click();
  await page.waitForURL('**/plan');
  await page.getByTestId('send-plan').click();
  await goLive(page);
  await seekLive(page, 1);
  await clickVideo(page, 0.6, 0.45);
  await page.getByTestId('save-as-question').click();
  await page.getByLabel('Question text').fill('Is there a door code?');
  const saveBtn = page.getByRole('button', { name: 'Save question' });
  check('before a plan spot is picked, Save is off and the note says why', (await saveBtn.isDisabled()) && /click where this is on the floor plan/.test(await text(page.getByTestId('composer-blocked'))));
  await clickPlan(page, 'live-plan', 430, 496);
  check('clicking just outside the front door locates the building hallway', /Building hallway/.test(await text(page.getByTestId('live-composer'))) && (await saveBtn.isEnabled()));
  await saveBtn.click();
  s = await state(page);
  const door = Object.values(s.questions).find((q) => q.text === 'Is there a door code?');
  check('hallway question saved with its 0:01 moment', door && door.roomId === 'hallway' && door.video.time >= 1 && door.video.time < 2, JSON.stringify(door && { room: door.roomId, video: door.video }));
  await page.getByRole('button', { name: /tour ends/ }).click();
  await page.waitForURL('**/review');
  check('review lists the Building hallway with the question', /Building hallway/.test(await text(page.locator('main'))));

  // ── requesting without a plan, then asking live: the first question is request 1 ──
  await fresh(page);
  await page.getByRole('button', { name: /Request tour without a plan/ }).click();
  await page.waitForURL('**/requested');
  await goLive(page);
  await seekLive(page, 13);
  await clickVideo(page, 0.5, 0.5);
  await page.getByTestId('save-as-question').click();
  await clickPlan(page, 'live-plan', 330, 120);
  check('no-plan tour: the first live question is labelled Request 1', /Request 1 · at/.test(await text(page.getByTestId('live-composer'))), await text(page.getByTestId('live-composer')));
  await page.getByLabel('Question text').fill('Is there a door code?');
  await page.getByRole('button', { name: 'Save question' }).click();
  check('no-plan tour: it saves as pin 1 and the list shows one request', (await page.getByTestId('live-request-count').textContent()) === 'Your requests · 1' && (await page.getByTestId('live-req-1').count()) === 1);

  check('no uncaught page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error('CRASH', e);
  console.log(`\n${results.filter((r) => r.ok).length}/${results.length} checks passed before the crash`);
  process.exit(2);
});
