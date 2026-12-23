import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { foeArmy } from '../src/core/army';
import { simulate } from '../src/core/battle/sim';
import type { BattleSetup } from '../src/core/battle/types';
import { HERITAGE_IDS } from '../src/data/heritage';
import { HERITAGES } from '../src/data/heritages';
import { UNIT_IDS } from '../src/data/units';
import { Playback, SIDE_COLOURS } from '../src/game/battle/playback';
import { KITS } from '../src/kit/kits';
import { FOE_RED, PARTY_KITS, PARTY_PIECES, ROLE_IDS, readsAsFoe } from '../src/kit/parties';
import { FIELD_SLAB, fieldHeight, type GearDef } from '../src/kit/warband';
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
  }, 60_000);
});

// ------------------------------------------------------------------ the party kits

/** What the foe's side is drawn in: the second of the two sides a battlefield has. */
describe('the foe\'s red', () => {
  it('is the red the other side is drawn in, which no part of the city\'s own party may be taken for', () => {
    // `parties.ts` may not import the playback's colours, so it keeps a copy of the foe's, and this holds the two together.
    expect(FOE_RED.getHex()).toBe(SIDE_COLOURS[1].main.getHex());
    expect(readsAsFoe(SIDE_COLOURS[1].main)).toBe(true);
    for (const c of [SIDE_COLOURS[0].main, SIDE_COLOURS[0].dark, SIDE_COLOURS[0].pale]) expect(readsAsFoe(c)).toBe(false);
  });
});

