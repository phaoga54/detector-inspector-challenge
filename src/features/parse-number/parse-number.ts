// A comma must group exactly three digits. "1,5" may be a decimal comma or
// a typo; it is not 15.
const WHOLE_PART = "(?:\\d{1,3}(?:,\\d{3})+|\\d+)";

// ".371" counts: sports tables drop the leading zero.
const NUMBER = new RegExp(`^-?(${WHOLE_PART}(\\.\\d+)?|\\.\\d+)$`);

/**
 * Turns the text of one table cell into the number to plot, or null when the
 * cell holds no value.
 */
export function parseNumber(cellText: string): number | null {
  const text = tidy(cellText);
  return NUMBER.test(text) ? Number(text.replaceAll(",", "")) : null;
}

/** Writes the cell the way the rules below expect to find it. */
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
