import raw from './floors.json';

export type FloorId = 'gf' | '2f';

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

export function toneFor(pct: number): 'quiet' | 'mod' | 'busy' {
  if (pct >= 75) return 'busy';
  if (pct >= 50) return 'mod';
  return 'quiet';
}

/** Scale the design's zone snapshot to the app's current simulated mall level. */
export function liveZone(zone: FloorZone, currentMallPct: number): FloorZone {
  const factor = currentMallPct === 0 ? 0 : Math.max(0.35, Math.min(1.2, currentMallPct / 60));
  const pct = Math.max(0, Math.min(100, Math.round(zone.pct * factor)));
  return {
    ...zone,
    pct,
    people: Math.round((zone.people * pct) / zone.pct),
    tip: zone.tip.replace(`${zone.pct}%`, `${pct}%`),
  };
}
