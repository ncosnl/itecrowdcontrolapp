import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

export function findRemotionBin(binName) {
  const candidates = [
    path.join(root, 'node_modules', '@remotion', 'compositor-win32-x64-msvc', `${binName}.exe`),
    path.join(root, 'node_modules', '@remotion', 'compositor-win32-x64-msvc', binName),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return binName;
}

function getAudioDurationSec(ffprobePath, filePath) {
  const out = execFileSync(
    ffprobePath,
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ],
    { encoding: 'utf8' },
  ).trim();
  const val = parseFloat(out);
  if (!Number.isFinite(val) || val <= 0) {
    throw new Error(`Invalid duration from ffprobe for ${filePath}: "${out}"`);
  }
  return val;
}

function fallbackCaptions(text, durationSec) {
  const words = text.trim().split(/\s+/);
  const chunks = [];
  let buf = [];
  for (const w of words) {
    buf.push(w);
    if (buf.length >= 8 || (/[.,?!—]$/.test(w) && buf.length >= 4)) {
      chunks.push(buf.join(' '));
      buf = [];
    }
  }
  if (buf.length) chunks.push(buf.join(' '));
  const totalChars = chunks.reduce((s, c) => s + c.length, 0) || 1;
  let cursor = 0.08;
  const usable = Math.max(0.5, durationSec - 0.14);
  return chunks.map((chunk) => {
    const seg = (chunk.length / totalChars) * usable;
    const startSec = Number(cursor.toFixed(3));
    const endSec = Number((cursor + seg).toFixed(3));
    cursor += seg;
    return { startSec, endSec, text: chunk };
  });
}

const FPS = 60;
const TRANSITION_FRAMES = 24; // 0.4s crisp spring/fade overlap between scenes

const SCENE_UI = {
  'scene-01-intro': {
    layout: 'hero-intro',
    clipFile: null,
    badge: 'LIVE CROWD INTELLIGENCE',
    bullets: ['Real-time capacity pulse', 'Smart queue route planner', 'Interactive G/F & 2/F maps'],
    chips: ['SM City Batangas', 'Android · iOS · Web'],
  },
  'scene-02-overview': {
    layout: 'phone-left',
    clipFile: 'clips/scene-02-overview.mp4',
    badge: 'OVERVIEW DASHBOARD',
    bullets: [
      'Instant mall-wide capacity gauge & crowd verdict',
      'Quietest vs. busiest wings highlighted live',
      'Seamless Light & Dark Liquid Glass themes',
    ],
    chips: ['Live Mall Pulse', 'Light & Dark Glass'],
  },
  'scene-03-planner': {
    layout: 'phone-right',
    clipFile: 'clips/scene-03-planner.mp4',
    badge: 'SMART VISIT PLANNER',
    bullets: [
      'Pick up to 5 stops and your departure hour',
      'Smart Order minimizes total queue wait time',
      'Jump straight into your numbered map route',
    ],
    chips: ['Smart Order · Saves Queue Time', 'Arrival Timeline'],
  },
  'scene-04-floormap': {
    layout: 'phone-left',
    clipFile: 'clips/scene-04-floormap.mp4',
    badge: 'INTERACTIVE FLOOR MAP',
    bullets: [
      'Full G/F & 2/F directories with live wait pins',
      'Radial crowd heatmap + dashed route overlay',
      'Time Travel scrubber & 1-tap shopper check-ins',
    ],
    chips: ['Live G/F & 2/F Heatmap', '1-Tap Community Check-In'],
  },
  'scene-05-forecast': {
    layout: 'phone-right',
    clipFile: 'clips/scene-05-forecast.mp4',
    badge: 'FORECAST & AREA DETAIL',
    bullets: [
      'Morning, Midday & Evening best-window outlook',
      'Smart Swaps trade busy hotspots for calm spots',
      'Tap any area for hourly bars & 6-hour trajectory',
    ],
    chips: ['Smart Hotspot Swaps', 'Hourly Crowd Curve'],
  },
  'scene-06-ai': {
    layout: 'phone-left',
    clipFile: 'clips/scene-06-ai.mp4',
    badge: 'CROWD AI ASSISTANT',
    bullets: [
      'Ask in plain English for live recommendations',
      'Grounded in real wait times & crowd trajectories',
      'Add suggested spots straight to your Visit Plan',
    ],
    chips: ['Live Crowd AI', '1-Tap + Plan Cards'],
  },
  'scene-07-outro': {
    layout: 'hero-outro',
    clipFile: null,
    badge: 'SM CITY BATANGAS',
    bullets: ['Android APK', 'iOS', 'Web'],
    chips: ['Know Before You Go'],
  },
};

