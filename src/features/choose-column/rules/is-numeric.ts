/**
 * A column is numeric when more than half of its filled cells are numbers.
 *
 * Asking for every cell would lose real columns, where one value is
 * "unknown" or written in words. Asking for any number would pick a column
 * of titles because one of them is "1984". Empty cells are left out of the
 * count: a gap says nothing about what kind of column it is.
 */
export function isNumeric(cells: string[], values: (number | null)[]): boolean {
  const filledCells = cells.filter((cell) => cell !== "").length;
  const numbers = values.filter((value) => value !== null).length;
  return numbers > filledCells / 2;
}
