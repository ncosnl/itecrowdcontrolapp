export type AreaCategory =
  | 'Floors'
  | 'Wings'
  | 'Food & Dining'
  | 'Shops'
  | 'Entertainment'
  | 'Parking';

export type Tone = 'error' | 'tertiary' | 'secondary' | 'closed';

/** Unified crowd thresholds used across badges, area cards, charts, and floor map. */
export const BUSY_THRESHOLD = 55;
export const MODERATE_THRESHOLD = 35;

export type FloorId = 'gf' | '2f';

export interface CrowdCheckIn {
  id: string;
  areaId: string;
  areaName: string;
  zoneId?: string;
  feeling: 'quiet' | 'mod' | 'busy';
  time: string;
  timestamp: number;
}

export interface Area {
  id: string;
  name: string;
  short?: string;
  category: AreaCategory;
  location: string;
  floor?: FloorId;
  zoneId?: string;
  dwellMins?: number;
  baseWaitMins?: number;
  waitMins?: number;
  checkInDelta?: number;
  capacity: number;
  people: string;
  trend: string;
  trendDelta?: number;
  peakWindow: string;
  quietWindow: string;
  nextQuietWindow?: string;
  note: string;
  description: string;
  hourlyToday: number[];
  hourlyWeekend: number[];
  hourly6h: number[];
}

export const AREA_META: Record<
  string,
  { short: string; floor: FloorId; zoneId: string; dwellMins: number; baseWaitMins: number }
> = {
  'ground-floor': { short: 'G/F Atrium', floor: 'gf', zoneId: 'northwest-entry', dwellMins: 15, baseWaitMins: 6 },
  'upper-ground': { short: 'Upper G/F', floor: 'gf', zoneId: 'central-retail', dwellMins: 20, baseWaitMins: 5 },
  'second-floor': { short: '2nd Floor', floor: '2f', zoneId: 'atrium-kiosks', dwellMins: 25, baseWaitMins: 4 },
  'main-mall-wing': { short: 'Fashion Walk', floor: 'gf', zoneId: 'central-fashion', dwellMins: 30, baseWaitMins: 6 },
  'north-wing': { short: 'North Wing', floor: 'gf', zoneId: 'north-wellness', dwellMins: 25, baseWaitMins: 5 },
  'food-court': { short: 'Food Court', floor: 'gf', zoneId: 'south-dining', dwellMins: 35, baseWaitMins: 16 },
  'restaurant-row': { short: 'Dining Row', floor: '2f', zoneId: 'south-dining-2f', dwellMins: 45, baseWaitMins: 14 },
  'coffee-snacks': { short: 'Cafés', floor: 'gf', zoneId: 'southwest-retail', dwellMins: 20, baseWaitMins: 7 },
  'sm-store': { short: 'SM Store', floor: 'gf', zoneId: 'sm-store-gf', dwellMins: 45, baseWaitMins: 11 },
  supermarket: { short: 'Supermarket', floor: 'gf', zoneId: 'sm-supermarket', dwellMins: 35, baseWaitMins: 13 },
  'appliance-tech': { short: 'Cyberzone', floor: '2f', zoneId: 'cyberzone', dwellMins: 25, baseWaitMins: 5 },
  cinema: { short: 'Cinema', floor: '2f', zoneId: 'cinema', dwellMins: 110, baseWaitMins: 12 },
  'fun-park': { short: 'Storyland', floor: '2f', zoneId: 'storyland-dining', dwellMins: 40, baseWaitMins: 8 },
  parking: { short: 'Parking', floor: 'gf', zoneId: 'northwest-entry', dwellMins: 10, baseWaitMins: 9 },
};

export function estimateWaitMins(baseWaitMins: number, capacity: number): number {
  if (capacity <= 0) return 0;
  const ratio = capacity / 70;
  return Math.max(1, Math.round(baseWaitMins * Math.pow(ratio, 1.35)));
}

export function formatHourNumber(hour: number): string {
  const normalized = ((Math.floor(hour) % 24) + 24) % 24;
  const suffix = normalized >= 12 ? 'PM' : 'AM';
  const h12 = normalized % 12 || 12;
  return `${h12} ${suffix}`;
}

export const MALL = {
  name: 'SM City Batangas',
  address: 'Pastor Village, Brgy. Pallocan Kanluran, Batangas City',
  region: 'Batangas City, Batangas',
};

