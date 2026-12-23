import type { ReactNode } from 'react';
import type { HeritageId } from '../../data/heritage';

/**
 * A small picture of each people's city for the founding screen, drawn flat
 * in the colours its buildings are made of. One for every heritage: the
 * founding screen looks them up here, as the scene looks up a kit.
 */

function palm(x: number, y: number, h: number, key: string): ReactNode {
  const top = y - h;
  const fronds = [-150, -115, -80, -45, -15, 195, 160];
  return (
    <g key={key}>
      <path d={`M${x} ${y} q-3 ${-h / 2} 1 ${-h}`} stroke="#7a5a36" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {fronds.map((a, i) => {
        const r = (a * Math.PI) / 180, len = 11 + (i % 3) * 2;
        const ex = x + 1 + Math.cos(r) * len, ey = top + Math.sin(r) * len * 0.62 + 3;
        return <path key={i} d={`M${x + 1} ${top} Q${(x + 1 + ex) / 2} ${Math.min(top, ey) - 5} ${ex} ${ey}`} stroke={i % 2 ? '#5f7d33' : '#75963f'} strokeWidth="2.6" fill="none" strokeLinecap="round" />;
      })}
    </g>
  );
}

function cypress(x: number, y: number, h: number, key: string): ReactNode {
  return (
    <g key={key}>
      <rect x={x - 0.8} y={y - 3} width="1.6" height="3" fill="#4a3526" />
      <path d={`M${x} ${y - h} C${x + 5} ${y - h * 0.55} ${x + 4.5} ${y - 6} ${x} ${y - 2} C${x - 4.5} ${y - 6} ${x - 5} ${y - h * 0.55} ${x} ${y - h}Z`} fill="#2f4f34" />
      <path d={`M${x} ${y - h} C${x + 5} ${y - h * 0.55} ${x + 4.5} ${y - 6} ${x} ${y - 2}Z`} fill="#26402b" />
    </g>
  );
}

/** A whitewashed house under a tiled roof, seen from the front. */
function tiled(x: number, y: number, w: number, h: number, key: string): ReactNode {
  return (
    <g key={key}>
      <rect x={x} y={y - h} width={w} height={h} fill="#f4efe2" />
      <rect x={x + w * 0.62} y={y - h} width={w * 0.38} height={h} fill="#ddd5c2" />
      <path d={`M${x - 2} ${y - h} L${x + w / 2} ${y - h - 6} L${x + w + 2} ${y - h}Z`} fill="#d4683c" />
      <path d={`M${x + w / 2} ${y - h - 6} L${x + w + 2} ${y - h} L${x + w * 0.62} ${y - h}Z`} fill="#b9552f" />
      <rect x={x + w * 0.2} y={y - h * 0.62} width={w * 0.2} height={h * 0.62} fill="#2c62a0" />
      <rect x={x + w * 0.68} y={y - h * 0.7} width={w * 0.14} height={h * 0.28} fill="#2c62a0" />
    </g>
  );
}

/** A flat-roofed mudbrick house with a parapet. */
function flat(x: number, y: number, w: number, h: number, key: string): ReactNode {
  return (
    <g key={key}>
      <rect x={x} y={y - h} width={w} height={h} fill="#cfa572" />
      <rect x={x + w * 0.6} y={y - h} width={w * 0.4} height={h} fill="#b88c5a" />
      <rect x={x - 1} y={y - h - 2.5} width={w + 2} height="2.5" fill="#dcb684" />
      <rect x={x + w * 0.22} y={y - h * 0.6} width={w * 0.18} height={h * 0.6} fill="#4a3324" />
      <rect x={x + w * 0.7} y={y - h * 0.72} width={w * 0.1} height={h * 0.2} fill="#4a3324" />
    </g>
  );
}

function TwoRivers(): ReactNode {
  return (
    <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A stepped temple of mudbrick above flat-roofed houses, palms and a river">
      <defs>
        <linearGradient id="sky-two-rivers" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9b86f" />
          <stop offset="0.7" stopColor="#f6e2b4" />
        </linearGradient>
      </defs>
      <rect width="320" height="150" fill="url(#sky-two-rivers)" />
      <circle cx="252" cy="40" r="17" fill="#fff4cf" opacity="0.9" />
      <path d="M0 104 Q50 84 104 98 T214 92 T320 100 V150 H0Z" fill="#dcbd88" />
      {/* The stepped temple. */}
      <path d="M62 114 L198 114 L190 94 L70 94Z" fill="#c99b63" />
      <path d="M130 114 L198 114 L190 94 L130 94Z" fill="#b38550" />
      <path d="M82 94 L178 94 L172 76 L88 76Z" fill="#d2a66f" />
      <path d="M130 94 L178 94 L172 76 L130 76Z" fill="#bb8e59" />
      <path d="M100 76 L160 76 L155 60 L105 60Z" fill="#d9b07a" />
      <path d="M130 76 L160 76 L155 60 L130 60Z" fill="#c39661" />
      <rect x="116" y="46" width="28" height="14" fill="#e2bd8a" />
      <rect x="130" y="46" width="14" height="14" fill="#cba06b" />
      <rect x="114" y="44" width="32" height="3" fill="#2f5fa8" />
      <rect x="126" y="51" width="8" height="9" fill="#3b2a22" />
      <path d="M122 114 L138 114 L134 60 L126 60Z" fill="#ecd3a6" />
      {[104, 94, 84, 74, 66].map((y) => (
        <path key={y} d={`M${122 + (114 - y) * 0.074} ${y} H${138 - (114 - y) * 0.074}`} stroke="#c39661" strokeWidth="0.9" />
      ))}
      {/* The town. */}
      {flat(10, 114, 30, 16, 'a')}
      {flat(34, 114, 24, 22, 'b')}
      {flat(204, 114, 32, 18, 'c')}
      {flat(232, 114, 26, 26, 'd')}
      {flat(262, 114, 34, 15, 'e')}
      {palm(26, 114, 30, 'p1')}
      {palm(216, 114, 34, 'p2')}
      {palm(300, 114, 28, 'p3')}
      {/* The bank and the river. */}
      <rect x="0" y="114" width="320" height="12" fill="#b98f5c" />
      <path d="M0 124 Q80 120 160 125 T320 123 V150 H0Z" fill="#4f93ad" />
      <path d="M20 134 h40 M96 141 h54 M190 133 h36 M250 143 h44" stroke="#8cc3d4" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
      {[6, 12, 18, 150, 156, 162, 290, 296].map((x, i) => (
        <path key={x} d={`M${x} 127 q${i % 2 ? 2 : -2} -8 ${i % 2 ? 1 : -1} -14`} stroke="#6f8a3c" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      ))}
      {/* A reed boat. */}
      <path d="M218 134 q4 7 20 7 t20 -7 l5 -8 l-7 5 q-18 5 -36 0 l-7 -5z" fill="#8a6a3a" />
      <path d="M226 137 h24" stroke="#6b4f28" strokeWidth="1" />
    </svg>
  );
}

