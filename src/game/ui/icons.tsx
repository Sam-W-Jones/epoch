import type { ReactNode } from 'react';
import type { ResourceId } from '../../data/resources';

const svg = (children: ReactNode): ReactNode => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
    {children}
  </svg>
);

/** Small glyphs for the four goods, for people and for building crews. */
export const ICON: Record<ResourceId | 'people' | 'crew' | 'time' | 'knowledge' | 'city' | 'key', ReactNode> = {
  // A clay tablet, written on.
  knowledge: svg(
    <g>
      <rect x="2.6" y="1.6" width="10.8" height="12.8" rx="1.8" fill="currentColor" />
      <g className="cut-stroke" stroke="#0e1424" strokeWidth="1.1" strokeLinecap="round" opacity="0.65">
        <path d="M5.200 5h5.600M5.200 8h5.600M5.200 11h3.400" />
      </g>
    </g>,
  ),
  // A stepped tower: something this adds to the city.
  city: svg(
    <g fill="currentColor">
      <rect x="1.5" y="10.5" width="13" height="3.5" rx="0.5" />
      <rect x="4" y="6.800" width="8" height="3.200" rx="0.5" opacity="0.85" />
      <rect x="6.200" y="3" width="3.600" height="3.300" rx="0.5" opacity="0.7" />
    </g>,
  ),
  // A key: something this lets you build.
  key: svg(
    <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <circle cx="5" cy="8" r="2.900" />
      <path d="M7.900 8h6.300M11.700 8v2.600M14 8v2" />
    </g>,
  ),
  // An ear of barley.
  food: svg(
    <g fill="currentColor">
      <rect x="7.4" y="6" width="1.2" height="9" rx="0.6" />
      <ellipse cx="8" cy="3" rx="1.5" ry="2.4" />
      <ellipse cx="5.2" cy="5.6" rx="1.3" ry="2.2" transform="rotate(-28 5.2 5.6)" />
      <ellipse cx="10.8" cy="5.6" rx="1.3" ry="2.2" transform="rotate(28 10.8 5.6)" />
      <ellipse cx="5.2" cy="9.2" rx="1.2" ry="2" transform="rotate(-28 5.2 9.2)" />
      <ellipse cx="10.8" cy="9.2" rx="1.2" ry="2" transform="rotate(28 10.8 9.2)" />
    </g>,
  ),
  // Two stacked logs, seen end on.
  timber: svg(
    <g>
      <rect x="1" y="8.6" width="11" height="5.4" rx="2.7" fill="currentColor" />
      <rect x="4" y="2.6" width="11" height="5.4" rx="2.7" fill="currentColor" opacity="0.8" />
      <circle cx="12.3" cy="5.3" r="1.5" fill="none" className="cut-stroke" stroke="#0e1424" strokeWidth="0.9" opacity="0.6" />
      <circle cx="3.7" cy="11.3" r="1.5" fill="none" className="cut-stroke" stroke="#0e1424" strokeWidth="0.9" opacity="0.6" />
    </g>,
  ),
  // Three bricks.
  brick: svg(
    <g fill="currentColor">
      <rect x="1" y="9.4" width="6.5" height="4.2" rx="0.6" />
      <rect x="8.5" y="9.4" width="6.5" height="4.2" rx="0.6" />
      <rect x="4.7" y="4.2" width="6.5" height="4.2" rx="0.6" opacity="0.85" />
    </g>,
  ),
  // An altar flame.
  favour: svg(
    <g fill="currentColor">
      <path d="M8 1.2c.5 2.2 3.4 3.6 3.4 6.6A3.4 3.4 0 0 1 8 11.2a3.4 3.4 0 0 1-3.4-3.4c0-1.5.8-2.5 1.6-3.3.2 1 .7 1.6 1.3 1.8C7.2 4.600 7.300 2.700 8 1.200Z" />
      <rect x="3.5" y="12.2" width="9" height="2.4" rx="0.6" opacity="0.8" />
    </g>,
  ),
  people: svg(
    <g fill="currentColor">
      <circle cx="8" cy="4.4" r="2.7" />
      <path d="M2.600 14.400c0-3.200 2.400-5.400 5.400-5.400s5.400 2.200 5.400 5.400Z" />
    </g>,
  ),
  // A mallet.
  crew: svg(
    <g fill="currentColor">
      <rect x="2.2" y="2.2" width="8.4" height="4.6" rx="1" transform="rotate(-20 6.4 4.5)" />
      <rect x="7.2" y="5.6" width="1.9" height="9.4" rx="0.9" transform="rotate(-20 8.1 10.3)" />
    </g>,
  ),
  time: svg(
    <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <circle cx="8" cy="8" r="5.8" />
      <path d="M8 4.600V8l2.400 1.600" />
    </g>,
  ),
};

/*
 * The top bar's three drawn marks (docs/briefs/P1-parchment.md, wave 3). Inked in the text colour, so no system font has to
 * carry them. The sun and the moon take the width of the characters they replace, so the round chip does not move.
 */

/** The menu: a scroll rolled up at both ends. */
export function ScrollGlyph(): ReactNode {
  return (
    <svg className="scroll-glyph" viewBox="0 0 20 24" width="20" height="24" aria-hidden="true" focusable="false">
      <path d="M4.500 6.500h11v11h-11z" fill="currentColor" opacity="0.14" />
      <g fill="none" stroke="currentColor" strokeWidth="1.400" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 6.200a2.200 2.200 0 0 1 2.200-2.200H15a2.200 2.200 0 0 1 0 4.400H5.200" />
        <path d="M17 17.600a2.200 2.200 0 0 1-2.200 2.200H5a2.200 2.200 0 0 1 0-4.400h9.800" />
        <path d="M5 8.400v7M15 8.400v7" opacity="0.7" />
        <path d="M8 11h4M8 13.600h4" strokeWidth="1.100" opacity="0.7" />
      </g>
    </svg>
  );
}

/** The day is open: a sun, a disc with eight rays. */
export function SunGlyph(): ReactNode {
  return (
    <svg className="sky-glyph sun" viewBox="0 0 10 10" aria-hidden="true" focusable="false">
      <circle cx="5" cy="5" r="2.200" fill="currentColor" />
      <path d="M5 .6v1.400M5 8v1.400M.6 5h1.400M8 5h1.400M1.900 1.900l1 1M7.100 7.100l1 1M1.900 8.100l1-1M7.100 2.900l1-1" fill="none" stroke="currentColor" strokeWidth="0.900" strokeLinecap="round" />
    </svg>
  );
}

/** The day is done: a crescent moon. */
export function MoonGlyph(): ReactNode {
  return (
    <svg className="sky-glyph moon" viewBox="0 0 7 10" aria-hidden="true" focusable="false">
      <path d="M5.600 .6A4.400 4.400 0 1 0 5.600 9.400 6 6 0 0 1 5.600 .6Z" fill="currentColor" />
    </svg>
  );
}
