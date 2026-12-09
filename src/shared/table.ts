/** A table as read from the page: the text of its header and body cells. */
export interface Table {
  headers: string[];
  /** One entry per body row. A row may be shorter than the header row. */
  rows: string[][];
}

/** The column to plot. */
export interface NumericColumn {
  header: string;
  /** One entry per row, in row order. null marks a row without a value. */
  values: (number | null)[];
  /** What the values are measured in, or null when they share no unit. */
  unit: string | null;
}
