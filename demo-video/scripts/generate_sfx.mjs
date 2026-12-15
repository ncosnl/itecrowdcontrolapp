import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const SR = 48000;

function writeStereoWav(outPath, left, right) {
  const numSamples = left.length;
  const numChannels = 2;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = SR * blockAlign;
  const dataSize = numSamples * blockAlign;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(numChannels, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(byteRate, 28);
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-0.98, Math.min(0.98, left[i]));
    const r = Math.max(-0.98, Math.min(0.98, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), offset);
    buf.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, buf);
}

/** 1. Warm crystalline Dmaj9 intro shimmer chime */
function makeIntroChime(outPath) {
  const dur = 1.65;
  const n = Math.floor(SR * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const notes = [
    { f: 293.66, delay: 0.0, amp: 0.24, decay: 2.2, pan: 0.45 },  // D4
    { f: 440.0, delay: 0.04, amp: 0.22, decay: 2.4, pan: 0.55 },  // A4
    { f: 554.37, delay: 0.09, amp: 0.18, decay: 2.6, pan: 0.38 }, // C#5
    { f: 739.99, delay: 0.14, amp: 0.15, decay: 2.9, pan: 0.62 }, // F#5
    { f: 880.0, delay: 0.20, amp: 0.11, decay: 3.2, pan: 0.50 },  // A5
  ];
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let sL = 0;
    let sR = 0;
    for (const note of notes) {
      const lt = t - note.delay;
      if (lt <= 0) continue;
      const env = (1 - Math.exp(-lt * 55)) * Math.exp(-lt * note.decay);
      const tone =
        Math.sin(2 * Math.PI * note.f * lt) +
        0.22 * Math.sin(2 * Math.PI * note.f * 2.0 * lt) * Math.exp(-lt * 5);
      const val = tone * env * note.amp;
      sL += val * (1 - note.pan * 0.5);
      sR += val * (0.5 + note.pan * 0.5);
    }
    const tailFade = Math.min(1, (dur - t) / 0.18);
    L[i] = sL * tailFade;
    R[i] = sR * tailFade;
  }
  writeStereoWav(outPath, L, R);
}

/** 2. Silky filtered stereo transition whoosh */
function makeWhoosh(outPath) {
  const dur = 0.46;
  const n = Math.floor(SR * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  // Deterministic PRNG for clean repeatable noise shaping
  let seed = 133742;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  let lpL = 0;
  let lpR = 0;
  let hpL = 0;
  let hpR = 0;
  let prevL = 0;
  let prevR = 0;

  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const u = t / dur;
    // Smooth bell envelope peaking at 45%
    const env = Math.sin(Math.PI * Math.pow(u, 0.85)) ** 1.6;
    // Resonant low-pass sweep: 240Hz -> 1900Hz -> 280Hz
    const fc = 240 + 1660 * Math.sin(Math.PI * u);
    const alpha = Math.min(0.65, (2 * Math.PI * fc) / (SR + 2 * Math.PI * fc));

    const wL = nextRand();
    const wR = 0.72 * wL + 0.28 * nextRand();

    lpL += alpha * (wL - lpL);
    lpR += alpha * (wR - lpR);
    // Gentle 140Hz high-pass to eliminate mud
    const hpAlpha = 0.982;
    hpL = hpAlpha * (hpL + lpL - prevL);
    hpR = hpAlpha * (hpR + lpR - prevR);
    prevL = lpL;
    prevR = lpR;

    // Subtle soft airy sub-swell
    const subFreq = 68 + 42 * Math.sin(Math.PI * u);
    const sub = 0.14 * Math.sin(2 * Math.PI * subFreq * t) * env;

    // Gentle stereo sweep left -> right
    const pan = 0.32 + 0.36 * u;
    L[i] = (hpL * 0.78 * (1 - pan * 0.45) + sub) * env;
    R[i] = (hpR * 0.78 * (0.55 + pan * 0.45) + sub) * env;
  }
  writeStereoWav(outPath, L, R);
}

