import type { ReactNode } from 'react';
import type { City } from '../../core/city';
import { RESOURCES, type Bundle } from '../../data/resources';
import type { Game } from '../game';
import { ui, type UiState } from '../store';
import { ICON } from './icons';

/**
 * The price of something, as a row of chips. Goods the city is short of are
 * marked. With `crew`, building it takes one of the day's crews, and the chip
 * says so (and is marked when none is free).
 */
export function Cost({ cost, city, crew }: { cost: Bundle; city: City; crew?: boolean }): ReactNode {
  const have = city.state.resources;
  return (
    <div className="cost">
      {RESOURCES.filter((r) => (cost[r] ?? 0) > 0).map((r) => (
        <span key={r} className={`chip res-${r}${have[r] < (cost[r] ?? 0) ? ' short' : ''}`} title={city.heritage.resources[r].name}>
          {ICON[r]}
          {cost[r]}
        </span>
      ))}
      {crew && (
        <span className={`chip crew${city.economy.crewsLeft <= 0 ? ' short' : ''}`} title="Building takes one crew for the rest of the day">
          {ICON.crew}
          one crew
        </span>
      )}
    </div>
  );
}

export function Bar({ value, tone = '' }: { value: number; tone?: string }): ReactNode {
  return (
    <div className={`bar ${tone}`}>
      <i style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

/**
 * The sheet the city goes back to when a panel is closed: in the reckoning the
 * contest's own sheet (the way on is the next dawn), otherwise the bare city.
 * It is what the shell's Escape key does, so the close buttons do the same.
 */
/** Room, in pixels, that the bar must keep free before a chip group shows its names, and what it must gain before names come back. */
export const CHIP_KEEP = 16;
export const CHIP_REGAIN = 32;

/**
 * Whether a group of chips shows only its marks. `room` is the free width left in the bar, `now` the group's width as it is,
 * `full` its width with the names. Names go when the bar has less than CHIP_KEEP to spare, and come back only when the room
 * that coming back takes is there with CHIP_REGAIN over, so a group sitting on the edge does not flicker.
 */
export function chipsMini(mini: boolean, room: number, now: number, full: number): boolean {
  if (!mini) return room < CHIP_KEEP;
  return !(full > 0 && room >= full - now + CHIP_REGAIN);
}

export function homePanel(game: Game): UiState['panel'] {
  return game.city.state.round.phase === 'reckoning' && ui.getState().contest ? 'contest' : 'none';
}

/** Close whatever sheet is open and go home. */
export function closePanel(game: Game): void {
  ui.setState({ panel: homePanel(game) });
}
