import { useState, type ReactNode } from 'react';
import type { BuildingId, LevelDef } from '../../data/buildings';
import { epochDef } from '../../data/epochs';
import { MAX_BARTER, type City, type GroundOption, type Result } from '../../core/city';
import { aspectOf } from '../../core/fortune';
import { pairingOf, underOf } from '../../data/ground';
import { QUARTERS, QUARTER_IDS } from '../../data/quarters';
import type { ResourceId } from '../../data/resources';
import { effectsOn, groundLine, modLines, turnLine, wayLines, whole } from '../describe';
import type { Game } from '../game';
import { ICON } from './icons';
import { Cost } from './parts';

/** The panel for whatever plot is selected: what stands there, and what could. */
export function SidePanel({ game, plotId }: { game: Game; plotId: string }): ReactNode {
  const h = game.heritage;
  const city = game.city;
  const def = city.plotDef(plotId), ps = city.plot(plotId);
  if (!def || !ps) return null;
  const ground = h.grounds[def.kind];
  // Building takes a crew for the rest of the day. In the day, with none left, the button says so.
  const noCrew = city.state.round.phase === 'day' && city.economy.crewsLeft <= 0;
  const close = (
    <button className="close" onClick={() => game.select(null)} aria-label="Close">
      ×
    </button>
  );

  if (!city.unlocked(plotId)) {
    return (
      <aside className="panel side paper">
        {close}
        <small className="eyebrow">{ground.name}</small>
        <h2>Not yet yours</h2>
        <p>{ground.blurb}</p>
        <p className="note">This ground opens when the city reaches the {epochDef(def.epoch).name} epoch.</p>
      </aside>
    );
  }

  if (!ps.building) {
    // Everything that could be asked for here, in three groups: at home, allowed, and not allowed with the reason.
    const options = city.options(plotId);
    const group = (g: GroundOption['group']): GroundOption[] => options.filter((o) => o.group === g);
    const home = group('home'), away = group('away'), closed = group('closed');
    // The wall's and the monument's sites take nothing else.
    const kept = def.kind === 'wall' || def.kind === 'monument';
    return (
      <aside className="panel side paper">
        {close}
        <small className="eyebrow">Empty ground</small>
        <h2>{ground.name}</h2>
        <p>{ground.blurb}</p>
        {home.length > 0 && <h4 className="group">At home here</h4>}
        {home.map((o) => (
          <HomeCard key={o.building} game={game} plotId={plotId} option={o} noCrew={noCrew} />
        ))}
        {kept && <p className="note">Nothing else can stand here.</p>}
        {away.length > 0 && <h4 className="group">Can also stand here</h4>}
        {away.map((o) => (
          <AwayRow key={o.building} game={game} plotId={plotId} option={o} noCrew={noCrew} />
        ))}
        {closed.length > 0 && <h4 className="group">Cannot stand here</h4>}
        {closed.map((o) => (
          <section key={o.building} className="closed-row">
            <b>{h.buildings[o.building]?.name ?? o.building}</b>
            <p>{o.reason}</p>
          </section>
        ))}
      </aside>
    );
  }

  const id: BuildingId = ps.building;
  const b = h.buildings[id];
  const cur = ps.level > 0 ? h.level(id, ps.level) : undefined;
  const next = h.level(id, ps.level + 1);
  const top = h.maxLevel(id);
  const staff = city.economy.staff[plotId];
  const can = city.canUpgrade(plotId);
  const canDemolish = city.canDemolish(plotId);
  const boost = cur?.output ? city.mods.output[id] : 0;
  const damaged = !!ps.damaged;
  // How much of its home yield it gives on this ground, and what the ground adds to a market's rate.
  const share = h.yieldOn(id, def.kind), pairBarter = pairingOf(id, def.kind)?.barter;
  const under = underOf(id, def.kind);
  const off = b.kind !== def.kind;
  const needsHands = ((cur ?? h.level(id, 1))?.workers ?? 0);
  const standing = under ? h.standing[under] : '';

  return (
    <aside className="panel side paper">
      {close}
      <small className="eyebrow">{b.name}</small>
      <h2>{cur ? cur.name : b.name}</h2>
      {off && (
        <>
          <p className="ground">{groundLine(h, id, def.kind)}</p>
          {standing && <p className="ground">{standing}</p>}
          {turnLine(h, id, share, needsHands) && <p className="ground">{turnLine(h, id, share, needsHands)}</p>}
        </>
      )}
      <div className="pips" title={`Level ${ps.level} of ${top}`}>
        {Array.from({ length: top }, (_, i) => (
          <i key={i} className={i < ps.level ? 'on' : ''} />
        ))}
      </div>
      <p>{b.blurb}</p>

      {damaged && (
        <section className="damage" role="status">
          <b>Damaged in the quarrel. A crew mends it at dawn.</b>
          <p>Until then it makes nothing and gives work to nobody. It still houses and stores, and it cannot be improved or pulled down.</p>
        </section>
      )}

      {cur && (
        <ul className={`effects now${damaged ? ' damaged' : ''}`}>
          {effectsOn(h, cur, share, pairBarter)
            .filter((e) => !staff || !/ workers?$/.test(e))
            // A damaged building still houses and stores, but what it makes and who it employs wait for the mending.
            .filter((e) => !damaged || !(e.endsWith(' a round') || / workers?$/.test(e)))
            .map((e) => (
              <li key={e}>{e}</li>
            ))}
          {boost > 0 && !damaged && <li>Discoveries and quarters add {Math.round(boost * 100)}% to what it produces</li>}
          {staff && !damaged && (
            <li className={staff.assigned < staff.needed ? 'warn' : ''}>
              {staff.assigned} of {staff.needed} {staff.needed === 1 ? 'worker' : 'workers'} at their posts
              {staff.assigned < staff.needed ? '. The city needs more people.' : ''}
            </li>
          )}
          {staff && !damaged && staff.assigned < staff.needed && aspectOf(b)[1] > 0 && <li>With too few hands it counts for less in the city's name.</li>}
        </ul>
      )}

      <Quarter game={game} id={id} />

      {id === 'market' && ps.level > 0 && <Barter game={game} />}

      {next && (
        <section className="card">
          <small className="eyebrow">{next.rebuild ? 'Rebuild as' : 'Add'}</small>
          <h3>{next.name}</h3>
          <p>{next.adds}</p>
          <ul className="effects">
            {effectsOn(h, next, share, pairBarter).map((e) => (
              <li key={e}>{e}</li>
            ))}
            {wayLines(h, { building: id, level: ps.level + 1 }, city).map((w) => (
              <li key={w} className="way">{w}</li>
            ))}
          </ul>
          <Cost cost={city.cost(id, ps.level + 1)} city={city} crew />
          <button className="primary" disabled={!can.ok} onClick={() => game.upgrade(plotId)}>
            {noCrew && !damaged ? 'No crew free' : next.rebuild ? 'Rebuild' : 'Upgrade'}
          </button>
          <Reason game={game} can={can} />
        </section>
      )}
      {!next && <p className="note">This is as far as it goes for now. Later epochs will take it further.</p>}

      {canDemolish.ok && <Demolish key={plotId} onConfirm={() => game.demolish(plotId)} />}
    </aside>
  );
}

/** What a market would say of a rate that can go no higher, when another is being thought of. */
function capLine(city: City, first: LevelDef): string {
  return first.barter && city.economy.barter >= MAX_BARTER
    ? `The rate is as good as it gets: ${Math.round(MAX_BARTER * 100)}%. Another market adds to the city's trade, not to its rate.`
    : '';
}

/** A building at home on this ground: its full card, as it has always been. */
function HomeCard({ game, plotId, option, noCrew }: { game: Game; plotId: string; option: GroundOption; noCrew: boolean }): ReactNode {
  const h = game.heritage, city = game.city;
  const id = option.building, b = h.buildings[id], first = h.level(id, 1);
  if (!b || !first) return null;
  const cap = capLine(city, first);
  return (
    <section className={`card${b.legend ? ' legend' : ''}`}>
      {b.legend && <small className="eyebrow">Legend · there can be only one, and it stands for good</small>}
      <h3>{first.name}</h3>
      <p>{b.blurb}</p>
      <ul className="effects">
        {effectsOn(h, first, option.share).map((e) => (
          <li key={e}>{e}</li>
        ))}
        {wayLines(h, { building: id, level: 1 }, city).map((w) => (
          <li key={w} className="way">{w}</li>
        ))}
      </ul>
      {cap && <p className="ground">{cap}</p>}
      <Cost cost={city.cost(id, 1)} city={city} crew />
      <button className="primary" disabled={!option.can.ok} onClick={() => game.build(plotId, id)}>
        {noCrew ? 'No crew free' : 'Build'}
      </button>
      <Reason game={game} can={option.can} />
    </section>
  );
}

/** A building that may stand here but is not at home: what it gives here, and what it stands on, with no blurb. */
function AwayRow({ game, plotId, option, noCrew }: { game: Game; plotId: string; option: GroundOption; noCrew: boolean }): ReactNode {
  const h = game.heritage, city = game.city;
  const id = option.building, b = h.buildings[id], first = h.level(id, 1);
  const kind = city.plotDef(plotId)?.kind;
  if (!b || !first || !kind) return null;
  const pairBarter = pairingOf(id, kind)?.barter;
  const turn = turnLine(h, id, option.share, first.workers ?? 0), cap = capLine(city, first);
  return (
    <section className={`card away${b.legend ? ' legend' : ''}`}>
      {b.legend && <small className="eyebrow">Legend · there can be only one, and it stands for good</small>}
      <h3>{first.name}</h3>
      <ul className="effects">
        {effectsOn(h, first, option.share, pairBarter).map((e) => (
          <li key={e}>{e}</li>
        ))}
        {wayLines(h, { building: id, level: 1 }, city).map((w) => (
          <li key={w} className="way">{w}</li>
        ))}
      </ul>
      <p className="ground">{groundLine(h, id, kind)}</p>
      {turn && <p className="ground">{turn}</p>}
      {cap && <p className="ground">{cap}</p>}
      {option.under && <p className="ground">{h.standing[option.under]}</p>}
      <Cost cost={city.cost(id, 1)} city={city} crew />
      <button className="primary" disabled={!option.can.ok} onClick={() => game.build(plotId, id)}>
        {noCrew ? 'No crew free' : 'Build'}
      </button>
      <Reason game={game} can={option.can} />
    </section>
  );
}

/** The quarter a building's lineage makes: what it is called now and what it gives, and how far the city is from the next rank. */
function Quarter({ game, id }: { game: Game; id: BuildingId }): ReactNode {
  const h = game.heritage, city = game.city;
  const qid = QUARTER_IDS.find((q) => q === id);
  const held = qid && city.quarters().find((q) => q.id === qid);
  if (!qid || !held || held.count === 0) return null;
  const words = h.quarters[qid], b = h.buildings[id];
  const lines = held.rank > 0 ? modLines(h, QUARTERS[qid][held.rank - 1]?.mods) : [];
  const next = held.next !== null ? words.ranks[held.rank] : null;
  const count = held.count === 1 ? `1 ${b.name.toLowerCase()} past its first level.` : `${held.count} ${b.many.toLowerCase()} past their first level.`;
  return (
    <section className={`quarter${held.rank > 0 ? ' held' : ''}`}>
      {held.rank > 0 && (
        <>
          <h4>{words.ranks[held.rank - 1]}</h4>
          <p>{words.words}</p>
          <ul className="effects">
            {lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </>
      )}
      <p className="progress">
        {count}
        {next ? ` At ${held.next} they are called ${next.replace(/^The /, 'the ')}.` : ''}
      </p>
    </section>
  );
}

/** Why something cannot be done, with a way to the discovery it is waiting for. */
function Reason({ game, can }: { game: Game; can: Result }): ReactNode {
  const h = game.heritage;
  if (can.ok) return null;
  const tech = can.tech;
  return (
    <p className="reason">
      {can.reason}{' '}
      {tech && (
        <button className="link" onClick={() => game.openTech(tech)}>
          {game.city.planned(tech) ? `${h.techs[tech].name} is wanted` : `Show ${h.techs[tech].name}`}
        </button>
      )}
    </p>
  );
}

function Demolish({ onConfirm }: { onConfirm: () => void }): ReactNode {
  const [armed, setArmed] = useState(false);
  return (
    <div className="demolish">
      {armed ? (
        <>
          <span>Pull it down? Half the timber and brick comes back.</span>
          <button className="danger" onClick={onConfirm}>
            Pull down
          </button>
          <button className="quiet" onClick={() => setArmed(false)}>
            Keep
          </button>
        </>
      ) : (
        <button className="quiet" onClick={() => setArmed(true)}>
          Pull down…
        </button>
      )}
    </div>
  );
}

const TRADED: ResourceId[] = ['food', 'timber', 'brick'];

/** Swap one good for another at the market's rate. Bartering takes no crew. */
function Barter({ game }: { game: Game }): ReactNode {
  const h = game.heritage;
  const city = game.city;
  const [give, setGive] = useState<ResourceId>('timber');
  const [get, setGet] = useState<ResourceId>('brick');
  const rate = city.economy.barter;
  const have = city.state.resources[give];
  // Several markets trade at the best one's rate and add a little for each of the others with its hands; the rate stops at a cap.
  const markets = city.finished('market');
  const capped = rate >= MAX_BARTER;
  // Why trading is shut, if it is: the day is done, nothing is to be given, or the same good is on both sides.
  const check = city.canBarter(give, get, 1);
  const trade = (amount: number): void => {
    game.barter(give, get, amount);
  };
  const pick = (value: ResourceId, set: (r: ResourceId) => void, label: string): ReactNode => (
    <div className="pick" role="group" aria-label={label}>
      {TRADED.map((r) => (
        <button key={r} className={`res-${r}${r === value ? ' on' : ''}`} onClick={() => set(r)} title={h.resources[r].name}>
          {ICON[r]}
        </button>
      ))}
    </div>
  );
  return (
    <section className="card barter">
      <small className="eyebrow">Barter</small>
      {markets > 1 && <p>{markets} markets. They trade at the best one's rate, and give 3% more for every trade for each of the others that has its hands.</p>}
      {capped && <p>The rate is as good as it gets: {Math.round(MAX_BARTER * 100)}%.</p>}
      <div className="barter-row">
        <span>Give</span>
        {pick(give, setGive, 'Give')}
        <span>for</span>
        {pick(get, setGet, 'Get')}
      </div>
      {give !== get && (
        <p>
          Every 10 {h.resources[give].name.toLowerCase()} fetches {whole(10 * rate)} {h.resources[get].name.toLowerCase()}.
        </p>
      )}
      <div className="barter-row">
        {[10, 50].map((n) => (
          <button key={n} disabled={give === get || have < n || !city.canBarter(give, get, n).ok} onClick={() => trade(n)}>
            Trade {n}
          </button>
        ))}
        <button disabled={give === get || have < 1 || !city.canBarter(give, get, Math.floor(have)).ok} onClick={() => trade(Math.floor(have))}>
          Trade all
        </button>
      </div>
      {!check.ok && <p className="reason">{check.reason}</p>}
    </section>
  );
}
