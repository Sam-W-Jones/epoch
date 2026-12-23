/**
 * The hour of the day, for the scene. The rules keep no clock: the city lives
 * in rounds (`core/round.ts`). The scene runs a clock of its own, in seconds,
 * to light the valley and to send people home at night; these turn that clock
 * into an hour. The night is short, because nobody builds in the dark.
 */
export const SUNRISE = 5.7;
export const SUNSET = 19.7;

/** Seconds of the scene's clock in a day and a night. */
const DAY_LENGTH = 300;
/** Share of each day spent in daylight. */
const DAYLIGHT_SHARE = 0.8;
/** The hour at which the scene's clock starts. */
const START_HOUR = 8;
const START = ((START_HOUR - SUNRISE) / (SUNSET - SUNRISE)) * DAYLIGHT_SHARE;

/** Hour of the day, 0–24, at a time in seconds on the scene's clock. */
export function hourAt(time: number): number {
  const c = time / DAY_LENGTH + START;
  const f = c - Math.floor(c);
  if (f < DAYLIGHT_SHARE) return SUNRISE + (f / DAYLIGHT_SHARE) * (SUNSET - SUNRISE);
  const night = (f - DAYLIGHT_SHARE) / (1 - DAYLIGHT_SHARE);
  return (SUNSET + night * (24 - SUNSET + SUNRISE)) % 24;
}

export function isNight(hour: number): boolean {
  return hour < SUNRISE || hour >= SUNSET;
}
