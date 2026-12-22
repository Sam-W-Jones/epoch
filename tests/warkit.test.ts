import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { foeArmy } from '../src/core/army';
import { simulate } from '../src/core/battle/sim';
import type { BattleSetup } from '../src/core/battle/types';
import { HERITAGE_IDS } from '../src/data/heritage';
import { HERITAGES } from '../src/data/heritages';
import { UNIT_IDS } from '../src/data/units';
import { Playback, SIDE_COLOURS } from '../src/game/battle/playback';
import { FIELD_SLAB, fieldHeight } from '../src/kit/warband';
import { WAR_KITS } from '../src/kit/warkits';
import { Particles } from '../src/render/particles';

const triangles = (g: BufferGeometry): number => g.getAttribute('position').count / 3;

/** Every way a city's knowledge can turn a soldier out: nothing known, everything known, and each upgrade alone. */
function knowledge(heritage: (typeof HERITAGE_IDS)[number]): ((tech: string) => boolean)[] {
  const techs = new Set<string>();
  for (const unit of Object.values(HERITAGES[heritage].units)) for (const u of unit.upgrades) techs.add(u.tech);
  return [() => false, () => true, ...[...techs].map((t) => (tech: string) => tech === t)];
}

describe.each(HERITAGE_IDS)('the %s war kit', (id) => {
  const kit = WAR_KITS[id];

  it('turns out every kind of soldier in gear it has', () => {
    for (const unit of UNIT_IDS) {
      for (const knows of knowledge(id)) {
        for (const side of SIDE_COLOURS) {
          for (const pick of [0, 0.37, 0.99]) {
            for (const crew of unit === 'cart' ? (['driver', 'fighter'] as const) : [undefined]) {
              const look = kit.soldier(unit, knows, side, pick, crew);
              for (const g of look.gear) expect(kit.gear[g], `${unit} wears ${g}`).toBeDefined();
              expect(new Set(look.gear).size, `${unit} wears nothing twice`).toBe(look.gear.length);
            }
          }
        }
      }
    }
  });

  it('keeps each piece of gear light enough to draw a thousand times', () => {
    for (const [name, def] of Object.entries(kit.gear)) {
      const n = triangles(def.geo);
      expect(Number.isInteger(n), `${name}: whole triangles`).toBe(true);
      expect(n, `${name}: something to draw`).toBeGreaterThan(0);
      expect(n, `${name}: triangles`).toBeLessThanOrEqual(140);
    }
  });

  it('builds a cart with its team, its wheels and room for two', () => {
    const cart = kit.cart;
    expect(cart.hubs.length).toBeGreaterThanOrEqual(2);
    expect(cart.team.length).toBeGreaterThanOrEqual(2);
    expect(cart.beast.hips).toHaveLength(4);
    expect(cart.crew).toHaveLength(2);
    expect(cart.radius).toBeGreaterThan(0.2);
    for (const hub of cart.hubs) expect(hub[1], 'wheels stand on the ground').toBeCloseTo(cart.radius, 5);
    for (const g of [cart.body, cart.wheel, cart.beast.body, cart.beast.leg]) expect(triangles(g)).toBeGreaterThan(0);
  });

  it('dresses the edge of the field and leaves the middle of it clear', () => {
    const a = kit.dressing(7), b = kit.dressing(7);
    const pos = a.geometry.getAttribute('position');
    expect(pos.count).toBeGreaterThan(300);
    expect(pos.count / 3, 'triangles').toBeLessThan(40000);
    expect(Array.from(b.geometry.getAttribute('position').array)).toEqual(Array.from(pos.array));
    let inside = 0, outside = 0, sunk = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (Math.abs(x) < 50 && Math.abs(z) < 38) inside++;
      if (x < FIELD_SLAB.x0 - 1 || x > FIELD_SLAB.x1 + 1 || z < FIELD_SLAB.z0 - 1 || z > FIELD_SLAB.z1 + 1) outside++;
      if (y < fieldHeight(x, z) - 1.5) sunk++;
    }
    expect(inside, 'nothing stands where the armies fight').toBe(0);
    expect(outside, 'nothing hangs off the slab').toBe(0);
    expect(sunk, 'nothing is buried').toBe(0);
  });
});

describe('battle playback', () => {
  // The last and largest enemy of each people, fought by an army with one of everything.
  const setup = (id: (typeof HERITAGE_IDS)[number], seed: number): BattleSetup => {
    const h = HERITAGES[id];
    const foe = h.foeList[h.foeList.length - 1];
    if (!foe) throw new Error('no foes');
    return {
      seed,
      sides: [
        {
          name: 'Us', heritage: id, arms: h.techList.map((t) => t.id), faith: 6, order: 6,
          squads: [
            { unit: 'spear', men: 16, rank: 0, sector: 'centre' },
            { unit: 'guard', men: 12, rank: 1, sector: 'centre' },
            { unit: 'skirmish', men: 10, rank: 0, sector: 'skirmish' },
            { unit: 'archer', men: 10, rank: 0, sector: 'reserve' },
            { unit: 'shock', men: 12, rank: 2, sector: 'left' },
            { unit: 'cart', men: 6, rank: 0, sector: 'right' },
          ],
          stances: { left: 'flank', centre: 'advance', right: 'advance' },
        },
        foeArmy(foe),
      ],
    };
  };

  it.each(HERITAGE_IDS)('plays a whole %s battle forwards, and from any moment in it', (id) => {
    const log = simulate(setup(id, 11));
    const particles = new Particles(600);
    const play = new Playback(log, WAR_KITS, particles);
    expect(play.duration).toBeGreaterThan(5);
    expect(play.group.children.length).toBeGreaterThan(0);

    // Forwards, in the steps a screen would take.
    for (let t = 0; t < play.duration; t += 1 / 20) play.advance(1 / 20);
    expect(play.time).toBeCloseTo(play.duration, 1);
    const result = log.result.squads;
    log.squads.forEach((info, i) => {
      const q = play.company(i);
      const standing = result[i]?.standing ?? NaN;
      expect(q.men, `${info.name} ends with the men the battle left it`).toBe(standing);
      // A cart is one figure and carries two men.
      expect(q.count, `${info.name}: figures on the field`).toBe(info.unit === 'cart' ? Math.ceil(standing / 2) : standing);
      expect(Number.isFinite(q.x) && Number.isFinite(q.z)).toBe(true);
    });

    // Dragging the timeline about lands on the same picture as watching to that moment.
    const at = play.duration * 0.45;
    play.seek(at);
    const dragged = log.squads.map((_, i) => ({ ...play.company(i) }));
    play.seek(0);
    for (let t = 0; t < at - 1e-6; t += 1 / 20) play.advance(Math.min(1 / 20, at - t));
    log.squads.forEach((info, i) => {
      const q = play.company(i), d = dragged[i];
      expect(q.count, `${info.name}: men`).toBe(d?.count);
      expect(q.state, `${info.name}: state`).toBe(d?.state);
      expect(q.x).toBeCloseTo(d?.x ?? NaN, 3);
      expect(q.z).toBeCloseTo(d?.z ?? NaN, 3);
    });
    play.dispose();
  });
});
