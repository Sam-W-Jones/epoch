import { describe, expect, it } from 'vitest';
import { ARMY_REST, ARMY_ROOM, MEND_SECONDS, MIN_CIVILIANS, REPEAT_PRIZE, companyName, type Company } from '../src/core/army';
import { simulate } from '../src/core/battle/sim';
import { City } from '../src/core/city';
import { SAVE_VERSION, parseSave, serialize } from '../src/core/save';
import { AEGEAN, HERITAGE_LIST } from '../src/data/heritages';
import type { TechId } from '../src/data/techs';
import { SECTOR_ROOM, VETERANCY, rankOf, type UnitId } from '../src/data/units';
import { H, know, refill, run } from './helpers';

/**
 * The army as the city keeps it: soldiers are people taken from work, a
 * company has to drill before it can fight, the dead do not come home and
 * what a company has learned is thinned by recruits.
 */

/** A city big enough to spare soldiers, that knows how to arm the given kinds. */
function town(people = 60, ...techs: TechId[]): City {
  const city = know(new City(H), 'levy', 'slings', ...techs);
  city.state.population = people;
  // Roofs for everyone, so that nobody drifts away while the tests run.
  for (const id of ['lot-a1', 'lot-a2', 'lot-a3', 'lot-c1', 'lot-c2', 'lot-c3']) city.state.plots[id] = { building: 'house', level: 4, job: null };
  city.load(city.state);
  refill(city);
  return city;
}

/** Muster a kind and drill it. */
function raise(city: City, unit: UnitId): Company {
  refill(city);
  const done = city.muster(unit);
  expect(done, `muster ${unit}`).toEqual({ ok: true });
  const c = city.state.army.companies[city.state.army.companies.length - 1] as Company;
  c.drill = 0;
  return c;
}

describe('mustering', () => {
  it('starts with nobody under arms', () => {
    const city = new City(H);
    expect(city.state.army.companies).toEqual([]);
    expect(city.soldiers).toBe(0);
    expect(city.economy.soldiers).toBe(0);
    expect(city.economy.workforce).toBe(Math.floor(city.state.population));
  });

  it('needs the discovery, and says which', () => {
    const city = new City(H);
    city.state.population = 60;
    refill(city);
    const refused = city.canMuster('spear');
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.tech).toBe('levy');
    expect(city.unitKnown('spear')).toBe(false);
    know(city, 'levy');
    expect(city.unitKnown('spear')).toBe(true);
    expect(city.canMuster('spear').ok).toBe(true);
    // Axemen need bronze arms; the guard needs a king as well.
    expect(city.canMuster('shock')).toMatchObject({ ok: false, tech: 'arms' });
    expect(city.canMuster('guard')).toMatchObject({ ok: false, tech: 'kingship' });
  });

  it('needs the goods and the people', () => {
    const city = town(MIN_CIVILIANS + 15);
    expect(city.spare).toBe(15);
    expect(city.canMuster('spear').ok).toBe(false);
    city.state.population = MIN_CIVILIANS + 16;
    city.load(city.state);
    expect(city.canMuster('spear').ok).toBe(true);
    city.state.resources.timber = 0;
    expect(city.canMuster('spear').ok).toBe(false);
  });

  it('takes the men out of the workforce and the goods out of the stores', () => {
    const city = town(60);
    const before = { ...city.state.resources }, workers = city.economy.workforce;
    expect(city.muster('spear')).toEqual({ ok: true });
    const def = H.units.spear;
    expect(city.soldiers).toBe(def.stats.men);
    expect(city.economy.workforce).toBe(workers - def.stats.men);
    expect(city.state.resources.food).toBeCloseTo(before.food - (def.cost.food ?? 0));
    expect(city.state.resources.timber).toBeCloseTo(before.timber - (def.cost.timber ?? 0));
    // They are still people of the city: they eat and they are counted.
    expect(Math.floor(city.state.population)).toBe(60);
    expect(city.drain().some((e) => e.type === 'mustered')).toBe(true);
  });

  it('means fewer hands in the fields', () => {
    const city = town(40);
    city.state.plots['field-1'] = { building: 'farm', level: 1, job: null };
    city.state.plots['grove-1'] = { building: 'woodcutter', level: 1, job: null };
    city.state.population = MIN_CIVILIANS + 16;
    city.load(city.state);
    expect(city.economy.employed).toBe(city.economy.wanted);
    const full = city.economy.gross.food + city.economy.gross.timber;
    raise(city, 'spear');
    expect(city.economy.employed).toBeLessThan(city.economy.wanted);
    expect(city.economy.gross.food + city.economy.gross.timber).toBeLessThan(full);
  });

  it('drills a new company before it can march', () => {
    const city = town(60);
    city.muster('spear');
    const c = city.state.army.companies[0] as Company;
    expect(c.drill).toBe(H.units.spear.drill);
    expect(city.canFight('herders')).toMatchObject({ ok: false, reason: 'No company is ready to march.' });
    const events = run(city, H.units.spear.drill + 1);
    expect(events.some((e) => e.type === 'drilled' && e.company === c.id)).toBe(true);
    expect(city.canFight('herders').ok).toBe(true);
  });

  it('numbers its companies and finds each a place in the line', () => {
    const city = town(140, 'shields', 'spearwall', 'bow', 'arms', 'warcarts', 'kingship');
    const posts = (['spear', 'spear', 'spear', 'spear', 'skirmish', 'archer', 'shock', 'cart', 'guard'] as UnitId[]).map((u) => raise(city, u));
    expect(posts.map((c) => c.sector)).toEqual(['centre', 'centre', 'centre', 'left', 'skirmish', 'reserve', 'right', 'right', 'reserve']);
    expect(posts.slice(0, 4).map((c) => companyName(H, c))).toEqual(['1st Spearmen', '2nd Spearmen', '3rd Spearmen', '4th Spearmen']);
    // A number set free is used again.
    city.disband(posts[1]!.id);
    expect(companyName(H, raise(city, 'spear'))).toBe('2nd Spearmen');
  });

  it('has room for twelve companies and no more', () => {
    const city = town(400, 'shields');
    for (let i = 0; i < ARMY_ROOM; i++) raise(city, i % 3 === 2 ? 'skirmish' : 'spear');
    expect(city.state.army.companies.length).toBe(ARMY_ROOM);
    refill(city);
    expect(city.canMuster('spear')).toMatchObject({ ok: false, reason: 'The army has no room for another company.' });
    for (const [sector, room] of Object.entries(SECTOR_ROOM)) expect(city.state.army.companies.filter((c) => c.sector === sector).length).toBe(room);
  });

  it('sends a company home when it is disbanded', () => {
    const city = town(60);
    const workers = city.economy.workforce;
    const c = raise(city, 'spear');
    expect(city.disband(c.id)).toEqual({ ok: true });
    expect(city.soldiers).toBe(0);
    expect(city.economy.workforce).toBe(workers);
    expect(city.disband(c.id).ok).toBe(false);
  });
});

