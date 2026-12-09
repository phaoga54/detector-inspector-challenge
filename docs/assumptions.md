# Assumptions

The challenge leaves most decisions open. These are the ones the program
makes, each with its reason. Every rule here has tests with the same wording
beside the code it tests, under [src/features](../src/features).

One principle runs through all of them: **when something could be read in
two ways, it is not read.** A missing point on the graph is visible and
honest; a wrong point is neither.

## Which column is plotted

The challenge asks for one numeric column, and a table may have several.

- One column is plotted. Its values go on the vertical axis and the row
  order goes on the horizontal axis.
- A column is numeric when more than half of its filled cells are numbers.
  Real columns hold the odd `unknown`, and a column of titles holds the odd
  `1984`; more than half is the line between the two. Empty cells are not
  counted either way.
- When several columns are numeric, the one with the most numbers is chosen,
  because it gives the fullest graph. On a tie the first one wins: the
  earlier table, then the column further left.
- All tables on the page are considered, not only the first.
- A row without a value keeps its place: the line on the graph is broken
  there, so every point still lines up with its row.
- A column that only counts the rows, such as `Rank` or `No.`, is not
  plotted. It is full of numbers and usually stands first, so it would win
  every time, and its graph is the same straight line for every table. It is
  recognised by its values, not by its header: whole numbers that start at
  1, never go down, and never run ahead of their row (`1, 2, 2, 4` fits).
- A column of years is not plotted either. It says when, not how much, and
  against the row number it is a line going up whatever the table is about.
  It is recognised by its values: every number is four bare digits between
  1000 and 2100. A measurement in that range nearly always shows itself by
  a unit, a thousands separator or a decimal.
- The column carries the unit that more than half of its values are written
  with (`m`, `%`, `US$`, or `seconds` for times), and the graph names it in
  its title. A column split between units names none.
- A column written the European way is not plotted. German, Dutch or Spanish
  pages group thousands with a point, so `562.764` is more than half a
  million. One cell cannot show which way it is written, but a column can:
  once one cell reads `3.782.202` or `1.234,50`, the whole column is left
  alone.

## What counts as a number

The rule was shaped by research, not by guessing: the cells of 12 Wikipedia
pages were collected first, to see how a value is really written. The data,
the method and the results are in [research/](../research/README.md).

- A cell is a value when the **whole cell** has this shape, where the symbol
  and the unit are optional:

  ```
  [symbol]  number  [unit]
     $       1,200
             1.46      m
             45        %
  ```

- A cell that could be read in two ways is not read at all. A missing point
  on the graph is visible and honest; a wrong point is neither.
- Anything else that contains a number does not fit the shape: dates
  (`20 May 1922`), ranges (`1922–1925`, `2019–`, `1999–present`) and
  compound measurements (`5 ft 10 in`).
- A unit is at most one word. Several words after a number make a title, not
  a measurement, so `432 Park Avenue` and `2001: A Space Odyssey` are not
  plotted. The cost is that a two-word unit (`5 sq mi`) is not read either.
- A unit may end with a power of 2 or 3 (`100 km2`, `5 m³`). Any other
  number after the value, including a fraction (`5½`), makes the cell
  unreadable.
- A number that follows a word is part of a name, not a value: `Apollo 11`
  and `Room 5` are not plotted. Only a symbol may come before the number,
  optionally with a currency code (`US$1,200`).
- A word that gives the scale multiplies the number: `$900 million` is
  900,000,000 and `12bn` is 12,000,000,000. A single letter is a scale only
  after a currency symbol (`£5m`), because `5 m` is five metres. A `k`
  written against the number is a thousand (`5k`).
- An exponent written with `e` is part of the number: `1.2e3` is 1200.
- A time is a value too. A graph needs a column of values, and in a table of
  race results the time is that column. It is read as a number of seconds:
  `2:01:39` is 7299 and `3:43.13` is 223.13.
- Two whole numbers around a colon are not read (`1:48`, `16:10`, `10:12`):
  a race time, a ratio, a score and a time of day are all written that way.
  A time shows itself by its third part or by its fraction of a second.
  Minutes and seconds must be two digits below 60, and a time followed by
  `am` or `pm` is a time of day, not a duration.
- A leading dash that is not a minus sign (`–5`) is not read. It may be minus
  five or the end of a range, and guessing would plot a wrong point.
- Text in round brackets is ignored, because Wikipedia uses it for a second
  way of writing the same value: `1.485 m (4 ft 10+1⁄4 in)` is read as 1.485.
- Footnote markers in square brackets are ignored too: `2,490[13]` is read as
  2490, and a cell holding only `[97]` has no value.
- A comma is a thousands separator and must group exactly three digits
  (`5,312,000`). A cell such as `1,5` has no value: it may be a decimal comma
  or a typo, and plotting nothing is safer than plotting 15.
- A decimal may start with the point: `.371` is read as 0.371.
- An empty cell, or a cell with no number, holds no value. It is never
  treated as zero.
- A number followed by an English month name is a date, with or without a
  year: `20 May` is not plotted.

## The page and its tables

- Only `http` and `https` addresses are fetched. A `file:` address would
  read from the user's own disk.
- The program works on any page that has an HTML table in the HTML the
  server sends, not only on Wikipedia.
- The page is read in the character set the server names, or the one the
  page names in a `<meta>` tag near its top; otherwise as UTF-8.
- The program waits 30 seconds for a page.
- A table without a row of header cells is not a data table. Wikipedia
  builds its notice boxes from such tables; the first two tables on the
  challenge page are of this kind.
- A header may take several rows. A column is named by the header cells
  above it, top to bottom: `GDP` above `2023` gives `GDP 2023`. A header
  cell that spans the whole width is the title of the table and is left out
  of the names; a table whose only header is such a title is a navigation
  box and is skipped.
- A cell is read as the reader sees it: style sheets, hidden sort keys,
  footnote markers and control characters are left out, and the lines or
  list items of a cell are kept apart.
- A cell that spans several rows or columns is repeated in every place it
  covers, so the cells after it stay under their own headers.

## The graph

- The value axis runs between round levels (`1.4, 1.6, 1.8, 2, 2.2`) that
  enclose every value, so a point between two levels can be judged by eye.
- The row axis numbers the rows from 1 and labels at most ten of them, the
  first and the last always.
- The plot moves right to make room for long labels such as
  `10,000,000,000`.