/** 100% mall-wide crowd level = 10,000 visitors. Each area's share sums to this at full capacity. */
export const MALL_CAPACITY = 10_000;

const CAPACITY_100: Record<string, number> = {
  'food-court': 1600,
  'ground-floor': 1350,
  'main-mall-wing': 1100,
  'sm-store': 1000,
  'upper-ground': 900,
  'second-floor': 800,
  'north-wing': 650,
  cinema: 650,
  supermarket: 600,
  parking: 550,
  'restaurant-row': 400,
  'coffee-snacks': 250,
  'fun-park': 100,
  'appliance-tech': 50,
};

export const HOURS = [
  '10A', '11A', '12P', '1P', '2P', '3P', '4P', '5P', '6P', '7P', '8P', '9P',
];

export const CURRENT_HOUR_INDEX = 5;
export const TREND_HOURS = ['12P', '1P', '2P', '3P', '4P', '5P'];
export const CATEGORIES: AreaCategory[] = [
  'Floors',
  'Wings',
  'Food & Dining',
  'Shops',
  'Entertainment',
  'Parking',
];

export const AREAS: Area[] = [
  {
    id: 'ground-floor',
    name: 'Ground Floor',
    category: 'Floors',
    location: 'Main Atrium & Entrances',
    capacity: 82,
    people: '3,450',
    trend: '+12% / hr',
    peakWindow: '3 PM – 7 PM',
    quietWindow: '10 AM – 12 PM',
    note: 'Entrances and atrium are filling fast.',
    description: 'Main entrances, the central atrium, information desk and anchor tenants.',
    hourlyToday: [24, 36, 52, 66, 74, 82, 88, 90, 84, 72, 55, 38],
    hourlyWeekend: [32, 46, 64, 80, 88, 94, 96, 95, 89, 76, 58, 40],
    hourly6h: [48, 61, 73, 82, 86, 82],
  },
  {
    id: 'upper-ground',
    name: 'Upper Ground Level',
    category: 'Floors',
    location: 'Upper Ground • Food & Retail',
    capacity: 68,
    people: '2,780',
    trend: '+7% / hr',
    peakWindow: '4 PM – 8 PM',
    quietWindow: '10:30 AM – 12 PM',
    note: 'Steady flow between the food court and retail.',
    description: 'Connection level between the main mall, food court and supermarket.',
    hourlyToday: [20, 30, 44, 55, 62, 68, 76, 82, 78, 66, 50, 34],
    hourlyWeekend: [28, 40, 56, 70, 78, 84, 90, 92, 85, 72, 54, 38],
    hourly6h: [40, 51, 62, 68, 75, 72],
  },
  {
    id: 'second-floor',
    name: 'Second Floor',
    category: 'Floors',
    location: 'Retail & Tech Level',
    capacity: 54,
    people: '2,120',
    trend: '+4% / hr',
    peakWindow: '5 PM – 8 PM',
    quietWindow: '11 AM – 2 PM',
    note: 'Comfortable walking conditions right now.',
    description: 'Fashion, technology, appliances and family amusement stores.',
    hourlyToday: [16, 24, 34, 44, 50, 54, 62, 70, 68, 57, 43, 29],
    hourlyWeekend: [22, 34, 48, 62, 70, 78, 84, 86, 79, 66, 50, 34],
    hourly6h: [32, 40, 48, 54, 61, 58],
  },
  {
    id: 'main-mall-wing',
    name: 'Main Mall Wing',
    category: 'Wings',
    location: 'Ground – Second Floor',
    capacity: 76,
    people: '3,900',
    trend: '+9% / hr',
    peakWindow: '3 PM – 8 PM',
    quietWindow: '10 AM – 12 PM',
    note: 'Fashion corridor is building toward the evening peak.',
    description: 'The original retail corridor with fashion, lifestyle and service stores.',
    hourlyToday: [22, 34, 48, 60, 69, 76, 84, 88, 82, 70, 53, 36],
    hourlyWeekend: [30, 44, 62, 76, 85, 91, 94, 93, 87, 74, 56, 39],
    hourly6h: [44, 56, 67, 76, 82, 79],
  },
  {
    id: 'north-wing',
    name: 'North Wing',
    category: 'Wings',
    location: 'North Expansion',
    capacity: 45,
    people: '1,640',
    trend: '+2% / hr',
    peakWindow: '5 PM – 8 PM',
    quietWindow: '11 AM – 3 PM',
    note: 'Wider aisles and lighter foot traffic.',
    description: 'Newer expansion wing with additional retail and dining options.',
    hourlyToday: [14, 20, 28, 36, 41, 45, 54, 62, 59, 48, 36, 25],
    hourlyWeekend: [20, 30, 42, 54, 64, 71, 78, 80, 73, 60, 45, 31],
    hourly6h: [26, 33, 40, 45, 51, 48],
  },
  {
    id: 'food-court',
    name: 'Food Court',
    category: 'Food & Dining',
    location: 'Upper Ground • Dining Hall',
    capacity: 91,
    people: '2,240',
    trend: '+16% / hr',
    peakWindow: '11:30 AM – 1:30 PM',
    quietWindow: '2:30 PM – 4 PM',
    note: 'Seating is almost full — expect a short queue.',
    description: 'Local and chain food stalls with shared seating. Busiest at lunch.',
    hourlyToday: [18, 42, 78, 91, 86, 74, 58, 52, 68, 80, 72, 48],
    hourlyWeekend: [24, 52, 88, 96, 92, 82, 66, 60, 78, 88, 80, 55],
    hourly6h: [78, 91, 86, 74, 58, 52],
  },
  {
    id: 'restaurant-row',
    name: 'Restaurant Row',
    category: 'Food & Dining',
    location: '2nd Floor • Dining',
    capacity: 63,
    people: '980',
    trend: '+6% / hr',
    peakWindow: '12 PM – 2 PM, 6 PM – 8 PM',
    quietWindow: '3 PM – 5 PM',
    note: 'Sit-down options have tables available.',
    description: 'Sit-down restaurants and fast-casual dining along the second floor dining row.',
    hourlyToday: [16, 28, 52, 63, 58, 48, 44, 50, 66, 72, 61, 40],
    hourlyWeekend: [22, 38, 64, 78, 72, 60, 56, 62, 76, 82, 70, 46],
    hourly6h: [52, 63, 58, 48, 44, 50],
  },
  {
    id: 'coffee-snacks',
    name: 'Coffee & Snacks Strip',
    category: 'Food & Dining',
    location: 'Ground Floor • Cafés',
    capacity: 38,
    people: '540',
    trend: '+3% / hr',
    peakWindow: '9 AM – 11 AM',
    quietWindow: '1 PM – 4 PM',
    note: 'Plenty of seats for a quick break.',
    description: 'Cafés, milk tea and quick-bite counters near the main entrance.',
    hourlyToday: [42, 48, 38, 30, 28, 34, 40, 44, 46, 42, 36, 28],
    hourlyWeekend: [52, 58, 46, 38, 36, 42, 48, 52, 54, 50, 42, 34],
    hourly6h: [38, 30, 28, 34, 40, 44],
  },
  {
    id: 'sm-store',
    name: 'The SM Store',
    category: 'Shops',
    location: 'Main Mall • Department Store',
    capacity: 71,
    people: '2,860',
    trend: '+8% / hr',
    peakWindow: '4 PM – 8 PM',
    quietWindow: '10 AM – 1 PM',
    note: 'Checkout lanes are moving steadily.',
    description: 'Department store across three levels: fashion, beauty and home.',
    hourlyToday: [20, 30, 42, 52, 61, 71, 79, 84, 80, 68, 52, 36],
    hourlyWeekend: [28, 42, 58, 70, 80, 87, 92, 93, 86, 74, 56, 39],
    hourly6h: [42, 52, 61, 71, 78, 75],
  },
  {
    id: 'supermarket',
    name: 'SM Supermarket',
    category: 'Shops',
    location: 'Ground Floor • Groceries',
    capacity: 57,
    people: '1,720',
    trend: '+5% / hr',
    peakWindow: '5 PM – 8 PM',
    quietWindow: '10 AM – 12 PM',
    note: 'Checkout queues are moderate.',
    description: 'Groceries and everyday essentials at the ground level.',
    hourlyToday: [26, 36, 44, 50, 54, 57, 64, 72, 70, 62, 48, 36],
    hourlyWeekend: [34, 48, 58, 66, 72, 78, 84, 86, 80, 70, 56, 42],
    hourly6h: [44, 50, 54, 57, 64, 62],
  },
  {
    id: 'appliance-tech',
    name: 'Appliance & Tech Zone',
    category: 'Shops',
    location: 'Second Floor • Electronics',
    capacity: 33,
    people: '620',
    trend: '+1% / hr',
    peakWindow: '6 PM – 9 PM',
    quietWindow: '11 AM – 4 PM',
    note: 'The quietest shop area in the mall right now.',
    description: 'Electronics, gadgets and home appliance stores on the second floor.',
    hourlyToday: [12, 18, 24, 28, 31, 33, 39, 46, 48, 43, 34, 24],
    hourlyWeekend: [18, 26, 36, 44, 52, 58, 64, 68, 62, 52, 40, 28],
    hourly6h: [24, 28, 31, 33, 39, 36],
  },
  {
    id: 'cinema',
    name: 'SM Cinema',
    category: 'Entertainment',
    location: '2nd Floor • Auditoriums',
    capacity: 66,
    people: '1,180',
    trend: '+11% / hr',
    peakWindow: '6 PM – 9 PM',
    quietWindow: '1 PM – 4 PM',
    note: 'Lobby is busy ahead of evening screenings.',
    description: 'Cinema lobby, ticketing, snackbar and auditoriums.',
    hourlyToday: [12, 20, 30, 40, 50, 66, 76, 82, 86, 88, 80, 60],
    hourlyWeekend: [18, 30, 46, 60, 72, 82, 90, 94, 96, 92, 84, 64],
    hourly6h: [40, 50, 60, 66, 76, 82],
  },
  {
    id: 'fun-park',
    name: 'Storyland Fun Park',
    category: 'Entertainment',
    location: 'Second Floor • Amusement',
    capacity: 42,
    people: '460',
    trend: '+4% / hr',
    peakWindow: '2 PM – 6 PM',
    quietWindow: '10 AM – 12 PM',
    note: 'Family attractions have room right now.',
    description: 'Arcade, rides and interactive play area for families.',
    hourlyToday: [18, 26, 34, 42, 48, 42, 52, 64, 68, 60, 44, 30],
    hourlyWeekend: [26, 38, 50, 62, 70, 74, 82, 88, 86, 74, 54, 38],
    hourly6h: [34, 42, 48, 42, 52, 58],
  },
  {
    id: 'parking',
    name: 'Mall Parking',
    category: 'Parking',
    location: 'Basement & Open-Air Lot',
    capacity: 59,
    people: '1,950',
    trend: '+7% / hr',
    peakWindow: '4 PM – 8 PM',
    quietWindow: '10 AM – 12 PM',
    note: 'Basement slots are about 60% occupied.',
    description: 'Basement and open-air parking areas serving the whole mall.',
    hourlyToday: [22, 32, 44, 52, 56, 59, 68, 76, 74, 64, 50, 36],
    hourlyWeekend: [30, 44, 60, 72, 78, 84, 90, 92, 86, 74, 58, 42],
    hourly6h: [44, 52, 56, 59, 68, 66],
  },
];

