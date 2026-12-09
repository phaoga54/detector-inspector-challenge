# parse-number

Reads the value in one table cell.

- **In:** the text of a cell. **Out:** a number, or `null` when the cell
  holds no value; and the unit the number is measured in.
- **Public:** `parseNumber(cellText)` and `unitOf(cellText)` from `index.ts`.

## The one idea

The whole cell must have the shape `[symbol] number [unit]`. The shape is
one regular expression built from named parts at the top of
`parse-number.ts`; what may follow the number is decided by `isUnit`.

**When a cell could be read in two ways, return `null`.** Do not add a rule
that guesses. `1:48` is a race time, a ratio or a time of day; it is not
read.

## Rules of this folder

- `null` is never `0`. An empty cell has no value.
- A new rule needs a real cell that shows the need. The cells collected
  from Wikipedia are in `research/cells.json`; after a change, run
  `npm run research` and compare what is read with `research/README.md`.
- Write the test for what must *not* be read as well as for what must.
  A rule that reads more also reads more wrongly.
- Keep each part of the shape a named constant with a comment giving the
  cell it exists for.

## Testing

`parse-number.spec.ts` is a list of rules, each an `it.each` over cells.
Add a cell to the rule it belongs to, or add a new rule with its reason in
a comment above it.
