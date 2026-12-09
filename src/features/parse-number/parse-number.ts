/**
 * The shape of a cell that holds one value:
 *
 *     [symbol]  number  [unit]
 *        $       1,200
 *                1.46      m
 *                45        %
 *
 * The whole cell must fit this shape. That is what keeps out everything that
 * merely contains a number: "20 May 1922" and "1922–1925" have digits where
 * the unit should be, and "Apollo 11" has letters where the symbol should be.
 *
 * When a cell could be read in two ways, it does not fit. A missing point on
 * the graph is visible and honest; a wrong point is neither.
 */

// The letters of a currency code count as part of the symbol only when the
// symbol itself follows: "US$", "NZ$". Any other letter before the number
// means the number belongs to a name, as in "Apollo 11".
const CURRENCY_CODE = "(?:[A-Z]{1,3}(?=\\p{Sc}))?";

// "$", "€", "~", ">", "+". Never a letter or a digit, and not the point or
// comma a number is written with. Never a dash either: "–5" may be minus
// five or the end of a range, so it is left unread.
const SYMBOL = "[^\\p{L}\\p{N}\\p{Pd}.,]*";

// A minus may come before or after the symbol: "-$5" and "$-5".
const MINUS = "-?";

// A comma must group exactly three digits. "1,5" may be a decimal comma or
// a typo; it is not 15.
const WHOLE_PART = "(?:\\d{1,3}(?:,\\d{3})+|\\d+)";

// Minutes and seconds are two digits below 60.
const SIXTIETH = "[0-5]\\d";

// A time: "2:01:39" or "3:43.13". With only two parts it must have a
// fraction of a second, because "16:10" and "10:12" are written the same
// way for a ratio and a time of day.
const TIME = `\\d+(?::${SIXTIETH}:${SIXTIETH}(?:\\.\\d+)?|:${SIXTIETH}\\.\\d+)`;

// ".371" counts: sports tables drop the leading zero.
const DECIMAL = `(?:${WHOLE_PART}(?:\\.\\d+)?|\\.\\d+)`;

// "1.2e3" is 1.2 × 10³. Without this the "e3" would pass for a unit, and
// the cell would be plotted as 1.2.
const EXPONENT = "(?:[eE][+\\-]?\\d+)?";

// TIME comes first so that "2:01:39" is read whole, not as a 2 followed by
// something else.
const NUMBER = `(?:${TIME}|${DECIMAL}${EXPONENT})`;

// Anything may follow the number here; isUnit() decides whether it is a unit.
const UNIT = ".*";

// The 2 or 3 of "km2", "m3" and "km²": a plain or raised digit right after
// the letters of a unit, with no letter or digit after it.
const POWER_AFTER_UNIT = /(?<=\p{L})[23\u00b2\u00b3](?![\p{L}\p{N}])/gu;

// Any character Unicode classes as a number: digits, but also "½" and "²".
const ANY_NUMERAL = /\p{N}/u;

// A hyphen or any of the longer dashes, after optional spaces.
const STARTS_WITH_DASH = /^\s*\p{Pd}/u;

// Words that say how large the number is, not what it measures. They are
// never units, so reading them as one would plot "$900 million" above
// "$1.2 billion".
const SCALE_WORDS: Record<string, number> = {
  thousand: 1e3,
  million: 1e6,
  mn: 1e6,
  billion: 1e9,
  bn: 1e9,
  trillion: 1e12,
  tn: 1e12,
};

// One letter is not enough to tell a scale from a unit: "5 m" is five
// metres and "8 t" is eight tonnes. After a currency symbol it can only be
// a scale, as in "£5m".
const SCALE_LETTERS_AFTER_MONEY: Record<string, number> = { k: 1e3, m: 1e6, b: 1e9, t: 1e12 };

// "am", "PM", "p.m.": what makes a time a time of day.
const AM_OR_PM = /^\s*[ap]\.?m\b/i;

// English month names, in full or shortened, with an optional full stop.
const MONTH =
  /^(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sep(t|tember)?|oct(ober)?|nov(ember)?|dec(ember)?)\.?$/i;

const VALUE_SHAPE = new RegExp(
  `^(?<minusBefore>${MINUS})(?<currencyCode>${CURRENCY_CODE})(?<symbol>${SYMBOL})(?<minusAfter>${MINUS})(?<number>${NUMBER})(?<unit>${UNIT})$`,
  "u",
);

/** What a cell holds: the number to plot and what it is measured in. */
interface Reading {
  value: number;
  unit: string | null;
}

/**
 * Turns the text of one table cell into the number to plot, or null when the
 * cell holds no value.
 */
export function parseNumber(cellText: string): number | null {
  return read(cellText)?.value ?? null;
}

/**
 * Says what the number in a cell is measured in: "m", "%", "US$", or
 * "seconds" for a time. Null when the number is bare or the cell holds no
 * value.
 */
