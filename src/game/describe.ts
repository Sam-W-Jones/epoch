import type { LevelDef, PlotKind } from '../data/buildings';
import { RESOURCES, RESOURCE_INFO } from '../data/resources';

/** Names and one-line descriptions for the kinds of ground. */
export const GROUND: Record<PlotKind, { name: string; blurb: string }> = {
  lot: { name: 'Town lot', blurb: 'Level ground inside the valley, fit for houses and the trades of a town.' },
  field: { name: 'Field', blurb: 'Good soil outside the wall, within reach of river water.' },
  river: { name: 'River bank', blurb: 'A firm stretch of bank where boats can be drawn up.' },
  grove: { name: 'Grove', blurb: 'Poplar and tamarisk under the northern hills.' },
  clay: { name: 'Clay bed', blurb: 'River clay, the stuff the city will be made of.' },
  wall: { name: 'Valley mouth', blurb: 'The narrow eastern end of the valley, where a wall would close it.' },
  monument: { name: 'Sacred ground', blurb: 'The high ground west of the square, kept for the god of the city.' },
};

/** What a level gives, as short phrases. */
export function effects(def: LevelDef): string[] {
  const out: string[] = [];
  if (def.housing) out.push(`Houses ${def.housing}`);
  if (def.output) {
    for (const r of RESOURCES) {
      const n = def.output[r];
      if (n) out.push(`${n} ${RESOURCE_INFO[r].name.toLowerCase()} a minute`);
    }
  }
  if (def.storage) out.push(`Stores ${def.storage} more of each good`);
  if (def.favourCap) out.push(`Holds ${def.favourCap} more favour`);
  if (def.barter) out.push(`Barter at ${Math.round(def.barter * 100)}%`);
  if (def.growth) out.push(`People arrive ${Math.round(def.growth * 100)}% faster`);
  if (def.workers) out.push(`${def.workers} workers`);
  return out;
}

/** A whole number for display. */
export function whole(n: number): string {
  return Math.floor(n + 1e-6).toLocaleString('en-GB');
}

/** A rate per minute with its sign. */
export function rate(n: number): string {
  const a = Math.abs(n);
  const text = a >= 10 ? Math.round(a).toString() : a.toFixed(1);
  if (a < 0.05) return '0';
  return `${n < 0 ? '−' : '+'}${text}`;
}

export function clock(hour: number): string {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export function duration(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60), s = Math.round(seconds - m * 60);
  return s ? `${m}m ${s}s` : `${m}m`;
}