/** 3. Crisp glassy pop for staggered bullet cards & chips */
function makeCardPop(outPath) {
  const dur = 0.14;
  const n = Math.floor(SR * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const freq = 540 + 360 * (1 - Math.exp(-t * 95));
    phase += (2 * Math.PI * freq) / SR;
    const env = (1 - Math.exp(-t * 480)) * Math.exp(-t * 42);
    const sig = (0.78 * Math.sin(phase) + 0.22 * Math.sin(phase * 2.0)) * env * 0.65;
    L[i] = sig;
    R[i] = sig;
  }
  writeStereoWav(outPath, L, R);
}

/** 4. Clean tactile Apple-style UI tap */
function makeUiTap(outPath) {
  const dur = 0.085;
  const n = Math.floor(SR * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const attack = 1 - Math.exp(-t * 950);
    const body = Math.sin(2 * Math.PI * 290 * t) * Math.exp(-t * 78) * 0.48;
    const click = Math.sin(2 * Math.PI * 1240 * t) * Math.exp(-t * 140) * 0.36;
    const air = Math.sin(2 * Math.PI * 2480 * t) * Math.exp(-t * 210) * 0.14;
    const sig = (body + click + air) * attack * 0.85;
    L[i] = sig;
    R[i] = sig;
  }
  writeStereoWav(outPath, L, R);
}

/** 5. Warm resolving Dmaj9 outro chime bloom */
function makeOutroResolve(outPath) {
  const dur = 2.3;
  const n = Math.floor(SR * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const chord = [
    { f: 146.83, delay: 0.0, amp: 0.22, decay: 1.35, pan: 0.50 }, // D3
    { f: 220.0, delay: 0.02, amp: 0.18, decay: 1.45, pan: 0.42 }, // A3
    { f: 293.66, delay: 0.05, amp: 0.20, decay: 1.55, pan: 0.58 }, // D4
    { f: 369.99, delay: 0.08, amp: 0.17, decay: 1.65, pan: 0.35 }, // F#4
    { f: 440.0, delay: 0.12, amp: 0.15, decay: 1.80, pan: 0.65 }, // A4
    { f: 659.25, delay: 0.16, amp: 0.12, decay: 2.00, pan: 0.50 }, // E5
  ];
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let sL = 0;
    let sR = 0;
    for (const note of chord) {
      const lt = t - note.delay;
      if (lt <= 0) continue;
      const env = (1 - Math.exp(-lt * 24)) * Math.exp(-lt * note.decay);
      const val =
        (Math.sin(2 * Math.PI * note.f * lt) +
          0.18 * Math.sin(2 * Math.PI * note.f * 2 * lt) * Math.exp(-lt * 3.5)) *
        env *
        note.amp;
      sL += val * (1 - note.pan * 0.4);
      sR += val * (0.6 + note.pan * 0.4);
    }
    const tailFade = Math.min(1, (dur - t) / 0.28);
    L[i] = sL * tailFade;
    R[i] = sR * tailFade;
  }
  writeStereoWav(outPath, L, R);
}

