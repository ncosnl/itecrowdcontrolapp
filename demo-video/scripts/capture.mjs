import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const APP_URL = 'http://localhost:8081';
const VIEWPORT = { width: 390, height: 844 };
const RECORD_SIZE = { width: 390, height: 844 };

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];

function findChrome() {
  for (const p of CHROME_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Could not find Chrome or Edge executable.');
}

function findFfmpeg() {
  const bundled = path.join(
    root,
    'node_modules',
    '@remotion',
    'compositor-win32-x64-msvc',
    'ffmpeg.exe',
  );
  return fs.existsSync(bundled) ? bundled : 'ffmpeg';
}

async function waitForServer(url, timeoutMs = 90_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Wait for Metro boot
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Server at ${url} did not become ready within ${timeoutMs}ms`);
}

async function smoothScroll(page, deltaY, steps = 28, intervalMs = 28) {
  const perStep = deltaY / steps;
  await page.mouse.move(195, 420);
  for (let i = 0; i < steps; i++) {
    // Ease in-out curve for natural thumb scroll feel
    const t = i / steps;
    const weight = 0.5 + Math.sin(t * Math.PI);
    await page.mouse.wheel(0, perStep * weight * 0.88);
    await page.waitForTimeout(intervalMs);
  }
}

async function safeClick(page, locator, pauseAfter = 650) {
  try {
    await locator.first().waitFor({ state: 'visible', timeout: 5000 });
    await locator.first().click({ timeout: 5000 });
    await page.waitForTimeout(pauseAfter);
    return true;
  } catch (err) {
    console.warn(`  [warn] Could not click locator: ${err.message?.split('\n')[0]}`);
    return false;
  }
}

async function waitPastIntroAndSetDaytime(page) {
  await page.goto(APP_URL, { waitUntil: 'networkidle' });
  // Wait for either Skip intro or Overview tab to appear
  await page.waitForTimeout(400);
  const skipBtn = page.locator('[aria-label="Skip intro"]');
  if (await skipBtn.isVisible().catch(() => false)) {
    await skipBtn.click().catch(() => {});
  }
  await page.locator('[role="tab"][aria-label="Overview"]').waitFor({ state: 'visible', timeout: 25_000 });
  await page.waitForTimeout(600);

  // If SM City Batangas is currently closed (outside 10 AM - 9 PM Manila), activate 2 PM daytime preview
  const previewBtn = page.getByText('Preview daytime', { exact: false });
  if (await previewBtn.isVisible().catch(() => false)) {
    console.log('  Mall is currently closed — activating 2 PM daytime preview...');
    await previewBtn.click();
    await page.waitForTimeout(600);
  }
}

async function recordScene(browser, sceneId, targetDurationSec, actionsFn, opts = {}) {
  const tmpDir = path.join(root, 'assets', 'raw-clips', sceneId);
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(tmpDir, { recursive: true });

  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    recordVideo: {
      dir: tmpDir,
      size: RECORD_SIZE,
    },
  });

  const page = await context.newPage();
  // Keep scrollbars invisible for authentic mobile app feel
  await page.addStyleTag({
    content: `
      ::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
      * { scrollbar-width: none !important; }
    `,
  }).catch(() => {});

  const recordStartMs = Date.now();
  await waitPastIntroAndSetDaytime(page);

  await page.addStyleTag({
    content: `
      ::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
      * { scrollbar-width: none !important; }
    `,
  }).catch(() => {});

  if (opts.preSetup) {
    await opts.preSetup(page);
  }

  // Mark exact trim start AFTER setup so the normalized clip starts right on the clean target screen
  const actionStartMs = Date.now();
  const trimStartSec = Math.max(0, (actionStartMs - recordStartMs) / 1000);

  await actionsFn(page);

  // Ensure recorded action lasts at least targetDurationSec + 0.8s buffer
  const elapsedActionSec = (Date.now() - actionStartMs) / 1000;
  const remainingMs = Math.max(400, (targetDurationSec + 0.8 - elapsedActionSec) * 1000);
  await page.waitForTimeout(remainingMs);

  const video = page.video();
  await context.close();
  const webmPath = await video.path();

  const ffmpeg = findFfmpeg();
  const outMp4 = path.join(root, 'public', 'clips', `${sceneId}.mp4`);
  fs.mkdirSync(path.dirname(outMp4), { recursive: true });

  const clipDur = (targetDurationSec + 0.5).toFixed(2);
  execFileSync(
    ffmpeg,
    [
      '-y',
      '-ss',
      trimStartSec.toFixed(3),
      '-i',
      webmPath,
      '-t',
      clipDur,
      '-r',
      '60',
      '-vf',
      'scale=780:1688:flags=lanczos',
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      '16',
      '-pix_fmt',
      'yuv420p',
      '-an',
      outMp4,
    ],
    { stdio: 'pipe' },
  );

  const stats = fs.statSync(outMp4);
  console.log(
    `[captured] ${sceneId} -> ${outMp4} (${(stats.size / 1024).toFixed(0)} KB, trimmed from ${trimStartSec.toFixed(2)}s, dur=${clipDur}s)`,
  );
}

async function main() {
  console.log(`Waiting for Expo web preview at ${APP_URL}...`);
  await waitForServer(APP_URL);
  console.log('Expo web preview is ready.');

  const timelinePath = path.join(root, 'src', 'timeline.json');
  const timeline = JSON.parse(fs.readFileSync(timelinePath, 'utf8'));
  const durOf = (id, fallback) =>
    timeline.scenes.find((s) => s.id === id)?.durationSec ?? fallback;

  const executablePath = findChrome();
  console.log(`Launching browser: ${executablePath}`);
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--disable-gpu-sandbox', '--enable-webgl', '--force-color-profile=srgb'],
  });

  try {
    // Scene 2: Live Overview & Theme Toggle (~9.7s)
    await recordScene(
      browser,
      'scene-02-overview',
      durOf('scene-02-overview', 9.7),
      async (page) => {
        await page.waitForTimeout(1200);
        await smoothScroll(page, 400, 22, 26);
        await page.waitForTimeout(1100);
        await smoothScroll(page, -400, 20, 24);
        await page.waitForTimeout(800);
        // Smooth toggle to Dark Mode to show Liquid Glass adaptability
        await safeClick(page, page.locator('[aria-label="Switch to dark mode"]'), 1400);
        await smoothScroll(page, 240, 18, 26);
        await page.waitForTimeout(1000);
      },
    );

    // Scene 3: Smart Visit Planner (~8.1s)
    await recordScene(
      browser,
      'scene-03-planner',
      durOf('scene-03-planner', 8.1),
      async (page) => {
        await page.waitForTimeout(850);
        // Pick Departure Hour 2P
        await safeClick(page, page.getByText('2P', { exact: true }), 650);
        // Scroll down to Choose Stops & add Cyberzone
        await smoothScroll(page, 560, 20, 24);
        await page.waitForTimeout(450);
        await safeClick(page, page.getByText('Cyberzone', { exact: true }), 800);
        // Scroll back up to show updated Smart Order savings & timeline
        await smoothScroll(page, -560, 20, 24);
        await page.waitForTimeout(1100);
        // Toggle Wknd -> Today to show live queue recalculation
        await safeClick(page, page.getByText('Wknd', { exact: true }), 850);
        await safeClick(page, page.getByText('Today', { exact: true }), 700);
        // Tap View Route on Map at the finale of Scene 3
        await safeClick(page, page.getByText('View Route on Map', { exact: false }), 700);
      },
      {
        preSetup: async (page) => {
          await safeClick(page, page.locator('[role="tab"][aria-label="Planner"]'), 700);
        },
      },
    );

    // Scene 4: Interactive Floor Map (G/F, 2/F, Heatmap, Time Travel, 1-Tap Check-In) (~9.0s)
    await recordScene(
      browser,
      'scene-04-floormap',
      durOf('scene-04-floormap', 9.0),
      async (page) => {
        await page.waitForTimeout(950);
        // Switch to 2/F to show Cyberzone, Cinema, Storyland
        await safeClick(page, page.getByText('2/F', { exact: true }), 1000);
        // Switch back to G/F where the numbered route runs
        await safeClick(page, page.getByText('G/F', { exact: true }), 800);
        // Open Time Travel scrubber and jump to 5P then 2P
        await safeClick(page, page.locator('[aria-label="Toggle time travel scrubber"]'), 850);
        await safeClick(page, page.getByText('5P', { exact: true }), 950);
        await safeClick(page, page.getByText('2P', { exact: true }), 700);
        // Close Time Travel scrubber
        await safeClick(page, page.locator('[aria-label="Toggle time travel scrubber"]'), 550);
        // Expand bottom pull-up sheet & tap 1-tap "Quiet" crowd check-in
        await safeClick(page, page.locator('[aria-label="Expand zone details"]'), 900);
        await safeClick(page, page.getByText('Quiet', { exact: true }), 1100);
      },
      {
        preSetup: async (page) => {
          // Ensure dark mode + 3 stops route is loaded on Floor Map for dramatic heatmap visuals
          await safeClick(page, page.locator('[aria-label="Switch to dark mode"]'), 400);
          await safeClick(page, page.locator('[role="tab"][aria-label="Floor Map"]'), 900);
        },
      },
    );

    // Scene 5: Forecast & Area Detail (~10.4s)
    await recordScene(
      browser,
      'scene-05-forecast',
      durOf('scene-05-forecast', 10.4),
      async (page) => {
        await page.waitForTimeout(1150);
        await smoothScroll(page, 460, 22, 26);
        await page.waitForTimeout(1100);
        // Tap a Smart Swap or Food Court row to open Area Detail
        const clickedArea = await safeClick(
          page,
          page.locator('[aria-label^="Swap "]'),
          1000,
        );
        if (!clickedArea) {
          await safeClick(page, page.getByText('Food Court', { exact: false }), 1000);
        }
        await smoothScroll(page, 440, 22, 26);
        await page.waitForTimeout(900);
        // Tap an hourly bar to show live tooltip
        await safeClick(page, page.locator('[aria-label^="4P:"]'), 1100);
        await smoothScroll(page, 250, 18, 26);
        await page.waitForTimeout(1000);
      },
      {
        preSetup: async (page) => {
          await safeClick(page, page.locator('[role="tab"][aria-label="Forecast"]'), 800);
        },
      },
    );

    // Scene 6: Live Crowd AI Assistant (~8.9s)
    await recordScene(
      browser,
      'scene-06-ai',
      durOf('scene-06-ai', 8.9),
      async (page) => {
        await page.waitForTimeout(750);
        // Tap "Quietest spot" starter card
        await safeClick(page, page.getByText('Quietest spot', { exact: false }), 450);
        // Wait for live AI response & interactive Plan button (up to 5.5s)
        const planBtn = page.getByText('Plan', { exact: true });
        try {
          await planBtn.first().waitFor({ state: 'visible', timeout: 5500 });
          await page.waitForTimeout(700);
          await planBtn.first().click();
          await page.waitForTimeout(1200);
        } catch {
          console.warn('  [warn] AI reply took longer or did not emit Plan card; holding view cleanly.');
          await page.waitForTimeout(1500);
        }
      },
      {
        preSetup: async (page) => {
          await safeClick(page, page.locator('[role="tab"][aria-label="Crowd AI"]'), 800);
        },
      },
    );
  } finally {
    await browser.close();
  }

  console.log('All 5 app screen clips captured and normalized cleanly!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
