const NUMBER = /^-?\d+(\.\d+)?$/;

/**
 * Turns the text of one table cell into the number to plot, or null when the
 * cell holds no value.
 */
export function parseNumber(cellText: string): number | null {
  return NUMBER.test(cellText) ? Number(cellText) : null;
}
