import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = join(process.cwd(), 'e2e-screenshots');

function isoDaysAgo(days) {
  const d = new Date(Date.now() - days * 86_400_000);
  return d.toISOString().slice(0, 10);
}

function attachGuards(page) {
  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];

  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', err => {
    pageErrors.push(String(err));
  });
  page.on('response', res => {
    if (res.status() >= 400) {
      httpErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  return () => {
    expect(consoleErrors, `Console errors:\n${consoleErrors.join('\n')}`).toEqual([]);
    expect(pageErrors, `Uncaught page errors:\n${pageErrors.join('\n')}`).toEqual([]);
    expect(httpErrors, `HTTP >=400 responses:\n${httpErrors.join('\n')}`).toEqual([]);
  };
}

async function waitReady(page) {
  await page.waitForSelector('#page-title', { state: 'visible', timeout: 15_000 });
}

async function assertNoOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow on ${label}: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`,
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

async function assertNearViewportImagesLoaded(page, label) {
  const broken = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('img')].filter(img => {
      const rect = img.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.top < window.innerHeight * 1.4;
    });
    await Promise.all(imgs.map(img => (
      img.complete
        ? Promise.resolve()
        : new Promise(resolve => {
            const done = () => resolve();
            img.addEventListener('load', done, { once: true });
            img.addEventListener('error', done, { once: true });
            setTimeout(done, 5000);
          })
    )));
    return imgs
      .filter(img => !img.complete || img.naturalWidth === 0)
      .map(img => img.getAttribute('src'));
  });
  expect(broken, `Broken near-viewport images on ${label}`).toEqual([]);
}

async function saveShot(page, projectName, filename) {
  const dir = join(SCREENSHOT_DIR, projectName);
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, filename), fullPage: false });
}

async function seedSyntheticAccount(page, projectName, tag) {
  await page.goto('/#/welcome');
  await waitReady(page);
  const unique = `${projectName.replace(/[^a-z0-9]/gi, '')}-${tag}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const email = `pw-${unique}@lunara.test`;
  const today = isoDaysAgo(0);

  await page.evaluate(async ({ emailAddress, todayIso, p1Start, p1End, p2Start, p2End }) => {
    const post = (url, body, accountId = null) => fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(accountId ? { 'X-Lunara-Account': accountId } : {}),
      },
      body: JSON.stringify(body),
    }).then(async res => {
      if (!res.ok) throw new Error(`${url} failed (${res.status}): ${await res.text()}`);
      return res.json();
    });

    const reg = await post('/api/register', {
      email: emailAddress,
      name: 'Nara QA',
      password: 'LunaraMobileTest2026!',
    });
    const uid = reg.user.id;
    await post('/api/preferences', {
      name: 'Nara QA',
      tracking: 'both',
      goalMode: 'cycle',
      language: 'id',
      cycleLength: 28,
      periodLength: 5,
      complete: true,
      consent: true,
    }, uid);
    await post('/api/period', { start: p1Start, end: p1End }, uid);
    await post('/api/period', { start: p2Start, end: p2End }, uid);
    await post('/api/mood', { date: todayIso, mood: 'Calm', energy: 4, stress: 2 }, uid);
    await post('/api/sleep', { date: todayIso, minutes: 450, quality: 'Restful' }, uid);
    await post('/api/habits', { date: todayIso, waterGlasses: 6, tags: ['Workout'] }, uid);
    localStorage.setItem('lunara-language', 'id');
  }, {
    emailAddress: email,
    todayIso: today,
    p1Start: isoDaysAgo(38),
    p1End: isoDaysAgo(34),
    p2Start: isoDaysAgo(10),
    p2End: isoDaysAgo(6),
  });

  await page.goto(`/?s=${encodeURIComponent(unique)}#/home`);
  await waitReady(page);
  await expect(page.locator('#page-title')).toContainText('Selamat datang, Nara QA');
}

async function navigateHash(page, hash) {
  await page.evaluate(target => {
    location.hash = target;
  }, hash);
  await waitReady(page);
}