export function getArea(id: string): Area {
  return AREAS.find((a) => a.id === id) ?? AREAS[0];
}

export function statusTone(capacity: number): Tone {
  if (capacity <= 0) return 'closed';
  if (capacity >= BUSY_THRESHOLD) return 'error';
  if (capacity >= MODERATE_THRESHOLD) return 'tertiary';
  return 'secondary';
}

export function statusLabel(capacity: number): string {
  if (capacity <= 0) return 'Closed';
  if (capacity >= BUSY_THRESHOLD) return 'Busy Now';
  if (capacity >= MODERATE_THRESHOLD) return 'Moderate';
  return 'Quiet Now';
}

export function busiestArea(): Area {
  return AREAS.reduce((a, b) => (b.capacity > a.capacity ? b : a));
}

export function quietestArea(): Area {
  return AREAS.reduce((a, b) => (b.capacity < a.capacity ? b : a));
}

export function areasInCategory(category: AreaCategory | 'All'): Area[] {
  if (category === 'All') return AREAS;
  return AREAS.filter((area) => area.category === category);
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const prettyRange = (startLabel: string, endLabel: string): string => {
  const sHour = parseInt(startLabel, 10);
  const eHour = parseInt(endLabel, 10);
  const sMer = startLabel.slice(-1) === 'A' ? 'AM' : 'PM';
  const eMer = endLabel.slice(-1) === 'A' ? 'AM' : 'PM';
  if (sMer === eMer) return `${sHour}–${eHour} ${eMer}`;
  return `${sHour} ${sMer}–${eHour} ${eMer}`;
};

function bestWindowFrom(series: number[]): { label: string; startIdx: number; endIdx: number } {
  let best = 0;
  for (let i = 1; i < series.length - 2; i += 1) {
    const window = series[i] + series[i + 1] + series[i + 2];
    const current = series[best] + series[best + 1] + series[best + 2];
    if (window < current) best = i;
  }
  return {
    label: prettyRange(HOURS[best], HOURS[best + 2]),
    startIdx: best,
    endIdx: best + 2,
  };
}

function peakWindowFrom(series: number[]): string {
  let peak = 0;
  for (let i = 1; i < series.length - 2; i += 1) {
    const window = series[i] + series[i + 1] + series[i + 2];
    const current = series[peak] + series[peak + 1] + series[peak + 2];
    if (window > current) peak = i;
  }
  return prettyRange(HOURS[peak], HOURS[peak + 2]);
}

function nextBestWindowFrom(series: number[], hourIdx: number): string {
  const overall = bestWindowFrom(series);
  // Closed or before opening -> next best is today/tomorrow's overall window
  if (hourIdx < 0) return `Opens 10 AM (${overall.label})`;
  // If the overall best window is still upcoming today, show it directly
  if (overall.endIdx > hourIdx) return overall.label;

  // Otherwise check remaining open hours today (at least 2 points left)
  const remainingStart = hourIdx + 1;
  if (remainingStart <= series.length - 2) {
    let best = remainingStart;
    for (let i = remainingStart + 1; i < series.length - 1; i += 1) {
      if (series[i] + series[i + 1] < series[best] + series[best + 1]) best = i;
    }
    const end = Math.min(best + 2, series.length - 1);
    return `Tonight ${prettyRange(HOURS[best], HOURS[end])}`;
  }

  return `Tomorrow ${overall.label}`;
}

const DAILY_SHAPE = [16, 24, 40, 46, 36, 44, 52, 60, 62, 50, 36, 26];

export function manilaHour(date: Date = new Date()): number {
  const local = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  return local.getUTCHours() + local.getUTCMinutes() / 60;
}

export function isMallOpen(date: Date = new Date()): boolean {
  const h = manilaHour(date);
  return h >= 10 && h < 21;
}

/** Returns 0..11 matching HOURS ('10A'..'9P') when open, or -1 when closed. */
export function currentHourIndex(date: Date = new Date()): number {
  const h = manilaHour(date);
  if (h < 10 || h >= 21) return -1;
  return clamp(Math.floor(h) - 10, 0, HOURS.length - 1);
}

/** Dynamic 6-hour slice indices ending at or near the current hour. */
export function trendSliceStart(date: Date = new Date()): number {
  const idx = currentHourIndex(date);
  if (idx < 0) return HOURS.length - 6;
  return clamp(idx - 4, 0, HOURS.length - 6);
}

export function trendHoursFor(date: Date = new Date()): string[] {
  const start = trendSliceStart(date);
  return HOURS.slice(start, start + 6);
}

function shapeAt(hour: number): number {
  if (hour < 10 || hour >= 21) return 0;
  const index = clamp(Math.floor(hour) - 10, 0, DAILY_SHAPE.length - 2);
  const fraction = clamp(hour - Math.floor(hour), 0, 1);
  const from = DAILY_SHAPE[index];
  const to = DAILY_SHAPE[index + 1];
  return Math.round(from + (to - from) * fraction);
}

function areaNote(capacity: number, delta: number): string {
  if (capacity <= 0) return 'Mall is closed — opens at 10 AM.';
  if (capacity >= BUSY_THRESHOLD) {
    return delta < -3
      ? 'Busy right now, but crowds are starting to ease.'
      : 'High foot traffic — expect short queues.';
  }
  if (capacity >= MODERATE_THRESHOLD) {
    if (delta < -3) return 'Moderate crowd and easing steadily.';
    if (delta > 3) return 'Moderate flow and building toward peak.';
    return 'Moderate flow; space is usually available.';
  }
  return 'Plenty of space right now.';
}

/** Clock-driven simulation of each area with unified thresholds, wait times, and community check-ins. */
export function simulateAreas(date: Date = new Date(), checkIns: CrowdCheckIn[] = []): Area[] {
  const hour = manilaHour(date);
  const hourIdx = currentHourIndex(date);
  const sliceStart = trendSliceStart(date);
  const shape = shapeAt(hour);
  const nextShape = shapeAt(hour + 1);

  const nowMs = Date.now();
  const checkInNudge = new Map<string, number>();
  for (const c of checkIns) {
    if (c.timestamp > nowMs || nowMs - c.timestamp > 30 * 60 * 1000) continue;
    const nudge = c.feeling === 'busy' ? 12 : c.feeling === 'quiet' ? -10 : 0;
    checkInNudge.set(c.areaId, clamp((checkInNudge.get(c.areaId) ?? 0) + nudge, -18, 18));
  }

  return AREAS.map((area) => {
    const meta = AREA_META[area.id] ?? {
      short: area.name,
      floor: 'gf' as FloorId,
      zoneId: 'northwest-entry',
      dwellMins: 25,
      baseWaitMins: 8,
    };
    const weight = 0.5 + 0.5 * (area.capacity / 91);
    const rawCap = clamp(Math.round(shape * weight), 0, 72);
    const nudge = rawCap > 0 ? (checkInNudge.get(area.id) ?? 0) : 0;
    const capacity = rawCap === 0 ? 0 : clamp(rawCap + nudge, 5, 92);
    const hourlyToday = area.hourlyToday
      .slice(0, HOURS.length)
      .map((v, idx) => (idx === hourIdx && capacity > 0 ? capacity : clamp(Math.round(v * 0.62), 8, 70)));
    const hourlyWeekend = area.hourlyWeekend
      .slice(0, HOURS.length)
      .map((v) => clamp(Math.round(v * 0.68), 10, 80));
    const hourly6h = hourlyToday.slice(sliceStart, sliceStart + 6);
    const delta = capacity === 0 ? 0 : Math.round((nextShape - shape) * weight);
    const atFull = CAPACITY_100[area.id] ?? MALL_CAPACITY / AREAS.length;
    const best = bestWindowFrom(hourlyToday);
    const waitMins = estimateWaitMins(meta.baseWaitMins, capacity);
    return {
      ...area,
      short: meta.short,
      floor: meta.floor,
      zoneId: meta.zoneId,
      dwellMins: meta.dwellMins,
      baseWaitMins: meta.baseWaitMins,
      waitMins,
      checkInDelta: nudge,
      capacity,
      people: Math.round((atFull * capacity) / 100).toLocaleString(),
      trend: capacity === 0 ? 'Closed' : `${delta >= 0 ? '+' : ''}${delta}% / hr`,
      trendDelta: delta,
      hourlyToday,
      hourlyWeekend,
      hourly6h,
      peakWindow: peakWindowFrom(hourlyToday),
      quietWindow: best.label,
      nextQuietWindow: nextBestWindowFrom(hourlyToday, hourIdx),
      note: areaNote(capacity, delta),
    };
  });
}

export function simulatePulse(areas: Area[], date: Date = new Date()) {
  const hourIdx = currentHourIndex(date);
  const open = isMallOpen(date);
  const average = (key: 'hourlyToday' | 'hourlyWeekend') =>
    HOURS.map((_, index) =>
      Math.round(areas.reduce((sum, area) => sum + area[key][index], 0) / areas.length),
    );
  const totalPeople = areas.reduce(
    (sum, area) => sum + parseInt(area.people.replace(/,/g, ''), 10),
    0,
  );
  const weightedCapacity = Math.round((totalPeople / MALL_CAPACITY) * 100);
  const hourlyToday = average('hourlyToday').map((v, idx) =>
    idx === hourIdx && open ? weightedCapacity : v,
  );
  const hourlyWeekend = average('hourlyWeekend');
  const avgDelta = Math.round(
    areas.reduce((sum, area) => sum + (area.trendDelta ?? 0), 0) / areas.length,
  );
  const parking = areas.find((a) => a.id === 'parking');
  const quietCount = areas.filter((a) => a.capacity < MODERATE_THRESHOLD).length;
  const best = bestWindowFrom(hourlyToday);

  return {
    ...MALL_PULSE,
    capacity: weightedCapacity,
    people: totalPeople.toLocaleString(),
    hourlyToday,
    hourlyWeekend,
    currentHourIndex: hourIdx,
    isOpen: open,
    trendDelta: avgDelta,
    delta: open
      ? `${avgDelta >= 0 ? '+' : ''}${avgDelta}% / hr`
      : 'Opens at 10 AM',
    peakWindow: peakWindowFrom(hourlyToday),
    waitNote: parking ? `Parking ${parking.capacity}% full` : 'Parking tracked',
    quietWindow: best.label,
    nextQuietWindow: nextBestWindowFrom(hourlyToday, hourIdx),
    quietNote: open
      ? quietCount > 0
        ? `${quietCount} quiet area${quietCount === 1 ? '' : 's'} right now`
        : 'All areas moderately active'
      : 'Regular hours: 10 AM – 9 PM',
  };
}

export function busiestOf(areas: Area[]): Area {
  return areas.reduce((a, b) => (b.capacity > a.capacity ? b : a));
}

export function quietestOf(areas: Area[]): Area {
  return areas.reduce((a, b) => (b.capacity < a.capacity ? b : a));
}

export function formatManilaTime(date: Date = new Date()): string {
  const manila = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  let hour = manila.getUTCHours();
  const minute = manila.getUTCMinutes();
  const suffix = hour >= 12 ? 'PM' : 'AM';
  hour = hour % 12 || 12;
  return `${hour}:${String(minute).padStart(2, '0')} ${suffix}`;
}

const averageSeries = (key: 'hourlyToday' | 'hourlyWeekend'): number[] =>
  HOURS.map((_, index) =>
    Math.round(AREAS.reduce((total, area) => total + area[key][index], 0) / AREAS.length),
  );

export interface TripIntent {
  id: string;
  label: string;
  icon: 'restaurant' | 'shopping-bag' | 'local-parking' | 'movie';
  areaIds: string[];
  blurb: string;
}

export const TRIP_INTENTS: TripIntent[] = [
  {
    id: 'lunch',
    label: 'Quick bite',
    icon: 'restaurant',
    areaIds: ['food-court', 'restaurant-row', 'coffee-snacks'],
    blurb: 'Calmest dining spots right now',
  },
  {
    id: 'shop',
    label: 'Quiet shopping',
    icon: 'shopping-bag',
    areaIds: ['appliance-tech', 'north-wing', 'second-floor', 'sm-store', 'supermarket'],
    blurb: 'Easiest aisles for browsing',
  },
  {
    id: 'parking',
    label: 'Easy parking',
    icon: 'local-parking',
    areaIds: ['parking', 'ground-floor'],
    blurb: 'Lot availability & main entry',
  },
  {
    id: 'family',
    label: 'Family hangout',
    icon: 'movie',
    areaIds: ['fun-park', 'cinema', 'coffee-snacks'],
    blurb: 'Entertainment & break spots',
  },
];

/** Build a Date object whose Manila wall-clock hour equals `hour` (10..21). */
export function dateAtManilaHour(hour: number, base: Date = new Date()): Date {
  const utcMs = base.getTime() + 8 * 60 * 60 * 1000;
  const manila = new Date(utcMs);
  manila.setUTCHours(hour, 0, 0, 0);
  return new Date(manila.getTime() - 8 * 60 * 60 * 1000);
}

/** Hourly mall-wide baseline curve (10A–9P) for timeline scrubber visuals. */
export const SCRUBBER_CURVE = [16, 24, 40, 46, 36, 44, 52, 60, 62, 50, 36, 26];

export const MALL_PULSE = {
  id: 'overall',
  name: MALL.name,
  location: MALL.address,
  capacity: Math.round(AREAS.reduce((total, area) => total + area.capacity, 0) / AREAS.length),
  people: AREAS.reduce(
    (total, area) => total + parseInt(area.people.replace(/,/g, ''), 10),
    0,
  ).toLocaleString(),
  hourlyToday: averageSeries('hourlyToday'),
  hourlyWeekend: averageSeries('hourlyWeekend'),
  delta: '+8% vs avg',
  peakWindow: '3 PM – 8 PM',
  waitNote: 'Parking ~59% full',
  quietWindow: '10 AM – 12 PM',
  quietNote: 'Below 45% in most wings',
};

/** Smart Multi-Stop Visit Route Planner & Queue Wait Optimizer. */
export interface PlannedStop {
  area: Area;
  arrivalHour: number;
  arrivalLabel: string;
  projectedPct: number;
  projectedWaitMins: number;
  projectedTone: Tone;
}

export interface RoutePlanResult {
  stops: PlannedStop[];
  totalWaitMins: number;
  totalDwellMins: number;
  naiveWaitMins: number;
  savedWaitMins: number;
}

function formatClockDecimal(decimalHour: number): string {
  const totalMins = Math.round(decimalHour * 60);
  const h = ((Math.floor(totalMins / 60) % 24) + 24) % 24;
  const m = ((totalMins % 60) + 60) % 60;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

function projectAreaAtHour(area: Area, decimalHour: number, timeframe: 'today' | 'weekend') {
  if (decimalHour >= 21) {
    return { pct: 0, waitMins: 0, tone: 'closed' as Tone };
  }
  const series = timeframe === 'weekend' ? area.hourlyWeekend : area.hourlyToday;
  const idx = clamp(Math.floor(decimalHour) - 10, 0, series.length - 1);
  const pct = series[idx] ?? area.capacity;
  const baseWait = area.baseWaitMins ?? AREA_META[area.id]?.baseWaitMins ?? 8;
  return {
    pct,
    waitMins: estimateWaitMins(baseWait, pct),
    tone: statusTone(pct),
  };
}

function simulateSequence(
  ordered: Area[],
  startHour: number,
  timeframe: 'today' | 'weekend',
): { stops: PlannedStop[]; totalWaitMins: number; totalDwellMins: number; closedStops: number } {
  let cursor = clamp(startHour, 10, 20);
  let totalWaitMins = 0;
  let totalDwellMins = 0;
  let closedStops = 0;
  const stops: PlannedStop[] = ordered.map((area) => {
    const proj = projectAreaAtHour(area, cursor, timeframe);
    if (proj.tone === 'closed') closedStops += 1;
    const dwell = area.dwellMins ?? AREA_META[area.id]?.dwellMins ?? 25;
    const stop: PlannedStop = {
      area,
      arrivalHour: cursor,
      arrivalLabel: formatClockDecimal(cursor),
      projectedPct: proj.pct,
      projectedWaitMins: proj.waitMins,
      projectedTone: proj.tone,
    };
    totalWaitMins += proj.waitMins;
    totalDwellMins += dwell;
    cursor += (dwell + proj.waitMins) / 60;
    return stop;
  });
  return { stops, totalWaitMins, totalDwellMins, closedStops };
}

/** Evaluates permutations (up to 5 stops -> 120 max) to minimize total queue wait time. */
export function buildVisitPlan(
  selectedIds: string[],
  areas: Area[],
  startHour: number,
  timeframe: 'today' | 'weekend',
  optimize: boolean,
): RoutePlanResult {
  const chosen = selectedIds
    .map((id) => areas.find((a) => a.id === id))
    .filter((a): a is Area => Boolean(a))
    .slice(0, 5);

  if (chosen.length === 0) {
    return { stops: [], totalWaitMins: 0, totalDwellMins: 0, naiveWaitMins: 0, savedWaitMins: 0 };
  }

  // Always keep Mall Parking first when included
  const parkingFirst = chosen.filter((a) => a.id === 'parking');
  const movable = chosen.filter((a) => a.id !== 'parking');
  const naiveOrder = [...parkingFirst, ...movable];
  const naiveResult = simulateSequence(naiveOrder, startHour, timeframe);

  if (!optimize || movable.length <= 1) {
    return {
      stops: naiveResult.stops,
      totalWaitMins: naiveResult.totalWaitMins,
      totalDwellMins: naiveResult.totalDwellMins,
      naiveWaitMins: naiveResult.totalWaitMins,
      savedWaitMins: 0,
    };
  }

  let bestRes = naiveResult;
  const permute = (arr: Area[], prefix: Area[] = []) => {
    if (arr.length === 0) {
      const candidate = [...parkingFirst, ...prefix];
      const res = simulateSequence(candidate, startHour, timeframe);
      const isBetter =
        res.closedStops < bestRes.closedStops ||
        (res.closedStops === bestRes.closedStops && res.totalWaitMins < bestRes.totalWaitMins);
      if (isBetter) {
        bestRes = res;
      }
      return;
    }
    for (let i = 0; i < arr.length; i += 1) {
      permute([...arr.slice(0, i), ...arr.slice(i + 1)], [...prefix, arr[i]]);
    }
  };

  permute(movable);

  return {
    stops: bestRes.stops,
    totalWaitMins: bestRes.totalWaitMins,
    totalDwellMins: bestRes.totalDwellMins,
    naiveWaitMins: naiveResult.totalWaitMins,
    savedWaitMins: Math.max(0, naiveResult.totalWaitMins - bestRes.totalWaitMins),
  };
}
