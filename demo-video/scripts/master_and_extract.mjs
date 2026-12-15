import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function findBin(name) {
  const p = path.join(root, 'node_modules', '@remotion', 'compositor-win32-x64-msvc', `${name}.exe`);
  return fs.existsSync(p) ? p : name;
}

/**
 * Builds an FFmpeg filter_complex that overlays all frame-synced SFX cues onto
 * input [0:a] and masters the final mix to -14 LUFS.
 */
export function buildSfxMixArgs(rawMp4, sfxCues, finalMp4, copyVideo = false) {
  const inputs = ['-i', rawMp4];
  const filterParts = [];
  const mixInputs = ['[0:a]'];

  sfxCues.forEach((cue, i) => {
    const absWav = path.join(root, 'public', cue.file);
    if (!fs.existsSync(absWav)) return;
    const inputIdx = inputs.length / 2;
    inputs.push('-i', absWav);
    const delayMs = Math.max(0, Math.round(cue.sec * 1000));
    const tag = `[s${i}]`;
    filterParts.push(
      `[${inputIdx}:a]volume=${cue.volume.toFixed(3)},adelay=${delayMs}|${delayMs}${tag}`,
    );
    mixInputs.push(tag);
  });

  filterParts.push(
    `${mixInputs.join('')}amix=inputs=${mixInputs.length}:duration=first:dropout_transition=0:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[aout]`,
  );

  const videoArgs = copyVideo
    ? ['-c:v', 'copy']
    : ['-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p'];

  return [
    '-y',
    ...inputs,
    '-filter_complex',
    filterParts.join(';'),
    '-map',
    '0:v',
    '-map',
    '[aout]',
    ...videoArgs,
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-ar',
    '48000',
    '-movflags',
    '+faststart',
    finalMp4,
  ];
}

function main() {
  const ffmpeg = findBin('ffmpeg');
  const ffprobe = findBin('ffprobe');
  const rawMp4 = path.join(root, 'out', 'crowd-control-raw.mp4');
  const finalMp4 = path.join(root, 'out', 'crowd-control-demo.mp4');
  const qaDir = path.join(root, 'qa-frames');
  const sentinelPath = path.join(root, 'assets', 'audio', '.apply-sfx-in-master');
  const sfxCuesPath = path.join(root, 'src', 'sfxCues.json');
  fs.mkdirSync(qaDir, { recursive: true });

  const applySfxInMaster = fs.existsSync(sentinelPath) && fs.existsSync(sfxCuesPath);

  if (applySfxInMaster) {
    const sfxData = JSON.parse(fs.readFileSync(sfxCuesPath, 'utf8'));
    console.log(
      `Mixing ${sfxData.cues.length} frame-synced SFX cues + mastering video (yuv420p) & audio (-14 LUFS, AAC 192k)...`,
    );
    const args = buildSfxMixArgs(rawMp4, sfxData.cues, finalMp4, false);
    execFileSync(ffmpeg, args, { stdio: 'pipe' });
    fs.unlinkSync(sentinelPath);
  } else {
    console.log('Mastering video (strict yuv420p) & audio (-14 LUFS loudnorm, AAC 192k, +faststart)...');
    execFileSync(
      ffmpeg,
      [
        '-y',
        '-i',
        rawMp4,
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-crf',
        '18',
        '-pix_fmt',
        'yuv420p',
        '-af',
        'loudnorm=I=-14:TP=-1.5:LRA=11',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-ar',
        '48000',
        '-movflags',
        '+faststart',
        finalMp4,
      ],
      { stdio: 'pipe' },
    );
  }

  // Run ffprobe verification
  const probeRaw = execFileSync(
    ffprobe,
    ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', finalMp4],
    { encoding: 'utf8' },
  );
  const probe = JSON.parse(probeRaw);
  const vStream = probe.streams.find((s) => s.codec_type === 'video');
  const aStream = probe.streams.find((s) => s.codec_type === 'audio');
  const sizeMb = (fs.statSync(finalMp4).size / (1024 * 1024)).toFixed(2);

  console.log('=== FFPROBE VERIFICATION ===');
  console.log(`File: ${finalMp4} (${sizeMb} MB)`);
  console.log(
    `Duration: ${Number(probe.format.duration).toFixed(2)}s | Bitrate: ${Math.round(Number(probe.format.bit_rate) / 1000)} kbps`,
  );
  console.log(
    `Video: ${vStream?.codec_name} ${vStream?.width}x${vStream?.height} @ ${vStream?.r_frame_rate} pix_fmt=${vStream?.pix_fmt}`,
  );
  console.log(
    `Audio: ${aStream?.codec_name} ${aStream?.sample_rate}Hz ch=${aStream?.channels} bitrate=${Math.round(Number(aStream?.bit_rate || 0) / 1000)} kbps`,
  );

  // Extract 1 mid-scene QA still frame per scene (7 total)
  const timeline = JSON.parse(fs.readFileSync(path.join(root, 'src', 'timeline.json'), 'utf8'));
  for (const scene of timeline.scenes) {
    const midSec = Math.min(
      Number(probe.format.duration) - 0.5,
      scene.startInVideoSec + scene.durationSec * 0.52,
    );
    const outPng = path.join(qaDir, `${scene.id}.png`);
    execFileSync(
      ffmpeg,
      ['-y', '-ss', midSec.toFixed(2), '-i', finalMp4, '-frames:v', '1', outPng],
      { stdio: 'pipe' },
    );
    console.log(`[qa-frame] ${scene.id} @ ${midSec.toFixed(2)}s -> ${outPng}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
