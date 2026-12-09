# choose-column

Picks the one column to plot.

- **In:** `Table[]`. **Out:** a `NumericColumn` (header, values in row
  order, unit) or `null` when no column is worth plotting.
- **Public:** `chooseNumericColumn(tables)` from `index.ts`.

## Files

| File | Its one job |
| --- | --- |
| `choose-numeric-column.ts` | Applies the rules, then picks the fullest column |
| `rules/is-numeric.ts` | More than half of the filled cells are numbers |
| `rules/counts-the-rows.ts` | `Rank`, `No.`: a counter, not a measurement |
| `rules/holds-years.ts` | A column of years |
| `rules/written-the-european-way.ts` | `3.782.202`: points group thousands |
| `shared-unit.ts` | The unit most values of the column share |

## Rules of this folder

- A rule is one exported function in one file under `rules/`, with its
  reason in the comment above it. To add a rule, add a file and one line
  in the filter of `choose-numeric-column.ts`.
- A rule looks at values, never at the header text. Headers are in any
  language; `Rang` and `Año` must work like `Rank` and `Year`.
- A row without a value stays in `values` as `null`. Dropping it would
  shift every later point to the wrong row.
- On a tie the earlier column wins: earlier table, then further left.

## Testing

Tests build tables with the `table(headers, ...rows)` helper so each test
reads like the table on the page. For every "is skipped" test, add the
"is still chosen" test for the nearest column that must not be caught.