function buildSfxCueSheet(timeline) {
  const fps = timeline.fps;
  const tfSec = timeline.transitionFrames / fps;
  const cues = [];
  const add = (sec, file, volume, label) => {
    const clampedSec = Math.max(0, Number(sec.toFixed(3)));
    cues.push({
      sec: clampedSec,
      frame: Math.round(clampedSec * fps),
      file: `audio/sfx/${file}`,
      volume,
      label,
    });
  };

  for (let idx = 0; idx < timeline.scenes.length; idx++) {
    const s = timeline.scenes[idx];
    const start = s.startInVideoSec;

    // Scene transition whoosh entering scenes 2..7
    if (idx > 0) {
      add(start - tfSec * 0.45, 'whoosh.wav', 0.22, `transition-to-${s.id}`);
    }

    if (s.id === 'scene-01-intro') {
      add(start + 0.10, 'intro-chime.wav', 0.36, 'intro-logo-reveal');
      add(start + 0.42, 'card-pop.wav', 0.13, 'intro-feature-pills');
    } else if (s.id === 'scene-02-overview') {
      add(start + 0.24, 'card-pop.wav', 0.12, 'overview-bullet-1');
      add(start + 0.40, 'card-pop.wav', 0.10, 'overview-bullet-2');
      add(start + 0.56, 'card-pop.wav', 0.10, 'overview-bullet-3');
      add(start + 4.55, 'ui-tap.wav', 0.20, 'overview-dark-mode-tap');
    } else if (s.id === 'scene-03-planner') {
      add(start + 0.24, 'card-pop.wav', 0.12, 'planner-bullet-1');
      add(start + 0.40, 'card-pop.wav', 0.10, 'planner-bullet-2');
      add(start + 0.85, 'ui-tap.wav', 0.19, 'planner-hour-2p-tap');
      add(start + 2.90, 'ui-tap.wav', 0.22, 'planner-add-cyberzone');
      add(start + 6.20, 'ui-tap.wav', 0.18, 'planner-toggle-wknd');
    } else if (s.id === 'scene-04-floormap') {
      add(start + 0.24, 'card-pop.wav', 0.12, 'floormap-bullet-1');
      add(start + 0.40, 'card-pop.wav', 0.10, 'floormap-bullet-2');
      add(start + 0.95, 'ui-tap.wav', 0.19, 'floormap-2f-switch');
      add(start + 2.80, 'ui-tap.wav', 0.19, 'floormap-time-travel');
      add(start + 6.95, 'card-pop.wav', 0.17, 'floormap-checkin-logged');
    } else if (s.id === 'scene-05-forecast') {
      add(start + 0.24, 'card-pop.wav', 0.12, 'forecast-bullet-1');
      add(start + 0.40, 'card-pop.wav', 0.10, 'forecast-bullet-2');
      add(start + 3.25, 'ui-tap.wav', 0.19, 'forecast-open-area');
      add(start + 5.90, 'ui-tap.wav', 0.19, 'forecast-bar-tooltip');
    } else if (s.id === 'scene-06-ai') {
      add(start + 0.24, 'card-pop.wav', 0.12, 'ai-bullet-1');
      add(start + 1.05, 'ui-tap.wav', 0.20, 'ai-starter-tap');
      add(start + 2.45, 'card-pop.wav', 0.18, 'ai-reply-card-pop');
      add(start + 5.05, 'ui-tap.wav', 0.22, 'ai-add-plan-tap');
    } else if (s.id === 'scene-07-outro') {
      add(start + 0.10, 'outro-resolve.wav', 0.36, 'outro-chord-resolve');
    }
  }

  return cues.sort((a, b) => a.sec - b.sec);
}

function main() {
  const sfxDir = path.join(root, 'public', 'audio', 'sfx');
  fs.mkdirSync(sfxDir, { recursive: true });

  makeIntroChime(path.join(sfxDir, 'intro-chime.wav'));
  makeWhoosh(path.join(sfxDir, 'whoosh.wav'));
  makeCardPop(path.join(sfxDir, 'card-pop.wav'));
  makeUiTap(path.join(sfxDir, 'ui-tap.wav'));
  makeOutroResolve(path.join(sfxDir, 'outro-resolve.wav'));

  const timeline = JSON.parse(fs.readFileSync(path.join(root, 'src', 'timeline.json'), 'utf8'));
  const cues = buildSfxCueSheet(timeline);

  const cuesOut = path.join(root, 'src', 'sfxCues.json');
  fs.writeFileSync(cuesOut, JSON.stringify({ cues }, null, 2));

  console.log(`Generated 5 SFX WAVs in ${sfxDir} and ${cues.length} synced cues in ${cuesOut}`);
}

main();
