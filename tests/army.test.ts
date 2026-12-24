import { describe, expect, it } from 'vitest';
import { ARMY_ROOM, MIN_CIVILIANS, canMarch, companyName, isReady, type Company } from '../src/core/army';
import { simulate } from '../src/core/battle/sim';
import { City } from '../src/core/city';
import { figuresOf } from '../src/core/region';
import { spoilsOf } from '../src/core/contest';
import { SAVE_VERSION, parseSave, serialize } from '../src/core/save';
import { AEGEAN, HERITAGE_LIST } from '../src/data/heritages';
import type { TechId } from '../src/data/techs';
import { SECTOR_ROOM, VETERANCY, rankOf, type UnitId } from '../src/data/units';
import { H, answerHand, calm, contendBy, edit, know, meet, pass, refill, rounds } from './helpers';

/**
 * The army as the city keeps it: soldiers are people taken from work, a
 * company is ready the moment it is raised, the dead do not come home, the
 * wounded come back a share at a time at the dawns that follow, and what a
 * company has learned is thinned by recruits. A battle is fought as the
 * decisive beat of a contest by arms, against whoever the day brings.
 */

/** A city big enough to spare soldiers, that knows how to arm the given kinds. */
function townAt(seed: number, people = 60, ...techs: TechId[]): City {
  const city = know(new City(H, City.found(H, seed)), 'levy', 'slings', ...techs);
  city.state.population = people;
  // Roofs for everyone, so that nobody drifts away while the tests run.
  for (const id of ['lot-a1', 'lot-a2', 'lot-a3', 'lot-c1', 'lot-c2', 'lot-c3']) city.state.plots[id] = { building: 'house', level: 4 };
  city.load(city.state);
  refill(city);
  return city;
}
const town = (people = 60, ...techs: TechId[]): City => townAt(1, people, ...techs);

