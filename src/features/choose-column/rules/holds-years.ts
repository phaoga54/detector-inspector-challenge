// A year as it is written in a table: four digits and nothing else, apart
// from a footnote marker.
const BARE_YEAR = /^\d{4}(?:\s*\[[^\]]*\])*$/;

/**
 * Says whether a column lists years.
 *
 * It is recognised by its values, not by its header: every number is
 * written as four bare digits and lies between 1000 and 2100. A measurement
 * in that range nearly always shows itself by a unit, a thousands separator
 * or a decimal ("1,915 m", "1915.5").
 */
export function holdsYears(cells: string[], values: (number | null)[]): boolean {
  const numbers = values.filter((value) => value !== null);
  // One number is not a pattern.
  if (numbers.length < 2) return false;

  return values.every(
    (value, row) =>
      value === null || (BARE_YEAR.test(cells[row]!) && value >= 1000 && value <= 2100),
  );
}
