# How a value is written in a Wikipedia table

Before writing the function that reads a number from a cell, I collected
real cells to see how values are written. This folder holds that data and a
script that runs the finished rule on it, so the numbers quoted in the main
README can be checked.

```bash
npm run research
```

## What was collected

Every `<td>` of every `<table>` on 12 English Wikipedia pages, chosen to
cover different kinds of figures. Collected on 7 December 2026: 195 tables,
23,790 cells.

| Page | Tables | Cells |
| --- | ---: | ---: |
| [Women's high jump world record progression](https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression) | 6 | 360 |
| [Men's 100 metres world record progression](https://en.wikipedia.org/wiki/Men%27s_100_metres_world_record_progression) | 14 | 747 |
| [Marathon world record progression](https://en.wikipedia.org/wiki/Marathon_world_record_progression) | 5 | 619 |
| [List of Major League Baseball career batting average leaders](https://en.wikipedia.org/wiki/List_of_Major_League_Baseball_career_batting_average_leaders) | 11 | 473 |
| [List of countries and dependencies by population](https://en.wikipedia.org/wiki/List_of_countries_and_dependencies_by_population) | 3 | 1,454 |
| [List of river systems by length](https://en.wikipedia.org/wiki/List_of_river_systems_by_length) | 3 | 1,605 |
| [List of cities by average temperature](https://en.wikipedia.org/wiki/List_of_cities_by_average_temperature) | 6 | 7,696 |
| [List of countries by GDP (nominal)](https://en.wikipedia.org/wiki/List_of_countries_by_GDP_(nominal)) | 8 | 963 |
| [List of largest companies by revenue](https://en.wikipedia.org/wiki/List_of_largest_companies_by_revenue) | 6 | 450 |
| [List of highest-grossing films](https://en.wikipedia.org/wiki/List_of_highest-grossing_films) | 92 | 4,399 |
| [List of tallest buildings](https://en.wikipedia.org/wiki/List_of_tallest_buildings) | 34 | 2,849 |
| [List of chemical elements](https://en.wikipedia.org/wiki/List_of_chemical_elements) | 7 | 2,175 |

[cells.json](cells.json) holds each distinct cell text with the number of
cells that had it: 9,239 texts for the 23,790 cells. White space is reduced
to single spaces, and a text longer than 80 characters is cut there; such
cells are sentences, not values. The pages themselves are not stored. The
text comes from Wikipedia and is available under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

The pages change, so collecting them again today gives slightly different
counts. The file is the snapshot the rule was built on.

## What it showed

A value has one shape, `[symbol] number [unit]`, and the rest of the cell is
wrapped around it in a few known ways:

| What surrounds the value | Example from the data |
| --- | --- |
| A conversion in round brackets | `1.485 m (4 ft 10+1⁄4 in)` |
| A footnote marker | `2,490[13]`, `71,321,000[r 2]` |
| A currency code and symbol | `NZ$2,217,758,382` |
| A marker after the value | `$3,000,000R ‡`, `2:15:25 Mx` |

And some cells look like a value but are not one:

| What the cell is | Example from the data | Read as a number at first |
| --- | --- | --- |
| Only a footnote marker | `[97]` | 97, in 846 cells |
| A title that starts with a number | `432 Park Avenue`, `2 Fast 2 Furious` | 432 |
| A day and a month | `20 May` | 20 |
| A decimal without its zero | `.371` | 371, in 142 cells |

The last column is what an early version of the rule did. Each of those
cells became a test, and the rule was changed until it read them correctly.

## What the finished rule does with the data

This is the output of `npm run research`:

```
Collected 2026-12-07: 12 pages, 195 tables, 23790 cells.
Read as a number: 13843
Not read:         9947
    5547  no digit at all                      "United States"  "China"  "–"
    1632  number after a word (a label)        "IAAF[53]"  "IAAF,[53] ARRS[19]"  "ARRS[19]"
     889  empty                                ""
     873  other                                "[3]"  "[383]"  "[388]"
     576  date with a month name               "1 Jul 2026"  "1 Jan 2026"  "31 Dec 2025"
     241  several numbers                      "[# 11][# 12]"  "$5,000,000R ($4,000,000)R"  "[# 129][# 121]"
     137  number followed by several words     "85 Sky Tower Taipei 101"  "2 Fast 2 Furious (2003)"  "432 Park Avenue"
      51  range of two numbers                 "(26–27)"  "(8.91–8.95)"  "(23–24)"
       1  two whole numbers around a colon
```

The kinds are a rough sorting by the look of the cell, done by the script
for this report only; the program does not use them.
