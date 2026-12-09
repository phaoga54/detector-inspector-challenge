/**
 * The shape of a cell that holds one value:
 *
 *     [symbol]  number  [unit]
 *        $       1,200
 *                1.46      m
 *                45        %
 *
 * The whole cell must fit this shape.
 */

// "$", "€", "~", ">", "+". Never a letter or a digit, and none of the
// characters a number is written with: the point, the comma and the minus.
const SYMBOL = "[^\\p{L}\\p{N}.,\\-]*";

const MINUS = "-?";

// A comma must group exactly three digits. "1,5" may be a decimal comma or
// a typo; it is not 15.
const WHOLE_PART = "(?:\\d{1,3}(?:,\\d{3})+|\\d+)";

// ".371" counts: sports tables drop the leading zero.
const NUMBER = `(?:${WHOLE_PART}(?:\\.\\d+)?|\\.\\d+)`;

// A unit holds no further digit. A second number in the cell would change
// the value if it were read, as in "1,5" or "5 ft 10 in".
const UNIT = "\\D*";

const VALUE_SHAPE = new RegExp(`^${SYMBOL}(?<minus>${MINUS})(?<number>${NUMBER})(?<unit>${UNIT})$`, "u");

/**
 * Turns the text of one table cell into the number to plot, or null when the
 * cell holds no value.
 */
export function parseNumber(cellText: string): number | null {
  const match = tidy(cellText).match(VALUE_SHAPE);
  if (match === null) return null;

  const { minus, number } = match.groups as Record<string, string>;
  const value = Number(number!.replaceAll(",", ""));
  return minus ? -value : value;
}

/** Writes the cell the way the rules above expect to find it. */
function tidy(cellText: string): string {
  return (
    cellText
      // Wikipedia writes negative numbers with the typographic minus sign
      // "−" (U+2212), which JavaScript does not read as a minus.
      .replaceAll("−", "-")
      // Line breaks and non-breaking spaces all become one plain space.
      .replace(/\s+/g, " ")
      .trim()
  );
}
