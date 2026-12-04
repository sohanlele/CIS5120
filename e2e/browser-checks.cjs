// Browser checks for the NearBy renter prototype (Playwright, Chromium).
// Usage: start the app (npm run dev or npm run preview), then
//   node e2e/browser-checks.cjs [baseUrl]
// Every check prints PASS/FAIL; the process exits non-zero if any check fails.
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:5173';
const KEY = 'nearby-visual-refresh-state';
const A = 'tour-baltimore-1';
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const PLAN = { w: 640, h: 530 };
async function clickPlan(page, testId, px, py) {
  const b = await page.getByTestId(testId).boundingBox();
  await page.mouse.click(b.x + (px / PLAN.w) * b.width, b.y + (py / PLAN.h) * b.height);
}
/** The visible picture inside the <video> (the portrait walkthrough sits between side bars). */
const pictureBox = (page) =>
  page.evaluate(() => {
    const v = document.querySelector('video');
    const b = v.getBoundingClientRect();
    const k = Math.min(b.width / v.videoWidth, b.height / v.videoHeight);
    const w = v.videoWidth * k;
    const h = v.videoHeight * k;
    return { x: b.x + (b.width - w) / 2, y: b.y + (b.height - h) / 2, width: w, height: h };
  });
/** Click at a fraction of the visible picture. */
async function clickVideo(page, fx, fy) {
  const b = await pictureBox(page);
  await page.mouse.click(b.x + b.width * fx, b.y + b.height * fy);
}
const state = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const qsOf = (s, tourId = A) => Object.values(s.questions).filter((q) => q.tourId === tourId).sort((a, b) => a.pinNumber - b.pinNumber);
async function fresh(page) {
  await page.goto(BASE + '/');
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '/');
}
async function addPlanQuestion(page, px, py, text) {
  await clickPlan(page, 'plan-editor', px, py);
  await page.getByLabel('Question text').fill(text);
  await page.getByRole('button', { name: 'Add request' }).click();
}
async function goLive(page) {
  await page.getByRole('button', { name: /live tour starts/ }).click();
  await page.waitForURL('**/live');
  await page.waitForFunction(() => { const v = document.querySelector('video'); return v && v.readyState >= 2; });
}
async function seekLive(page, t) {
  await page.evaluate((t) => { const v = document.querySelector('video'); v.currentTime = t; }, t);
  await page.waitForTimeout(400);
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));

  // ── technical pages ───────────────────────────────────────────────────────
  await page.goto(BASE + '/hello-world');
  check('/hello-world shows "Hello world"', (await page.textContent('h1')) === 'Hello world');
  await page.goto(BASE + '/hello-styles');
  const iconCount = await page.locator('section:has(h2:text("Icons")) svg').count();
  check('/hello-styles lists type, colors, 41 icons, buttons, statuses', iconCount === 41 && (await page.getByText('Couldn’t verify').count()) > 0 && (await page.getByText('Page title · Inter SemiBold 30/38').count()) === 1 && (await page.getByText('Plus Jakarta').count()) === 0, `${iconCount} icons`);

  // ── plan editor ──────────────────────────────────────────────────────────
  await fresh(page);
  await page.getByRole('button', { name: 'Plan your tour' }).click();
  await page.waitForURL('**/plan');
  check('seeded plan shows 2 requests', (await page.getByTestId('request-count').textContent()) === 'Your requests · 2');
  await clickPlan(page, 'plan-editor', 5, 5);
  check('click outside the apartment creates no pin', (await page.getByTestId('plan-composer').count()) === 0 && /outside the apartment/.test(await page.getByTestId('plan-hint').textContent()));
  await clickPlan(page, 'plan-editor', 599, 366);
  check('room + spot come from the plan geometry (kitchen sink)', /Kitchen · sink/.test(await page.getByTestId('plan-composer').textContent()));
  check('blank question cannot be saved', await page.getByRole('button', { name: 'Add request' }).isDisabled());
  await page.getByLabel('Question text').fill('   ');
  check('whitespace-only question cannot be saved', await page.getByRole('button', { name: 'Add request' }).isDisabled());
  await page.getByRole('button', { name: 'Cancel' }).click();
  check('cancelling a draft keeps the count', (await page.getByTestId('request-count').textContent()) === 'Your requests · 2');
  await addPlanQuestion(page, 599, 366, 'Can you check the water pressure?');
  await addPlanQuestion(page, 104, 184, 'Does the bed frame stay?');
  let s = await state(page);
  let qs = qsOf(s);
  check('questions saved at multiple spots with rooms', qs.length === 4 && qs[2].roomId === 'kitchen' && qs[3].roomId === 'bedroom' && qs[3].spotLabel === 'bed', qs.map((q) => `${q.pinNumber}:${q.roomId}/${q.spotLabel}`).join(' '));
  check('exact sample kitchen text gets the sample key, custom text does not', qs[2].sampleKey === 'water' && qs[3].sampleKey === null);
  // edit + long text
  const long = 'Is there any sign of water damage or mold around the tub caulking, and does the exhaust fan actually pull air out of the bathroom when the door is closed during a hot shower? ' .repeat(2).trim();
  await page.getByRole('button', { name: 'Edit request 4' }).click();
  await page.getByLabel('Request 4 text').fill('');
  await page.getByRole('button', { name: 'Save changes' }).click();
  check('editing to blank is rejected', (await page.getByText('A request can’t be empty').count()) === 1);
  await page.getByLabel('Request 4 text').fill(long);
  await page.getByRole('button', { name: 'Save changes' }).click();
  s = await state(page);
  check('edit saves the exact text', qsOf(s)[3].text === long);
  const overflow = await page.getByTestId('request-list').evaluate((el) => el.scrollWidth > el.clientWidth + 1);
  check('long text wraps without horizontal overflow', !overflow);
  // remove + undo
  await page.getByRole('button', { name: 'Edit request 4' }).click();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  check('remove drops the count', (await page.getByTestId('request-count').textContent()) === 'Your requests · 3');
  check('removal shows the Figma “Removed … Undo” bar', /Removed “Is there any sign/.test(await page.getByTestId('removed-bar').textContent()));
  await page.getByRole('button', { name: 'Undo' }).click();
  s = await state(page);
  check('undo restores the same request (pin 4, same text)', qsOf(s).length === 4 && qsOf(s)[3].pinNumber === 4 && qsOf(s)[3].text === long);
  // remove a seeded question, then add → number not reused
  await page.getByRole('button', { name: 'Edit request 2' }).click();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await addPlanQuestion(page, 284, 400, 'Is the dining table included?');
  s = await state(page);
  check('pin numbers are never reused after deletion', JSON.stringify(qsOf(s).map((q) => q.pinNumber)) === '[1,3,4,5]', JSON.stringify(qsOf(s).map((q) => q.pinNumber)));
  // rapid double-click on Add request creates one question
  await clickPlan(page, 'plan-editor', 300, 400);
  await page.getByLabel('Question text').fill('Rapid click test');
  await page.getByRole('button', { name: 'Add request' }).dblclick();
  s = await state(page);
  check('double-clicking Add request saves once', qsOf(s).filter((q) => q.text === 'Rapid click test').length === 1);
  // >4 requests send
  await page.getByTestId('send-plan').click();
  const sentText = await page.getByTestId('sent-summary').textContent();
  check('sending >4 requests reports the real count', /received 5 pinned requests/.test(sentText), sentText);
  await page.getByRole('button', { name: 'Edit plan' }).click();
  check('“Edit plan” returns to the same saved data', (await page.getByTestId('request-count').textContent()) === 'Your requests · 5');
  // refresh keeps everything
  await page.reload();
  s = await state(page);
  check('refresh keeps plan edits and deletions', qsOf(s).length === 5 && !qsOf(s).some((q) => q.pinNumber === 2));

  // ── no-plan path (zero requests) ─────────────────────────────────────────
  await fresh(page);
  await page.getByRole('button', { name: /Request tour without a plan/ }).click();
  check('no-plan request shows zero checks', /None yet/.test(await page.getByTestId('requested-checks').textContent()));
  await page.goto(BASE + '/messages');
  check('chat summary says no requests on the zero path', /No requests added yet/.test(await page.getByTestId('chat-request-summary').textContent()));
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  check('blank chat message is rejected', (await page.getByText('Type a message first.').count()) === 1);
  await page.getByLabel('Message Aisha').fill('Could you also check the mailbox?');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await page.reload();
  check('chat message persists after refresh', (await page.getByText('Could you also check the mailbox?').count()) === 1);
  await page.goto(BASE + '/my-tour');
  await goLive(page);
  check('live tour with no plan starts with 0 requests', (await page.getByTestId('live-request-count').textContent()) === 'Your requests · 0');

  // ── two-request path, live interactions ──────────────────────────────────
  await fresh(page);
  await page.getByRole('button', { name: 'Plan your tour' }).click();
  await page.getByTestId('send-plan').click();
  check('two-request send reports 2', /received 2 pinned requests/.test(await page.getByTestId('sent-summary').textContent()));
  await page.goto(BASE + '/messages');
  check('chat summary reflects the 2 sent requests', /^2 pinned requests: window, stove/.test(await page.getByTestId('chat-request-summary').textContent()));
  await page.goto(BASE + '/my-tour');
  await goLive(page);
  const t0 = await page.evaluate(() => document.querySelector('video').currentTime);
  await page.waitForTimeout(1500);
  const t1 = await page.evaluate(() => document.querySelector('video').currentTime);
  check('live video element is playing real media', t1 > t0 && Math.abs((await page.evaluate(() => document.querySelector('video').duration)) - 34.52) < 0.1, `t ${t0.toFixed(1)}→${t1.toFixed(1)}`);
  await seekLive(page, 13);
  check('current-room highlight follows the media mapping (Living room at 0:13)', /Living room/.test(await page.getByTestId('current-room').textContent()));
  await seekLive(page, 15);
  check('laundry closet segment at 0:15 (video returns to rooms in order)', /Laundry closet/.test(await page.getByTestId('current-room').textContent()));
  await seekLive(page, 13);
  // pointer — clicks on the side bars are not on the picture
  const stage = await page.getByTestId('video-click-layer').boundingBox();
  await page.mouse.click(stage.x + 10, stage.y + stage.height / 2);
  check('clicking the black side bar places no pointer', (await page.getByTestId('pointer').count()) === 0);
  const vt = () => page.evaluate(() => document.querySelector('video').currentTime);
  const isPaused = () => page.evaluate(() => document.querySelector('video').paused);
  await clickVideo(page, 0.2, 0.5);
  const heldAt = await vt();
  await page.waitForTimeout(1200);
  check('placing a pointer holds the feed on that frame', (await isPaused()) && Math.abs((await vt()) - heldAt) < 0.05 && /held on your pointer/.test(await page.getByTestId('compose-paused').textContent()));
  let ptr = await page.getByTestId('pointer').boundingBox();
  const vb = await pictureBox(page);
  check('pointer appears at the click location', Math.abs(ptr.x + ptr.width / 2 - (vb.x + vb.width * 0.2)) < 3 && Math.abs(ptr.y + ptr.height / 2 - (vb.y + vb.height * 0.5)) < 3);
  await clickVideo(page, 0.6, 0.4);
  ptr = await page.getByTestId('pointer').boundingBox();
  check('clicking elsewhere replaces the pointer', (await page.getByTestId('pointer').count()) === 1 && Math.abs(ptr.x + ptr.width / 2 - (vb.x + vb.width * 0.6)) < 3);
  await page.getByTestId('pointer').click();
  check('clicking the pointer dismisses it', (await page.getByTestId('pointer').count()) === 0);
  await page.waitForTimeout(300);
  check('dismissing the pointer resumes the feed', !(await isPaused()));
  check('pointer does not change the request count', (await page.getByTestId('live-request-count').textContent()) === 'Your requests · 2');
  // save as question needs a plan spot
  await clickVideo(page, 0.18, 0.5);
  const pointedAt = await vt();
  await page.getByTestId('save-as-question').click();
  check('the feed stays paused with the composer open', (await isPaused()) && /while you write/.test(await page.getByTestId('compose-paused').textContent()));
  await page.getByLabel('Question text').fill('Is this window drafty in winter?');
  await page.waitForTimeout(1200);
  check('feed stays paused while writing', (await isPaused()) && Math.abs((await vt()) - pointedAt) < 1);
  check('live question cannot be saved before picking a plan spot', await page.getByRole('button', { name: 'Save question' }).isDisabled());
  await clickPlan(page, 'live-plan', 400, 120);
  await page.getByRole('button', { name: 'Save question' }).click();
  await page.waitForTimeout(500);
  check('feed resumes after saving', !(await isPaused()));
  s = await state(page);
  let live = qsOf(s).find((q) => q.source === 'live');
  check('live question saved with room, plan spot, video point and the time the pointer was placed', live && live.pinNumber === 3 && live.roomId === 'living' && Math.abs(live.video.point.x - 0.18) < 0.01 && Math.abs(live.video.point.y - 0.5) < 0.01 && Math.abs(live.video.time - pointedAt) < 0.05, live && JSON.stringify({ r: live.roomId, v: live.video, pointedAt }));
  check('saving a live question adds one (2 → 3)', (await page.getByTestId('live-request-count').textContent()) === 'Your requests · 3');
  // second live question at a different video position
  await seekLive(page, 18);
  await clickVideo(page, 0.7, 0.3);
  await page.getByTestId('save-as-question').click();
  await clickPlan(page, 'live-plan', 530, 400);
  await page.getByLabel('Question text').fill('Does the fridge stay?');
  await page.getByRole('button', { name: 'Save question' }).click();
  s = await state(page);
  const live2 = qsOf(s).filter((q) => q.source === 'live')[1];
  check('second live question keeps its own video position', live2 && Math.abs(live2.video.point.x - 0.7) < 0.01 && Math.abs(live2.video.point.y - 0.3) < 0.01);
  // resize keeps pins aligned
  const pinPos = async () => page.evaluate(() => {
    const plan = document.querySelector('[data-testid="live-plan"]').getBoundingClientRect();
    const pin = [...document.querySelectorAll('[data-testid="live-plan"] .pin')].find((p) => p.textContent.trim().startsWith('1'));
    const r = pin.getBoundingClientRect();
    return { x: (r.x + r.width / 2 - plan.x) / plan.width, y: (r.y + r.height / 2 - plan.y) / plan.height };
  });
  const before = await pinPos();
  const notePos = async () => page.evaluate(() => {
    const v = document.querySelector('video').getBoundingClientRect();
    const n = [...document.querySelectorAll('.video-note')].find((e) => e.textContent.includes('fridge'));
    if (!n) return null;
    const r = n.getBoundingClientRect();
    return { x: (r.x + 14 - v.x) / v.width, y: (r.y + r.height / 2 - v.y) / v.height };
  });
  const nb = await notePos();
  await page.setViewportSize({ width: 1180, height: 800 });
  await page.waitForTimeout(400);
  const after = await pinPos();
  const na = await notePos();
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(400);
  const after2 = await pinPos();
  check('plan pins keep their normalized position across resizes', Math.abs(before.x - after.x) < 0.005 && Math.abs(before.y - after.y) < 0.005 && Math.abs(before.x - after2.x) < 0.005, `${JSON.stringify(before)} vs ${JSON.stringify(after)}`);
  check('video note stays on its point after resize', nb && na && Math.abs(nb.x - na.x) < 0.01 && Math.abs(nb.y - na.y) < 0.01, `${JSON.stringify(nb)} vs ${JSON.stringify(na)}`);
  await page.setViewportSize({ width: 1440, height: 900 });
  // annotation only visible in its shot
  await seekLive(page, 27);
  check('live sticky note is hidden outside its moment', (await page.locator('.video-note', { hasText: 'drafty' }).count()) === 0);
  // focus switching
  await page.getByTestId('live-req-2').click();
  s = await state(page);
  check('selecting pin 2 sends focus (still To check)', s.tours[A].focusQuestionId === 'q-seed-microwave' && s.questions['q-seed-microwave'].status === 'to_check');
  await page.getByTestId('live-req-1').click();
  s = await state(page);
  check('switching focus keeps the other request intact', s.tours[A].focusQuestionId === 'q-seed-windows' && s.questions['q-seed-microwave'].status === 'to_check');
  // custom question: no sample answer
  await page.getByTestId('live-req-3').click();
  await page.getByRole('button', { name: /starts checking request 3/ }).click();
  check('custom question gets no sample answer button', (await page.getByRole('button', { name: /sends her answer/ }).count()) === 0 && (await page.getByText(/no sample answer is set up for request 3/).count()) === 1);
  // windows answered (rewind the simulated feed to the kitchen first)
  await seekLive(page, 6);
  await page.getByTestId('live-req-1').click();
  await page.getByRole('button', { name: /starts checking request 1/ }).click();
  s = await state(page);
  check('“starts checking” acts on the focused question only', s.questions['q-seed-windows'].status === 'checking' && s.questions['q-seed-microwave'].status === 'to_check');
  await page.waitForTimeout(600);
  check('room highlight follows the guide to the Living room', /Living room/.test(await page.getByTestId('current-room').textContent()));
  await page.getByRole('button', { name: /sends her answer/ }).click();
  s = await state(page);
  check('configured answer lands on the windows question with evidence', s.questions['q-seed-windows'].status === 'answered' && s.questions['q-seed-windows'].answer.evidenceIds.length === 2 && s.questions['q-seed-microwave'].status === 'to_check');
  check('answer moment is 0:20.5 in the walkthrough', s.questions['q-seed-windows'].answer.moment.time === 20.5);
  check('answer notification appears', (await page.getByTestId('answer-notice').count()) === 1);
  await page.getByRole('button', { name: 'Open answer' }).click();
  await page.getByRole('button', { name: 'Send follow-up' }).click();
  check('blank follow-up is rejected', (await page.getByText('Type a follow-up first.').count()) === 1);
  // observation
  const countBefore = await page.getByTestId('live-request-count').textContent();
  await page.getByRole('button', { name: /adds an observation/ }).click();
  s = await state(page);
  check('observation is a separate record and does not change the count', Object.values(s.observations).filter((o) => o.tourId === A).length === 1 && (await page.getByTestId('live-request-count').textContent()) === countBefore);
  await page.locator('.obs-marker[aria-label^="Added by Aisha"]').click();
  check('Aisha’s observation is the washer and dryer in the laundry closet', /washer and dryer/.test(await page.getByTestId('observation-panel').textContent()));
  await page.getByTestId('obs-followup').fill('Is it full size?');
  await page.getByRole('button', { name: 'Send follow-up' }).click();
  check('follow-up on the observation shows “waiting for Aisha”', /waiting for Aisha/.test(await page.getByTestId('observation-panel').textContent()));
  // leave → keep touring
  await page.getByRole('button', { name: 'Leave tour' }).click();
  await page.getByRole('button', { name: 'Keep touring' }).click();
  check('“Keep touring” stays in the live tour', page.url().endsWith('/live'));
  // end early
  await page.getByRole('button', { name: 'Leave tour' }).click();
  await page.getByRole('button', { name: 'End tour' }).click();
  await page.waitForURL('**/ended');
  s = await state(page);
  check('ending early keeps the answered windows and does NOT auto-answer the microwave', s.questions['q-seed-windows'].status === 'answered' && s.questions['q-seed-microwave'].status === 'not_answered');
  check('ended-early summary shows the real total', (await page.getByTestId('ended-count').textContent()) === 'Your requests · 4');

  // ── three-request path → finished tour → review → follow-ups → compare ───
  await fresh(page);
  await page.getByRole('button', { name: 'Plan your tour' }).click();
  await addPlanQuestion(page, 599, 366, 'Can you check the water pressure?');
  await page.getByTestId('send-plan').click();
  check('three-request send reports 3', /received 3 pinned requests/.test(await page.getByTestId('sent-summary').textContent()));
  await goLive(page);
  await seekLive(page, 13);
  await clickVideo(page, 0.18, 0.5);
  await page.getByTestId('save-as-question').click();
  await clickPlan(page, 'live-plan', 400, 120);
  await page.getByLabel('Question text').fill('Is this window drafty in winter?');
  await page.getByRole('button', { name: 'Save question' }).click();
  check('live question becomes request 4 on the 3-request path', (await page.getByTestId('live-request-count').textContent()) === 'Your requests · 4');
  await page.getByTestId('live-req-1').click();
  await page.getByRole('button', { name: /starts checking request 1/ }).click();
  await page.getByRole('button', { name: /sends her answer/ }).click();
  await page.getByRole('button', { name: /tour ends/ }).click();
  await page.waitForURL('**/review');
  s = await state(page);
  qs = qsOf(s);
  check('finishing applies remaining configured events only', qs.map((q) => q.status).join() === 'answered,answered,couldnt_verify,not_answered', qs.map((q) => q.status).join());
  const summary = await page.getByTestId('review-summary').textContent();
  check('review totals add up (4 = 2 + 1 + 1)', summary === '4 requests · 2 answered · 1 couldn’t verify · 1 not answered', summary);
  check('needs attention lists both unresolved questions', /Needs attention · 2/.test(await page.getByTestId('needs-attention').textContent()));
  // skip follow-up → compare shows none
  await page.getByTestId('compare-tours').click();
  await page.getByTestId('pick-tour-baltimore-1').click();
  check('compare is disabled until two tours are picked', await page.getByTestId('compare-go').isDisabled() && (await page.getByTestId('pick-count').textContent()) === '1 of 2 selected');
  check('unfinished tour cannot be selected', await page.locator('[data-testid="pick-tour-pine"] input').isDisabled());
  await page.getByTestId('pick-tour-chestnut').click();
  await page.getByTestId('compare-go').click();
  await page.waitForURL('**/compare/view');
  check('no follow-up label before one is sent', (await page.getByText('Follow-up sent').count()) === 0);
  check('comparison marks missing info explicitly', (await page.getByTestId('row-microwave').textContent()).includes('Not asked on this tour') && (await page.getByTestId('row-water').textContent()).includes('Reason: The clip doesn’t show the tap running.'));
  check('no comparison row for topics neither tour asked (outlets)', (await page.getByTestId('row-outlets').count()) === 0);
  check('custom live question appears under unanswered', (await page.getByTestId('row-unanswered').textContent()).includes('Is this window drafty in winter?'));
  // evidence from comparison and back
  await page.getByRole('link', { name: /View moment 00:20/ }).click();
  await page.waitForURL('**/moment/q/**');
  await page.waitForFunction(() => { const v = document.querySelector('video'); return v && v.readyState >= 1 && Math.abs(v.currentTime - 20.5) < 0.3; });
  check('“View moment” opens the recording at the stored time', true);
  await page.getByRole('button', { name: 'Back to comparison' }).first().click();
  await page.waitForURL('**/compare/view');
  check('back to comparison keeps the same two tours', (await page.getByTestId('compare-table').textContent()).includes('4205 Chestnut St'));
  await page.getByTestId('row-light').getByRole('link', { name: 'View photo' }).click();
  await page.waitForURL('**/evidence/**');
  await page.getByTestId('evidence-image').waitFor({ timeout: 3000 }).catch(() => {});
  check('Chestnut photo evidence opens', (await page.getByTestId('evidence-image').count()) === 1 && (await page.getByText('West-facing windows').count()) === 1);
  await page.goBack();
  await page.waitForURL('**/compare/view');
  check('browser back returns to the comparison', (await page.getByTestId('compare-table').count()) === 1);
  await page.goForward();
  await page.waitForURL('**/evidence/**');
  await page.getByTestId('evidence-image').waitFor({ timeout: 3000 }).catch(() => {});
  check('browser forward reopens the evidence', (await page.getByTestId('evidence-image').count()) === 1);
  await page.goBack();
  await page.waitForURL('**/compare/view');
  // send one follow-up
  await page.goto(BASE + `/tours/${A}/review`);
  await page.getByTestId('request-followup-3').click();
  await page.getByTestId('request-followup-3').click({ timeout: 500 }).catch(() => {});
  s = await state(page);
  check('one follow-up affects only that question', qsOf(s)[3].followUps.length === 0 && qsOf(s)[0].followUps.length === 0);
  check('request follow-up is sent once and keeps the status', s.questions[qs[2].id].followUps.length === 1 && s.questions[qs[2].id].status === 'couldnt_verify' && qsOf(s).length === 4);
  check('waiting confirmation replaces the button', (await page.getByTestId('followup-sent').count()) === 1);
  await page.goto(BASE + '/compare/view');
  check('one follow-up shows in comparison (water + unanswered rows)', (await page.getByTestId('row-water').getByText('Follow-up sent').count()) === 1 && (await page.getByTestId('row-unanswered').getByText('Follow-up sent').count()) === 1);
  // both follow-ups
  await page.goto(BASE + `/tours/${A}/review`);
  await page.getByTestId('request-followup-4').click();
  await page.goto(BASE + '/compare/view');
  check('both follow-ups show in comparison', (await page.getByTestId('row-unanswered').getByText('Follow-up sent').count()) === 2);
  // deselect / reselect
  await page.goto(BASE + '/compare');
  await page.getByTestId('pick-tour-chestnut').click();
  check('deselecting disables compare', await page.getByTestId('compare-go').isDisabled());
  await page.getByTestId('pick-tour-chestnut').click();
  check('reselecting enables compare', !(await page.getByTestId('compare-go').isDisabled()));
  // recorded playback
  await page.goto(BASE + `/tours/${A}/moment/q/${qs[2].id}`);
  await page.waitForFunction(() => { const v = document.querySelector('video'); return v && v.readyState >= 1; });
  await page.waitForTimeout(300);
  let rt = await page.evaluate(() => document.querySelector('video').currentTime);
  check('kitchen tap moment seeks to its stored time (0:09.5)', Math.abs(rt - 9.5) < 0.3, rt.toFixed(2));
  await page.getByTestId('play-toggle').click();
  await page.waitForTimeout(1200);
  const playing = await page.evaluate(() => !document.querySelector('video').paused);
  rt = await page.evaluate(() => document.querySelector('video').currentTime);
  check('play advances real playback', playing && rt > 10, rt.toFixed(2));
  await page.getByTestId('play-toggle').click();
  check('pause stops playback', await page.evaluate(() => document.querySelector('video').paused));
  await page.getByRole('button', { name: /^Bedroom$/ }).first().click().catch(() => {});
  await page.locator('.timeline .seg', { hasText: 'Bedroom' }).click();
  await page.waitForTimeout(300);
  rt = await page.evaluate(() => document.querySelector('video').currentTime);
  check('room segment click seeks to the segment start (Bedroom 0:23)', Math.abs(rt - 23) < 0.3, rt.toFixed(2));
  check('timeline follows the video, including returns to rooms, and has no Bathroom', (await page.locator('.timeline .seg').count()) === 9 && (await page.locator('.timeline .seg', { hasText: /Bath/ }).count()) === 0);
  await page.locator('.scrub').fill('34.5');
  rt = await page.evaluate(() => document.querySelector('video').currentTime);
  check('seeking never goes past the end', rt <= 34.52, rt.toFixed(2));
  // evidence click seeks
  await page.goto(BASE + `/tours/${A}/moment/q/q-seed-windows`);
  await page.waitForFunction(() => { const v = document.querySelector('video'); return v && v.readyState >= 1; });
  await page.locator('.timeline .seg', { hasText: 'Bedroom' }).click();
  await page.getByTestId('evidence-moment').click();
  await page.waitForTimeout(300);
  rt = await page.evaluate(() => document.querySelector('video').currentTime);
  check('clicking moment evidence seeks the video to its timestamp (0:13)', Math.abs(rt - 13) < 0.3, rt.toFixed(2));
  // room row → room
  await page.goto(BASE + `/tours/${A}/review`);
  await page.getByTestId('room-row-living').click();
  check('room row opens the room with its questions', (await page.getByTestId('room-panel').textContent()).includes('drafty'));
  await page.goto(BASE + `/tours/${A}/review`);
  await page.getByTestId('room-row-laundry').click();
  await page.getByTestId('room-panel').waitFor();
  await page.getByTestId('review-observation').first().waitFor({ timeout: 3000 }).catch(() => {});
  check('laundry closet row opens Aisha’s note', (await page.getByTestId('review-observation').count()) === 1);
  // refresh / reopen
  await page.reload();
  s = await state(page);
  check('refresh keeps follow-ups and statuses', qsOf(s)[2].followUps.length === 1 && qsOf(s)[3].followUps.length === 1);
  const page2 = await ctx.newPage();
  await page2.goto(BASE + `/tours/${A}/review`);
  check('reopening in a new tab shows the same review', (await page2.getByTestId('review-summary').textContent()) === summary);
  await page2.close();
  // deleted references + missing media
  await page.goto(BASE + `/tours/${A}/moment/q/q-does-not-exist`);
  check('deleted question reference shows a safe message', (await page.getByText('no longer exists').count()) === 1);
  await page.route('**/*.mp4', (r) => r.fulfill({ status: 404, body: '' }));
  await page.goto(BASE + `/tours/${A}/moment/q/q-seed-windows`);
  await page.waitForTimeout(800);
  check('missing media shows an explicit error', (await page.getByText('Tour video couldn’t be loaded').count()) === 1);
  await page.unroute('**/*.mp4');
  // reset demo
  await page.goto(BASE + '/');
  await page.getByRole('button', { name: /Reset demo/ }).click();
  await page.getByRole('button', { name: 'Keep my progress' }).click();
  s = await state(page);
  check('cancelling reset keeps data', s.tours[A].stage === 'completed');
  await page.getByRole('button', { name: /Reset demo/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reset demo' }).click();
  await page.waitForTimeout(300);
  s = await state(page);
  check('reset demo restores the seed', s.tours[A].stage === 'planning' && qsOf(s).length === 2 && s.compareSelection.length === 0);

  check('no uncaught page errors', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
})().catch((e) => {
  console.error('CRASH', e);
  console.log(`\n${results.filter((r) => r.ok).length}/${results.length} checks passed before the crash`);
  process.exit(2);
});