describe('the line of battle', () => {
  it('puts only troops with something to throw out in front', () => {
    const city = town(80);
    const spear = raise(city, 'spear'), slingers = raise(city, 'skirmish');
    expect(city.post(spear.id, 'skirmish').ok).toBe(false);
    expect(city.post(spear.id, 'left')).toEqual({ ok: true });
    expect(spear.sector).toBe('left');
    expect(city.post(slingers.id, 'reserve')).toEqual({ ok: true });
    expect(city.post(slingers.id, 'skirmish')).toEqual({ ok: true });
  });

  it('has only so much room on a wing', () => {
    const city = town(120);
    const a = raise(city, 'spear'), b = raise(city, 'spear'), c = raise(city, 'spear');
    city.post(a.id, 'left');
    city.post(b.id, 'left');
    expect(city.post(c.id, 'left')).toMatchObject({ ok: false });
    // A company can always stay where it is.
    expect(city.post(a.id, 'left')).toEqual({ ok: true });
  });

  it('takes orders for each part of the line, and the centre does not go round', () => {
    const city = town(60);
    expect(city.setStance('left', 'flank')).toEqual({ ok: true });
    expect(city.setStance('centre', 'hold')).toEqual({ ok: true });
    expect(city.setStance('centre', 'flank').ok).toBe(false);
    expect(city.state.army.stances).toEqual({ left: 'flank', centre: 'hold', right: 'advance' });
  });
});

