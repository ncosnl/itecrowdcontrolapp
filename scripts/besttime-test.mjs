#!/usr/bin/env node
/*
 * BestTime.app feasibility test for Crowd Control.
 *
 * The API key is NEVER stored in source. Set it in the shell:
 *   BESTTIME_API_KEY=pri_... npm run test:besttime
 * or put BESTTIME_API_KEY=... in .env.local (gitignored).
 *
 * Credit cost: 1 credit to refresh an existing venue by ID,
 * 2 credits to create a forecast by name + address.
 */

import fs from 'node:fs';

const ENV_FILE = '.env.local';
if (fs.existsSync(ENV_FILE)) {
  for (const line of fs.readFileSync(ENV_FILE, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2];
  }
}

const key = process.env.BESTTIME_API_KEY;
if (!key) {
  console.error('Set BESTTIME_API_KEY in the shell or in .env.local');
  process.exit(1);
}

// Mirror of DAILY_SHAPE in src/data/areas.ts, for comparison.
const APP_SHAPE = [16, 24, 40, 46, 36, 44, 52, 60, 62, 50, 36, 26];
const APP_HOURS = ['10A', '11A', '12P', '1P', '2P', '3P', '4P', '5P', '6P', '7P', '8P', '9P'];
const toHour = (label) => {
  const hour = parseInt(label, 10) % 12;
  return label.endsWith('P') ? hour + 12 : hour;
};

const url = new URL('https://besttime.app/api/v1/forecasts');
url.searchParams.set('api_key_private', key);

const [name, address] = process.argv.slice(2);
if (name && address) {
  url.searchParams.set('venue_name', name);
  url.searchParams.set('venue_address', address);
} else {
  url.searchParams.set(
    'venue_id',
    process.env.BESTTIME_VENUE_ID ??
      'ven_6f65307a776d5f326a6e58524d547646675569317137494a496843',
  );
}

const response = await fetch(url, { method: 'POST' });
const data = await response.json();
if (!response.ok || data.status !== 'OK') {
  console.error('BestTime request failed:', data.status ?? response.status, data.message ?? '');
  process.exit(1);
}

const info = data.venue_info;
console.log('Venue:', info.venue_name);
console.log('Address:', info.venue_address);
console.log('Timezone:', info.venue_timezone, '| type:', info.venue_type);
console.log(
  'Dwell (min):',
  info.venue_dwell_time_min,
  '-',
  info.venue_dwell_time_max,
  '| rating:',
  info.rating,
  '| reviews:',
  info.reviews,
);
console.log('');

// day_raw indices are provider-relative; align them with the hour_analysis table.
const rawOffset = (day) => {
  const rawIndex = day.day_raw.findIndex((v) => v > 0);
  const hour = day.hour_analysis?.find((h) => h.intensity_nr !== 999)?.hour;
  return rawIndex >= 0 && hour != null ? hour - rawIndex : 0;
};

for (const day of data.analysis) {
  const d = day.day_info;
  const offset = rawOffset(day);
  const curve = APP_HOURS.map((label) => {
    const hour = toHour(label);
    const value = day.day_raw[hour - offset] ?? 0;
    return `${label}:${value}`;
  }).join('  ');
  const peaks = day.peak_hours
    .map((p) => `${p.peak_start}-${p.peak_end} (max ${p.peak_max})`)
    .join(', ');
  console.log(`${d.day_text}: mean ${d.day_mean}, max ${d.day_max}, open ${d.venue_open_close_v2?.['12h']?.[0] ?? '?'}`);
  console.log(`  peak: ${peaks || 'none'} | quiet hours: ${day.quiet_hours.join(', ')}`);
  console.log(`  hourly (10A–9P): ${curve}`);
}

// Compare a typical weekday with the app's synthetic curve, both on the app's 10–70 scale.
const weekday = data.analysis.find((d) => d.day_info.day_int === 2) ?? data.analysis[0];
const offset = rawOffset(weekday);
const max = weekday.day_info.day_max || 1;
const realScaled = APP_HOURS.map((label) => {
  const hour = toHour(label);
  return Math.round(((weekday.day_raw[hour - offset] ?? 0) / max) * 70);
});
console.log('');
console.log('App DAILY_SHAPE :', APP_SHAPE.join(', '));
console.log('BestTime scaled:', realScaled.join(', '));
console.log('');
console.log('Note: BestTime values are relative to this venue’s own peak, not visitor counts.');
