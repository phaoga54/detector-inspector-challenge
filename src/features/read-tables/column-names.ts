/**
 * Says whether a header row is the title of the table: one cell that covers
 * the whole width, so every column shows the same text. It names the table,
 * not any one column.
 */
export function isTitle(headerRow: string[]): boolean {
  return headerRow.length > 1 && headerRow.every((text) => text === headerRow[0]);
}

/**
 * Names each column by the header cells above it, read from top to bottom:
 * "GDP" above "2023" gives "GDP 2023".
 *
 * A header cell that spans several rows appears once in each of them, and
 * is written once in the name.
 */
export function columnNames(headerRows: string[][]): string[] {
  const columnCount = Math.max(...headerRows.map((row) => row.length));

  return Array.from({ length: columnCount }, (_, column) => {
    const parts = headerRows.map((row) => row[column] ?? "");
    return parts.filter((part, index) => part !== "" && part !== parts[index - 1]).join(" ");
  });
}
