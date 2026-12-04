// Browser checks for "Find a place": the sample-listing search page.
// Usage: start the app, then  node e2e/search-checks.cjs [baseUrl]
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
const text = (loc) => loc.textContent().then((t) => t.replace(/\s+/g, ' ').trim());
const path = (page) => decodeURIComponent(page.url().replace(BASE, '').replace(/^.*#/, ''));
const appears = (loc, timeout = 4000) => loc.first().waitFor({ timeout }).then(() => true, () => false);
async function clickPlan(page, testId, px, py) {
  const b = await page.getByTestId(testId).boundingBox();
  await page.mouse.click(b.x + (px / 640) * b.width, b.y + (py / 530) * b.height);
}
async function fresh(page) {
  await page.goto(BASE + '/');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto(BASE + '/');
  await page.locator('main h1').waitFor();
}
const findAPlace = (page) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Find a place' });
async function search(page, q, how = 'button') {
  await page.getByTestId('search-input').fill(q);
  if (how === 'enter') await page.getByTestId('search-input').press('Enter');
  else await page.getByTestId('search-button').click();
  await page.waitForTimeout(150);
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  // ── Find a place opens the search page from the existing screens ──
  await fresh(page);
  for (const from of ['/', '/tours', '/messages', '/shortlist', `/tours/${A}/plan`, `/tours/tour-chestnut/review`, '/compare']) {
    await page.goto(BASE + from);
    await page.locator('main').waitFor();
    await findAPlace(page).click();
    const ok = await appears(page.getByTestId('search-form'));
    check(`Find a place opens /search from ${from}`, ok && path(page).startsWith('/search'), path(page));
  }
  await page.goto(BASE + '/search');
  await page.getByTestId('search-form').waitFor();
  check('search page: heading, label, prefilled input, blue Search button, sample note',
    (await text(page.locator('main h1'))) === 'Find a place' &&
    (await page.getByLabel('School or area').inputValue()) === 'Apartments near UPenn' &&
    (await page.getByTestId('search-button').evaluate((b) => getComputedStyle(b).backgroundColor)) === 'rgb(33, 106, 123)' &&
    (await page.getByText('Search sample listings').isVisible()));
  check('no results are shown before searching', (await page.getByTestId('search-results').count()) === 0);
  check('Find a place is the active nav item on the search page', await findAPlace(page).evaluate((a) => a.classList.contains('active')));
  check('the NearBy logo still goes to the apartment', (await page.getByRole('link', { name: 'NearBy home' }).getAttribute('href')).replace(/^#/, '') === '/');

  // ── matching: mixed case, extra spaces; Search and Enter behave the same ──
  for (const q of ['Apartments near UPenn', '  apartments   NEAR   upenn ', 'penn', 'University of Pennsylvania', 'PHILADELPHIA', 'spruce   hill', 'Baltimore Ave']) {
    for (const how of ['button', 'enter']) {
      await search(page, q, how);
      const count = await page.getByTestId('results-count').count() ? await text(page.getByTestId('results-count')) : '';
      check(`"${q}" via ${how} finds the sample apartment`, count === '1 sample apartment found' && (await page.getByTestId('result-baltimore').count()) === 1, count);
    }
  }
  const card = page.getByTestId('result-baltimore');
  const cardText = await text(card);
  check('result card: walkthrough frame, name, rent, walk, area, layout, View apartment, fictional disclosure',
    /wt-living-wide\.jpg$/.test(await card.locator('img').getAttribute('src')) &&
    ['1BR · Baltimore Ave & 42nd St, Apt 3R', '$1,450/month', '~14 min walk to Penn', 'Spruce Hill, Philadelphia', '1 bed · 1 bath', 'View apartment', 'address, rent and distance are fictional'].every((t) => cardText.includes(t)),
    cardText);
  check('no AI or live-search wording', !/\bAI\b|recommend|live listings|real-time/i.test(await text(page.locator('main'))));

  // ── empty and unmatched ──
  const before = path(page);
  await page.getByTestId('search-input').fill('   ');
  await page.getByTestId('search-button').click();
  check('empty input: "Enter a school or area", no navigation, field kept', (await text(page.getByTestId('search-error'))) === 'Enter a school or area' && path(page) === before && (await page.getByTestId('search-input').inputValue()) === '   ');
  await page.getByTestId('search-input').press('Enter');
  check('empty input via Enter behaves the same', (await page.getByTestId('search-error').count()) === 1 && path(page) === before);
  await search(page, 'New York');
  check('unmatched query: "No sample apartments found for this search"', (await text(page.getByTestId('no-results'))).includes('No sample apartments found for this search') && (await page.getByTestId('result-baltimore').count()) === 0);
  await search(page, 'penne pasta', 'enter');
  check('a query that only contains "penn" inside another word finds nothing', (await page.getByTestId('no-results').count()) === 1);
  check('the field can be edited after an unmatched search', await page.getByTestId('search-input').isEditable());
  await page.getByTestId('search-example').click();
  await page.waitForTimeout(150);
  check('"Search near UPenn" fills the example and runs it', (await page.getByTestId('search-input').inputValue()) === 'Apartments near UPenn' && (await page.getByTestId('result-baltimore').count()) === 1);
  await page.getByTestId('search-input').fill('');
  await page.getByTestId('search-button').click();
  check('the example button is offered on an empty search too', (await page.getByTestId('search-example').count()) === 1);
  await page.getByTestId('search-example').click();
  await page.waitForTimeout(150);
  check('… and runs the example from there', (await page.getByTestId('result-baltimore').count()) === 1 && (await page.getByTestId('search-error').count()) === 0);
  await search(page, 'New York');
  await page.getByTestId('search-input').fill(' ');
  await page.getByTestId('search-button').click();
  check('an empty search after an unmatched one shows a single "Search near UPenn" button', (await page.getByTestId('search-example').count()) === 1 && (await page.getByTestId('search-error').count()) === 1);

  // ── result → existing apartment → back ──
  await search(page, '  Spruce   Hill ');
  await page.getByTestId('view-apartment').click();
  check('View apartment opens the existing apartment page', await appears(page.getByTestId('fictional-listing')) && path(page) === '/');
  check('Find a place stays active on the apartment page', await findAPlace(page).evaluate((a) => a.classList.contains('active')));
  await page.getByRole('button', { name: 'Back to search results' }).click();
  await page.getByTestId('search-results').waitFor();
  check('Back to search results restores the query and results', (await page.getByTestId('search-input').inputValue()) === 'Spruce Hill' && (await page.getByTestId('result-baltimore').count()) === 1);
  await page.getByTestId('view-apartment').click();
  await page.getByTestId('fictional-listing').waitFor();
  await page.goBack();
  await page.getByTestId('search-results').waitFor();
  check('browser back returns to the results', (await page.getByTestId('result-baltimore').count()) === 1 && (await page.getByTestId('search-input').inputValue()) === 'Spruce Hill');
  await page.goForward();
  check('browser forward returns to the apartment', await appears(page.getByTestId('fictional-listing')));
  await page.goto(BASE + '/search');
  await search(page, 'New York');
  await search(page, 'Penn');
  await page.goBack();
  await page.waitForTimeout(200);
  check('browser back steps to the previous search with its own query and state', (await page.getByTestId('search-input').inputValue()) === 'New York' && (await page.getByTestId('no-results').count()) === 1);
  await page.goForward();
  await page.waitForTimeout(200);
  check('browser forward steps to the next search', (await page.getByTestId('search-input').inputValue()) === 'Penn' && (await page.getByTestId('result-baltimore').count()) === 1);
  await page.goto(BASE + '/tours');
  await findAPlace(page).click();
  await page.getByTestId('search-results').waitFor();
  check('Find a place returns to the last search after visiting another page', (await page.getByTestId('search-input').inputValue()) === 'Penn');
  await page.reload();
  await page.getByTestId('search-results').waitFor();
  check('a refresh keeps the search', (await page.getByTestId('search-input').inputValue()) === 'Penn' && (await page.getByTestId('result-baltimore').count()) === 1);

  // ── searching doesn't erase saved work ──
  await fresh(page);
  await page.locator('.slot', { hasText: 'Sun 15' }).click();
  await page.getByRole('button', { name: /Save to shortlist/ }).click();
  await page.getByRole('button', { name: 'Plan your tour' }).click();
  await page.waitForURL('**/plan');
  await clickPlan(page, 'plan-editor', 330, 120);
  await page.getByLabel('Question text').fill('Is the living room quiet at night?');
  await page.getByRole('button', { name: 'Add request' }).click();
  const saved = await state(page);
  await findAPlace(page).click();
  await search(page, 'apartments near penn', 'enter');
  await page.getByTestId('view-apartment').click();
  await page.getByTestId('fictional-listing').waitFor();
  const after = await state(page);
  check('searching and reopening keeps the plan, chosen time, shortlist and tours', JSON.stringify(after) === JSON.stringify(saved));
  check('the apartment still offers the tour in progress', (await page.getByRole('button', { name: /Plan your tour|View your plan/ }).count()) === 1 && /Sun 15/.test(await text(page.locator('.slot.toggled'))));
  await page.getByRole('button', { name: 'Plan your tour' }).click();
  await page.waitForURL('**/plan');
  check('the plan still has the question', await appears(page.getByTestId('plan-editor').locator('xpath=ancestor::main').getByText('Is the living room quiet at night?')));

  // ── layouts at both laptop sizes ──
  for (const [w, h] of [[1280, 800], [1440, 900]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const q of [null, 'Penn', 'New York']) {
      await page.goto(BASE + (q ? `/search?q=${encodeURIComponent(q)}` : '/search'));
      await page.getByTestId('search-form').waitFor();
      const r = await page.evaluate(() => {
        const bar = document.querySelector('.demo-bar').getBoundingClientRect().top;
        const bad = [];
        if (document.documentElement.scrollWidth > innerWidth) bad.push('sideways scroll');
        for (const el of document.querySelectorAll('main button, main input, main .chip, main h1, main h2')) {
          el.scrollIntoView({ block: 'nearest' });
          const b = el.getBoundingClientRect();
          if (b.bottom > bar + 1 && b.top < bar) bad.push('under demo strip: ' + el.textContent.trim().slice(0, 20));
          if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).whiteSpace === 'nowrap') bad.push('clipped: ' + el.textContent.trim().slice(0, 20));
        }
        return bad;
      });
      check(`${w}×${h} ${q ?? 'empty'}: no overflow, clipping or controls under the demo strip`, r.length === 0, r.join(', '));
      if (q === 'Penn') await page.screenshot({ path: `${__dirname}/shots/search-${w}.png` }).catch(() => {});
    }
  }

  check('no uncaught page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('CRASH', e); process.exit(2); });
