import type { ReactNode } from 'react';
import type { City } from '../../core/city';
import { RESOURCES, RESOURCE_INFO, type Bundle } from '../../data/resources';
import { duration } from '../describe';
import { ICON } from './icons';

/** The price of something, as a row of chips. Goods the city is short of are marked. */
export function Cost({ cost, city, seconds }: { cost: Bundle; city: City; seconds?: number }): ReactNode {
  const have = city.state.resources;
  return (
    <div className="cost">
      {RESOURCES.filter((r) => (cost[r] ?? 0) > 0).map((r) => (
        <span key={r} className={`chip res-${r}${have[r] < (cost[r] ?? 0) ? ' short' : ''}`} title={RESOURCE_INFO[r].name}>
          {ICON[r]}
          {cost[r]}
        </span>
      ))}
      {seconds !== undefined && (
        <span className="chip time" title="Time to build at normal speed">
          {ICON.time}
          {duration(seconds)}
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
