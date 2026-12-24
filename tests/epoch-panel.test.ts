import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { City } from '../src/core/city';
import { EPOCHS } from '../src/data/epochs';
import { HERITAGE_LIST } from '../src/data/heritages';
import type { Game } from '../src/game/game';
import { EpochPanel } from '../src/game/ui/Hud';

/** The epochs panel tells each heritage's city how it looks in its own words, the same words the epoch banner uses. */
describe('the epochs panel', () => {
  for (const h of HERITAGE_LIST) {
    it(`speaks of a ${h.name} city in its own words`, () => {
      const city = new City(h);
      const html = renderToStaticMarkup(createElement(EpochPanel, { game: { city } as unknown as Game }));
      // This epoch and the next, as the heritage tells them.
      expect(html).toContain(h.look(1));
      expect(html).toContain(h.look(2));
      // Every other heritage's words for those epochs are absent, unless they happen to be the same.
      for (const o of HERITAGE_LIST) {
        if (o === h) continue;
        for (const e of [1, 2]) if (o.look(e) !== h.look(e)) expect(html, `${h.id} shows ${o.id}'s epoch ${e}`).not.toContain(o.look(e));
      }
      // Epochs the heritage has no words for yet fall back to the shared ones, in the ladder's titles.
      for (const e of EPOCHS) expect(html).toContain(`${e.period}. ${h.look(e.id)}`);
    });
  }
});
