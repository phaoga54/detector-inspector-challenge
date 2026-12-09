import { describe, expect, it } from "@jest/globals";
import { parseNumber, unitOf } from "./parse-number";

/**
 * parseNumber turns the text of one table cell into the number to plot,
 * or null when the cell holds no value.
 *
 * Each group below is one rule, with the cells that show it.
 */
describe("Reading a number from a table cell", () => {
  it.each([
    ["2.09", 2.09],
    ["42", 42],
    ["0", 0],
    ["-3.5", -3.5],
  ])("a plain number is read as it is: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBe(expected);
  });

  // An empty cell is not zero: plotted as 0 it would drag the line to the
  // bottom of the graph for a value the table never gave.
  it.each([[""], ["   "], ["Paris"], ["—"], ["n/a"]])(
    "a cell without a number holds no value: %j → null",
    (cellText) => {
      expect(parseNumber(cellText)).toBeNull();
    },
  );

  it.each([
    // Wikipedia writes negative numbers with the minus sign "−" (U+2212),
    // which is a different character from the hyphen on a keyboard.
    ["−3.5", -3.5],
    ["  2.09  ", 2.09],
    // A non-breaking space, as Wikipedia puts around values.
    [" 2.09\n", 2.09],
    // Sports tables write averages without the leading zero.
    [".371", 0.371],
    ["-.5", -0.5],
  ])("a number is read however it is typed: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBe(expected);
  });

  it.each([
    ["5,312,000", 5312000],
    ["2,946.66", 2946.66],
    ["-1,200", -1200],
  ])("thousands separators are ignored: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBe(expected);
  });

  // "1,5" may be one and a half written the European way, or a typo. Either
  // way it is not 15, so it is safer to plot nothing than a wrong number.
  it.each([["1,5"], ["12,34"], ["1,2345"], ["1,,000"], [",500"]])(
    "a comma that does not group three digits makes the cell unreadable: %j → null",
    (cellText) => {
      expect(parseNumber(cellText)).toBeNull();
    },
  );

  it.each([
    ["1.46 m", 1.46],
    // Wikipedia puts a non-breaking space between a number and its unit.
    ["1.46 m", 1.46],
    ["45%", 45],
    ["2,722 ft", 2722],
    ["45 km/h", 45],
    ["30 °C", 30],
  ])("a unit after the number is ignored: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBe(expected);
  });

  // A date, a range and a compound measurement all contain numbers, but none
  // of them is a single value that can be placed on a graph.
  it.each([["20 May 1922"], ["1922–1925"], ["1922-1925"], ["5 ft 10 in"], ["3 × 4"]])(
    "a cell with more than one number is not a value: %j → null",
    (cellText) => {
      expect(parseNumber(cellText)).toBeNull();
    },
  );

  it.each([
    ["$1,200", 1200],
    ["€5", 5],
    ["+0.4", 0.4],
    ["~5", 5],
    [">0.79", 0.79],
    ["≈ 12", 12],
  ])("a symbol before the number is ignored: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBe(expected);
  });

  // Here the number is part of a name, not a measurement.
  it.each([["Apollo 11"], ["Room 5"], ["A1"], ["No. 7"]])(
    "a number that follows a word is a label, not a value: %j → null",
    (cellText) => {
      expect(parseNumber(cellText)).toBeNull();
    },
  );

  // Wikipedia shows a second way of writing the value in round brackets,
  // most often the imperial conversion.
  it.each([
    ["1.485 m (4 ft 10+1⁄4 in)", 1.485],
    ["(provisional) 12", 12],
    ["1.482 m (4 ft (approx.) 10 in)", 1.482],
    ["3,000 (2019)", 3000],
  ])("text in round brackets is ignored: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBe(expected);
  });

  // A number that exists only inside brackets is a remark, not the value.
  it.each([["(12)"], ["($5)"]])(
    "a cell that is only bracketed text holds no value: %j → null",
    (cellText) => {
      expect(parseNumber(cellText)).toBeNull();
    },
  );

  // Footnote markers sit right against the value on Wikipedia.
  it.each([
    ["2,490[13]", 2490],
    ["1.60 m[2]", 1.6],
    ["31,900[17][18][19]", 31900],
    ["71,321,000[r 2]", 71321000],
  ])("a footnote marker is ignored: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBe(expected);
  });

  // Read as text, "[97]" is a symbol, a number and a symbol: it would be
  // plotted as 97.
  it.each([["[97]"], ["[# 92]"], ["[209][a]"]])(
    "a cell that is only a footnote marker holds no value: %j → null",
    (cellText) => {
      expect(parseNumber(cellText)).toBeNull();
    },
  );

  // A title that starts with a number is not a measurement. What tells them
  // apart: a unit is one word, a title is several.
  it.each([
    ["432 Park Avenue"],
    ["20,000 Leagues Under the Sea"],
    ["2001: A Space Odyssey"],
    ["2 World Trade Center"],
  ])("more than one word after the number is a title, not a unit: %j → null", (cellText) => {
    expect(parseNumber(cellText)).toBeNull();
  });

  // Tables of fixtures and seasons give the day and month without a year.
  it.each([["20 May"], ["13 Jun"], ["1 September"], ["24 Sept."]])(
    "a number followed by a month is a date: %j → null",
    (cellText) => {
      expect(parseNumber(cellText)).toBeNull();
    },
  );

  it.each([
    ["US$1,200", 1200],
    ["NZ$2,217,758,382", 2217758382],
    ["A$5", 5],
  ])("a currency code before the currency symbol is ignored: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBe(expected);
  });

  it.each([
    ["-$5", -5],
    ["−$5", -5],
    ["-US$1,200", -1200],
  ])("the minus sign may come before the symbol: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBe(expected);
  });

  it.each([["$-5", -5]])("the minus sign may come after the symbol: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBe(expected);
  });

  it.each([["--5"], ["-$-5"]])("two minus signs make the cell unreadable: %j → null", (cellText) => {
    expect(parseNumber(cellText)).toBeNull();
  });

  // "–5" could be minus five typed with a dash, or the end of a range whose
  // start is in another cell. Reading it as plus five would be a guess.
  it.each([["–5"], ["— 5"]])(
    "a dash that is not a minus sign makes the cell unreadable: %j → null",
    (cellText) => {
      expect(parseNumber(cellText)).toBeNull();
    },
  );

  // A range whose end is missing or written in words is still a range.
  it.each([["2019–"], ["1999–present"], ["2019-"], ["5 – present"]])(
    "a dash after the number makes the cell a range: %j → null",
    (cellText) => {
      expect(parseNumber(cellText)).toBeNull();
    },
  );

  it.each([
    ["9,984,670 km²", 9984670],
    ["12 m³/s", 12],
  ])("a unit may be squared or cubed: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBe(expected);
  });

  // Wikipedia writes km² as "km" plus a raised 2, which reaches the program
  // as the plain text "km2".
  it.each([
    ["100 km2", 100],
    ["5 m3", 5],
    ["3 m3/s", 3],
  ])("the power of a unit may be written as a plain 2 or 3: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBe(expected);
  });

  // "5½" is five and a half. Reading it as 5 would be wrong, and fractions
  // are rare enough in tables not to be worth supporting.
  it.each([["5½"], ["5¼ in"], ["1²"]])(
    "a fraction or raised digit right after the number makes the cell unreadable: %j → null",
    (cellText) => {
      expect(parseNumber(cellText)).toBeNull();
    },
  );

  it("a number too large to plot holds no value", () => {
    expect(parseNumber("9".repeat(400))).toBeNull();
  });

  // A time is one value written in several parts, and in a table of race
  // results it is the column worth plotting. Seconds are the unit that puts
  // every time on the same scale.
  it.each([
    ["2:01:39", 2 * 3600 + 1 * 60 + 39],
    ["2:55:18.4", 2 * 3600 + 55 * 60 + 18.4],
    ["3:43.13", 3 * 60 + 43.13],
    ["0:59.4", 59.4],
    ["2:01:39[5]", 7299],
  ])("a time is read as a number of seconds: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBeCloseTo(expected, 6);
  });

  // Two numbers around a colon are written the same way for a time of day
  // ("10:12"), a ratio ("16:10"), a score ("2:1") and a race time ("1:48").
  // Nothing in the cell says which, so the cell is not read. A race time
  // shows itself by its third part or by its fraction of a second.
  it.each([["1:48"], ["16:10"], ["10:12"], ["0:59"]])(
    "two whole numbers around a colon could be a ratio or a time of day: %j → null",
    (cellText) => {
      expect(parseNumber(cellText)).toBeNull();
    },
  );

  it.each([["1:75.5"], ["1:61:00"], ["1:02:60"]])(
    "minutes and seconds stop at 59: %j → null",
    (cellText) => {
      expect(parseNumber(cellText)).toBeNull();
    },
  );

  // The marathon table marks mixed and women-only races after the time.
  it.each([
    ["2:15:25 Mx", 8125],
    ["2:17:42 Wo", 8262],
    ["2:01:39 h", 7299],
  ])("a marker or unit after a time is ignored: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBe(expected);
  });

  it.each([["2:1"], ["16:9"], ["1:02:3"], ["1:02:03:04"], ["1:2:03"]])(
    "digits around a colon that do not form a time are not a value: %j → null",
    (cellText) => {
      expect(parseNumber(cellText)).toBeNull();
    },
  );

  // Money and populations are often written with the scale in words. Read
  // without it, "$900 million" would be plotted far above "$1.2 billion".
  it.each([
    ["$900 million", 900e6],
    ["$1.2 billion", 1.2e9],
    ["3.5 thousand", 3500],
    ["2 trillion", 2e12],
    ["1.4 Billion", 1.4e9],
    ["12bn", 12e9],
    ["7 mn", 7e6],
    ["-$3 million", -3e6],
  ])("a scale word after the number multiplies it: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBeCloseTo(expected, 3);
  });

  // One letter is not enough to tell a scale from a unit: "5 m" is five
  // metres. After a currency symbol it can only be a scale.
  it.each([
    ["£5m", 5e6],
    ["$3k", 3000],
    ["US$2.5B", 2.5e9],
    ["€4 M", 4e6],
    ["$1.1T", 1.1e12],
  ])("after a currency symbol a single letter is a scale: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBeCloseTo(expected, 3);
  });

  it.each([
    ["5k", 5000],
    ["12.5K", 12500],
  ])("a k written against the number is a thousand: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBe(expected);
  });

  it.each([
    ["5 m", 5],
    ["8 t", 8],
    ["5 K", 5],
    ["3 b", 3],
  ])("without a currency symbol a single letter is a unit: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBe(expected);
  });

  // The scale replaces the unit; a second word would make a title.
  it.each([["$900 million USD"], ["1.2 million km"]])(
    "a scale word followed by another word is not read: %j → null",
    (cellText) => {
      expect(parseNumber(cellText)).toBeNull();
    },
  );

  // Spreadsheets and scientific tables write large and small numbers with an
  // exponent: "1.2e3" is 1.2 × 10³.
  it.each([
    ["1.2e3", 1200],
    ["1e5", 100000],
    ["2.5E-3", 0.0025],
    ["6.02e+23", 6.02e23],
    ["4e−2", 0.04],
  ])("an exponent written with e is part of the number: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBeCloseTo(expected, 9);
  });

  // "12:30:00 pm" is a time of day, not a duration.
  it.each([["12:30:00 pm"], ["9:15:00 AM"], ["12:30:00 p.m."]])(
    "a time followed by am or pm is a time of day: %j → null",
    (cellText) => {
      expect(parseNumber(cellText)).toBeNull();
    },
  );
});

