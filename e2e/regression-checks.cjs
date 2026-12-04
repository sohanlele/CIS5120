// Browser regression checks for the fixes from user testing.
// Usage: start the app, then  node e2e/regression-checks.cjs [baseUrl]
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
async function clickPlan(page, testId, px, py) {
  const b = await page.getByTestId(testId).boundingBox();
  await page.mouse.click(b.x + (px / 640) * b.width, b.y + (py / 530) * b.height);
}
/** Click at a fraction of the visible picture (the portrait walkthrough sits between side bars). */
async function clickVideo(page, fx, fy) {
  const b = await page.evaluate(() => {
    const v = document.querySelector('video');
    const r = v.getBoundingClientRect();
    const k = Math.min(r.width / v.videoWidth, r.height / v.videoHeight);
    return { x: r.x + (r.width - v.videoWidth * k) / 2, y: r.y + (r.height - v.videoHeight * k) / 2, width: v.videoWidth * k, height: v.videoHeight * k };
  });
  await page.mouse.click(b.x + b.width * fx, b.y + b.height * fy);
}
async function fresh(page) {
  await page.goto(BASE + '/');
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '/');
}
async function waitVideo(page) {
  await page.waitForFunction(() => {
    const v = document.querySelector('video');
    return v && v.readyState >= 1;
  });
}
async function goLive(page) {
  await page.getByRole('button', { name: /live tour starts/ }).click();
  await page.waitForURL('**/live');
  await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
}
async function seekLive(page, t) {
  await page.evaluate((t) => (document.querySelector('video').currentTime = t), t);
  await page.waitForTimeout(500);
}
async function addPlanQuestion(page, px, py, text) {
  await clickPlan(page, 'plan-editor', px, py);
  await page.getByLabel('Question text').fill(text);
  await page.getByRole('button', { name: 'Add request' }).click();
}
/** Three sample questions + one live question, then the simulated tour end. */
async function finishedTour(page) {
  await fresh(page);
  await page.getByRole('button', { name: 'Plan your tour' }).click();
  await addPlanQuestion(page, 599, 366, 'Can you check the water pressure?');
  await page.getByTestId('send-plan').click();
  await goLive(page);
  await seekLive(page, 13);
  await clickVideo(page, 0.18, 0.5);
  await page.getByTestId('save-as-question').click();
  await clickPlan(page, 'live-plan', 400, 120);
  await page.getByLabel('Question text').fill('Is this window drafty in winter?');
  await page.getByRole('button', { name: 'Save question' }).click();
  await page.getByRole('button', { name: /tour ends/ }).click();
  await page.waitForURL('**/review');
}

