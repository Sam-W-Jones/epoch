/**
 * How a company stands: front rank first, each rank filled from the middle of
 * the line outward as far as it goes. The simulation uses this for how much
 * ground a company covers; the renderer uses it to place every figure.
 */
export interface Formed {
  files: number;
  gap: number;
  depth: number;
  crew: number;
}

/** How many figures (men on foot, or vehicles) a number of men makes. */
export function bodies(f: Formed, men: number): number {
  return Math.max(0, Math.ceil(men / f.crew));
}

export function ranks(f: Formed, men: number): number {
  return Math.max(1, Math.ceil(bodies(f, men) / f.files));
}

/** The width of its front, in metres. */
export function frontage(f: Formed, men: number): number {
  return Math.max(1, Math.min(f.files, bodies(f, men))) * f.gap;
}

export function deep(f: Formed, men: number): number {
  return ranks(f, men) * f.depth;
}

/**
 * Where the k-th figure of `count` stands, as metres forward of the company's
 * middle and metres to its right.
 */
export function slot(f: Formed, count: number, k: number, out: { fwd: number; right: number }): void {
  const rows = Math.max(1, Math.ceil(count / f.files));
  const row = Math.floor(k / f.files);
  const inRow = row === rows - 1 ? count - row * f.files : f.files;
  const file = k - row * f.files;
  out.fwd = ((rows - 1) / 2 - row) * f.depth;
  out.right = (file - (inRow - 1) / 2) * f.gap;
}
