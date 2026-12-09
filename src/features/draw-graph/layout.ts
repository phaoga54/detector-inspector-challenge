/**
 * The size of the picture and where things go in it. Every other file of
 * this feature takes its measurements from here.
 */

export const WIDTH = 960;
export const HEIGHT = 540;

// The rectangle the values are drawn in. The space around it holds the
// title and the axis labels. Its left edge is not fixed: it moves right
// when the value labels need more room (see leftEdgeFor).
export const PLOT = { right: WIDTH - 30, top: 60, bottom: HEIGHT - 60 };
export const NARROWEST_LEFT_MARGIN = 90;

// The room one character of a value label is given, and the gap between a
// label and the plot. There are no font measurements to go by, so the width
// is a generous estimate for digits at this size.
export const LABEL_CHARACTER_WIDTH = 8;
export const LABEL_GAP = 10;

export const LINE_COLOUR = "#1f77b4";
export const GRID_COLOUR = "#dddddd";
export const TEXT_COLOUR = "#333333";

export interface Point {
  x: number;
  y: number;
}
