import { parseNumber, unitOf } from "../parse-number";

/**
 * Finds the unit that more than half of the values of a column are written
 * with, or null when there is none.
 *
 * Bare numbers count as having no unit, so a column of mostly bare numbers
 * names none. Nor does a column split between units: "m" on the axis of a
 * column half in feet would be a false claim.
 */
export function sharedUnit(cells: string[]): string | null {
  const numberCells = cells.filter((cell) => parseNumber(cell) !== null);
  const counts = new Map<string, number>();
  for (const cell of numberCells) {
    const unit = unitOf(cell);
    if (unit !== null) counts.set(unit, (counts.get(unit) ?? 0) + 1);
  }

  for (const [unit, count] of counts) {
    if (count > numberCells.length / 2) return unit;
  }
  return null;
}
