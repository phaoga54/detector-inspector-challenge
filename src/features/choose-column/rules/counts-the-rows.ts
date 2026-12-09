/**
 * Says whether a column only numbers the rows, as "Rank" and "No." do.
 *
 * Such a column is full of numbers and usually stands first, so it would
 * win every time, and its graph is the same straight line for every table.
 *
 * It is recognised by its values, not by its header, which may be in any
 * language: whole numbers that start at 1, never go down, and never run
 * ahead of the row they are in. Rows that share a place ("1, 2, 2, 4") fit.
 */
export function countsTheRows(values: (number | null)[]): boolean {
  const numbers = values.filter((value) => value !== null);
  // One number is not a pattern.
  if (numbers.length < 2 || numbers[0] !== 1) return false;

  let previous = 0;
  return values.every((value, rowIndex) => {
    if (value === null) return true;
    const fits = Number.isInteger(value) && value >= previous && value <= rowIndex + 1;
    previous = value;
    return fits;
  });
}