/**
 * unitOf says what the number in a cell is measured in, so the graph can
 * say so too. Without it, a reader cannot tell metres from feet.
 */
describe("Reading the unit of a value from a table cell", () => {
  it.each([
    ["1.46 m", "m"],
    ["2,722 ft", "ft"],
    ["45%", "%"],
    ["30 °C", "°C"],
    ["100 km2", "km2"],
    ["1.485 m (4 ft 10+1⁄4 in)[1]", "m"],
  ])("the text after the number is its unit: %j → %j", (cellText, unit) => {
    expect(unitOf(cellText)).toBe(unit);
  });

  it.each([
    ["$1,200", "$"],
    ["US$1,200", "US$"],
    ["\u20ac5", "\u20ac"],
    ["-$5", "$"],
  ])("a currency symbol before the number is its unit: %j → %j", (cellText, unit) => {
    expect(unitOf(cellText)).toBe(unit);
  });

  // The value of a time is a number of seconds, whatever the cell looks like.
  it.each([["2:01:39"], ["3:43.13"], ["2:15:25 Mx"]])(
    "the unit of a time is seconds: %j",
    (cellText) => {
      expect(unitOf(cellText)).toBe("seconds");
    },
  );

  // "million" has already been multiplied into the value. Shown as a unit
  // it would be counted twice.
  it.each([
    ["$900 million", "$"],
    ["\u00a35m", "\u00a3"],
    ["12bn", null],
    ["5k", null],
  ])("a scale word is not a unit: %j → %j", (cellText, unit) => {
    expect(unitOf(cellText)).toBe(unit);
  });

  it.each([["2.09"], ["5,312,000"], ["+0.4"], ["Paris"], [""], ["20 May 1922"]])(
    "a bare number, or a cell without a value, has no unit: %j → null",
    (cellText) => {
      expect(unitOf(cellText)).toBeNull();
    },
  );
});
