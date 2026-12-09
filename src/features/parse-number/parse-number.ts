/**
 * Turns the text of one table cell into the number to plot.
 */
export function parseNumber(cellText: string): number | null {
  return Number(cellText);
}