export function unitOf(cellText: string): string | null {
  return read(cellText)?.unit ?? null;
}

function read(cellText: string): Reading | null {
  const match = tidy(cellText).match(VALUE_SHAPE);
  if (match === null) return null;

  const { minusBefore, currencyCode, symbol, minusAfter, number, unit } = match.groups as Record<
    string,
    string
  >;
  if (!isUnit(unit!)) return null;
  const isTime = number!.includes(":");
  // "12:30:00 pm" is a time of day, not a duration.
  if (isTime && AM_OR_PM.test(unit!)) return null;
  // Two minus signs are not a negative number written twice.
  if (minusBefore && minusAfter) return null;

  const currency = symbol!.match(/\p{Sc}/u)?.[0];
  const scale = scaleIn(unit!, currency !== undefined);
  const written = isTime ? secondsIn(number!) : Number(number!.replaceAll(",", ""));
  const value = written * scale;
  // A run of several hundred digits becomes Infinity, which cannot be plotted.
  if (!Number.isFinite(value)) return null;

  return {
    value: minusBefore || minusAfter ? -value : value,
    unit: unitFrom({ isTime, currency, currencyCode: currencyCode!, scale, text: unit! }),
  };
}

/**
 * Names the unit of a value from the parts of its cell.
 *
 * A time has been turned into seconds, whatever followed it. Money is
 * named by its symbol. A scale word such as "million" is not a unit: it has
 * already been multiplied into the value.
 */
function unitFrom(cell: {
  isTime: boolean;
  currency: string | undefined;
  currencyCode: string;
  scale: number;
  text: string;
}): string | null {
  if (cell.isTime) return "seconds";
  if (cell.currency !== undefined) return cell.currencyCode + cell.currency;
  if (cell.scale !== 1) return null;
  return cell.text.trim() || null;
}

/** The number that a scale word after the value stands for, or 1. */
function scaleIn(textAfterNumber: string, isMoney: boolean): number {
  // "5k": a k written right against the number. With a space, "5 K" is five
  // kelvin.
  if (/^k(?!\p{L})/iu.test(textAfterNumber)) return 1e3;

  const word = textAfterNumber.match(/\p{L}+/u)?.[0].toLowerCase() ?? "";
  return SCALE_WORDS[word] ?? (isMoney ? SCALE_LETTERS_AFTER_MONEY[word] : undefined) ?? 1;
}

/**
 * Turns a time into seconds, the one unit that puts "3:43.13" and "2:01:39"
 * on the same scale. Three parts are hours, minutes and seconds; two parts
 * are minutes and seconds.
 */
function secondsIn(time: string): number {
  return time.split(":").reduce((total, part) => total * 60 + Number(part), 0);
}

/**
 * Says whether the text after a number can be its unit.
 *
 * A unit is at most one word: "ft", "km/h", "°C". Several words make a
 * title that happens to start with a number, such as "432 Park Avenue" or
 * "2001: A Space Odyssey". The one word must not be a month name.
 */
function isUnit(textAfterNumber: string): boolean {
  // A second number in the cell would change the value if it were read, as
  // in "1,5", "5 ft 10 in" or "5½". The power of a unit is not a second
  // number.
  if (ANY_NUMERAL.test(textAfterNumber.replace(POWER_AFTER_UNIT, ""))) return false;

  // "2019–" and "1999–present" are ranges whose end is missing or in words.
  if (STARTS_WITH_DASH.test(textAfterNumber)) return false;

  const words = textAfterNumber.split(/\s+/).filter((part) => /\p{L}/u.test(part));
  if (words.length > 1) return false;

  // "20 May" has the shape of a value with the unit "May", but it is a date.
  const word = words[0];
  return word === undefined || !MONTH.test(word);
}

/** Removes the parts of a cell that are not part of its value. */
function tidy(cellText: string): string {
  return (
    withoutBrackets(cellText)
      // Wikipedia writes negative numbers with the typographic minus sign
      // "−" (U+2212), which JavaScript does not read as a minus.
      .replaceAll("\u2212", "-")
      // Line breaks and non-breaking spaces all become one plain space.
      .replace(/\s+/g, " ")
      .trim()
  );
}

/**
 * Removes "(...)" and "[...]" with everything inside them.
 *
 * Round brackets hold a second way of writing the same value, such as the
 * imperial conversion in "1.485 m (4 ft 10+1⁄4 in)". Square brackets hold
 * footnote markers such as "[13]". Left in, their digits would be read as
 * part of the cell, and a cell holding only "[97]" would be plotted as 97.
 */
function withoutBrackets(text: string): string {
  // Each pass removes the innermost brackets, so the loop ends when brackets
  // inside brackets have all gone.
  const innermost = /\([^()]*\)|\[[^[\]]*\]/g;
  let previous: string;
  do {
    previous = text;
    text = text.replace(innermost, " ");
  } while (text !== previous);
  return text;
}