describe('going to war', () => {
  it('meets its foes in order, and only those of its own epoch', () => {
    const city = town(60);
    raise(city, 'spear');
    const foes = city.foes();
    expect(foes.map((f) => f.open)).toEqual([true, false, false, false, false, false]);
    expect(city.canFight('upriver')).toMatchObject({ ok: false, reason: 'Nearer enemies must be dealt with first.' });
    expect(city.canFight('kesh').ok).toBe(false);
    expect(city.canFight('nobody').ok).toBe(false);
    city.state.army.beaten = { herders: 1, upriver: 1, marsh: 1 };
    expect(city.canFight('kesh')).toMatchObject({ ok: false });
    city.state.epoch = 2;
    expect(city.canFight('kesh').ok).toBe(true);
  });

  it('cannot march with no soldiers', () => {
    expect(town(60).canFight('herders')).toMatchObject({ ok: false, reason: 'The city has no soldiers.' });
  });

  it('fights the battle it was shown', () => {
    const city = town(60);
    raise(city, 'spear');
    const setup = city.battleSetup('herders');
    expect(setup?.sides[0].squads.map((q) => [q.unit, q.men, q.sector, q.name])).toEqual([['spear', 16, 'centre', '1st Spearmen']]);
    expect(setup?.sides[1].squads.map((q) => [q.unit, q.men])).toEqual([['spear', 9], ['skirmish', 6]]);
    const fought = city.fight('herders');
    expect(fought.ok).toBe(true);
    if (!fought.ok) return;
    expect(fought.log.setup).toEqual(setup);
    // Watching it again is fighting it again from the same setup.
    expect(simulate(city.state.army.last!.setup).result).toEqual(fought.log.result);
    expect(city.state.army.last).toBe(fought.record);
  });

  it('leaves out companies that are still drilling or have nobody fit', () => {
    const city = town(80);
    const a = raise(city, 'spear');
    city.muster('spear');
    const hurt = raise(city, 'skirmish');
    hurt.men = 0;
    hurt.wounded = 5;
    expect(city.battleSetup('herders')?.sides[0].squads.map((q) => q.company)).toEqual([a.id]);
  });

  it('pays for a battle in people, and is paid for a victory in goods and renown', () => {
    // An army big enough to be sure of winning, so that the test is about the books.
    const city = town(120, 'shields');
    for (const u of ['spear', 'spear', 'spear', 'skirmish', 'skirmish'] as UnitId[]) raise(city, u);
    city.state.resources = { food: 10, timber: 10, brick: 10, favour: 0 };
    const people = city.state.population, soldiers = city.soldiers;
    const fought = city.fight('herders');
    expect(fought.ok).toBe(true);
    if (!fought.ok) return;
    const { log, record } = fought;
    expect(log.result.winner).toBe(0);
    const mine = log.result.sides[0];
    expect(city.state.population).toBe(people - mine.dead);
    expect(city.soldiers).toBe(soldiers - mine.dead);
    expect(city.state.army.companies.reduce((n, c) => n + c.wounded, 0)).toBe(mine.wounded);
    const prize = H.foes.herders!.prize;
    expect(record.spoils).toEqual(prize);
    expect(city.state.resources.food).toBe(10 + (prize.food ?? 0));
    expect(city.state.resources.timber).toBe(10 + (prize.timber ?? 0));
    expect(record.first).toBe(true);
    expect(record.renown).toBe(H.foes.herders!.renown);
    expect(city.state.army.renown).toBe(H.foes.herders!.renown);
    expect(city.state.army.beaten).toEqual({ herders: 1 });
    expect(city.foes()[1]!.open).toBe(true);
    expect(city.drain().some((e) => e.type === 'battle' && e.foe === 'herders' && e.winner === 0 && e.first)).toBe(true);
    for (const c of city.state.army.companies) expect(c.battles).toBe(1);
    expect(city.state.army.companies.reduce((n, c) => n + c.kills, 0)).toBe(log.result.sides[1].dead + log.result.sides[1].wounded);
  });

  it('rests after a battle, and gets less for beating the same foe again', () => {
    const city = town(120, 'shields');
    for (const u of ['spear', 'spear', 'spear', 'skirmish', 'skirmish'] as UnitId[]) raise(city, u);
    expect(city.fight('herders').ok).toBe(true);
    expect(city.canFight('herders')).toMatchObject({ ok: false, reason: 'The army is resting after its last battle.' });
    expect(city.resting).toBeCloseTo(ARMY_REST);
    run(city, ARMY_REST + 1);
    expect(city.resting).toBe(0);
    city.state.resources = { food: 0, timber: 0, brick: 0, favour: 0 };
    const again = city.fight('herders');
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.record.first).toBe(false);
    expect(again.record.renown).toBe(0);
    expect(again.record.spoils.food).toBe(Math.round((H.foes.herders!.prize.food ?? 0) * REPEAT_PRIZE));
    expect(city.state.army.beaten.herders).toBe(2);
    // A different day each time.
    expect(again.record.setup.seed).not.toBe(city.battleSetup('herders')!.seed);
  });

  it('gets nothing for losing but the survivors', () => {
    const city = town(60);
    const c = raise(city, 'skirmish');
    city.state.army.beaten = { herders: 1, upriver: 1 };
    const stores = { ...city.state.resources };
    const fought = city.fight('marsh');
    expect(fought.ok).toBe(true);
    if (!fought.ok) return;
    expect(fought.log.result.winner).toBe(1);
    expect(fought.record.spoils).toEqual({});
    expect(fought.record.renown).toBe(0);
    expect(city.state.resources).toEqual(stores);
    expect(city.state.army.beaten.marsh).toBeUndefined();
    expect(c.battles).toBe(1);
  });

  it('brings its wounded back to the ranks in time', () => {
    const city = town(60);
    const c = raise(city, 'spear');
    c.men = 10;
    c.wounded = 4;
    run(city, MEND_SECONDS * 2 + 0.5);
    expect([c.men, c.wounded]).toEqual([12, 2]);
    run(city, MEND_SECONDS * 3);
    expect([c.men, c.wounded]).toEqual([14, 0]);
    expect(city.soldiers).toBe(14);
  });

  it('strikes a company that is wiped out from the roll', () => {
    // Two archers against the Great King: on some day or other neither gets away.
    let seen = false;
    for (let seed = 1; seed <= 80 && !seen; seed++) {
      const city = town(60, 'bow');
      city.state.seed = seed;
      city.state.epoch = 2;
      city.state.army.beaten = { herders: 1, upriver: 1, marsh: 1, kesh: 1, sealords: 1 };
      const c = raise(city, 'archer');
      c.men = 2;
      const fought = city.fight('greatking');
      expect(fought.ok).toBe(true);
      if (!fought.ok || !fought.record.lost.length) continue;
      seen = true;
      expect(fought.record.lost).toEqual(['1st Archers']);
      expect(city.state.army.companies).toEqual([]);
      expect(city.soldiers).toBe(0);
    }
    expect(seen).toBe(true);
  });
});

