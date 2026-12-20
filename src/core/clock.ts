/**
 * The city's calendar. One day and night is five minutes of game time; the
 * night is short, because nobody builds in the dark.
 */
export const DAY_SECONDS = 300;
export const SUNRISE = 5.7;
export const SUNSET = 19.7;

/** Share of each day spent in daylight. */
const DAYLIGHT_SHARE = 0.8;
/** The hour at which a new city is founded. */
const START_HOUR = 8;
const START = ((START_HOUR - SUNRISE) / (SUNSET - SUNRISE)) * DAYLIGHT_SHARE;

function cycle(time: number): number {
  return time / DAY_SECONDS + START;
}

/** Hour of the day, 0–24, at a game time in seconds. */
export function hourAt(time: number): number {
  const c = cycle(time);
  const f = c - Math.floor(c);
  if (f < DAYLIGHT_SHARE) return SUNRISE + (f / DAYLIGHT_SHARE) * (SUNSET - SUNRISE);
  const night = (f - DAYLIGHT_SHARE) / (1 - DAYLIGHT_SHARE);
  return (SUNSET + night * (24 - SUNSET + SUNRISE)) % 24;
}

/** Day number, starting at 1. A new day begins at sunrise. */
export function dayAt(time: number): number {
  return 1 + Math.floor(cycle(time));
}

export function isNight(hour: number): boolean {
  return hour < SUNRISE || hour >= SUNSET;
}