function main() {
  const ffprobe = findRemotionBin('ffprobe');
  const cuesPath = path.join(root, 'assets', 'audio', 'cues.json');
  const cuesData = JSON.parse(fs.readFileSync(cuesPath, 'utf8'));

  let timelineCursorSec = 0;
  const scenes = cuesData.scenes.map((scene, idx) => {
    const audioPath = path.join(root, 'public', scene.audioFile);
    const audioDurationSec = getAudioDurationSec(ffprobe, audioPath);
    const padBeforeSec = idx === 0 ? 0.45 : 0.25;
    const padAfterSec = scene.paddingSec ?? 0.55;
    const overlapCompensationSec = idx < cuesData.scenes.length - 1 ? TRANSITION_FRAMES / FPS : 0;
    const durationSec = Number(
      (padBeforeSec + audioDurationSec + padAfterSec + overlapCompensationSec).toFixed(3),
    );
    const durationInFrames = Math.ceil(durationSec * FPS);

    const rawCaptions =
      scene.captions && scene.captions.length > 0
        ? scene.captions
        : fallbackCaptions(scene.text, audioDurationSec);

    const shiftedCaptions = rawCaptions.map((c) => ({
      startFrame: Math.max(0, Math.round((c.startSec + padBeforeSec) * FPS)),
      endFrame: Math.min(durationInFrames - 4, Math.round((c.endSec + padBeforeSec + 0.12) * FPS)),
      text: c.text,
    }));

    const startInVideoSec = Number(timelineCursorSec.toFixed(2));
    timelineCursorSec += durationInFrames / FPS - overlapCompensationSec;

    const uiMeta = SCENE_UI[scene.id] ?? {};
    let clipPlaybackRate = 1;
    if (uiMeta.clipFile) {
      const clipPath = path.join(root, 'public', uiMeta.clipFile);
      if (fs.existsSync(clipPath)) {
        const clipDur = getAudioDurationSec(ffprobe, clipPath);
        const sceneDur = durationInFrames / FPS;
        if (clipDur < sceneDur) {
          // Gently ease playback rate down (never below 0.8x) so phone motion stays alive to the final frame
          clipPlaybackRate = Number(Math.max(0.8, (clipDur - 0.08) / sceneDur).toFixed(3));
        }
      }
    }

    return {
      ...scene,
      ...uiMeta,
      clipPlaybackRate,
      audioDurationSec: Number(audioDurationSec.toFixed(3)),
      audioDelayFrames: Math.round(padBeforeSec * FPS),
      durationSec: Number((durationInFrames / FPS).toFixed(3)),
      durationInFrames,
      startInVideoSec,
      captions: shiftedCaptions,
    };
  });

  const totalDurationInFrames =
    scenes.reduce((sum, s) => sum + s.durationInFrames, 0) -
    Math.max(0, scenes.length - 1) * TRANSITION_FRAMES;

  const timeline = {
    fps: FPS,
    width: 1920,
    height: 1080,
    transitionFrames: TRANSITION_FRAMES,
    totalDurationInFrames,
    totalDurationSec: Number((totalDurationInFrames / FPS).toFixed(2)),
    voice: cuesData.voice,
    rate: cuesData.rate,
    scenes,
  };

  const outPath = path.join(root, 'src', 'timeline.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(timeline, null, 2));
  console.log(
    `Built timeline.json: ${scenes.length} scenes, ${totalDurationInFrames} frames (${timeline.totalDurationSec}s @ ${FPS}fps)`,
  );
  for (const s of scenes) {
    console.log(
      `  ${s.id}: start=${s.startInVideoSec}s vo=${s.audioDurationSec}s scene=${s.durationSec}s (${s.durationInFrames}f)`,
    );
  }
}

main();