describe('experience', () => {
  it('comes from fighting, and more of it from winning', () => {
    const city = town(120, 'shields');
    for (const u of ['spear', 'spear', 'spear', 'skirmish'] as UnitId[]) raise(city, u);
    const fought = city.fight('herders');
    expect(fought.ok).toBe(true);
    if (!fought.ok) return;
    for (const c of city.state.army.companies) expect(c.xp).toBeGreaterThanOrEqual(8);
    const promoted = fought.record.promoted;
    for (const [id, rank] of promoted) expect(rankOf(city.company(id)!.xp)).toBe(rank);
    expect(city.state.army.companies.filter((c) => rankOf(c.xp) > 0).map((c) => c.id).sort()).toEqual(promoted.map(([id]) => id).sort());
  });

  it('makes a company fight as its rank', () => {
    const city = town(60);
    const c = raise(city, 'spear');
    c.xp = VETERANCY[2].xp;
    expect(city.battleSetup('herders')?.sides[0].squads[0]?.rank).toBe(2);
  });

  it('is thinned by recruits', () => {
    const city = town(60);
    const c = raise(city, 'spear');
    c.xp = 40;
    c.men = 6;
    c.wounded = 2;
    expect(city.missing(c)).toBe(8);
    const cost = city.reinforceCost(c);
    expect(cost).toEqual({ food: 20, timber: 15 });
    const food = city.state.resources.food, workers = city.economy.workforce;
    expect(city.reinforce(c.id)).toEqual({ ok: true });
    expect([c.men, c.wounded]).toEqual([14, 2]);
    expect(c.xp).toBeCloseTo(20);
    expect(city.state.resources.food).toBeCloseTo(food - 20);
    expect(city.economy.workforce).toBe(workers - 8);
    // New men have to be taught where to stand.
    expect(c.drill).toBeGreaterThan(0);
    expect(c.drill).toBeLessThan(H.units.spear.drill);
    expect(city.reinforce(c.id)).toMatchObject({ ok: false, reason: 'The company is at full strength.' });
  });

  it('cannot fill gaps with people the city does not have', () => {
    const city = town(MIN_CIVILIANS + 16);
    const c = raise(city, 'spear');
    c.men = 8;
    city.state.population = MIN_CIVILIANS + 8 + 3;
    city.load(city.state);
    expect(city.canReinforce(c.id).ok).toBe(false);
  });
});

describe('a city that shrinks', () => {
  it('loses soldiers it can no longer house or feed', () => {
    const city = town(40);
    raise(city, 'spear');
    raise(city, 'skirmish');
    city.state.population = 20;
    const events = run(city, 1);
    expect(city.soldiers).toBeLessThanOrEqual(Math.floor(city.state.population));
    expect(events.some((e) => e.type === 'deserted')).toBe(true);
  });
});