/** Muster a kind: it is ready at once. */
function raise(city: City, unit: UnitId): Company {
  refill(city);
  const done = city.muster(unit);
  expect(done, `muster ${unit}`).toEqual({ ok: true });
  return city.state.army.companies[city.state.army.companies.length - 1] as Company;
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
    city.state.plots['field-1'] = { building: 'farm', level: 1 };
    city.state.plots['grove-1'] = { building: 'woodcutter', level: 1 };
    city.state.population = MIN_CIVILIANS + 16;
    city.load(city.state);
    expect(city.economy.employed).toBe(city.economy.wanted);
    const full = city.economy.gross.food + city.economy.gross.timber;
    raise(city, 'spear');
    expect(city.economy.employed).toBeLessThan(city.economy.wanted);
    expect(city.economy.gross.food + city.economy.gross.timber).toBeLessThan(full);
  });

  // The old test of drilling ("drills a new company before it can march") is gone with drill itself:
  // a company is ready the day it is raised (section 2.4 of the round brief).
  it('is ready the moment it is raised, and until then there is nobody to march', () => {
    const city = town(60);
    pass(city);
    const none = { ok: false, reason: 'The city has no soldiers fit to march.' };
    expect(canMarch(city.state.army)).toBe(false);
    expect(city.canContend('arms')).toEqual(none);
    city.muster('spear');
    const c = city.state.army.companies[0] as Company;
    expect(c.men).toBe(H.units.spear.stats.men);
    expect(isReady(c)).toBe(true);
    expect(canMarch(city.state.army)).toBe(true);
    expect(city.canContend('arms')).toEqual({ ok: true });
    // A company with nobody fit is not ready, and the host cannot march on it.
    c.men = 0;
    c.wounded = 5;
    expect(isReady(c)).toBe(false);
    expect(city.canContend('arms')).toEqual(none);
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

  it('is raised in the day and not in the reckoning', () => {
    const city = town(60);
    pass(city);
    expect(city.contend('yield').ok).toBe(true);
    expect(city.muster('spear')).toEqual({ ok: false, reason: 'The day is done.' });
    expect(city.nextRound()).toEqual({ ok: true });
    expect(city.muster('spear')).toEqual({ ok: true });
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
  // The ladder of foes ("meets its foes in order, and only those of its own epoch") is gone: the city meets
  // whichever neighbour the day brings. What is left of the idea is that a neighbour is known only once it has
  // arrived, a band first, and that a neighbour of a later epoch cannot come at all (section 3.1).
  it('knows its neighbours as they arrive, a band first, and none of the next epoch', () => {
    const city = town(60);
    const view = (): { id: string; known: boolean; arrives: number | null }[] => city.neighbours().map((n) => ({ id: n.id, known: n.known, arrives: n.arrives }));
    expect(view().map((n) => n.id)).toEqual(H.foeList.map((f) => f.id));
    expect(view().map((n) => n.known)).toEqual([true, false, false, false, false, false]);
    expect(view().map((n) => n.arrives)).toEqual([1, 3, 5, null, null, null]);
    expect(city.neighbours()[0]!.kind).toBe('band');
    rounds(city, 2);
    expect(city.state.round.no).toBe(3);
    expect(view().map((n) => n.known)).toEqual([true, true, false, false, false, false]);
    rounds(city, 2);
    expect(view().map((n) => n.known)).toEqual([true, true, true, false, false, false]);
    // In the second epoch the first three are old acquaintances, and the rest come two rounds apart.
    edit(city, (s) => {
      s.epoch = 2;
      s.round.epochAt = s.round.no;
    });
    const at = city.state.round.no;
    expect(view().map((n) => n.arrives)).toEqual([0, 0, 0, at, at + 2, at + 4]);
    expect(view().map((n) => n.known)).toEqual([true, true, true, true, false, false]);
  });

  it('cannot march with no soldiers', () => {
    const city = town(60);
    pass(city);
    expect(city.canContend('arms')).toMatchObject({ ok: false, reason: 'The city has no soldiers fit to march.' });
    expect(city.contend('arms')).toMatchObject({ ok: false, reason: 'The city has no soldiers fit to march.' });
    // It can always meet its neighbour another way.
    expect(city.canContend('yield')).toEqual({ ok: true });
  });

  it('fights the battle it was shown', () => {
    const city = town(60);
    raise(city, 'spear');
    meet(city, 'herders');
    const setup = city.battleSetup('herders');
    expect(setup?.sides[0].squads.map((q) => [q.unit, q.men, q.sector, q.name])).toEqual([['spear', 16, 'centre', '1st Spearmen']]);
    expect(setup?.sides[1].squads.map((q) => [q.unit, q.men])).toEqual([['spear', 9], ['skirmish', 6]]);
    const { record, log } = contendBy(city, 'arms');
    expect(log).not.toBeNull();
    expect(log!.setup).toEqual(setup);
    expect(record.battle!.setup).toEqual(setup);
    // Watching it again is fighting it again from the same setup.
    expect(simulate(record.battle!.setup).result).toEqual(log!.result);
    expect(city.state.round.contest).toBe(record);
    expect(city.state.round.contest!.battle).toBe(record.battle);
    expect(record.battle!.winner).toBe(log!.result.winner);
    expect(record.battle!.round).toBe(1);
  });

  it('leaves out companies with nobody fit to march', () => {
    const city = town(80);
    const a = raise(city, 'spear');
    const b = raise(city, 'spear');
    const hurt = raise(city, 'skirmish');
    hurt.men = 0;
    hurt.wounded = 5;
    expect(city.battleSetup('herders')?.sides[0].squads.map((q) => q.company)).toEqual([a.id, b.id]);
  });

  it('pays for a battle in people, and is paid for a victory in goods and renown', () => {
    // An army big enough to be sure of the battle, so that the test is about the books. The contest itself
    // is won or not by the matter's other beats, so it is played over several cities until it is won.
    let won = 0, fought = 0;
    for (let seed = 1; seed <= 40 && won < 3; seed++) {
      const city = townAt(seed, 120, 'shields');
      for (const u of ['spear', 'spear', 'spear', 'skirmish', 'skirmish'] as UnitId[]) raise(city, u);
      // The day's hand is answered first, before the stores are set: it is a choice of one card and cannot be passed.
      answerHand(city);
      city.state.resources = { food: 10, timber: 10, brick: 10, favour: 0 };
      meet(city, 'herders');
      const people = city.state.population, soldiers = city.soldiers, before = city.state.army.fought;
      const { record, log } = contendBy(city, 'arms');
      fought++;
      expect(log!.result.winner, `seed ${seed}: the battle`).toBe(0);
      const mine = log!.result.sides[0];
      // The dead leave the city, whatever the contest came to; whoever came home with the singers is on top of that.
      expect(city.state.population).toBeCloseTo(people - mine.dead + record.settlers, 9);
      expect(city.soldiers).toBe(soldiers - mine.dead);
      expect(city.state.army.companies.reduce((n, c) => n + c.wounded, 0)).toBe(mine.wounded);
      expect(city.state.army.fought).toBe(before + 1);
      expect(record.beats.find((b) => b.decisive)!.result).toBe('won');
      for (const c of city.state.army.companies) expect(c.battles).toBe(1);
      expect(city.state.army.companies.reduce((n, c) => n + c.kills, 0)).toBe(log!.result.sides[1].dead + log!.result.sides[1].wounded);
      expect(city.drain()).toContainEqual({ type: 'contest', foe: 'herders', matter: record.matter, choice: 'arms', result: record.result });
      // A battle won is never a contest lost.
      expect(record.result).not.toBe('lost');
      if (record.result !== 'won') {
        expect(record.spoils).toEqual({});
        expect(record.first).toBe(false);
        expect(city.state.army.beaten).toEqual({});
        continue;
      }
      won++;
      expect(record.how).toBe('arms');
      const w = figuresOf(H, city.state.region, 'herders', 1).weight;
      const gain = spoilsOf(H.matters[record.matter]!, w, 'arms', record.sweep);
      for (const r of ['food', 'timber', 'brick', 'favour'] as const) {
        expect((record.spoils[r] ?? 0) + (record.spilt[r] ?? 0), r).toBe(gain[r] ?? 0);
        expect(city.state.resources[r], r).toBe((r === 'favour' ? 0 : 10) + (record.spoils[r] ?? 0));
      }
      expect(record.first).toBe(true);
      expect(record.renown).toBe(H.foes.herders!.renown);
      expect(city.state.army.renown).toBe(H.foes.herders!.renown);
      expect(city.state.army.beaten).toEqual({ herders: 1 });
      expect(city.state.army.how).toEqual({ herders: 'arms' });
    }
    expect(fought).toBeGreaterThan(0);
    expect(won, 'a city of five companies bests the hill herders at least three times in forty tries').toBe(3);
  });

  // "Rests after a battle, and gets less for beating the same foe again" is gone with the army's rest and the
  // repeat prize. Its round form: the army needs no rest and can go out the next round, and a neighbour
  // bested a second time is not "first" again and brings no renown.
  it('goes out again the next round, and has no renown to win from a neighbour it has already bested', () => {
    let twice = 0;
    for (let seed = 1; seed <= 60 && twice < 1; seed++) {
      const city = townAt(seed, 120, 'shields');
      for (const u of ['spear', 'spear', 'spear', 'skirmish', 'skirmish'] as UnitId[]) raise(city, u);
      meet(city, 'herders');
      const first = contendBy(city, 'arms').record;
      if (first.result !== 'won') continue;
      expect(city.nextRound()).toEqual({ ok: true });
      pass(city);
      meet(city, 'herders');
      // No rest: the host is fit to march the next morning, with its wounded half mended.
      expect(city.canContend('arms')).toEqual({ ok: true });
      const again = contendBy(city, 'arms').record;
      expect(again.battle!.setup.seed).not.toBe(first.battle!.setup.seed);
      expect(again.round).toBe(first.round + 1);
      if (again.result !== 'won') continue;
      twice++;
      expect(again.first).toBe(false);
      expect(again.renown).toBe(0);
      expect(city.state.army.renown).toBe(H.foes.herders!.renown);
      expect(city.state.army.beaten.herders).toBe(2);
    }
    expect(twice).toBe(1);
  });

  it('gets nothing for losing a battle but the survivors', () => {
    const city = town(60);
    const c = raise(city, 'skirmish');
    // The day's hand is answered before the stores are counted.
    answerHand(city);
    meet(city, 'marsh');
    const stores = { ...city.state.resources };
    const { record, log } = contendBy(city, 'arms');
    expect(log!.result.winner).toBe(1);
    // The battle was lost, so the contest cannot be won: nothing comes in, nobody is bested, no renown.
    expect(record.result).not.toBe('won');
    expect(record.how).toBeNull();
    expect(record.spoils).toEqual({});
    expect(record.renown).toBe(0);
    expect(record.first).toBe(false);
    for (const r of ['food', 'timber', 'brick', 'favour'] as const) expect(city.state.resources[r]).toBe(stores[r] - (record.losses[r] ?? 0));
    expect(city.state.army.beaten.marsh).toBeUndefined();
    expect(city.state.army.renown).toBe(0);
    expect(c.battles).toBe(1);
  });

  it('brings its wounded back to the ranks a share at a time, one dawn after another', () => {
    const city = town(60);
    const c = raise(city, 'spear');
    c.men = 10;
    c.wounded = 4;
    rounds(city, 1);
    expect([c.men, c.wounded]).toEqual([12, 2]);
    expect(city.state.round.dawn!.back).toBe(2);
    rounds(city, 1);
    expect([c.men, c.wounded]).toEqual([13, 1]);
    rounds(city, 1);
    expect([c.men, c.wounded]).toEqual([14, 0]);
    expect(city.state.round.dawn!.back).toBe(1);
    expect(city.soldiers).toBe(14);
    rounds(city, 1);
    expect([c.men, c.wounded]).toEqual([14, 0]);
  });

  it('strikes a company that is wiped out from the roll', () => {
    // Two archers against the Great King: on some day or other neither gets away.
    let seen = false;
    for (let seed = 1; seed <= 80 && !seen; seed++) {
      const city = townAt(seed, 60, 'bow');
      city.state.epoch = 2;
      city.load(city.state);
      const c = raise(city, 'archer');
      c.men = 2;
      meet(city, 'greatking');
      const { record } = contendBy(city, 'arms');
      if (!record.battle!.lost.length) continue;
      seen = true;
      expect(record.battle!.lost).toEqual(['1st Archers']);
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
    meet(city, 'herders');
    const { record } = contendBy(city, 'arms');
    for (const c of city.state.army.companies) expect(c.xp).toBeGreaterThanOrEqual(8);
    const promoted = record.battle!.promoted;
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
    // There is no drilling to teach the new men where to stand: they are fit to march at once.
    expect(isReady(c)).toBe(true);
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
    // The roofs go, and the people with them: more people than roofs, and the surplus moves on at the dawn.
    edit(city, (s) => {
      for (const id of ['lot-a1', 'lot-a2', 'lot-a3', 'lot-c1', 'lot-c2', 'lot-c3']) s.plots[id] = { building: null, level: 0 };
      s.population = 20;
      calm(s);
    });
    const events = rounds(city, 1);
    expect(city.soldiers).toBeLessThanOrEqual(Math.floor(city.state.population));
    expect(events.some((e) => e.type === 'deserted')).toBe(true);
  });
});

describe('a saved army', () => {
  /** A city with a battle behind it, in the reckoning: its companies, stances and contest are all in the state. */
  function veteran(): City {
    const city = town(120, 'shields');
    for (const u of ['spear', 'spear', 'skirmish', 'skirmish', 'spear'] as UnitId[]) raise(city, u);
    city.setStance('left', 'flank');
    city.setStance('centre', 'hold');
    meet(city, 'herders');
    expect(contendBy(city, 'arms').record.battle).not.toBeNull();
    return city;
  }

  it('comes back as it was', () => {
    const city = veteran();
    const loaded = parseSave(serialize(city.state, 'now'));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.army).toEqual(JSON.parse(JSON.stringify(city.state.army)));
    // And the battle it remembers can still be watched.
    const was = city.state.round.contest!.battle!, now = loaded.state.round.contest!.battle!;
    expect(loaded.state.round.phase).toBe('reckoning');
    expect(simulate(now.setup).result).toEqual(simulate(was.setup).result);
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
    expect(loaded.state.army.fought).toBe(0);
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
    file.city.round.contest.battle.setup.sides[0].squads.push({ unit: 'spear', sector: 'centre', men: 1e9, rank: 77 });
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
    // Drill is gone from the game: nothing of it is kept.
    expect(odd).not.toHaveProperty('drill');
    expect(new Set(got.companies.filter((c) => c.unit === 'spear').map((c) => c.no)).size).toBe(got.companies.filter((c) => c.unit === 'spear').length);
    expect(got.stances).toEqual({ left: 'advance', centre: 'advance', right: 'hold' });
    expect(got.beaten).toEqual({ herders: 2 });
    expect(got.renown).toBe(0);
    const battle = loaded.state.round.contest!.battle!;
    const extra = battle.setup.sides[0].squads.at(-1)!;
    expect(extra.men).toBe(16);
    expect(extra.rank).toBe(VETERANCY.length - 1);
    expect(() => simulate(battle.setup)).not.toThrow();
    // Nobody is under arms who does not live in the city.
    expect(got.companies.reduce((n, c) => n + c.men + c.wounded, 0)).toBeLessThanOrEqual(Math.floor(loaded.state.population));
  });

  it('forgets a contest it cannot make sense of, and the city stays in the reckoning', () => {
    const file = JSON.parse(serialize(veteran().state, 'now'));
    file.city.round.contest.battle.setup.sides[1].heritage = 'atlantis';
    const loaded = parseSave(JSON.stringify(file));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.round.contest).toBeNull();
    expect(loaded.state.round.phase).toBe('reckoning');
    expect(new City(H, loaded.state).nextRound()).toEqual({ ok: true });
  });
});

describe('every heritage', () => {
  for (const h of HERITAGE_LIST) {
    it(`${h.name} can raise its levy and win its first battle`, () => {
      const city = know(new City(h, City.found(h, 1)), 'levy', 'slings', 'shields');
      city.state.population = 60;
      for (const p of h.map.plots.filter((p) => p.kind === 'lot').slice(0, 6)) city.state.plots[p.id] = { building: 'house', level: 4 };
      city.load(city.state);
      for (const u of ['spear', 'spear', 'skirmish'] as UnitId[]) raise(city, u);
      const first = h.foeList[0]!;
      // A new city's first neighbour is its first band.
      expect(city.state.round.meets.foe).toBe(first.id);
      const { record, log } = contendBy(city, 'arms');
      expect(log!.result.winner).toBe(0);
      expect(record.beats.find((b) => b.decisive)!.result).toBe('won');
      // Its renown comes with the contest, if the rest of the matter went its way.
      expect(city.state.army.renown).toBe(record.result === 'won' ? first.renown : 0);
    });
  }

  it('names companies in its own words', () => {
    expect(companyName(AEGEAN, { unit: 'cart', no: 2 })).toBe('2nd Chariots');
    expect(companyName(H, { unit: 'cart', no: 1 })).toBe('1st War carts');
  });
});
