import type { City } from './city';

/**
 * A short ladder of things to do next. Goals never block anything; they give
 * a new city a direction and mark how far it has come. Each heritage has its
 * own ladder, since each has its own things to build.
 */
export interface Goal {
  id: string;
  text: string;
  hint: string;
  done(city: City): boolean;
}

/** The first goal not yet met, with its position, or null when all are done. */
export function currentGoal(city: City): { goal: Goal; index: number } | null {
  const goals = city.heritage.goals;
  for (let i = 0; i < goals.length; i++) {
    const goal = goals[i] as Goal;
    if (!goal.done(city)) return { goal, index: i };
  }
  return null;
}
