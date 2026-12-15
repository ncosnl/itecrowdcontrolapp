import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

/**
 * Generates a warm, ultra-subtle Apple-keynote-style ambient tech pad (stereo 48kHz WAV)
 * that sits comfortably beneath voiceover without competing with speech frequencies.
 */
function generateAmbientWav(durationSec = 72) {
  const sampleRate = 48000;
  const numChannels = 2;
  const numSamples = Math.floor(sampleRate * durationSec);
  const left = new Float32Array(numSamples);
  const right = new Float32Array(numSamples);

  // Warm emerald-lounge chord progression in Dmaj9 -> Bm9 -> Gmaj9 -> Asus4 (8s per bar)
  const chords = [
    [146.83, 220.0, 277.18, 329.63, 369.99], // Dmaj9 (D3 A3 C#4 E4 F#4)
    [123.47, 185.0, 220.0, 277.18, 293.66],  // Bm9 (B2 F#3 A3 C#4 D4)
    [98.0, 146.83, 185.0, 220.0, 246.94],    // Gmaj9 (G2 D3 F#3 A3 B3)
    [110.0, 164.81, 220.0, 246.94, 293.66],  // A9sus4 (A2 E3 A3 B3 D4)
  ];
  const barSec = 8.0;

  // Pre-generate gentle soft pluck/pulse + lush detuned sine pad
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const barIdx = Math.floor(t / barSec) % chords.length;
    const nextBarIdx = (barIdx + 1) % chords.length;
    const barPos = (t % barSec) / barSec;

    // Smooth crossfade over final 20% of each bar
    const xf = barPos > 0.8 ? (barPos - 0.8) / 0.2 : 0;
    const smoothXf = xf * xf * (3 - 2 * xf);

    const chordA = chords[barIdx];
    const chordB = chords[nextBarIdx];

    let sL = 0;
    let sR = 0;

    for (let n = 0; n < chordA.length; n++) {
      const fA = chordA[n];
      const fB = chordB[n];
      const amp = n === 0 ? 0.22 : 0.11;
      const slowBreath = 0.82 + 0.18 * Math.sin(2 * Math.PI * (0.12 + n * 0.03) * t);

      // Stereo micro-detune for warm spaciousness
      const valA_L = Math.sin(2 * Math.PI * (fA * 0.999) * t) + 0.16 * Math.sin(2 * Math.PI * (fA * 2.0) * t);
      const valA_R = Math.sin(2 * Math.PI * (fA * 1.001) * t) + 0.16 * Math.sin(2 * Math.PI * (fA * 2.001) * t);
      const valB_L = Math.sin(2 * Math.PI * (fB * 0.999) * t) + 0.16 * Math.sin(2 * Math.PI * (fB * 2.0) * t);
      const valB_R = Math.sin(2 * Math.PI * (fB * 1.001) * t) + 0.16 * Math.sin(2 * Math.PI * (fB * 2.001) * t);

      sL += amp * slowBreath * ((1 - smoothXf) * valA_L + smoothXf * valB_L);
      sR += amp * slowBreath * ((1 - smoothXf) * valA_R + smoothXf * valB_R);
    }

    // Soft rhythmic marimba-like harmonic sparkle every 0.5s (very gentle)
    const beatPos = t % 0.5;
    const beatNum = Math.floor(t / 0.5);
    const noteFreq = chordA[(beatNum % 4) + 1] * 2;
    const pluckEnv = Math.exp(-beatPos * 11) * (beatNum % 2 === 0 ? 0.055 : 0.028);
    const pluck = pluckEnv * Math.sin(2 * Math.PI * noteFreq * t);
    const pan = beatNum % 2 === 0 ? 0.35 : 0.65;
    sL += pluck * (1 - pan);
    sR += pluck * pan;

    // Gentle fade in (1.5s) and fade out (2.0s)
    const fadeIn = Math.min(1, t / 1.5);
    const fadeOut = Math.min(1, (durationSec - t) / 2.0);
    const env = fadeIn * fadeOut * 0.42;

    left[i] = Math.max(-0.95, Math.min(0.95, sL * env));
    right[i] = Math.max(-0.95, Math.min(0.95, sR * env));
  }

  // Write 16-bit PCM WAV
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numSamples * blockAlign;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    buffer.writeInt16LE(Math.round(left[i] * 32767), offset);
    buffer.writeInt16LE(Math.round(right[i] * 32767), offset + 2);
    offset += 4;
  }

  const outWav = path.join(root, 'public', 'audio', 'ambient-bed.wav');
  fs.mkdirSync(path.dirname(outWav), { recursive: true });
  fs.writeFileSync(outWav, buffer);
  console.log(`Generated ambient bed: ${outWav} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)`);
}

generateAmbientWav(75);