test.describe('LUNARA multi-device mobile matrix', () => {
  test('Indonesian login screen renders cleanly with zero overflow', async ({ page }, testInfo) => {
    const verifyClean = attachGuards(page);
    await page.goto('/#/login');
    await waitReady(page);

    const idBtn = page.locator('[data-action="set-language"][data-language="id"]');
    await idBtn.click();
    await expect(page.locator('#page-title')).toContainText('Selamat datang kembali');
    await expect(page.locator('button[type="submit"]')).toContainText('Masuk');

    await assertNoOverflow(page, `#/login (${testInfo.project.name})`);
    await assertNearViewportImagesLoaded(page, `#/login (${testInfo.project.name})`);
    await saveShot(page, testInfo.project.name, '01-login.png');
    verifyClean();
  });

  test('Core mobile routes render real data cleanly without overflow or broken assets', async ({ page }, testInfo) => {
    const verifyClean = attachGuards(page);
    await seedSyntheticAccount(page, testInfo.project.name, 'routes');

    // Cold-start initial estimate badge visible from cycleLength=28 + 2 periods
    await expect(page.locator('.cycle-estimate')).toContainText('Perkiraan awal');
    await assertNoOverflow(page, '#/home');
    await assertNearViewportImagesLoaded(page, '#/home');
    await saveShot(page, testInfo.project.name, '02-home.png');

    const routesToCheck = [
      { hash: '#/mood', shot: null },
      { hash: '#/cycle', shot: '03-cycle.png' },
      { hash: '#/insights', shot: '04-insights.png' },
      { hash: '#/companion', shot: null },
      { hash: '#/wellness', shot: '05-wellness.png' },
      { hash: '#/settings', shot: null },
      { hash: '#/privacy', shot: null },
    ];

    for (const item of routesToCheck) {
      await navigateHash(page, item.hash);
      await assertNoOverflow(page, `${item.hash} (${testInfo.project.name})`);
      await assertNearViewportImagesLoaded(page, `${item.hash} (${testInfo.project.name})`);
      if (item.shot) await saveShot(page, testInfo.project.name, item.shot);
    }

    // Confirm privacy page stays strictly Indonesian
    await expect(page.locator('main')).toContainText('Kembali ke pengaturan');
    await expect(page.locator('main')).toContainText('Unduh file JSON berisi detail akun');
    verifyClean();
  });

  test('Bottom sheets, Preferences popover, and Warm Night theme work within viewport', async ({ page }, testInfo) => {
    const verifyClean = attachGuards(page);
    await seedSyntheticAccount(page, testInfo.project.name, 'sheets');

    // Open Habits & Hydration bottom sheet
    await page.locator('[data-action="habits-dialog"]').click();
    const habitsDialog = page.locator('dialog[data-sheet="habits"]');
    await expect(habitsDialog).toBeVisible();
    await expect(habitsDialog).toContainText('Catat kebiasaan harian');
    await page.locator('[data-habits-water="8"]').click();
    await expect(page.locator('[data-habits-water="8"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(habitsDialog).toContainText('8 gelas');
    await assertNoOverflow(page, `habits-dialog (${testInfo.project.name})`);
    await saveShot(page, testInfo.project.name, '06-habits-sheet.png');
    await habitsDialog.locator('[data-action="close-dialog"]').click();
    await expect(habitsDialog).toBeHidden();

    // Open Sleep bottom sheet
    await page.locator('[data-action="sleep-dialog"]').click();
    const sleepDialog = page.locator('dialog[data-sheet="sleep"]');
    await expect(sleepDialog).toBeVisible();
    await assertNoOverflow(page, `sleep-dialog (${testInfo.project.name})`);
    await sleepDialog.locator('[data-action="close-dialog"]').click();
    await expect(sleepDialog).toBeHidden();

    // Open Preferences sheet and toggle Warm Night
    await page.locator('[data-action="toggle-preferences-sheet"]').click();
    const prefsSheet = page.locator('[data-prefs-sheet]');
    await expect(prefsSheet).toBeVisible();
    await prefsSheet.locator('[data-action="set-theme"][data-theme="night"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
    await page.keyboard.press('Escape');
    await expect(prefsSheet).toBeHidden();
    await assertNoOverflow(page, `home-night (${testInfo.project.name})`);
    await saveShot(page, testInfo.project.name, '07-home-night.png');

    verifyClean();
  });
});
