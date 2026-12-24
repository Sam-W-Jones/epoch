import type { ReactNode } from 'react';
import { HERITAGE_LIST } from '../../data/heritages';
import { TREE_INFO } from '../../data/techs';
import type { Game } from '../game';
import { SKYLINES } from './skylines';

/**
 * The founding screen: whose city the next one will be. It is the first thing
 * a new player sees, with the clock stopped behind it, and it is where "Found
 * a new city" in the menu leads.
 */
export function Founding({ game }: { game: Game }): ReactNode {
  const first = !game.begun;
  return (
    <section className="found" aria-label="Found a city">
      <header className="found-head">
        <div className="found-banner paper">
          <small className="eyebrow">{first ? 'A game of ages' : 'A new beginning'}</small>
          <h1>Epoch</h1>
        </div>
        <p>
          Choose a people. Each has its own land, its own way of building, its own discoveries and its own fortunes; the city you raise with one could not be mistaken for the
          other's.
        </p>
        {!first && <p className="found-warn">Founding a new city abandons the one you have.</p>}
      </header>
      <div className="found-cards">
        {HERITAGE_LIST.map((h) => {
          const Skyline = SKYLINES[h.id];
          const here = !first && game.heritage === h;
          return (
            <article key={h.id} className={`found-card paper found-${h.id}`}>
              <div className="found-art">
                <Skyline />
                {here && <span className="found-tag">Your city now</span>}
              </div>
              <div className="found-body">
                <small className="eyebrow">After {h.follows}</small>
                <h2>{h.name}</h2>
                <p>{h.blurb}</p>
                <dl>
                  <dt>The land</dt>
                  <dd>{h.facts.ground}</dd>
                  <dt>Built of</dt>
                  <dd>{h.facts.builtOf}</dd>
                  <dt>Roofs</dt>
                  <dd>{h.facts.roofs}</dd>
                  <dt>Monument</dt>
                  <dd>{h.facts.monument}</dd>
                  <dt>Leans toward</dt>
                  <dd>{h.facts.leans}</dd>
                  <dt>Favoured field</dt>
                  <dd>
                    <b className={`tree-${h.favoured}`}>{TREE_INFO[h.favoured].name}</b>: a sixth discovery in every tier
                  </dd>
                </dl>
                <button className="primary wide" onClick={() => game.newCity(h.id)}>
                  {first ? 'Found a city here' : 'Abandon my city and found one here'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <footer className="found-foot paper">
        {first ? (
          <span>The city is saved in this browser as you play. A third people, of the northern forests, comes in a later version.</span>
        ) : (
          <button onClick={() => game.closeFounding()}>
            Keep my city
          </button>
        )}
      </footer>
    </section>
  );
}
