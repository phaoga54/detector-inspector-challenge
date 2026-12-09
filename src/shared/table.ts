/** A table as read from the page: the text of its header and body cells. */
export interface Table {
  headers: string[];
  /** One entry per body row. A row may be shorter than the header row. */
  rows: string[][];
}

/** The column to plot. */
export interface NumericColumn {
  header: string;
  values: number[];
}
