import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * The paper interface's inks against its grounds (docs/briefs/P1-parchment.md, "Palette and contrast").
 *
 * This reads src/game/paper.css itself, so a token changed there is checked here: every ink that carries text must be at
 * least 4.5:1 (WCAG) on every ground it is put on, and every ink that draws an icon, a bar or a state ring at least 3:1.
 * Each later wave adds its own inks (trees, kinds, holds, armies) to PAIRS.
 */

const CSS = readFileSync(new URL('../src/game/paper.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

type Rgb = [number, number, number];

/** The custom properties declared in every block whose selector is exactly `selector`. */
function block(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  const head = new RegExp(`(^|\\n)\\s*${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{`, 'g');
  for (const m of CSS.matchAll(head)) {
    const start = (m.index ?? 0) + m[0].length;
    const body = CSS.slice(start, CSS.indexOf('}', start));
    for (const d of body.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) out.set(d[1], d[2].trim());
  }
  return out;
}

const ROOT = block(':root');
const PAPER = block('.paper');

function hex(h: string): Rgb {
  const m = /^#([0-9a-f]{6})$/i.exec(h);
  if (!m) throw new Error(`not a six-digit hex colour: ${h}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** A token as it reads inside `.paper`: its own value there, else the :root one, following var() references. */
function token(name: string, depth = 0): Rgb {
  const v = PAPER.get(name) ?? ROOT.get(name);
  if (v === undefined) throw new Error(`--${name} is not declared in paper.css`);
  const ref = /^var\(--([\w-]+)\)$/.exec(v);
  if (ref && depth < 8) return token(ref[1], depth + 1);
  return hex(v);
}

/** `a` with `t` of `b` laid over it (t from 0 to 1), as color-mix(in srgb) and alpha compositing both give. */
function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [0, 1, 2].map((i) => a[i] * (1 - t) + b[i] * t) as Rgb;
}

function luminance([r, g, b]: Rgb): number {
  const lin = (c: number): number => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * The grain: its colour, the cap its colour matrix puts on its alpha (the matrix's last row), and its mean. The noise's own
 * alpha runs from 0 to 1 about a middle of one half, so the grain darkens the paper by half its cap on average.
 */
function grain(): { rgb: Rgb; alpha: number; mean: number } {
  const uri = decodeURIComponent(ROOT.get('grain') ?? '');
  const m = /feColorMatrix values='([^']+)'/.exec(uri);
  if (!m) throw new Error('--grain has no colour matrix');
  const v = m[1].trim().split(/\s+/).map(Number);
  // Rows R, G, B are constant (column 5); row A scales the noise's alpha (column 4), so its largest value is v[18].
  return { rgb: [v[4] * 255, v[9] * 255, v[14] * 255], alpha: v[18], mean: v[18] / 2 };
}

/** The rgba() colour a gradient token is made of, by position. */
function rgbaIn(name: string, nth = 0): { rgb: Rgb; alpha: number } {
  const all = [...(ROOT.get(name) ?? '').matchAll(/rgba\(\s*([\d.]+),\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)\s*\)/g)];
  const m = all[nth];
  if (!m) throw new Error(`--${name} has no rgba() at ${nth}`);
  return { rgb: [Number(m[1]), Number(m[2]), Number(m[3])], alpha: Number(m[4]) };
}

/** The grounds text is set on. Those past the brief's four are the ones wave 1 lays text on, mixed as the rules mix them. */
const GROUNDS: Record<string, () => Rgb> = {
  paper: () => token('paper'),
  slip: () => token('slip'),
  card: () => token('card'),
  'paper-deep': () => token('paper-deep'),
  // 03-panels.css .paper .card.legend: color-mix(in srgb, var(--gilt) 18%, var(--slip)).
  legend: () => mix(token('slip'), token('gilt'), 0.18),
  // 01-base.css .paper button.primary:disabled: --shade (ink 12%) on the slip it sits on.
  'shade on slip': () => mix(token('slip'), token('ink'), 0.12),
  // 01-base.css .paper button.on: color-mix(in srgb, var(--ink) 10%, var(--slip)).
  'pressed in': () => mix(token('slip'), token('ink'), 0.1),
  // The middle of the epoch seal's wax.
  wax: () => token('wax'),
  // paper.css --scroll-bg at the panel's foot, before the curl: paper 80% / paper-deep 20%, under the foot's mottle at its strongest.
  'scroll foot': () => {
    const m = rgbaIn('mottle-foot');
    return mix(mix(token('paper'), token('paper-deep'), 0.2), m.rgb, m.alpha);
  },
};

const TEXT_GROUNDS = ['paper', 'slip', 'card'];

/**
 * Every pair the interface may put together. `min` is 4.5 for text and 3 for an icon, a bar, a rule or a state ring.
 * Grounds are the GROUNDS keys; the brief keeps small text off --paper-deep, so only the inks it measured there list it.
 */
const PAIRS: { ink: string; grounds: string[]; min: number }[] = [
  // Text.
  { ink: 'ink', grounds: [...TEXT_GROUNDS, 'paper-deep', 'legend', 'pressed in', 'scroll foot'], min: 4.5 },
  { ink: 'ink-soft', grounds: [...TEXT_GROUNDS, 'paper-deep', 'legend', 'scroll foot'], min: 4.5 },
  { ink: 'ink-faint', grounds: [...TEXT_GROUNDS, 'paper-deep', 'legend', 'shade on slip', 'scroll foot'], min: 4.5 },
  { ink: 'rubric', grounds: [...TEXT_GROUNDS, 'legend', 'scroll foot'], min: 4.5 },
  { ink: 'bad', grounds: [...TEXT_GROUNDS, 'paper-deep', 'legend', 'scroll foot'], min: 4.5 },
  { ink: 'odds-good', grounds: TEXT_GROUNDS, min: 4.5 },
  { ink: 'odds-fair', grounds: TEXT_GROUNDS, min: 4.5 },
  { ink: 'odds-poor', grounds: TEXT_GROUNDS, min: 4.5 },
  { ink: 'odds-grim', grounds: TEXT_GROUNDS, min: 4.5 },
  { ink: 'good', grounds: TEXT_GROUNDS, min: 4.5 },
  { ink: 'gilt-deep', grounds: TEXT_GROUNDS, min: 4.5 },
  { ink: 'focus', grounds: [...TEXT_GROUNDS, 'paper-deep'], min: 4.5 },
  // Icons, bars, rules and state rings.
  { ink: 'res-food', grounds: [...TEXT_GROUNDS, 'paper-deep', 'pressed in'], min: 3 },
  { ink: 'res-timber', grounds: [...TEXT_GROUNDS, 'paper-deep', 'pressed in'], min: 3 },
  { ink: 'res-brick', grounds: [...TEXT_GROUNDS, 'paper-deep', 'pressed in'], min: 3 },
  { ink: 'res-favour', grounds: [...TEXT_GROUNDS, 'paper-deep', 'pressed in'], min: 3 },
  { ink: 'gilt-edge', grounds: [...TEXT_GROUNDS, 'paper-deep', 'pressed in'], min: 3 },
  // Wave 2's surface inks. Tree names are text on the sheet and its slips; their rules reach the sheet's deep foot.
  ...['agriculture', 'craft', 'architecture', 'warfare', 'trade', 'faith', 'statecraft'].flatMap((t) => [
    { ink: `tree-${t}`, grounds: TEXT_GROUNDS, min: 4.5 },
    { ink: `tree-${t}`, grounds: ['paper-deep'], min: 3 },
  ]),
  // Card kinds draw suits and rules only.
  ...['weather', 'visitor', 'windfall', 'trouble', 'story', 'legend'].map((k) => ({ ink: `kind-${k}-ink`, grounds: [...TEXT_GROUNDS, 'paper-deep'], min: 3 })),
  // Holds ribbon the ways and colour their icons.
  ...['arms', 'awe', 'terms'].map((h) => ({ ink: `hold-${h}`, grounds: [...TEXT_GROUNDS, 'paper-deep'], min: 3 })),
  // The armies on paper carry text (company names, the report's legend).
  { ink: 'ours-ink', grounds: TEXT_GROUNDS, min: 4.5 },
  { ink: 'theirs-ink', grounds: TEXT_GROUNDS, min: 4.5 },
  // Heritage names are text on the founding leaf; their rule inks draw rules.
  { ink: 'her-two-rivers', grounds: ['paper'], min: 4.5 },
  { ink: 'her-aegean', grounds: ['paper'], min: 4.5 },
  { ink: 'her-two-rivers-rule', grounds: ['paper', 'paper-deep'], min: 3 },
  { ink: 'her-aegean-rule', grounds: ['paper', 'paper-deep'], min: 3 },
  // Wave 4's heritage trim re-points --rubric, which carries text (eyebrows, first letters): the Two Rivers' ochre and the Aegean's deepened fresco red.
  ...['her-two-rivers-rule', 'her-aegean-mark'].map((ink) => ({ ink, grounds: [...TEXT_GROUNDS, 'legend', 'scroll foot'], min: 4.5 })),
  // The numeral impressed in the epoch seal.
  { ink: 'seal-mark', grounds: ['wax'], min: 4.5 },
];

describe('paper inks', () => {
  it('reads the tokens from paper.css', () => {
    expect(PAPER.size).toBeGreaterThan(20);
    expect(token('ink')).toEqual(hex('#2b2218'));
    expect(token('gold')).toEqual(token('ink')); // gold is never a text colour on paper
  });

  it('keeps the grain faint enough for faint text', () => {
    expect(grain().alpha).toBeLessThanOrEqual(0.06);
  });

  for (const p of PAIRS) {
    for (const g of p.grounds) {
      it(`--${p.ink} on ${g} is at least ${p.min}:1, bare and under the grain`, () => {
        const ground = GROUNDS[g]();
        const gr = grain();
        const ink = token(p.ink);
        expect(contrast(ink, ground)).toBeGreaterThanOrEqual(p.min);
        expect(contrast(ink, mix(ground, gr.rgb, gr.mean))).toBeGreaterThanOrEqual(p.min);
      });
    }
  }
});

/** The table the tests above assert, every pair bare and under the grain's mean: PAPER_TABLE=1 prints it. */
function table(): string[] {
  const gr = grain();
  return PAIRS.flatMap((p) =>
    p.grounds.map((g) => {
      const ground = GROUNDS[g]();
      return `--${p.ink} on ${g}: ${contrast(token(p.ink), ground).toFixed(2)} (grain ${contrast(token(p.ink), mix(ground, gr.rgb, gr.mean)).toFixed(2)}), needs ${p.min}`;
    }),
  );
}

if (process.env.PAPER_TABLE) console.log(table().join('\n'));