function Aegean(): ReactNode {
  return (
    <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A hall with red columns on a rock above whitewashed houses, cypresses and a ship in the bay">
      <defs>
        <linearGradient id="sky-aegean" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6fb1e0" />
          <stop offset="0.75" stopColor="#d6ebf5" />
        </linearGradient>
      </defs>
      <rect width="320" height="150" fill="url(#sky-aegean)" />
      <circle cx="262" cy="30" r="13" fill="#fffbe6" opacity="0.95" />
      <path d="M196 100 q22 -16 46 -8 q20 -12 44 0 l34 6 v6 h-124z" fill="#9dbbd2" />
      <rect x="0" y="100" width="320" height="50" fill="#2f7fb8" />
      <path d="M150 110 h60 M228 122 h52 M176 136 h70 M262 106 h40" stroke="#8cc6e6" strokeWidth="1.4" strokeLinecap="round" opacity="0.75" />
      {/* The rock. */}
      <path d="M0 150 V86 L22 66 L44 50 H132 L150 66 L172 80 L198 92 L220 106 L238 124 L244 150Z" fill="#d2cab8" />
      <path d="M132 50 L150 66 L172 80 L198 92 L220 106 L238 124 L244 150 H196 L176 112 L150 92 L130 72Z" fill="#b9b09c" />
      <path d="M0 110 L26 92 L40 100 L20 122 L0 126Z M60 74 L84 66 L92 76 L70 84Z" fill="#c2b9a5" opacity="0.8" />
      <path d="M196 150 Q214 132 244 134 L250 150Z" fill="#e3d2a8" />
      {/* The great hall. */}
      <rect x="62" y="28" width="52" height="22" fill="#f4efe2" />
      <rect x="96" y="28" width="18" height="22" fill="#ddd5c2" />
      <rect x="72" y="33" width="32" height="17" fill="#3b2a22" />
      <rect x="77" y="33" width="4.4" height="17" fill="#b2362a" />
      <rect x="94.6" y="33" width="4.4" height="17" fill="#b2362a" />
      <rect x="75.6" y="32" width="7.2" height="2.2" fill="#22201e" />
      <rect x="93.2" y="32" width="7.2" height="2.2" fill="#22201e" />
      <rect x="60" y="26" width="56" height="3" fill="#2c62a0" />
      <path d="M58 26 L88 13 L118 26Z" fill="#d4683c" />
      <path d="M88 13 L118 26 H96Z" fill="#b9552f" />
      <circle cx="88" cy="21.5" r="2.6" fill="#f4efe2" />
      <rect x="58" y="50" width="60" height="2.4" fill="#c9c0ab" />
      {/* The town on the slope. */}
      {tiled(20, 66, 22, 12, 'a')}
      {tiled(126, 70, 20, 11, 'b')}
      {tiled(148, 86, 22, 12, 'c')}
      {tiled(100, 92, 24, 13, 'd')}
      {tiled(170, 104, 22, 12, 'e')}
      {tiled(60, 108, 26, 14, 'f')}
      {tiled(124, 118, 24, 13, 'g')}
      {cypress(50, 50, 22, 'c1')}
      {cypress(124, 50, 18, 'c2')}
      {cypress(92, 92, 20, 'c3')}
      {cypress(196, 104, 18, 'c4')}
      {cypress(32, 108, 22, 'c5')}
      <ellipse cx="160" cy="118" rx="8" ry="5.5" fill="#8fa37a" />
      <ellipse cx="98" cy="124" rx="9" ry="6" fill="#8fa37a" />
      <ellipse cx="20" cy="132" rx="10" ry="6" fill="#8fa37a" />
      {/* A ship in the bay. */}
      <path d="M254 128 q6 8 22 8 t22 -8 l6 -9 l-8 5 q-20 6 -40 0 l-8 -5z" fill="#3a2a20" />
      <path d="M257 129 q19 5 38 0" stroke="#b2362a" strokeWidth="1.6" fill="none" />
      <path d="M276 96 V128" stroke="#3a2a20" strokeWidth="1.6" />
      <path d="M262 100 H290 L288 118 H264Z" fill="#f4efe2" />
      <path d="M263 108 H289" stroke="#2c62a0" strokeWidth="2.4" />
    </svg>
  );
}

export const SKYLINES: Readonly<Record<HeritageId, () => ReactNode>> = {
  'two-rivers': TwoRivers,
  aegean: Aegean,
};
