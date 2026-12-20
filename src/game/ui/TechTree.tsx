import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useStore } from 'zustand';
import type { City } from '../../core/city';
import { epochDef } from '../../data/epochs';
import { TREES, TREE_INFO, masteryKey, techCost, type TechDef, type TechId, type TreeId } from '../../data/techs';
import { amount, duration, modLines, numeral, unlockLines, workLine } from '../describe';
import type { Heritage } from '../../data/heritage';
import type { Game } from '../game';
import { ui } from '../store';
import { ICON } from './icons';
import { Bar, Cost } from './parts';

type NodeState = 'known' | 'now' | 'queued' | 'ready' | 'more' | 'blocked' | 'locked';

function stateOf(city: City, def: TechDef): NodeState {
  const s = city.state;
  if (s.research?.tech === def.id) return 'now';
  if (s.queue.includes(def.id)) return 'queued';
  const rank = city.techRank(def.id);
  if (rank >= def.ranks) return 'known';
  if (def.tier > s.epoch) return 'locked';
  if (!def.needs.every((n) => city.knows(n) || city.planned(n))) return 'blocked';
  return rank > 0 ? 'more' : 'ready';
}

const STATE_WORD: Record<NodeState, string> = {
  known: 'Known', now: 'In hand', queued: 'Lined up', ready: 'Ready to learn', more: 'Can be taken further', blocked: 'Needs an earlier discovery', locked: 'A later epoch',
};

/** How long a discovery would take from here, in seconds at normal speed. */
function eta(city: City, def: TechDef): number {
  const s = city.state;
  const { knowledge } = techCost(def, city.techRank(def.id) + 1);
  const done = s.research?.tech === def.id ? s.research.done : s.research || s.queue.length > 0 ? 0 : Math.min(s.insight, knowledge);
  return ((knowledge - done) / Math.max(0.1, city.economy.knowledge)) * 60;
}

type Focus = { tech: TechId } | { tree: TreeId; tier: number };

