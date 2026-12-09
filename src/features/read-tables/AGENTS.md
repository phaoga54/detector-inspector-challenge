# read-tables

Turns HTML into data tables of plain text.

- **In:** the HTML of a page. **Out:** `Table[]` (see `shared/table.ts`):
  the name of each column and the text of every cell, row by row.
- **Public:** `readTables(html)` from `index.ts`.

## Files

| File | Its one job |
| --- | --- |
| `read-tables.ts` | Which `<table>` is a data table, and where its header ends |
| `cell-text.ts` | The text of one cell as a reader of the page sees it |
| `table-grid.ts` | `rowspan` and `colspan`: every cell under its own header |
| `column-names.ts` | A column's name from header rows; which row is a title |

## Rules of this folder

- This feature reads text. It never decides whether a cell is a number;
  that is `parse-number`.
- A table without a row made only of `<th>` is not a data table (Wikipedia
  builds notice boxes from tables).
- A cell is read as shown: no `<style>`, `<script>`, footnote markers,
  hidden elements or control characters. Block elements and `<br>` become
  spaces, or `<li>1</li><li>2</li>` reads as `12`.
- Any span is capped (`MAX_SPAN`): a page may claim `colspan="1000000"`.

## Testing

Tests go through `readTables` with a few lines of HTML written in the
test, so each one shows the table it is about.
