import { useState, type ReactNode } from 'react';
import type { BuildingId } from '../../data/buildings';
import { epochDef } from '../../data/epochs';
import type { Result } from '../../core/city';
import type { ResourceId } from '../../data/resources';
import { effects, wayLines, whole } from '../describe';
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
      <aside className="panel side">
        {close}
        <small className="eyebrow">{ground.name}</small>
        <h2>Not yet yours</h2>
        <p>{ground.blurb}</p>
        <p className="note">This ground opens when the city reaches the {epochDef(def.epoch).name} epoch.</p>
      </aside>
    );
  }

  if (!ps.building) {
    // A legendary building is offered here only once fortune has given the right to raise it, and only once.
    const rights = city.state.fortune.legends;
    const options = h.buildingsFor(def.kind)
      .filter((id) => !h.buildings[id].legend || (rights.some((r) => r === id) && city.count(id) === 0 && !city.map.plots.some((p) => city.plot(p.id)?.building === id)))
      .sort((a, b) => Number(!!h.buildings[b].legend) - Number(!!h.buildings[a].legend));
    return (
      <aside className="panel side">
        {close}
        <small className="eyebrow">Empty ground</small>
        <h2>{ground.name}</h2>
        <p>{ground.blurb}</p>
        {options.map((id) => {
          const b = h.buildings[id], first = h.level(id, 1);
          if (!first) return null;
          const can = city.canBuild(plotId, id);
          return (
            <section key={id} className={`card${b.legend ? ' legend' : ''}`}>
              {b.legend && <small className="eyebrow">Legend · there can be only one, and it stands for good</small>}
              <h3>{first.name}</h3>
              <p>{b.blurb}</p>
              <ul className="effects">
                {effects(h, first).map((e) => (
                  <li key={e}>{e}</li>
                ))}
                {wayLines(h, { building: id, level: 1 }).map((w) => (
                  <li key={w} className="way">{w}</li>
                ))}
              </ul>
              <Cost cost={city.cost(id, 1)} city={city} crew />
              <button className="primary" disabled={!can.ok} onClick={() => game.build(plotId, id)}>
                {noCrew ? 'No crew free' : 'Build'}
              </button>
              <Reason game={game} can={can} />
            </section>
          );
        })}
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

  return (
    <aside className="panel side">
      {close}
      <small className="eyebrow">{b.name}</small>
      <h2>{cur ? cur.name : b.name}</h2>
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
          {effects(h, cur)
            .filter((e) => !staff || !/ workers?$/.test(e))
            // A damaged building still houses and stores, but what it makes and who it employs wait for the mending.
            .filter((e) => !damaged || !(e.endsWith(' a round') || / workers?$/.test(e)))
            .map((e) => (
              <li key={e}>{e}</li>
            ))}
          {boost > 0 && !damaged && <li>Discoveries add {Math.round(boost * 100)}% to what it produces</li>}
          {staff && !damaged && (
            <li className={staff.assigned < staff.needed ? 'warn' : ''}>
              {staff.assigned} of {staff.needed} {staff.needed === 1 ? 'worker' : 'workers'} at their posts
              {staff.assigned < staff.needed ? '. The city needs more people.' : ''}
            </li>
          )}
        </ul>
      )}

      {id === 'market' && ps.level > 0 && <Barter game={game} />}

      {next && (
        <section className="card">
          <small className="eyebrow">{next.rebuild ? 'Rebuild as' : 'Add'}</small>
          <h3>{next.name}</h3>
          <p>{next.adds}</p>
          <ul className="effects">
            {effects(h, next).map((e) => (
              <li key={e}>{e}</li>
            ))}
            {wayLines(h, { building: id, level: ps.level + 1 }).map((w) => (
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
