import type { Point } from "./layout";

/**
 * Splits the points into the stretches that can be joined by a line: rows
 * next to each other that all have a value.
 *
 * A row without a value ends a stretch. A point with no neighbour on either
 * side is left out, because a line needs two ends; it is still drawn as a
 * point.
 */
export function unbrokenRuns(places: (Point | null)[]): Point[][] {
  const runs: Point[][] = [[]];
  for (const place of places) {
    if (place === null) runs.push([]);
    else runs.at(-1)!.push(place);
  }
  return runs.filter((run) => run.length > 1);
}