/** The discoveries: seven fields, tier above tier, and what the city is working on. */
export function TechTree({ game }: { game: Game }): ReactNode {
  const h = game.heritage;
  const wanted = useStore(ui, (s) => s.tech);
  const city = game.city, s = city.state;
  const [mastery, setMastery] = useState<{ tree: TreeId; tier: number } | null>(null);
  const [hover, setHover] = useState<TechId | null>(null);
  const grid = useRef<HTMLDivElement>(null);

  const fallback = s.research?.tech ?? h.techList.find((t) => stateOf(city, t) === 'ready')?.id ?? (h.techList[0] as TechDef).id;
  const focus: Focus = mastery ?? { tech: wanted ?? fallback };
  const focusTech = 'tech' in focus ? focus.tech : null;
  const pick = (tech: TechId): void => {
    setMastery(null);
    ui.setState({ tech });
  };

  // Bring the discovery asked for into view when the screen opens on it.
  useEffect(() => {
    if (wanted) grid.current?.querySelector(`[data-tech="${wanted}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [wanted]);

  const found = city.discoveries();
  return (
    <section className="tech" aria-label="Discoveries">
      <header className="tech-head">
        <div className="tech-title">
          <small className="eyebrow">Discoveries</small>
          <h2>What the city knows</h2>
          <p>
            {found.count} of {h.techList.length} made, in {found.trees} of {TREES.length} fields
          </p>
        </div>
        <Desk game={game} pick={pick} />
        <button className="close" onClick={() => ui.setState({ panel: 'none' })} aria-label="Close">
          ×
        </button>
      </header>

      <div className="tech-body">
        <div className="tech-grid" ref={grid}>
          <Links h={h} root={grid} focus={hover ?? focusTech} />
          {TREES.map((tree) => {
            const mine = h.techList.filter((t) => t.tree === tree);
            const known = mine.filter((t) => city.knows(t.id)).length;
            return (
              <div key={tree} className={`tree tree-${tree}`}>
                <header title={`${TREE_INFO[tree].name}. ${TREE_INFO[tree].blurb}`}>
                  <b>{TREE_INFO[tree].short}</b>
                  <span>
                    {known}/{mine.length}
                  </span>
                </header>
                {Array.from({ length: h.lastTier }, (_, i) => i + 1).map((tier) => {
                  const closed = tier > s.epoch;
                  return (
                    <div key={tier} className={`tier${closed ? ' closed' : ''}`}>
                      <small className="tier-name">
                        {numeral(tier)} · {epochDef(tier).name}
                      </small>
                      {h.techsIn(tree, tier).map((def) => (
                        <Node key={def.id} city={city} def={def} on={focusTech === def.id} pick={pick} hover={setHover} go={(id) => game.research(id)} />
                      ))}
                      <MasteryNode city={city} tree={tree} tier={tier} on={!!mastery && mastery.tree === tree && mastery.tier === tier} pick={() => setMastery({ tree, tier })} />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        <aside className="tech-detail">
          {'tech' in focus ? <Detail game={game} def={h.techs[focus.tech]} pick={pick} /> : <MasteryDetail game={game} tree={focus.tree} tier={focus.tier} />}
        </aside>
      </div>
    </section>
  );
}

function Node({ city, def, on, pick, hover, go }: { city: City; def: TechDef; on: boolean; pick: (id: TechId) => void; hover: (id: TechId | null) => void; go: (id: TechId) => void }): ReactNode {
  const h = city.heritage;
  const state = stateOf(city, def);
  const rank = city.techRank(def.id);
  const next = techCost(def, Math.min(def.ranks, rank + 1));
  const research = city.state.research;
  const place = city.state.queue.indexOf(def.id);
  const missing = def.needs.find((n) => !city.knows(n) && !city.planned(n));
  return (
    <button
      className={`node ${state}${on ? ' on' : ''}`}
      data-tech={def.id}
      onClick={() => pick(def.id)}
      onDoubleClick={() => (state === 'ready' || state === 'more') && go(def.id)}
      onPointerEnter={() => hover(def.id)}
      onPointerLeave={() => hover(null)}
      title={`${def.name}. ${STATE_WORD[state]}.${state === 'ready' || state === 'more' ? ' Double-click to begin.' : ''}`}
    >
      <span className="node-name">{def.name}</span>
      <span className="node-meta">
        {state === 'known' ? (
          <i className="tick">✓</i>
        ) : state === 'queued' ? (
          <i className="place">{place + 1}</i>
        ) : (
          <span className="know">
            {ICON.knowledge}
            {next.knowledge}
          </span>
        )}
        {def.ranks > 1 && (
          <span className="ranks" aria-label={`Rank ${rank} of ${def.ranks}`}>
            {Array.from({ length: def.ranks }, (_, i) => (
              <i key={i} className={i < rank ? 'on' : ''} />
            ))}
          </span>
        )}
        {def.unlocks && <span className="tag key" title="Lets you build something new">{ICON.key}</span>}
        {def.work && <span className="tag city" title="Adds something to the city you can see">{ICON.city}</span>}
      </span>
      {state === 'now' && research && <Bar value={research.done / next.knowledge} tone="gold" />}
      {state === 'blocked' && missing && <span className="node-needs">after {h.techs[missing].name}</span>}
    </button>
  );
}

function MasteryNode({ city, tree, tier, on, pick }: { city: City; tree: TreeId; tier: number; on: boolean; pick: () => void }): ReactNode {
  const h = city.heritage;
  const all = h.techsIn(tree, tier);
  const known = all.filter((t) => city.knows(t.id)).length;
  const chosen = city.masteryPick(tree, tier);
  const open = city.mastered(tree, tier) && chosen === undefined && tier <= city.state.epoch;
  const perk = chosen !== undefined ? h.mastery[masteryKey(tree, tier)][chosen] : null;
  return (
    <button className={`mastery${perk ? ' chosen' : open ? ' open' : ''}${on ? ' on' : ''}`} onClick={pick} title="Mastery: learn every discovery in this tier to choose a lasting perk">
      <i className="gem" />
      <span>{perk ? perk.name : open ? 'Choose a perk' : `Mastery · ${known}/${all.length}`}</span>
    </button>
  );
}

/** What the city is working on now, what is lined up, and how fast it learns. */
function Desk({ game, pick }: { game: Game; pick: (id: TechId) => void }): ReactNode {
  const h = game.heritage;
  const city = game.city, s = city.state, eco = city.economy;
  const research = s.research;
  const waiting = city.researchWaiting;
  const def = research ? h.techs[research.tech] : null;
  const need = def ? techCost(def, city.techRank(def.id) + 1).knowledge : 1;
  return (
    <div className="desk">
      <div className="desk-rate" title="Knowledge comes from the people of the city and what they have built. It is spent on the discovery in hand; with nothing in hand it is kept, up to a limit.">
        <span className="glyph">{ICON.knowledge}</span>
        <div>
          <b>+{amount(eco.knowledge)}</b>
          <small>knowledge a minute</small>
        </div>
      </div>
      <div className="desk-now">
        {def && research ? (
          <>
            <div className="desk-line">
              <button className="link" onClick={() => pick(def.id)}>
                {def.name}
              </button>
              <span>{duration(eta(city, def))} left</span>
              <button className="x" onClick={() => game.cancelResearch(def.id)} title="Drop this discovery. What was paid comes back." aria-label={`Drop ${def.name}`}>
                ×
              </button>
            </div>
            <Bar value={research.done / need} tone="gold" />
          </>
        ) : (
          <>
            <div className="desk-line">
              <span className={waiting ? 'warn' : ''}>{waiting ? `Waiting for ${waiting} to begin ${h.techs[s.queue[0] as TechId].name}` : 'Nothing in hand. Choose a discovery.'}</span>
              <span>
                {amount(s.insight)} / {eco.insightCap} kept
              </span>
            </div>
            <Bar value={s.insight / eco.insightCap} />
          </>
        )}
      </div>
      {s.queue.length > 0 && (
        <ol className="desk-queue" aria-label="Lined up">
          {s.queue.map((id, i) => (
            <li key={id}>
              <i>{i + 1}</i>
              <button className="link" onClick={() => pick(id)}>
                {h.techs[id].name}
              </button>
              <button className="x" onClick={() => game.cancelResearch(id)} aria-label={`Remove ${h.techs[id].name} from the line`}>
                ×
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Detail({ game, def, pick }: { game: Game; def: TechDef; pick: (id: TechId) => void }): ReactNode {
  const h = game.heritage;
  const city = game.city;
  const state = stateOf(city, def);
  const rank = city.techRank(def.id);
  const next = techCost(def, Math.min(def.ranks, rank + 1));
  const can = city.canResearch(def.id);
  const busy = !!city.state.research || city.state.queue.length > 0;
  const leads = h.techList.filter((t) => t.needs.includes(def.id));
  const gives = [...unlockLines(h, def), ...modLines(h, def.mods)];
  const seen = workLine(h, def);

  return (
    <>
      <small className="eyebrow">
        {TREE_INFO[def.tree].name} · {numeral(def.tier)} {epochDef(def.tier).name}
      </small>
      <h2>{def.name}</h2>
      {def.ranks > 1 && (
        <div className="pips" title={`Learned ${rank} of ${def.ranks} times`}>
          {Array.from({ length: def.ranks }, (_, i) => (
            <i key={i} className={i < rank ? 'on' : ''} />
          ))}
        </div>
      )}
      <p>{def.text}</p>

      <ul className="effects">
        {gives.map((g) => (
          <li key={g}>{g}</li>
        ))}
        {seen && <li className="seen">{seen}</li>}
      </ul>
      {def.ranks > 1 && <p className="note">Can be learned {def.ranks} times. Each time gives this again and costs half as much more.</p>}
      {def.later && <p className="later">In a later version: {def.later}</p>}

      {def.needs.length > 0 && (
        <div className="rel">
          <small>Needs</small>
          {def.needs.map((n) => (
            <button key={n} className={`link${city.knows(n) ? ' met' : ''}`} onClick={() => pick(n)}>
              {city.knows(n) ? '✓ ' : city.planned(n) ? '… ' : '○ '}
              {h.techs[n].name}
            </button>
          ))}
        </div>
      )}
      {leads.length > 0 && (
        <div className="rel">
          <small>Leads to</small>
          {leads.map((t) => (
            <button key={t.id} className="link" onClick={() => pick(t.id)}>
              {t.name}
            </button>
          ))}
        </div>
      )}

      {state === 'known' ? (
        <p className="state known">✓ The city knows this.</p>
      ) : (
        <section className="card">
          <div className="cost">
            <span className="chip know" title="Knowledge needed">
              {ICON.knowledge}
              {next.knowledge}
            </span>
            <span className="chip time" title="Time to learn at the city's present pace, at normal speed">
              {ICON.time}
              {duration(eta(city, def))}
            </span>
          </div>
          <Cost cost={next.cost} city={city} />
          {state === 'now' || state === 'queued' ? (
            <>
              <button className="wide" onClick={() => game.cancelResearch(def.id)}>
                {state === 'now' ? 'Drop it' : 'Take it out of the line'}
              </button>
              <p className="note">{state === 'now' ? 'In hand now. Dropping it gives back the goods and the knowledge.' : 'Lined up behind the discovery in hand.'}</p>
            </>
          ) : (
            <button className="primary" disabled={!can.ok} onClick={() => game.research(def.id)}>
              {busy ? 'Line it up' : rank > 0 ? 'Take it further' : 'Begin'}
            </button>
          )}
          {!can.ok && state !== 'now' && state !== 'queued' && (
            <p className="reason">
              {can.reason}{' '}
              {can.tech && (
                <button className="link" onClick={() => pick(can.tech as TechId)}>
                  Show it
                </button>
              )}
            </p>
          )}
        </section>
      )}
    </>
  );
}

function MasteryDetail({ game, tree, tier }: { game: Game; tree: TreeId; tier: number }): ReactNode {
  const h = game.heritage;
  const city = game.city;
  const all = h.techsIn(tree, tier);
  const known = all.filter((t) => city.knows(t.id)).length;
  const chosen = city.masteryPick(tree, tier);
  const open = city.mastered(tree, tier) && chosen === undefined;
  const perks = h.mastery[masteryKey(tree, tier)];
  return (
    <>
      <small className="eyebrow">
        {TREE_INFO[tree].name} · {numeral(tier)} {epochDef(tier).name}
      </small>
      <h2>Mastery</h2>
      <p>
        {chosen !== undefined
          ? 'The city has made its choice, and it is for good.'
          : open
            ? 'Every discovery of this tier is made. Choose one of two. The choice is for good.'
            : `Learn all ${all.length} discoveries of this tier to choose one of these. ${known} made so far.`}
      </p>
      {perks.map((perk, i) => (
        <section key={perk.name} className={`card perk${chosen === i ? ' chosen' : chosen !== undefined ? ' passed' : ''}`}>
          <h3>{perk.name}</h3>
          <p>{perk.text}</p>
          <ul className="effects">
            {modLines(h, perk.mods).map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          {chosen === i && <p className="state known">✓ Chosen</p>}
          {open && (
            <button className="primary" onClick={() => game.chooseMastery(tree, tier, i as 0 | 1)}>
              Choose {perk.name}
            </button>
          )}
        </section>
      ))}
    </>
  );
}

interface Link {
  d: string;
  kind: 'need' | 'lead';
}

/** Lines from the discovery in focus back to what it needs and on to what it opens. */
function Links({ h, root, focus }: { h: Heritage; root: React.RefObject<HTMLDivElement | null>; focus: TechId | null }): ReactNode {
  const [links, setLinks] = useState<Link[]>([]);
  const [box, setBox] = useState<[number, number]>([0, 0]);
  const [resized, setResized] = useState(0);

  useEffect(() => {
    const bump = (): void => setResized((n) => n + 1);
    window.addEventListener('resize', bump);
    return () => window.removeEventListener('resize', bump);
  }, []);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el || !focus) {
      setLinks([]);
      return;
    }
    const frame = el.getBoundingClientRect();
    const at = (id: TechId): { l: number; r: number; y: number } | null => {
      const node = el.querySelector(`[data-tech="${id}"]`);
      if (!node) return null;
      const r = node.getBoundingClientRect();
      return { l: r.left - frame.left + el.scrollLeft, r: r.right - frame.left + el.scrollLeft, y: r.top - frame.top + el.scrollTop + r.height / 2 };
    };
    const join = (from: TechId, to: TechId): string | null => {
      const a = at(from), b = at(to);
      if (!a || !b) return null;
      if (Math.abs(a.l - b.l) < 4) {
        // Same field: a bracket down the left edge.
        const x = a.l - 7;
        return `M${a.l},${a.y} H${x} V${b.y} H${b.l}`;
      }
      const right = b.l > a.l;
      const x0 = right ? a.r : a.l, x1 = right ? b.l : b.r;
      const bend = Math.max(18, Math.abs(x1 - x0) * 0.45) * (right ? 1 : -1);
      return `M${x0},${a.y} C${x0 + bend},${a.y} ${x1 - bend},${b.y} ${x1},${b.y}`;
    };
    const out: Link[] = [];
    for (const need of h.techs[focus].needs) {
      const d = join(need, focus);
      if (d) out.push({ d, kind: 'need' });
    }
    for (const t of h.techList) {
      if (!t.needs.includes(focus)) continue;
      const d = join(focus, t.id);
      if (d) out.push({ d, kind: 'lead' });
    }
    setLinks(out);
    setBox([el.scrollWidth, el.scrollHeight]);
  }, [root, focus, resized]);

  return (
    <svg className="tech-links" width={box[0]} height={box[1]} aria-hidden="true">
      {links.map((l) => (
        <path key={l.d} d={l.d} className={l.kind} />
      ))}
    </svg>
  );
}