/** Is every visible control in <main> reachable above the demo strip once scrolled to? */
async function controlsReachable(page) {
  return page.evaluate(async () => {
    const bar = document.querySelector('[data-testid="demo-bar"]');
    const controls = [...document.querySelectorAll('main button, main a, main input, main textarea, main label')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
    });
    const blocked = [];
    for (const el of controls) {
      el.scrollIntoView({ block: 'end' });
      await new Promise((r) => requestAnimationFrame(r));
      const r = el.getBoundingClientRect();
      const x = Math.min(Math.max(r.left + r.width / 2, 1), innerWidth - 1);
      const y = Math.min(r.bottom - 2, innerHeight - 1);
      const hit = document.elementFromPoint(x, y);
      if (bar && bar.contains(hit)) blocked.push((el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 40));
    }
    window.scrollTo(0, 0);
    return { total: controls.length, blocked };
  });
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  // ── 1. Justin, including in a saved session ──────────────────────────────
  await fresh(page);
  check('header shows Justin with initial J', (await page.getByTestId('renter').textContent()) === 'JJustin' && (await page.getByLabel('Signed in as Justin').count()) === 1);
  await page.goto(BASE + '/messages');
  await page.getByLabel('Message Aisha').fill('Thanks Aisha!');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  check('chat shows renter messages from Justin', (await page.getByTestId('chat-log').getByText('Justin', { exact: true }).count()) >= 3);
  check('no “Maya” left in the chat', !(await page.textContent('body')).includes('Maya'));
  // existing saved session: progress, add a follow-up, simulate an older save, reload
  await page.goto(BASE + '/');
  await page.getByRole('button', { name: 'Plan your tour' }).click();
  await page.getByTestId('send-plan').click();
  await goLive(page);
  await page.getByTestId('live-req-1').click();
  await page.getByRole('button', { name: /starts checking request 1/ }).click();
  await page.getByRole('button', { name: /sends her answer/ }).click();
  await page.getByRole('button', { name: 'Open answer' }).click();
  await page.getByTestId('q-followup').fill('Is it bright in the afternoon too?');
  await page.getByRole('button', { name: 'Send follow-up' }).click();
  await page.evaluate((k) => {
    const s = JSON.parse(localStorage.getItem(k));
    for (const q of Object.values(s.questions)) delete q.guideMoment; // shape of a save from before this fix
    localStorage.setItem(k, JSON.stringify(s));
  }, KEY);
  await page.reload();
  await page.waitForFunction(() => document.querySelector('video')?.readyState >= 1);
  let s = await state(page);
  check('saved session keeps its answer and follow-up after the update', s.questions['q-seed-windows'].status === 'answered' && s.questions['q-seed-windows'].followUps.length === 1);
  await page.goto(BASE + '/messages');
  check('saved session shows Justin without a reset', (await page.getByTestId('renter').textContent()).includes('Justin') && !(await page.textContent('body')).includes('Maya'));

  // ── 2. answer one question, end early, refresh, reopen ──────────────────
  await fresh(page);
  await page.getByRole('button', { name: 'Plan your tour' }).click();
  await addPlanQuestion(page, 599, 366, 'Can you check the water pressure?');
  await page.getByTestId('send-plan').click();
  await goLive(page);
  await page.getByTestId('live-req-1').click();
  await page.getByRole('button', { name: /starts checking request 1/ }).click();
  await page.getByRole('button', { name: /sends her answer/ }).click();
  await page.getByRole('button', { name: 'Leave tour' }).click();
  await page.getByRole('button', { name: 'End tour' }).click();
  await page.waitForURL('**/ended');
  await page.reload();
  s = await state(page);
  const endedAt = s.tours[A].endedAt;
  check('remaining questions stay unanswered after ending early', ['q-seed-microwave'].every((id) => s.questions[id].status === 'not_answered') && Object.values(s.questions).filter((q) => q.tourId === A && q.status === 'answered').length === 1);
  check('no guide observation or simulated answers were added', Object.values(s.observations).filter((o) => o.tourId === A).length === 0);
  await page.getByTestId('ended-req-1').click();
  await page.waitForURL('**/moment/q/q-seed-windows');
  await waitVideo(page);
  await page.waitForTimeout(300);
  check('“Tour ended early” label stays on the review', (await page.getByTestId('ended-early-chip').count()) === 1);
  check('answer opens after refresh', /floor to ceiling/.test(await page.getByTestId('moment-panel').textContent()));
  check('recording opens at the answer moment (0:20.5)', Math.abs((await videoTime(page)) - 20.5) < 0.3);
  await page.getByTestId('evidence-photo').click();
  check('answer photo opens', (await page.getByRole('dialog').locator('img').count()) === 1);
  await page.keyboard.press('Escape');
  check('seek bar ends at the saved end time', Number(await page.locator('.scrub').getAttribute('max')) === endedAt);
  await page.locator('.scrub').fill(String(endedAt));
  await page.evaluate(() => (document.querySelector('video').currentTime = 34)); // force a jump past the end
  await page.waitForTimeout(600);
  let t = await videoTime(page);
  check('seeking cannot pass the saved end time', t <= endedAt, `t=${t.toFixed(2)} end=${endedAt}`);
  check('timeline shows only rooms recorded before the end', (await page.locator('.timeline .seg').allTextContents()).join(',') === 'Building hallway,Kitchen,Dining area,Living room,Laundry closet,Living room,Kitchen,Living room', (await page.locator('.timeline .seg').allTextContents()).join(','));
  check('player length is the recorded part only', (await page.getByTestId('recorded-time').textContent()).endsWith(`/ 00:${String(Math.floor(endedAt)).padStart(2, '0')}`), await page.getByTestId('recorded-time').textContent());
  await page.evaluate((e) => (document.querySelector('video').currentTime = e - 1.5), endedAt);
  await page.getByTestId('play-toggle').click();
  await page.waitForTimeout(3000);
  t = await videoTime(page);
  check('playback stops at the saved end time', t <= endedAt + 0.3 && (await page.evaluate(() => document.querySelector('video').paused)), `t=${t.toFixed(2)}`);
  await page.goto(BASE + `/tours/${A}/moment/q/q-seed-microwave`);
  await waitVideo(page);
  check('question with no recorded moment says so', /No recorded moment for this question/.test(await page.textContent('main')) && (await videoTime(page)) === 0);
  await page.goto(BASE + `/tours/${A}/room/bedroom`);
  check('room view never shows footage after the end', /never shows the Bedroom before you ended the tour/.test(await page.getByTestId('room-panel').textContent()));
  await page.goto(BASE + `/tours/${A}/ended`);
  await page.getByTestId('request-followup-2').click();
  s = await state(page);
  check('follow-up can be requested on an unanswered question after ending early', s.questions['q-seed-microwave'].followUps.length === 1 && s.questions['q-seed-microwave'].status === 'not_answered' && (await page.getByTestId('followup-sent').count()) === 1);
  await page.getByRole('button', { name: /^Request 3:/ }).click();
  await page.waitForURL('**/moment/q/**');
  check('plan pin opens its detail on an early-ended tour', /water pressure/.test(await page.getByTestId('moment-panel').textContent()));

  // ── 3. comparison evidence for unresolved questions ──────────────────────
  await finishedTour(page);
  await page.getByTestId('compare-tours').click();
  await page.getByTestId('pick-tour-baltimore-1').click();
  await page.getByTestId('pick-tour-chestnut').click();
  await page.getByTestId('compare-go').click();
  await page.waitForURL('**/compare/view');
  await page.getByTestId('row-water').getByRole('link', { name: 'View moment 00:09' }).click();
  await page.waitForURL('**/moment/q/**?from=compare');
  await waitVideo(page);
  await page.waitForTimeout(300);
  check('kitchen “couldn’t verify” moment opens from comparison', Math.abs((await videoTime(page)) - 9.5) < 0.3 && /Couldn’t verify/.test(await page.getByTestId('moment-panel').textContent()));
  await page.getByRole('button', { name: 'Back to comparison' }).first().click();
  await page.waitForURL('**/compare/view');
  check('back returns to the same two tours', /4205 Chestnut St/.test(await page.getByTestId('compare-table').textContent()));
  await page.getByTestId('row-unanswered').getByRole('link', { name: /View moment 00:1[34]/ }).click();
  await page.waitForURL('**/moment/q/**?from=compare');
  await waitVideo(page);
  await page.waitForTimeout(300);
  check('saved live-question moment opens from comparison', (await videoTime(page)) >= 13 && (await videoTime(page)) < 14.6 && /drafty/.test(await page.getByTestId('moment-panel').textContent()));
  await page.getByRole('button', { name: 'Back to comparison' }).first().click();
  await page.waitForURL('**/compare/view');
  await page.getByTestId('row-water').getByRole('link', { name: 'View still' }).waitFor({ timeout: 3000 }).catch(() => {});
  check('the Chestnut St still is labelled “View still”', (await page.getByTestId('row-water').getByRole('link', { name: 'View still' }).count()) === 1);

  // ── 4. follow-up on one question only ───────────────────────────────────
  await page.goto(BASE + `/tours/${A}/review`);
  await page.getByTestId('request-followup-3').click();
  await page.goto(BASE + '/compare/view');
  const unansweredText = await page.getByTestId('row-unanswered').locator('td').first().textContent();
  check('follow-up label shows on the kitchen question in comparison', (await page.getByTestId('row-water').getByText('Follow-up sent').count()) === 1);
  check('other questions do not show it', (await page.getByTestId('row-light').getByText('Follow-up sent').count()) === 0 && (await page.getByTestId('row-outlets').getByText('Follow-up sent').count()) === 0 && (unansweredText.match(/Follow-up sent/g) || []).length === 1);
  await page.goto(BASE + `/tours/${A}/review`);
  check('review shows it only on the kitchen question', (await page.getByTestId('followup-sent').count()) === 1 && (await page.getByTestId('request-followup-4').count()) === 1);
  s = await state(page);
  const counts = Object.values(s.questions).filter((q) => q.tourId === A);
  check('counts still come from questions only', (await page.getByTestId('review-summary').textContent()) === `${counts.length} requests · 2 answered · 1 couldn’t verify · 1 not answered`);

  // ── 5. Audio controls the real muted state ───────────────────────────────
  await fresh(page);
  await page.getByRole('button', { name: 'Plan your tour' }).click();
  await page.getByTestId('send-plan').click();
  await goLive(page);
  const muted = () => page.evaluate(() => document.querySelector('video').muted);
  check('live feed starts muted and says “Audio off”', (await muted()) === true && (await page.getByTestId('audio-toggle').textContent()).includes('Audio off'));
  await page.getByTestId('audio-toggle').click();
  await page.waitForTimeout(300);
  check('Audio unmutes the video and says “Audio on”', (await muted()) === false && (await page.getByTestId('audio-toggle').textContent()).includes('Audio on'));
  await page.getByTestId('audio-toggle').click();
  await page.waitForTimeout(300);
  check('Audio mutes it again', (await muted()) === true && (await page.getByTestId('audio-toggle').textContent()).includes('Audio off'));
  check('mic is described as simulated', /Simulated/.test(await page.getByRole('button', { name: /Mic on/ }).getAttribute('title')));

  // ── 6. stale floor plan warnings ─────────────────────────────────────────
  const hint = () => page.getByTestId('live-plan-hint').count();
  await seekLive(page, 13);
  await clickVideo(page, 0.3, 0.4);
  await page.getByTestId('save-as-question').click();
  await clickPlan(page, 'live-plan', 5, 5);
  check('invalid plan click warns', (await hint()) === 1 && /outside the apartment/.test(await page.getByTestId('live-plan-hint').textContent()));
  await clickPlan(page, 'live-plan', 400, 120);
  check('warning clears when a valid spot is chosen', (await hint()) === 0);
  await clickPlan(page, 'live-plan', 5, 5);
  await page.getByLabel('Question text').fill('Does the radiator work?');
  await clickPlan(page, 'live-plan', 400, 120);
  await clickPlan(page, 'live-plan', 5, 5);
  check('a new invalid click warns again', (await hint()) === 1);
  await page.getByRole('button', { name: 'Save question' }).click();
  check('warning clears when the question is saved', (await hint()) === 0);
  await clickVideo(page, 0.6, 0.75); // below the new sticky note, which now covers much of the narrower picture
  await page.getByTestId('save-as-question').click();
  await clickPlan(page, 'live-plan', 5, 5);
  await page.getByRole('button', { name: 'Cancel' }).click();
  check('warning clears when the composer is canceled', (await hint()) === 0);
  await clickPlan(page, 'live-plan', 5, 5);
  check('clicking the plan with no composer still explains what to do', (await hint()) === 1);
  await page.getByTestId('pointer').click().catch(() => {});
  await clickVideo(page, 0.5, 0.5);
  await page.getByTestId('pointer').click();
  check('warning clears when the pointer is dismissed', (await hint()) === 0);
  await page.goto(BASE + `/tours/${A}/live`);
  s = await state(page);
  check('the saved live question counts once', Object.values(s.questions).filter((q) => q.tourId === A && q.source === 'live').length === 1);

  // ── 7. demo strip never covers product controls ──────────────────────────
  await finishedTour(page);
  await page.getByTestId('compare-tours').click();
  await page.getByTestId('pick-tour-baltimore-1').click();
  await page.getByTestId('pick-tour-chestnut').click();
  const routes = ['/', `/tours/${A}/review`, `/tours/${A}/room/kitchen`, `/tours/${A}/moment/q/q-seed-windows`, '/compare', '/compare/view', '/messages', '/hello-styles'];
  for (const size of [{ width: 1280, height: 800 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(size);
    const blocked = [];
    let total = 0;
    for (const r of routes) {
      await page.goto(BASE + r);
      await page.waitForTimeout(300);
      const res = await controlsReachable(page);
      total += res.total;
      blocked.push(...res.blocked.map((b) => `${r}: ${b}`));
    }
    // plan + live screens of a fresh tour
    await fresh(page);
    await page.getByRole('button', { name: 'Plan your tour' }).click();
    let res = await controlsReachable(page);
    total += res.total;
    blocked.push(...res.blocked.map((b) => `plan: ${b}`));
    await page.getByTestId('send-plan').click();
    await goLive(page);
    await page.getByTestId('live-req-1').click();
    res = await controlsReachable(page);
    total += res.total;
    blocked.push(...res.blocked.map((b) => `live: ${b}`));
    check(`all ${total} controls reachable above the demo strip at ${size.width}×${size.height}`, blocked.length === 0, blocked.slice(0, 5).join(' | '));
    await finishedTour(page);
    await page.getByTestId('compare-tours').click();
    await page.getByTestId('pick-tour-baltimore-1').click();
    await page.getByTestId('pick-tour-chestnut').click();
  }
  await page.setViewportSize({ width: 1440, height: 900 });

  // ── technical pages ──────────────────────────────────────────────────────
  await page.goto(BASE + '/hello-world');
  check('/hello-world still works', (await page.textContent('h1')) === 'Hello world');
  await page.goto(BASE + '/hello-styles');
  check('/hello-styles still works', (await page.locator('.icon-grid svg').count()) === 41);
  // both pages are reachable by clicking inside the app, and lead back into it
  const appears = (loc) => loc.first().waitFor({ timeout: 5000 }).then(() => true, () => false);
  await page.goto(BASE + '/');
  await page.getByTestId('demo-bar').getByRole('link', { name: 'Hello world' }).click();
  check('demo strip opens Hello world', await appears(page.locator('h1', { hasText: /^Hello world$/ })));
  await page.getByTestId('demo-bar').getByRole('link', { name: 'Hello styles' }).click();
  check('demo strip opens Hello styles', (await appears(page.locator('.icon-grid'))) && (await page.locator('.icon-grid svg').count()) === 41);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'My tours' }).click();
  check('Hello pages lead back into the app', await appears(page.locator('h1', { hasText: 'My tours' })));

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
