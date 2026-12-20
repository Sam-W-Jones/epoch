import { useState, type ReactNode } from 'react';
import { BUILDINGS, buildingsFor, levelDef, maxLevel, type BuildingId } from '../../data/buildings';
import { epochDef } from '../../data/epochs';
import type { Result } from '../../core/city';
import { RESOURCE_INFO, type ResourceId } from '../../data/resources';
import { TECHS } from '../../data/techs';
import { GROUND, effects, whole } from '../describe';
import type { Game } from '../game';
import { ICON } from './icons';
import { Bar, Cost } from './parts';

/** The panel for whatever plot is selected: what stands there, and what could. */
export function SidePanel({ game, plotId }: { game: Game; plotId: string }): ReactNode {
  const city = game.city;
  const def = city.plotDef(plotId), ps = city.plot(plotId);
  if (!def || !ps) return null;
  const ground = GROUND[def.kind];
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
    const options = buildingsFor(def.kind)
      .filter((id) => !BUILDINGS[id].legend || (rights.some((r) => r === id) && city.count(id) === 0 && !city.map.plots.some((p) => city.plot(p.id)?.building === id)))
      .sort((a, b) => Number(!!BUILDINGS[b].legend) - Number(!!BUILDINGS[a].legend));
    return (
      <aside className="panel side">
        {close}
        <small className="eyebrow">Empty ground</small>
        <h2>{ground.name}</h2>
        <p>{ground.blurb}</p>
        {options.map((id) => {
          const b = BUILDINGS[id], first = levelDef(id, 1);
          if (!first) return null;
          const can = city.canBuild(plotId, id);
          return (
            <section key={id} className={`card${b.legend ? ' legend' : ''}`}>
              {b.legend && <small className="eyebrow">Legend · there can be only one, and it stands for good</small>}
              <h3>{first.name}</h3>
              <p>{b.blurb}</p>
              <ul className="effects">
                {effects(first).map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
              <Cost cost={city.cost(id, 1)} city={city} seconds={first.seconds / city.economy.buildSpeed} />
              <button className="primary" disabled={!can.ok} onClick={() => game.build(plotId, id)}>
                Build
              </button>
              <Reason game={game} can={can} />
            </section>
          );
        })}
      </aside>
    );
  }

  const id: BuildingId = ps.building;
  const b = BUILDINGS[id];
  const cur = ps.level > 0 ? levelDef(id, ps.level) : undefined;
  const next = levelDef(id, ps.level + 1);
  const top = maxLevel(id);
  const staff = city.economy.staff[plotId];
  const jobDef = ps.job ? levelDef(id, ps.job.level) : undefined;
  const can = city.canUpgrade(plotId);
  const canDemolish = city.canDemolish(plotId);
  const boost = cur?.output ? city.mods.output[id] : 0;

  return (
    <aside className="panel side">
      {close}
      <small className="eyebrow">{b.name}</small>
      <h2>{cur ? cur.name : (jobDef?.name ?? b.name)}</h2>
      <div className="pips" title={`Level ${ps.level} of ${top}`}>
        {Array.from({ length: top }, (_, i) => (
          <i key={i} className={i < ps.level ? 'on' : ''} />
        ))}
      </div>
      <p>{b.blurb}</p>

      {ps.job && (
        <section className="job">
          <div className="job-line">
            <span>{ps.job.active ? `Building: ${jobDef?.name ?? ''}` : 'Waiting for a free crew'}</span>
            <b>{ps.job.active ? `${Math.floor((ps.job.done / ps.job.total) * 100)}%` : ''}</b>
          </div>
          <Bar value={ps.job.done / ps.job.total} tone="gold" />
        </section>
      )}

      {cur && (
        <ul className="effects now">
          {effects(cur)
            .filter((e) => !staff || !e.endsWith('workers'))
            .map((e) => (
              <li key={e}>{e}</li>
            ))}
          {boost > 0 && <li>Discoveries add {Math.round(boost * 100)}% to what it produces</li>}
          {staff && (
            <li className={staff.assigned < staff.needed ? 'warn' : ''}>
              {staff.assigned} of {staff.needed} workers at their posts
              {staff.assigned < staff.needed ? '. The city needs more people.' : ''}
            </li>
          )}
        </ul>
      )}

      {id === 'market' && ps.level > 0 && <Barter game={game} />}

      {!ps.job && next && (
        <section className="card">
          <small className="eyebrow">{next.rebuild ? 'Rebuild as' : 'Add'}</small>
          <h3>{next.name}</h3>
          <p>{next.adds}</p>
          <ul className="effects">
            {effects(next).map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
          <Cost cost={city.cost(id, ps.level + 1)} city={city} seconds={next.seconds / city.economy.buildSpeed} />
          <button className="primary" disabled={!can.ok} onClick={() => game.upgrade(plotId)}>
            {next.rebuild ? 'Rebuild' : 'Upgrade'}
          </button>
          <Reason game={game} can={can} />
        </section>
      )}
      {!ps.job && !next && <p className="note">This is as far as it goes for now. Later epochs will take it further.</p>}

      {canDemolish.ok && <Demolish key={plotId} onConfirm={() => game.demolish(plotId)} />}
    </aside>
  );
}

/** Why something cannot be done, with a way to the discovery it is waiting for. */
function Reason({ game, can }: { game: Game; can: Result }): ReactNode {
  if (can.ok) return null;
  const tech = can.tech;
  return (
    <p className="reason">
      {can.reason}{' '}
      {tech && (
        <button className="link" onClick={() => game.openTech(tech)}>
          {game.city.planned(tech) ? `${TECHS[tech].name} is being worked on` : `Show ${TECHS[tech].name}`}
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

/** Swap one good for another at the market's rate. */
function Barter({ game }: { game: Game }): ReactNode {
  const city = game.city;
  const [give, setGive] = useState<ResourceId>('timber');
  const [get, setGet] = useState<ResourceId>('brick');
  const rate = city.economy.barter;
  const have = city.state.resources[give];
  const trade = (amount: number): void => {
    game.barter(give, get, amount);
  };
  const pick = (value: ResourceId, set: (r: ResourceId) => void, label: string): ReactNode => (
    <div className="pick" role="group" aria-label={label}>
      {TRADED.map((r) => (
        <button key={r} className={`res-${r}${r === value ? ' on' : ''}`} onClick={() => set(r)} title={RESOURCE_INFO[r].name}>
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
      <p>
        Every 10 {RESOURCE_INFO[give].name.toLowerCase()} fetches {whole(10 * rate)} {RESOURCE_INFO[get].name.toLowerCase()}.
      </p>
      <div className="barter-row">
        {[10, 50].map((n) => (
          <button key={n} disabled={give === get || have < n} onClick={() => trade(n)}>
            Trade {n}
          </button>
        ))}
        <button disabled={give === get || have < 1} onClick={() => trade(Math.floor(have))}>
          Trade all
        </button>
      </div>
    </section>
  );
}
