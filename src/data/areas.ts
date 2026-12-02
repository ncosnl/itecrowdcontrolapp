export type AreaCategory =
  | 'Floors'
  | 'Wings'
  | 'Food & Dining'
  | 'Shops'
  | 'Entertainment'
  | 'Parking';

export type Tone = 'error' | 'tertiary' | 'secondary';

export interface Area {
  id: string;
  name: string;
  category: AreaCategory;
  location: string;
  capacity: number;
  people: string;
  trend: string;
  peakWindow: string;
  quietWindow: string;
  note: string;
  description: string;
  hourlyToday: number[];
  hourlyWeekend: number[];
  hourly6h: number[];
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
    location: 'Ground Floor • Main Atrium',
    capacity: 82,
    people: '3,450',
    trend: '+12% / hr',
    peakWindow: '3 PM – 7 PM',
    quietWindow: '10 AM – 12 PM',
    note: 'Entrances and atrium are filling fast.',
    description: 'Main entrances, the central atrium, information desk and anchor tenants.',
    hourlyToday: [24, 36, 52, 66, 74, 82, 88, 90, 84, 72, 55, 38, 25],
    hourlyWeekend: [32, 46, 64, 80, 88, 94, 96, 95, 89, 76, 58, 40, 28],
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
    hourlyToday: [20, 30, 44, 55, 62, 68, 76, 82, 78, 66, 50, 34, 22],
    hourlyWeekend: [28, 40, 56, 70, 78, 84, 90, 92, 85, 72, 54, 38, 25],
    hourly6h: [40, 51, 62, 68, 75, 72],
  },
  {
    id: 'second-floor',
    name: 'Second Floor',
    category: 'Floors',
    location: 'Second Floor • Retail & Tech',
    capacity: 54,
    people: '2,120',
    trend: '+4% / hr',
    peakWindow: '5 PM – 8 PM',
    quietWindow: '11 AM – 2 PM',
    note: 'Comfortable walking conditions right now.',
    description: 'Fashion, technology, appliances and family amusement stores.',
    hourlyToday: [16, 24, 34, 44, 50, 54, 62, 70, 68, 57, 43, 29, 18],
    hourlyWeekend: [22, 34, 48, 62, 70, 78, 84, 86, 79, 66, 50, 34, 22],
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
    hourlyToday: [22, 34, 48, 60, 69, 76, 84, 88, 82, 70, 53, 36, 24],
    hourlyWeekend: [30, 44, 62, 76, 85, 91, 94, 93, 87, 74, 56, 39, 26],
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
    hourlyToday: [14, 20, 28, 36, 41, 45, 54, 62, 59, 48, 36, 25, 16],
    hourlyWeekend: [20, 30, 42, 54, 64, 71, 78, 80, 73, 60, 45, 31, 20],
    hourly6h: [26, 33, 40, 45, 51, 48],
  },
  {
    id: 'food-court',
    name: 'Food Court',
    category: 'Food & Dining',
    location: 'Upper Ground • Food Court',
    capacity: 91,
    people: '2,240',
    trend: '+16% / hr',
    peakWindow: '11:30 AM – 1:30 PM',
    quietWindow: '2:30 PM – 4 PM',
    note: 'Seating is almost full — expect a short queue.',
    description: 'Local and chain food stalls with shared seating. Busiest at lunch.',
    hourlyToday: [18, 42, 78, 91, 86, 74, 58, 52, 68, 80, 72, 48, 24],
    hourlyWeekend: [24, 52, 88, 96, 92, 82, 66, 60, 78, 88, 80, 55, 30],
    hourly6h: [78, 91, 86, 74, 58, 52],
  },
  {
    id: 'restaurant-row',
    name: 'Restaurant Row',
    category: 'Food & Dining',
    location: 'Ground Floor • Dining',
    capacity: 63,
    people: '980',
    trend: '+6% / hr',
    peakWindow: '12 PM – 2 PM, 6 PM – 8 PM',
    quietWindow: '3 PM – 5 PM',
    note: 'Sit-down options have tables available.',
    description: 'Sit-down restaurants and fast-casual dining along the ground floor.',
    hourlyToday: [16, 28, 52, 63, 58, 48, 44, 50, 66, 72, 61, 40, 22],
    hourlyWeekend: [22, 38, 64, 78, 72, 60, 56, 62, 76, 82, 70, 46, 26],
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
    hourlyToday: [42, 48, 38, 30, 28, 34, 40, 44, 46, 42, 36, 28, 20],
    hourlyWeekend: [52, 58, 46, 38, 36, 42, 48, 52, 54, 50, 42, 34, 24],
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
    hourlyToday: [20, 30, 42, 52, 61, 71, 79, 84, 80, 68, 52, 36, 23],
    hourlyWeekend: [28, 42, 58, 70, 80, 87, 92, 93, 86, 74, 56, 39, 25],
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
    hourlyToday: [26, 36, 44, 50, 54, 57, 64, 72, 70, 62, 48, 36, 26],
    hourlyWeekend: [34, 48, 58, 66, 72, 78, 84, 86, 80, 70, 56, 42, 30],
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
    hourlyToday: [12, 18, 24, 28, 31, 33, 39, 46, 48, 43, 34, 24, 16],
    hourlyWeekend: [18, 26, 36, 44, 52, 58, 64, 68, 62, 52, 40, 28, 18],
    hourly6h: [24, 28, 31, 33, 39, 36],
  },
  {
    id: 'cinema',
    name: 'SM Cinema',
    category: 'Entertainment',
    location: 'Third Floor • Cinema',
    capacity: 66,
    people: '1,180',
    trend: '+11% / hr',
    peakWindow: '6 PM – 9 PM',
    quietWindow: '1 PM – 4 PM',
    note: 'Lobby is busy ahead of evening screenings.',
    description: 'Cinema lobby, ticketing, snackbar and auditoriums.',
    hourlyToday: [12, 20, 30, 40, 50, 66, 76, 82, 86, 88, 80, 60, 36],
    hourlyWeekend: [18, 30, 46, 60, 72, 82, 90, 94, 96, 92, 84, 64, 40],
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
    hourlyToday: [18, 26, 34, 42, 48, 42, 52, 64, 68, 60, 44, 30, 18],
    hourlyWeekend: [26, 38, 50, 62, 70, 74, 82, 88, 86, 74, 54, 38, 24],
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
    hourlyToday: [22, 32, 44, 52, 56, 59, 68, 76, 74, 64, 50, 36, 24],
    hourlyWeekend: [30, 44, 60, 72, 78, 84, 90, 92, 86, 74, 58, 42, 28],
    hourly6h: [44, 52, 56, 59, 68, 66],
  },
];

