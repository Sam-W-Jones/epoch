import type { ReactNode } from 'react';
import type { Emblem } from '../../data/cards/types';

/**
 * The pictures on the cards: one flat emblem each, drawn in the card's own
 * colour (`currentColor`), like a seal pressed into clay. Lighter parts are
 * the same colour at a lower opacity, so every emblem works on every card.
 */
const svg = (children: ReactNode): ReactNode => (
  <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="currentColor" stroke="none">
    {children}
  </svg>
);
const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const thin = { ...line, strokeWidth: 2 } as const;

export const EMBLEM: Record<Emblem, ReactNode> = {
  // The river over its banks, and a roof standing in it.
  flood: svg(
    <g>
      <path d="M14 24 24 13l10 11v6H14z" opacity="0.55" />
      <path {...line} d="M4 30q5-5 10 0t10 0 10 0 10 0M4 38q5-5 10 0t10 0 10 0 10 0" />
    </g>,
  ),
  sun: svg(
    <g>
      <circle cx="24" cy="24" r="8.5" />
      <path {...line} d="M24 5v6M24 37v6M5 24h6M37 24h6M10.600 10.600l4.200 4.200M33.200 33.200l4.200 4.200M10.600 37.400l4.200-4.200M33.200 14.800l4.200-4.200" />
    </g>,
  ),
  rain: svg(
    <g>
      <path d="M13 26a8 8 0 0 1 1.500-15.800A10 10 0 0 1 33.500 12 7.500 7.500 0 0 1 35 26z" />
      <path {...line} d="M15 32l-2.500 7M24 32l-2.500 7M33 32l-2.500 7" opacity="0.7" />
    </g>,
  ),
  wind: svg(<path {...line} d="M5 17h22a5 5 0 1 0-5-5M5 25h31a5 5 0 1 1-5 5M5 33h15a4 4 0 1 1-4 4" />),
  locust: svg(
    <g>
      <ellipse cx="24" cy="27" rx="15" ry="5" transform="rotate(-18 24 27)" />
      <path d="M17 23c6-11 17-13 23-11-3 7-11 12-20 13z" opacity="0.55" />
      <path {...thin} d="M11 31l-5 7M17 32l-2 8M29 28l6 9 5-3M10 26l-5-6M12 25l-2-8" />
    </g>,
  ),
  star: svg(<path d="M24 3l3.800 12.400L38.800 9.200l-6.200 11L45 24l-12.400 3.800 6.200 11-11-6.200L24 45l-3.800-12.400-11 6.200 6.200-11L3 24l12.400-3.800-6.200-11 11 6.200z" />),
  moon: svg(
    <g>
      <path d="M31 6a19 19 0 1 0 11 27A15.500 15.500 0 0 1 31 6z" />
      <circle cx="37" cy="13" r="1.800" opacity="0.6" />
      <circle cx="42" cy="22" r="1.200" opacity="0.6" />
    </g>,
  ),
  // A balance: what the merchant lives by.
  merchant: svg(
    <g>
      <path {...line} d="M24 8v30M10 14h28M16 40h16" />
      <path {...thin} d="M10 14l-5 12M10 14l5 12M38 14l-5 12M38 14l5 12" />
      <path d="M4 26h12a6 6 0 0 1-12 0zM32 26h12a6 6 0 0 1-12 0z" />
    </g>,
  ),
  // A laden donkey.
  caravan: svg(
    <g>
      <path d="M9 22h22l5-7 2 1-1 6 4 3-1 3-6-1v3H9z" />
      <path {...line} d="M12 30v10M18 30v10M27 30v10M32 30v10M9 23l-4 6" />
      <rect x="12" y="12" width="14" height="9" rx="2" opacity="0.6" />
    </g>,
  ),
  pilgrim: svg(
    <g>
      <circle cx="21" cy="11" r="5" />
      <path d="M21 17c7 0 10 6 11 25H10c1-19 4-25 11-25z" opacity="0.8" />
      <path {...line} d="M37 8v34M33 12h8" />
    </g>,
  ),
  // A cloaked figure with a bundle on a stick.
  stranger: svg(
    <g>
      <path d="M22 6c5 0 8 4 8 9v2l5 25H10l4-25v-2c0-5 3-9 8-9z" opacity="0.85" />
      <path d="M17 15c1-3 3-5 5-5s4 2 5 5c-3 2-7 2-10 0z" fill="#0e1424" opacity="0.7" />
      <path {...thin} d="M30 22l11-12" />
      <circle cx="41" cy="11" r="4" />
    </g>,
  ),
  // Counting tokens: a cone, a ball and a disc.
  sage: svg(
    <g>
      <path d="M13 8l9 18H4z" />
      <circle cx="34" cy="17" r="8" opacity="0.75" />
      <rect x="10" y="31" width="28" height="9" rx="4.500" opacity="0.55" />
      <circle cx="17" cy="35.500" r="1.500" fill="#0e1424" opacity="0.6" />
      <circle cx="24" cy="35.500" r="1.500" fill="#0e1424" opacity="0.6" />
      <circle cx="31" cy="35.500" r="1.500" fill="#0e1424" opacity="0.6" />
    </g>,
  ),
  // A builder's level: a frame with a plumb line.
  builder: svg(
    <g>
      <path {...line} d="M24 7L7 39h34zM14 28h20" />
      <path {...thin} d="M24 7v22" />
      <path d="M24 28l4 6-4 5-4-5z" />
    </g>,
  ),
  fire: svg(
    <g>
      <path d="M24 4c2 9 13 13 13 25a13 13 0 0 1-26 0c0-6 3-9 6-13 1 4 3 5 5 5-1-6 0-12 2-17z" />
      <path d="M24 26c1 4 6 5 6 10a6 6 0 0 1-12 0c0-3 2-4 3-6 1 1 2 1 2 1 0-2 0-3 1-5z" fill="#0e1424" opacity="0.45" />
    </g>,
  ),
  // A mortar and a sprig of herbs.
  sickness: svg(
    <g>
      <path d="M8 24h32a16 16 0 0 1-32 0z" />
      <rect x="16" y="39" width="16" height="4" rx="2" opacity="0.7" />
      <path {...line} d="M29 24L38 6" />
      <path d="M21 20c-6-1-9-6-9-12 6 1 9 5 9 12zM24 20c0-5 2-8 6-10 1 5-1 8-6 10z" opacity="0.6" />
    </g>,
  ),
  fish: svg(
    <g>
      <path d="M4 24c6-9 14-12 22-12 5 0 9 2 12 5l7-6v26l-7-6c-3 3-7 5-12 5-8 0-16-3-22-12z" />
      <circle cx="14" cy="21" r="2" fill="#0e1424" opacity="0.7" />
      <path {...thin} d="M22 17c2 4 2 10 0 14" stroke="#0e1424" opacity="0.4" />
    </g>,
  ),
  grain: svg(
    <g>
      <rect x="22.500" y="18" width="3" height="27" rx="1.500" />
      <ellipse cx="24" cy="9" rx="4" ry="7" />
      <ellipse cx="15" cy="17" rx="3.600" ry="6.500" transform="rotate(-30 15 17)" />
      <ellipse cx="33" cy="17" rx="3.600" ry="6.500" transform="rotate(30 33 17)" />
      <ellipse cx="15" cy="28" rx="3.300" ry="6" transform="rotate(-30 15 28)" opacity="0.8" />
      <ellipse cx="33" cy="28" rx="3.300" ry="6" transform="rotate(30 33 28)" opacity="0.8" />
    </g>,
  ),
  // A lump of ore, with the metal showing.
  ore: svg(
    <g>
      <path d="M6 34l6-16 12-9 14 5 5 16-9 10H14z" />
      <path d="M12 18l10 8 2-17zM22 26l16-12 5 16zM22 26l12 14H14z" fill="#0e1424" opacity="0.28" />
      <path d="M27 20l3 2-2 3-3-1zM17 30l3 1-1 3-3-1z" fill="#fff" opacity="0.75" />
    </g>,
  ),
  // An eye that sees what is coming.
  omen: svg(
    <g>
      <path d="M3 24c6-9 13-13 21-13s15 4 21 13c-6 9-13 13-21 13S9 33 3 24z" opacity="0.6" />
      <circle cx="24" cy="24" r="8" />
      <circle cx="24" cy="24" r="3.500" fill="#0e1424" opacity="0.75" />
      <path {...thin} d="M24 3v4M12 6l2 4M36 6l-2 4" />
    </g>,
  ),
  // Two cudgels, crossed.
  quarrel: svg(
    <g>
      <path {...line} strokeWidth="4" d="M10 40L36 10M38 40L12 10" />
      <circle cx="37.500" cy="8.500" r="5" />
      <circle cx="10.500" cy="8.500" r="5" />
    </g>,
  ),
  // A cup and a loaf.
  feast: svg(
    <g>
      <path d="M8 10h20v8a10 10 0 0 1-8 9.800V36h6v4H10v-4h6v-8.200A10 10 0 0 1 8 18z" />
      <path d="M28 40a9 7 0 0 1 18 0z" opacity="0.7" />
      <path {...thin} d="M34 36l2 3M39 36l1 3" stroke="#0e1424" opacity="0.5" />
    </g>,
  ),
  // A reed boat, high at both ends.
  boat: svg(
    <g>
      <path d="M2 22c4 2 7 6 10 6h24c3 0 6-4 10-6-1 9-6 14-12 14H14C8 36 3 31 2 22z" />
      <path {...line} d="M24 28V6" />
      <path d="M26 8l12 14H26z" opacity="0.6" />
      <path {...thin} d="M4 43q5-4 10 0t10 0 10 0 10 0" opacity="0.6" />
    </g>,
  ),
  // A horned head.
  beast: svg(
    <g>
      <path d="M14 18h20l3 12-9 12h-8l-9-12z" />
      <path {...line} strokeWidth="4" d="M15 19C8 18 5 12 6 5M33 19c7-1 10-7 9-14" />
      <circle cx="19" cy="26" r="2" fill="#0e1424" opacity="0.7" />
      <circle cx="29" cy="26" r="2" fill="#0e1424" opacity="0.7" />
    </g>,
  ),
  // A spear behind a round shield.
  spear: svg(
    <g>
      <path {...line} d="M38 44L12 8" />
      <path d="M8 2l9 5-6 5z" />
      <circle cx="27" cy="28" r="12" opacity="0.85" />
      <circle cx="27" cy="28" r="4" fill="#0e1424" opacity="0.45" />
    </g>,
  ),
  tree: svg(
    <g>
      <rect x="21.500" y="28" width="5" height="16" rx="1.500" opacity="0.7" />
      <circle cx="24" cy="15" r="11" />
      <circle cx="13" cy="23" r="7.500" opacity="0.8" />
      <circle cx="35" cy="23" r="7.500" opacity="0.8" />
    </g>,
  ),
  jar: svg(
    <g>
      <path d="M18 4h12v4l-2 3c8 4 11 10 11 17 0 8-5 16-15 16S9 36 9 28c0-7 3-13 11-17l-2-3z" />
      <path {...thin} d="M11 24h26M12 31h24" stroke="#0e1424" opacity="0.4" />
      <path {...line} d="M17 12c-6 0-8 4-7 9M31 12c6 0 8 4 7 9" opacity="0.7" />
    </g>,
  ),
  // Terraces under trees.
  garden: svg(
    <g>
      <rect x="4" y="34" width="40" height="9" rx="1" />
      <rect x="11" y="25" width="26" height="8" rx="1" opacity="0.85" />
      <rect x="18" y="17" width="12" height="7" rx="1" opacity="0.7" />
      <circle cx="24" cy="10" r="6" />
      <circle cx="9" cy="28" r="4.500" opacity="0.9" />
      <circle cx="39" cy="28" r="4.500" opacity="0.9" />
      <path {...thin} d="M8 37v5M16 37v5M24 37v5M32 37v5M40 37v5" stroke="#0e1424" opacity="0.4" />
    </g>,
  ),
  // A stepped tower under a star.
  tower: svg(
    <g>
      <rect x="9" y="33" width="30" height="11" rx="1" />
      <rect x="14" y="24" width="20" height="8" rx="1" opacity="0.85" />
      <rect x="18.500" y="16" width="11" height="7" rx="1" opacity="0.7" />
      <path d="M24 1l1.800 4.200L30 7l-4.200 1.800L24 13l-1.800-4.200L18 7l4.200-1.800z" />
    </g>,
  ),
  // Piers and sluices across the stream.
  weir: svg(
    <g>
      <rect x="3" y="12" width="42" height="5" rx="1" />
      <rect x="6" y="17" width="7" height="17" opacity="0.9" />
      <rect x="20.500" y="17" width="7" height="17" opacity="0.9" />
      <rect x="35" y="17" width="7" height="17" opacity="0.9" />
      <rect x="13" y="17" width="7.500" height="9" opacity="0.45" />
      <rect x="27.500" y="17" width="7.500" height="13" opacity="0.45" />
      <path {...thin} d="M3 40q5-4 10 0t10 0 10 0 10 0" />
    </g>,
  ),
};
