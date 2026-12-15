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

function findChrome() {
  for (const p of [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ]) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('No Chrome/Edge found');
}

function findFfmpeg() {
  const bundled = path.join(root, 'node_modules', '@remotion', 'compositor-win32-x64-msvc', 'ffmpeg.exe');
  return fs.existsSync(bundled) ? bundled : 'ffmpeg';
}

async function main() {
  const timeline = JSON.parse(fs.readFileSync(path.join(root, 'src', 'timeline.json'), 'utf8'));
  const targetDur = timeline.scenes.find((s) => s.id === 'scene-06-ai')?.durationSec ?? 8.9;

  const tmpDir = path.join(root, 'assets', 'raw-clips', 'scene-06-ai-v2');
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(tmpDir, { recursive: true });

  const browser = await chromium.launch({
    executablePath: findChrome(),
    headless: true,
    args: ['--disable-gpu-sandbox', '--enable-webgl', '--force-color-profile=srgb'],
  });

  let webmPath;
  let tStartSec = 0;
  let tClickSec = 0;
  let tReplySec = 0;
  let tEndSec = 0;

  try {
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 1,
      recordVideo: { dir: tmpDir, size: RECORD_SIZE },
    });
    const page = await context.newPage();
    const t0 = Date.now();

    await page.goto(APP_URL, { waitUntil: 'networkidle' });
    await page.locator('[aria-label="Skip intro"]').click().catch(() => {});
    await page.locator('[role="tab"][aria-label="Overview"]').waitFor({ state: 'visible', timeout: 20_000 });
    await page.waitForTimeout(450);

    const prev = page.getByText('Preview daytime', { exact: false });
    if (await prev.isVisible().catch(() => false)) {
      await prev.click();
      await page.waitForTimeout(500);
    }

    await page.locator('[role="tab"][aria-label="Crowd AI"]').click();
    await page.waitForTimeout(700);
    await page.addStyleTag({
      content: '::-webkit-scrollbar { display: none !important; } * { scrollbar-width: none !important; }',
    }).catch(() => {});

    tStartSec = (Date.now() - t0) / 1000;
    await page.waitForTimeout(1050);

    tClickSec = (Date.now() - t0) / 1000;
    await page.getByText('Quietest spot', { exact: false }).first().click();

    const planBtn = page.getByText('Plan', { exact: true }).first();
    await planBtn.waitFor({ state: 'visible', timeout: 18_000 });
    tReplySec = (Date.now() - t0) / 1000;

    // Hold cleanly on the live AI reply + interactive area card
    await page.waitForTimeout(2600);
    await planBtn.click();
    // Hold cleanly on "Planned" state
    await page.waitForTimeout(3000);
    tEndSec = (Date.now() - t0) / 1000;

    const video = page.video();
    await context.close();
    webmPath = await video.path();
  } finally {
    await browser.close();
  }

  const thinkingSec = tReplySec - tClickSec;
  console.log(
    `Timing: start=${tStartSec.toFixed(2)}s click=${tClickSec.toFixed(2)}s reply=${tReplySec.toFixed(2)}s (thinking=${thinkingSec.toFixed(2)}s) end=${tEndSec.toFixed(2)}s`,
  );

  const ffmpeg = findFfmpeg();
  const outMp4 = path.join(root, 'public', 'clips', 'scene-06-ai.mp4');

  // Keep 1.2s of natural "Thinking..." pause, jump smoothly right to the live reply reveal!
  const seg1End = Math.min(tReplySec, tClickSec + 1.2);
  const seg2Start = Math.max(seg1End, tReplySec - 0.15);
  const clipDur = (targetDur + 0.5).toFixed(2);

  if (thinkingSec > 1.8) {
    const filter = `[0:v]trim=start=${tStartSec.toFixed(3)}:end=${seg1End.toFixed(3)},setpts=PTS-STARTPTS[v1];[0:v]trim=start=${seg2Start.toFixed(3)}:end=${tEndSec.toFixed(3)},setpts=PTS-STARTPTS[v2];[v1][v2]concat=n=2:v=1:a=0,scale=780:1688:flags=lanczos,fps=60[v]`;
    execFileSync(
      ffmpeg,
      [
        '-y',
        '-i',
        webmPath,
        '-filter_complex',
        filter,
        '-map',
        '[v]',
        '-t',
        clipDur,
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
  } else {
    execFileSync(
      ffmpeg,
      [
        '-y',
        '-ss',
        tStartSec.toFixed(3),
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
  }

  console.log(`[recaptured] scene-06-ai -> ${outMp4} (${(fs.statSync(outMp4).size / 1024).toFixed(0)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