describe('a saved army', () => {
  function veteran(): City {
    const city = town(120, 'shields');
    for (const u of ['spear', 'spear', 'skirmish', 'skirmish'] as UnitId[]) raise(city, u);
    city.setStance('left', 'flank');
    city.setStance('centre', 'hold');
    expect(city.fight('herders').ok).toBe(true);
    city.muster('spear');
    return city;
  }

  it('comes back as it was', () => {
    const city = veteran();
    const loaded = parseSave(serialize(city.state, 'now'));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.army).toEqual(JSON.parse(JSON.stringify(city.state.army)));
    // And the battle it remembers can still be watched.
    expect(simulate(loaded.state.army.last!.setup).result).toEqual(simulate(city.state.army.last!.setup).result);
  });

  it('is empty in a city saved before there were armies', () => {
    const file = JSON.parse(serialize(veteran().state, 'now'));
    expect(file.version).toBe(SAVE_VERSION);
    file.version = 4;
    delete file.city.army;
    const loaded = parseSave(JSON.stringify(file));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.army.companies).toEqual([]);
    expect(loaded.state.army.last).toBeNull();
    expect(new City(H, loaded.state).economy.workforce).toBe(Math.floor(loaded.state.population));
  });

  it('is read with suspicion', () => {
    const file = JSON.parse(serialize(veteran().state, 'now'));
    const army = file.city.army;
    army.companies.push({ id: 99, unit: 'dragon', men: 50, sector: 'centre' });
    army.companies.push({ id: 98, unit: 'spear', men: 5000, wounded: -4, xp: 1e12, sector: 'skirmish', drill: 1e9, no: 1 });
    army.companies.push({ id: army.companies[0].id, unit: 'spear', men: 16, sector: 'centre' });
    army.stances = { left: 'sideways', centre: 'flank', right: 'hold' };
    army.beaten = { herders: 2, nobody: 5 };
    army.renown = -3;
    army.last.setup.sides[0].squads.push({ unit: 'spear', sector: 'centre', men: 1e9, rank: 77 });
    const loaded = parseSave(JSON.stringify(file));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    const got = loaded.state.army;
    expect(got.companies.some((c) => (c.unit as string) === 'dragon')).toBe(false);
    expect(new Set(got.companies.map((c) => c.id)).size).toBe(got.companies.length);
    const odd = got.companies.find((c) => c.id === 98)!;
    expect(odd.men).toBe(16);
    expect(odd.wounded).toBe(0);
    expect(odd.sector).not.toBe('skirmish');
    expect(odd.drill).toBeLessThanOrEqual(H.units.spear.drill);
    expect(new Set(got.companies.filter((c) => c.unit === 'spear').map((c) => c.no)).size).toBe(got.companies.filter((c) => c.unit === 'spear').length);
    expect(got.stances).toEqual({ left: 'advance', centre: 'advance', right: 'hold' });
    expect(got.beaten).toEqual({ herders: 2 });
    expect(got.renown).toBe(0);
    const extra = got.last!.setup.sides[0].squads.at(-1)!;
    expect(extra.men).toBe(16);
    expect(extra.rank).toBe(VETERANCY.length - 1);
    expect(() => simulate(got.last!.setup)).not.toThrow();
    // Nobody is under arms who does not live in the city.
    expect(got.companies.reduce((n, c) => n + c.men + c.wounded, 0)).toBeLessThanOrEqual(Math.floor(loaded.state.population));
  });

  it('forgets a last battle it cannot make sense of', () => {
    const file = JSON.parse(serialize(veteran().state, 'now'));
    file.city.army.last.setup.sides[1].heritage = 'atlantis';
    const loaded = parseSave(JSON.stringify(file));
    expect(loaded.ok && loaded.state.army.last).toBeNull();
  });
});

describe('every heritage', () => {
  for (const h of HERITAGE_LIST) {
    it(`${h.name} can raise its levy and win its first battle`, () => {
      const city = know(new City(h), 'levy', 'slings', 'shields');
      city.state.population = 60;
      for (const p of h.map.plots.filter((p) => p.kind === 'lot').slice(0, 6)) city.state.plots[p.id] = { building: 'house', level: 4, job: null };
      city.load(city.state);
      for (const u of ['spear', 'spear', 'skirmish'] as UnitId[]) raise(city, u);
      const first = h.foeList[0]!;
      const fought = city.fight(first.id);
      expect(fought.ok && fought.log.result.winner).toBe(0);
      expect(city.state.army.renown).toBe(first.renown);
    });
  }

  it('names companies in its own words', () => {
    expect(companyName(AEGEAN, { unit: 'cart', no: 2 })).toBe('2nd Chariots');
    expect(companyName(H, { unit: 'cart', no: 1 })).toBe('1st War carts');
  });
});