export function getArea(id: string): Area {
  return AREAS.find((a) => a.id === id) ?? AREAS[0];
}

export function statusTone(capacity: number): Tone {
  if (capacity >= 60) return 'error';
  if (capacity >= 35) return 'tertiary';
  return 'secondary';
}

export function statusLabel(capacity: number): string {
  if (capacity >= 60) return 'Too Crowded';
  if (capacity >= 35) return 'Building Up';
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

const prettyHour = (label: string): string => {
  const hour = parseInt(label, 10);
  const suffix = label.slice(-1) === 'A' ? 'AM' : 'PM';
  return `${hour} ${suffix}`;
};

function bestWindowFrom(series: number[]): string {
  let best = 0;
  for (let i = 1; i < series.length - 2; i += 1) {
    const window = series[i] + series[i + 1] + series[i + 2];
    const current = series[best] + series[best + 1] + series[best + 2];
    if (window < current) best = i;
  }
  return `${prettyHour(HOURS[best])} – ${prettyHour(HOURS[best + 2])}`;
}

const DAILY_SHAPE = [16, 24, 40, 46, 36, 44, 52, 60, 62, 50, 36, 26];

function manilaHour(date: Date): number {
  const local = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  return local.getUTCHours() + local.getUTCMinutes() / 60;
}

function shapeAt(hour: number): number {
  if (hour < 10 || hour >= 21) return 0;
  const index = clamp(Math.floor(hour) - 10, 0, DAILY_SHAPE.length - 2);
  const fraction = clamp(hour - Math.floor(hour), 0, 1);
  const from = DAILY_SHAPE[index];
  const to = DAILY_SHAPE[index + 1];
  return Math.round(from + (to - from) * fraction);
}

/** Lower, clock-driven simulation of each area, with best-time windows derived from the curve. */
export function simulateAreas(date: Date = new Date()): Area[] {
  const hour = manilaHour(date);
  const shape = shapeAt(hour);
  const nextShape = shapeAt(hour + 1);

  return AREAS.map((area) => {
    const weight = 0.5 + 0.5 * (area.capacity / 91);
    const capacity = clamp(Math.round(shape * weight), 0, 70);
    const hourlyToday = area.hourlyToday
      .slice(0, HOURS.length)
      .map((v) => clamp(Math.round(v * 0.62), 8, 70));
    const hourlyWeekend = area.hourlyWeekend
      .slice(0, HOURS.length)
      .map((v) => clamp(Math.round(v * 0.62), 8, 70));
    const hourly6h = area.hourly6h.map((v) => clamp(Math.round(v * 0.62), 8, 70));
    const delta = Math.round((nextShape - shape) * weight);
    const atFull = CAPACITY_100[area.id] ?? MALL_CAPACITY / AREAS.length;
    return {
      ...area,
      capacity,
      people: Math.round((atFull * capacity) / 100).toLocaleString(),
      trend: `${delta >= 0 ? '+' : ''}${delta}% / hr`,
      hourlyToday,
      hourlyWeekend,
      hourly6h,
      quietWindow: bestWindowFrom(hourlyToday),
      note:
        capacity === 0
          ? 'Mall is closed — opens at 10 AM.'
          : capacity >= 60
            ? 'Queues building in this area — expect a short wait.'
            : capacity >= 35
              ? 'Moderate flow; space is usually available.'
              : 'Plenty of space right now.',
    };
  });
}

export function simulatePulse(areas: Area[]) {
  const average = (key: 'hourlyToday' | 'hourlyWeekend') =>
    HOURS.map((_, index) =>
      Math.round(areas.reduce((sum, area) => sum + area[key][index], 0) / areas.length),
    );
  return {
    ...MALL_PULSE,
    capacity: Math.round(areas.reduce((sum, area) => sum + area.capacity, 0) / areas.length),
    people: areas
      .reduce((sum, area) => sum + parseInt(area.people.replace(/,/g, ''), 10), 0)
      .toLocaleString(),
    hourlyToday: average('hourlyToday'),
    hourlyWeekend: average('hourlyWeekend'),
    quietWindow: bestWindowFrom(
      HOURS.map((_, index) =>
        Math.round(areas.reduce((sum, area) => sum + area.hourlyToday[index], 0) / areas.length),
      ),
    ),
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
