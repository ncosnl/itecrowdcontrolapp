import raw from './floors.json';
import {
  Area,
  AREA_META,
  BUSY_THRESHOLD,
  CrowdCheckIn,
  estimateWaitMins,
  FloorId,
  MODERATE_THRESHOLD,
} from './areas';

export type { FloorId };

export interface FloorZone {
  id: string;
  short: string;
  name: string;
  wing: string;
  left: number;
  top: number;
  width: number;
  height: number;
  anchorLeft: number;
  anchorTop: number;
  pct: number;
  people: number;
  flow: string;
  dwell: string;
  tip: string;
  waitMins?: number;
  areaId?: string;
  hasCheckIn?: boolean;
}

export interface FloorData {
  label: string;
  totalPpl: string;
  zones: FloorZone[];
}

export const FLOORS = raw as Record<FloorId, FloorData>;

export const FLOOR_IMAGES: Record<FloorId, any> = {
  gf: require('../assets/floor-ground.png'),
  '2f': require('../assets/floor-2nd.png'),
};

export const ZONE_TO_AREA: Record<string, string> = {
  'northwest-entry': 'ground-floor',
  'north-wellness': 'north-wing',
  'sm-store-gf': 'sm-store',
  'central-fashion': 'main-mall-wing',
  'sm-supermarket': 'supermarket',
  'central-retail': 'upper-ground',
  'southwest-retail': 'coffee-snacks',
  'south-dining': 'food-court',
  cyberzone: 'appliance-tech',
  'mobile-telecom': 'second-floor',
  'sm-store-2f': 'sm-store',
  'home-hardware': 'appliance-tech',
  'atrium-kiosks': 'second-floor',
  cinema: 'cinema',
  'storyland-dining': 'fun-park',
  'south-dining-2f': 'restaurant-row',
};

export type ZoneTone = 'closed' | 'quiet' | 'mod' | 'busy';

/** Matches the app-wide statusTone thresholds (55% Busy, 35% Moderate, 0% Closed). */
export function toneFor(pct: number): ZoneTone {
  if (pct <= 0) return 'closed';
  if (pct >= BUSY_THRESHOLD) return 'busy';
  if (pct >= MODERATE_THRESHOLD) return 'mod';
  return 'quiet';
}

/** Scale zone snapshot to simulated mall level + integrate recent shopper check-ins & wait estimates. */
export function liveZone(
  zone: FloorZone,
  currentMallPct: number,
  checkIns: CrowdCheckIn[] = [],
  areas?: Area[],
): FloorZone {
  const areaId = ZONE_TO_AREA[zone.id] ?? 'ground-floor';
  const matchedArea = areas?.find((a) => a.id === areaId);
  const baseWait = matchedArea?.baseWaitMins ?? AREA_META[areaId]?.baseWaitMins ?? 10;
  const nowMs = Date.now();
  const recent = checkIns.filter(
    (c) =>
      (c.zoneId === zone.id ||
        (!c.zoneId && c.areaId === areaId) ||
        (matchedArea?.zoneId === zone.id && c.areaId === areaId)) &&
      c.timestamp <= nowMs &&
      nowMs - c.timestamp <= 30 * 60 * 1000,
  );

  let pct: number;
  if (matchedArea) {
    if (currentMallPct === 0 || matchedArea.capacity <= 0) {
      pct = 0;
    } else if (matchedArea.zoneId === zone.id) {
      pct = matchedArea.capacity;
    } else {
      const primaryZone = Object.values(FLOORS)
        .flatMap((f) => f.zones)
        .find((z) => z.id === matchedArea.zoneId);
      const relOffset = primaryZone
        ? Math.max(-6, Math.min(6, Math.round((zone.pct - primaryZone.pct) * 0.25)))
        : 0;
      pct = Math.max(5, Math.min(95, matchedArea.capacity + relOffset));
    }
  } else {
    const nudge = Math.max(
      -16,
      Math.min(
        16,
        recent.reduce(
          (sum, c) => sum + (c.feeling === 'busy' ? 12 : c.feeling === 'quiet' ? -10 : 0),
          0,
        ),
      ),
    );
    const factor = currentMallPct === 0 ? 0 : Math.max(0.35, Math.min(1.25, currentMallPct / 58));
    const basePct = Math.round(zone.pct * factor);
    pct = basePct === 0 ? 0 : Math.max(5, Math.min(95, basePct + nudge));
  }

  const people = zone.pct > 0 && pct > 0 ? Math.round((zone.people * pct) / zone.pct) : 0;
  const newTone = toneFor(pct);
  const waitMins = estimateWaitMins(baseWait, pct);

  let tip = zone.tip.replace(`${zone.pct}%`, `${pct}%`);
  if (pct === 0) {
    tip = `${zone.name} is currently closed. Regular mall hours are 10 AM – 9 PM.`;
  } else if (newTone === 'quiet') {
    tip = `${zone.name} is quiet (~${waitMins} min wait, ~${people.toLocaleString()} people) — easy to browse right now.`;
  } else if (newTone === 'mod') {
    tip = `${zone.name} has moderate traffic (~${waitMins} min wait, ~${people.toLocaleString()} people) — space is available.`;
  } else if (newTone === 'busy') {
    tip = `${zone.name} is busy (~${waitMins} min wait, ~${people.toLocaleString()} people) — consider visiting off-peak.`;
  }

  return {
    ...zone,
    pct,
    people,
    waitMins,
    areaId,
    hasCheckIn: recent.length > 0,
    flow: pct === 0 ? 'Closed' : zone.flow,
    tip,
  };
}
