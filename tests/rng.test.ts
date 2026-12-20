import { describe, expect, it } from 'vitest';
import { fbm2, noise2 } from '../src/core/noise';
import { Rng, hashString, mix32 } from '../src/core/rng';

describe('Rng', () => {
  it('repeats exactly for the same seed', () => {
    const a = new Rng(1234), b = new Rng(1234);
    for (let i = 0; i < 500; i++) expect(a.next()).toBe(b.next());
  });

  it('differs between seeds', () => {
    const a = new Rng(1), b = new Rng(2);
    let same = 0;
    for (let i = 0; i < 200; i++) if (a.next() === b.next()) same++;
    expect(same).toBe(0);
  });

  it('stays inside [0, 1) and is roughly uniform', () => {
    const rng = new Rng(77);
    const buckets = new Array<number>(10).fill(0);
    for (let i = 0; i < 20000; i++) {
      const v = rng.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      buckets[Math.floor(v * 10)] = (buckets[Math.floor(v * 10)] ?? 0) + 1;
    }
    for (const count of buckets) expect(Math.abs(count - 2000)).toBeLessThan(200);
  });

  it('keeps range and int within their bounds', () => {
    const rng = new Rng(5);
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const f = rng.range(-3, 7);
      expect(f).toBeGreaterThanOrEqual(-3);
      expect(f).toBeLessThan(7);
      const n = rng.int(2, 5);
      expect(Number.isInteger(n)).toBe(true);
      seen.add(n);
    }
    expect([...seen].sort()).toEqual([2, 3, 4, 5]);
  });

  it('forks into independent, repeatable streams', () => {
    const parent = new Rng(42);
    const a = parent.fork(1), b = parent.fork(2), again = new Rng(42).fork(1);
    const first = a.next();
    expect(first).toBe(again.next());
    expect(first).not.toBe(b.next());
    // Forking does not advance the parent.
    expect(parent.next()).toBe(new Rng(42).next());
  });

  it('picks from a list and refuses an empty one', () => {
    const rng = new Rng(9);
    expect(['a', 'b', 'c']).toContain(rng.pick(['a', 'b', 'c']));
    expect(() => rng.pick([])).toThrow();
  });
});

describe('hashing', () => {
  it('is stable and spreads nearby inputs', () => {
    expect(hashString('epoch')).toBe(hashString('epoch'));
    expect(hashString('epoch')).not.toBe(hashString('epoci'));
    expect(mix32(1)).not.toBe(mix32(2));
    expect(mix32(1) >>> 0).toBe(mix32(1));
  });
});

describe('noise', () => {
  it('is deterministic, bounded and continuous', () => {
    for (let i = 0; i < 400; i++) {
      const x = i * 0.37 - 40, z = i * 0.21 - 20;
      const v = fbm2(x, z, 4, 3);
      expect(v).toBe(fbm2(x, z, 4, 3));
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
      expect(Math.abs(noise2(x + 0.001, z, 3) - noise2(x, z, 3))).toBeLessThan(0.01);
    }
  });

  it('changes with the seed', () => {
    let differing = 0;
    for (let i = 0; i < 50; i++) if (noise2(i * 0.73, i * 0.41, 1) !== noise2(i * 0.73, i * 0.41, 2)) differing++;
    expect(differing).toBeGreaterThan(40);
  });
});
