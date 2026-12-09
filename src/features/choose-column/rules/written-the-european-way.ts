// "3.782.202": several groups of three digits joined by points.
// "1.234,50": a point between digit groups, then a decimal comma.
const EUROPEAN_NUMBER = /\d{1,3}(?:\.\d{3}){2,}(?!\d)|\d\.\d{3},\d/;

/**
 * Says whether the numbers of a column group their thousands with a point,
 * as German, Dutch or Spanish pages do.
 *
 * One cell cannot show it: "562.764" reads as a decimal. A column can: a
 * cell such as "3.782.202" is not a number written the English way. Once
 * one cell shows it, every reading of the other cells is a thousand times
 * too small, so the whole column is left alone.
 */
export function writtenTheEuropeanWay(cells: string[]): boolean {
  return cells.some((cell) => EUROPEAN_NUMBER.test(cell));
}
