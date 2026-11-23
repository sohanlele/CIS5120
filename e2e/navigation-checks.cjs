// Browser checks for docs/NAVIGATION-PROMPT.md: My tours, Shortlist, per-tour schedules.
// Usage: start the app, then  node e2e/navigation-checks.cjs [baseUrl]
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:5173';
const KEY = 'nearby-demo-state';
const A = 'tour-baltimore-1';
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const SLOTS = [
  { label: 'Thu 12 · 4 PM', date: 'Thu, Nov 12', time: '4:00 PM', hour: '4:' },
  { label: 'Sat 14 · 10 AM', date: 'Sat, Nov 14', time: '10:00 AM', hour: '10:' },
  { label: 'Sun 15 · 1 PM', date: 'Sun, Nov 15', time: '1:00 PM', hour: '1:' },
];

const state = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const videoTime = (page) => page.evaluate(() => document.querySelector('video').currentTime);
const text = (loc) => loc.textContent().then((t) => t.replace(/\s+/g, ' '));
async function clickPlan(page, testId, px, py) {
  const b = await page.getByTestId(testId).boundingBox();
  await page.mouse.click(b.x + (px / 640) * b.width, b.y + (py / 530) * b.height);
}
async function fresh(page) {
  await page.goto(BASE + '/');
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '/');
}
async function waitVideo(page) {
  await page.waitForFunction(() => document.querySelector('video')?.readyState >= 1);
}
async function nav(page, name) {
  await page.getByRole('navigation').getByRole('link', { name, exact: true }).click();
  await page.waitForURL(name === 'My tours' ? '**/tours' : '**/shortlist');
  await page.locator('main h1').waitFor();
}
/** wait for a client-side route change to render */
async function settle(page, testId) {
  if (testId) await page.getByTestId(testId).first().waitFor();
  await page.waitForTimeout(250);
}
/** On the listing: pick a time, then Plan your tour (creates a new tour if the last one is over). */
async function planFromListing(page, slot) {
  await page.goto(BASE + '/');
  await page.getByRole('radio', { name: slot.label }).click();
  await page.getByRole('button', { name: 'Plan your tour' }).click();
  await page.waitForURL('**/plan');
  await settle(page, 'plan-editor');
  return page.url().match(/tours\/([^/]+)\/plan/)[1];
}
async function addPlanQuestion(page, px, py, q) {
  await clickPlan(page, 'plan-editor', px, py);
  await page.getByLabel('Question text').fill(q);
  await page.getByRole('button', { name: 'Add request' }).click();
}
async function goLive(page) {
  await page.getByRole('button', { name: /live tour starts/ }).click();
  await page.waitForURL('**/live');
  await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
}
async function answerFirst(page) {
  await page.getByTestId('live-req-1').click();
  await page.getByRole('button', { name: /starts checking request 1/ }).click();
  await page.getByRole('button', { name: /sends her answer/ }).click();
}
async function endEarly(page) {
  await page.getByRole('button', { name: 'Leave tour' }).click();
  await page.getByRole('button', { name: 'End tour' }).click();
  await page.waitForURL('**/ended');
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  // ── 1. each schedule stays the same through the whole flow ───────────────
  for (const slot of SLOTS) {
    await fresh(page);
    const id = await planFromListing(page, slot);
    const where = [];
    const planText = await text(page.locator('main'));
    if (!planText.includes(`${slot.date}, ${slot.time}`)) where.push('plan');
    await page.getByTestId('send-plan').click();
    if (!(await text(page.locator('main'))).includes(`Live tour · ${slot.date}, ${slot.time}`)) where.push('sent plan');
    await page.goto(BASE + '/messages');
    const chat = await text(page.locator('main'));
    if (!chat.includes(`${slot.date} · ${slot.time}`) || /Sat 10 AM|Saturday/.test(chat) !== false) where.push('chat');
    await nav(page, 'My tours');
    if (!(await text(page.getByTestId(`tour-card-${id}`))).includes(`${slot.date} · ${slot.time}`)) where.push('My tours (requested)');
    await page.goto(BASE + `/tours/${id}/plan`);
    await goLive(page);
    const live = await text(page.locator('body'));
    if (!live.includes(`${slot.date} · started ${slot.time}`)) where.push('live');
    if (/Sat(urday)?,? Nov 14/.test(live) && slot.date !== 'Sat, Nov 14') where.push('live shows Saturday');
    await answerFirst(page);
    let s = await state(page);
    const at = s.questions['q-seed-windows'].answer.at;
    if (!at.startsWith(slot.hour) || !at.endsWith(slot.time.slice(-2))) where.push(`answer clock ${at}`);
    if (!(await text(page.locator('body'))).includes(`Aisha · ${at}`)) where.push('live answer');
    await page.getByRole('button', { name: /tour ends/ }).click();
    await page.waitForURL('**/review');
    const review = await text(page.locator('main'));
    if (!review.includes(`Recorded ${slot.date} at ${slot.time}`)) where.push('review header');
    await page.goto(BASE + `/tours/${id}/moment/q/q-seed-windows`);
    await settle(page, 'moment-panel');
    if (!(await text(page.getByTestId('moment-panel'))).includes(`Aisha · ${at}`)) where.push('review answer');
    await nav(page, 'My tours');
    const card = await text(page.getByTestId(`tour-card-${id}`));
    if (!card.includes(`${slot.date} · ${slot.time}`) || !card.includes('Tour completed')) where.push('My tours (completed)');
    check(`${slot.label}: plan, confirmation, chat, live, answer, review and My tours all agree`, where.length === 0, where.join(', '));
  }

  // ── 2. finish a tour, start another, reopen the first from My tours ──────
  await fresh(page);
  await planFromListing(page, SLOTS[0]);
  await addPlanQuestion(page, 599, 366, 'Can you check the water pressure?');
  await page.getByTestId('send-plan').click();
  await goLive(page);
  await answerFirst(page);
  await page.getByRole('button', { name: /tour ends/ }).click();
  await page.waitForURL('**/review');
  let s = await state(page);
  const aQuestions = Object.values(s.questions).filter((q) => q.tourId === A);
  const second = await planFromListing(page, SLOTS[2]);
  check('Plan your tour after a finished tour starts a new tour', second !== A && (await page.getByTestId('request-count').count()) >= 0);
  await addPlanQuestion(page, 400, 120, 'Is this window drafty in winter?');
  await page.getByTestId('send-plan').click();
  await nav(page, 'My tours');
  await settle(page, 'tour-list');
  const cards = await page.getByTestId('tour-list').locator('li').count();
  check('My tours lists every tour (2 Baltimore + 2 sample)', cards === 4, `cards=${cards}`);
  check('new tour card shows its own Sunday time and Requested status', /Sun, Nov 15 · 1:00 PM/.test(await text(page.getByTestId(`tour-card-${second}`))) && /Requested/.test(await text(page.getByTestId(`tour-card-${second}`))));
  check('first tour card still shows Thursday and Completed', /Thu, Nov 12 · 4:00 PM/.test(await text(page.getByTestId(`tour-card-${A}`))) && /Tour completed/.test(await text(page.getByTestId(`tour-card-${A}`))));
  await page.getByTestId(`tour-card-${A}`).click();
  await page.waitForURL(`**/tours/${A}/review`);
  await settle(page, 'review-summary');
  check('first tour reopens to its review', /Recorded Thu, Nov 12 at 4:00 PM/.test(await text(page.locator('main'))) && /floor to ceiling/.test(await text(page.locator('main'))));
  await page.reload();
  s = await state(page);
  check('after refresh, first tour keeps its questions and answers', JSON.stringify(Object.values(s.questions).filter((q) => q.tourId === A)) === JSON.stringify(aQuestions));
  check('after refresh, second tour keeps its own question and schedule', s.tours[second].slotId === 'sun15' && s.tours[second].stage === 'requested' && Object.values(s.questions).filter((q) => q.tourId === second).map((q) => q.text).join() === 'Is this window drafty in winter?');
  await page.goto(BASE + '/tours');
  await page.getByTestId(`tour-card-${second}`).click();
  await page.waitForURL(`**/tours/${second}/plan`);
  await settle(page, 'plan-editor');
  check('second tour reopens its own plan', /drafty/.test(await text(page.locator('main'))) && !/water pressure/.test(await text(page.locator('main'))));

  // ── 3. end early, start another, reopen the early-ended tour ────────────
  await fresh(page);
  await planFromListing(page, SLOTS[0]);
  await page.getByTestId('send-plan').click();
  await goLive(page);
  await answerFirst(page);
  await page.getByRole('button', { name: 'Open answer' }).click();
  await page.getByTestId('q-followup').fill('Is it bright in the afternoon too?');
  await page.getByRole('button', { name: 'Send follow-up' }).click();
  await endEarly(page);
  s = await state(page);
  const endedAt = s.tours[A].endedAt;
  const third = await planFromListing(page, SLOTS[1]);
  await addPlanQuestion(page, 599, 366, 'Can you check the water pressure?');
  await page.getByTestId('send-plan').click();
  await page.reload();
  await nav(page, 'My tours');
  check('early-ended tour still listed as ended early', /Tour ended early/.test(await text(page.getByTestId(`tour-card-${A}`))));
  check('new tour listed separately on Saturday', /Sat, Nov 14 · 10:00 AM/.test(await text(page.getByTestId(`tour-card-${third}`))));
  await page.getByTestId(`tour-card-${A}`).click();
  await page.waitForURL(`**/tours/${A}/ended`);
  await settle(page, 'ended-count');
  check('early-ended summary uses the Thursday clock', /ended the live tour at 4:00 PM on Thu, Nov 12/.test(await text(page.locator('main'))));
  await page.getByTestId('ended-req-1').click();
  await page.waitForURL('**/moment/q/q-seed-windows');
  await waitVideo(page);
  await page.waitForTimeout(300);
  const panel = await text(page.getByTestId('moment-panel'));
  check('its answer opens', /floor to ceiling/.test(panel));
  check('its follow-up is still there', /bright in the afternoon/.test(panel));
  await page.getByTestId('evidence-photo').click();
  check('its photo opens', (await page.getByRole('dialog').locator('img').count()) === 1);
  await page.keyboard.press('Escape');
  check('recording opens at the answer moment', Math.abs((await videoTime(page)) - 20.5) < 0.3);
  check('seek bar ends at the early-exit cutoff', Number(await page.locator('.scrub').getAttribute('max')) === endedAt);
  await page.evaluate((e) => (document.querySelector('video').currentTime = e - 1.5), endedAt);
  await page.getByTestId('play-toggle').click();
  await page.waitForTimeout(3000);
  const t = await videoTime(page);
  check('playback stops at the early-exit cutoff', t <= endedAt + 0.3 && (await page.evaluate(() => document.querySelector('video').paused)), `t=${t.toFixed(2)} end=${endedAt}`);
  s = await state(page);
  check('the new tour did not get the old answer or follow-up', Object.values(s.questions).filter((q) => q.tourId === third).every((q) => !q.answer && q.followUps.length === 0));

  // ── 4. shortlist: save, refresh, open listing and tour, remove ───────────
  await fresh(page);
  await nav(page, 'Shortlist');
  await settle(page, 'shortlist-empty');
  check('Shortlist opens with an empty state that links to the apartment', (await page.getByTestId('shortlist-empty').count()) === 1);
  await page.getByTestId('shortlist-empty').getByRole('link', { name: 'Go to the apartment' }).click();
  await page.waitForURL(BASE + '/');
  await page.getByTestId('shortlist').click();
  check('listing button says Saved to shortlist', /Saved to shortlist/.test(await page.getByTestId('shortlist').textContent()));
  await nav(page, 'Shortlist');
  await page.reload();
  check('saved apartment survives refresh as one card', (await page.locator('[data-testid^="shortlist-baltimore"]').count()) === 1);
  check('card links to the apartment’s existing tour', (await page.getByTestId('shortlist-baltimore').getByTestId(`tour-card-${A}`).count()) === 1);
  await page.getByTestId('open-listing').click();
  await page.waitForURL(BASE + '/');
  await page.locator('h1.t-display').waitFor();
  check('Open listing opens the listing, still saved', /Baltimore Ave/.test(await page.textContent('h1')) && /Saved to shortlist/.test(await page.getByTestId('shortlist').textContent()));
  await nav(page, 'Shortlist');
  await page.getByTestId('shortlist-baltimore').getByTestId(`tour-card-${A}`).click();
  await page.waitForURL(`**/tours/${A}/plan`);
  check('tour link opens that tour', page.url().endsWith(`/tours/${A}/plan`));
  await nav(page, 'Shortlist');
  await page.getByTestId('remove-shortlist').click();
  check('remove empties the shortlist', (await page.getByTestId('shortlist-empty').count()) === 1);
  await page.reload();
  check('removal survives refresh', (await page.getByTestId('shortlist-empty').count()) === 1);
  await page.goto(BASE + '/');
  check('listing button back to Save to shortlist', /^Save to shortlist$/.test((await page.getByTestId('shortlist').textContent()).trim()));

  // ── 5. same apartment saved from two tours → one card ────────────────────
  await fresh(page);
  await planFromListing(page, SLOTS[0]);
  await page.getByTestId('send-plan').click();
  await goLive(page);
  await page.getByRole('button', { name: /tour ends/ }).click();
  await page.waitForURL('**/review');
  await page.getByTestId('shortlist').click();
  const fourth = await planFromListing(page, SLOTS[1]);
  await addPlanQuestion(page, 599, 366, 'Can you check the water pressure?');
  await page.getByTestId('send-plan').click();
  await goLive(page);
  await endEarly(page);
  check('second tour’s save button is already in sync', /Saved to shortlist/.test(await page.getByTestId('shortlist').textContent()));
  // a stale double entry (e.g. from an old save) must still show once
  await page.evaluate((k) => {
    const st = JSON.parse(localStorage.getItem(k));
    st.shortlist = ['baltimore', 'baltimore'];
    localStorage.setItem(k, JSON.stringify(st));
  }, KEY);
  await page.goto(BASE + '/shortlist');
  const card = page.getByTestId('shortlist-baltimore');
  check('only one shortlist card for the apartment', (await page.getByTestId('shortlist-list').locator('li').count()) === 1);
  check('that card links to both tours', (await card.getByTestId(`tour-card-${A}`).count()) === 1 && (await card.getByTestId(`tour-card-${fourth}`).count()) === 1);
  await card.getByTestId(`tour-card-${fourth}`).click();
  await page.waitForURL(`**/tours/${fourth}/ended`);
  await settle(page, 'ended-count');
  check('the early-ended tour opens from Shortlist', /Tour ended early/.test(await text(page.locator('main'))));

  // ── 6. comparison links with several tours saved ────────────────────────
  await page.goto(BASE + `/tours/${A}/review`);
  await page.getByTestId('compare-tours').click();
  await page.getByTestId(`pick-${A}`).click();
  await page.getByTestId('pick-tour-chestnut').click();
  await page.getByTestId('compare-go').click();
  await page.waitForURL('**/compare/view');
  await page.getByTestId('row-water').getByRole('link', { name: 'View still' }).click();
  await page.waitForURL('**?from=compare');
  await settle(page, 'evidence-image');
  check('Chestnut still opens its evidence', (await page.getByTestId('evidence-image').count()) === 1);
  await page.getByRole('button', { name: 'Back to comparison' }).first().click();
  await page.waitForURL('**/compare/view');
  await settle(page, 'compare-table');
  const table = await text(page.getByTestId('compare-table'));
  check('Back to comparison keeps the same two tours', /4205 Chestnut St/.test(table) && /Baltimore/.test(table));
  s = await state(page);
  check('comparison selection is unchanged', JSON.stringify(s.compareSelection) === JSON.stringify([A, 'tour-chestnut']));

  // ── 7. empty My tours + layout at 1280 ───────────────────────────────────
  await page.evaluate((k) => {
    const st = JSON.parse(localStorage.getItem(k));
    st.tours = {};
    st.tourOrder = [];
    st.compareSelection = [];
    localStorage.setItem(k, JSON.stringify(st));
  }, KEY);
  await page.goto(BASE + '/tours');
  check('My tours empty state links back to the apartment', (await page.getByTestId('tours-empty').getByRole('link', { name: 'Go to the apartment' }).count()) === 1);
  await fresh(page);
  for (const w of [1280, 1440]) {
    await page.setViewportSize({ width: w, height: 800 });
    const over = [];
    for (const r of ['/tours', '/shortlist', '/']) {
      await page.goto(BASE + r);
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) over.push(r);
    }
    check(`no horizontal overflow on My tours, Shortlist, listing at ${w}px`, over.length === 0, over.join(','));
  }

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