describe.each(HERITAGE_IDS)('the %s party kit', (id) => {
  const party = PARTY_KITS[id], base = WAR_KITS[id], dress = KITS[id].dress;
  const PICKS = [0, 0.37, 0.99];
  /** Every look of every role, at the picks the soldiers' test uses, on either side. */
  const looks = ROLE_IDS.flatMap((role) => SIDE_COLOURS.flatMap((side) => PICKS.map((pick) => ({ role, side, pick, look: party.role(role, dress, side, pick) }))));
  const sidedIn = (gear: readonly string[]): string[] => gear.filter((g) => party.kit.gear[g]?.sided);

  it('is the people\'s war kit with the party\'s five pieces added, sharing every old piece with the real soldiers', () => {
    expect([...PARTY_PIECES]).toEqual(['sackBack', 'basketHead', 'jarShoulder', 'tablet', 'mallet']);
    expect(Object.keys(party.kit.gear).sort()).toEqual([...Object.keys(base.gear), ...PARTY_PIECES].sort());
    // The very same pieces, so the Warband draws them once for the soldiers and the party together.
    for (const [name, def] of Object.entries(base.gear)) expect(party.kit.gear[name], name).toBe(def);
    // The people's war kit itself is not touched.
    for (const piece of PARTY_PIECES) expect(base.gear[piece], piece).toBeUndefined();
    expect(party.kit.cart).toBe(base.cart);
    expect(party.kit.soldier).toBe(base.soldier);
  });

  it('turns out every role in gear it has, nothing twice, and exactly one piece that takes the side colour', () => {
    expect(ROLE_IDS).toEqual(['elder', 'porter', 'factor', 'builder', 'scribe']);
    for (const { role, look, pick } of looks) {
      const where = `${role} at ${pick}`;
      for (const g of look.gear) expect(party.kit.gear[g], `${where} wears ${g}`).toBeDefined();
      expect(new Set(look.gear).size, `${where} wears nothing twice`).toBe(look.gear.length);
      expect(sidedIn(look.gear), `${where}: the one piece that is his city's colour`).toHaveLength(1);
    }
  });

  it('keeps the city\'s colour to a sash, a headband or a waist band, and no cap, plume or ribbon ever takes it', () => {
    for (const { role, look } of looks) {
      expect(['sash', 'headband', 'waistBand'], role).toContain(sidedIn(look.gear)[0]);
      for (const g of ['capBand', 'archerBand', 'plume', 'heraldRibbons']) expect(look.gear, `${role} wears ${g}`).not.toContain(g);
    }
    // And a piece takes the side colour only if its kit says so: nothing the party adds does.
    for (const piece of PARTY_PIECES) expect(party.kit.gear[piece]?.sided, piece).toBeFalsy();
  });

  it('makes each new piece light enough to draw a thousand times, and wears it where the brief puts it', () => {
    const where: Record<(typeof PARTY_PIECES)[number], string> = { sackBack: 'body', basketHead: 'head', jarShoulder: 'body', tablet: 'handL', mallet: 'handR' };
    for (const piece of PARTY_PIECES) {
      const def = party.kit.gear[piece] as GearDef;
      const n = triangles(def.geo);
      expect(Number.isInteger(n), `${piece}: whole triangles`).toBe(true);
      expect(n, `${piece}: something to draw`).toBeGreaterThanOrEqual(1);
      expect(n, `${piece}: triangles`).toBeLessThanOrEqual(140);
      expect(def.anchor, piece).toBe(where[piece]);
    }
  });

  it('dresses the porter in the load his pick gives him, one load and one only', () => {
    const loads = ['sackBack', 'basketHead', 'jarShoulder'];
    const bore = (pick: number): string[] => party.role('porter', dress, SIDE_COLOURS[0], pick).gear.filter((g) => loads.includes(g));
    expect(bore(0)).toEqual(['sackBack']);
    expect(bore(0.32)).toEqual(['sackBack']);
    expect(bore(0.37)).toEqual(['basketHead']);
    expect(bore(0.66)).toEqual(['basketHead']);
    expect(bore(0.7)).toEqual(['jarShoulder']);
    expect(bore(0.99)).toEqual(['jarShoulder']);
    for (let k = 0; k < 100; k++) expect(bore(k / 100)).toHaveLength(1);
    // Nobody but a porter carries one.
    for (const role of ROLE_IDS.filter((r) => r !== 'porter')) for (let k = 0; k < 10; k++) expect(party.role(role, dress, SIDE_COLOURS[0], k / 10).gear.filter((g) => loads.includes(g))).toEqual([]);
  });

  it('gives each role what the brief says of him: a mallet for the builder, a tablet for the factor and the scribe, a beard for the elder', () => {
    const gear = (role: string): readonly string[] => party.role(role, dress, SIDE_COLOURS[0], 0.5).gear;
    expect(gear('builder')).toContain('mallet');
    expect(gear('builder')).toContain('capLeather');
    expect(gear('factor')).toContain('tablet');
    expect(gear('scribe')).toContain('tablet');
    expect(gear('elder')).toContain('beard');
    for (const role of ROLE_IDS.filter((r) => r !== 'builder')) expect(gear(role), role).not.toContain('mallet');
    for (const role of ROLE_IDS.filter((r) => r !== 'factor' && r !== 'scribe')) expect(gear(role), role).not.toContain('tablet');
    expect(new Set(ROLE_IDS.map((r) => gear(r).join(','))).size, 'five roles, five ways of dressing').toBe(5);
    // Only the builder has anything in his hand to hold up as a tool: his weapon is the blade, and everyone else's is nothing.
    for (const { role, look } of looks) expect(look.weapon, role).toBe(role === 'builder' ? 'blade' : 'none');
  });

  it('turns out a role it does not know as an elder', () => {
    for (const pick of PICKS) {
      const elder = party.role('elder', dress, SIDE_COLOURS[0], pick), stranger = party.role('astronomer', dress, SIDE_COLOURS[0], pick);
      expect(stranger.gear).toEqual(elder.gear);
      expect(stranger.weapon).toBe(elder.weapon);
    }
  });

  it('dresses people in their own people\'s cloth, and the builders in the founders\'', () => {
    const hex = (cs: readonly { getHex(): number }[]): number[] => cs.map((c) => c.getHex());
    for (const { role, look } of looks) {
      if (role === 'builder') {
        // The founders' colours, unless they would pass for the foe's, and then the people's own.
        const kept = hex([dress.founders.tunic]);
        expect(hex(dress.tunics), role).toContain(look.tunic.getHex());
        if (!readsAsFoe(dress.founders.tunic)) expect(look.tunic.getHex()).toBe(kept[0]);
        if (!readsAsFoe(dress.founders.kilt)) expect(look.kilt.getHex()).toBe(dress.founders.kilt.getHex());
      } else {
        expect(hex(dress.tunics), `${role}'s tunic`).toContain(look.tunic.getHex());
        expect(hex(dress.kilts), `${role}'s kilt`).toContain(look.kilt.getHex());
      }
    }
  });

  // The rule covers the cloth a party role takes from `dress` (and his skin and hair): tunic, kilt, skin, hair. A piece of gear's own fixed colours are left out on purpose, by the lead's ruling: the
  // Middle Sea robe's thin madder hem is the robe its heralds already wear in battle, the sack's tie is a tie, and the amphora is fired clay.
  it('takes every role\'s cloth from the people\'s dress, and none of it (nor his skin or hair) reads as the foe\'s red, at any pick or on either side', () => {
    for (const role of ROLE_IDS) {
      for (const side of SIDE_COLOURS) {
        for (let k = 0; k <= 100; k++) {
          const look = party.role(role, dress, side, k / 100);
          for (const key of ['skin', 'hair', 'tunic', 'kilt'] as const) expect(readsAsFoe(look[key]), `${role} at ${k / 100}: his ${key} is ${look[key].getHexString()}`).toBe(false);
        }
      }
    }
  });

  it('shaves the Two Rivers scribe by giving him his skin for hair, and nobody else', () => {
    for (const pick of PICKS) {
      const scribe = party.role('scribe', dress, SIDE_COLOURS[0], pick);
      if (id === 'two-rivers') expect(scribe.hair.getHex()).toBe(scribe.skin.getHex());
      else expect(scribe.hair.getHex()).not.toBe(scribe.skin.getHex());
      for (const role of ROLE_IDS.filter((r) => r !== 'scribe')) {
        const look = party.role(role, dress, SIDE_COLOURS[0], pick);
        expect(look.hair.getHex(), role).not.toBe(look.skin.getHex());
      }
    }
  });
});
