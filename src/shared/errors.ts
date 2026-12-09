/**
 * A failure the program expects and can explain: a bad URL, a page that
 * cannot be fetched, a page with nothing to plot.
 *
 * Its message is written for the user and is printed as it is. Any other
 * error is a bug in the program, and is reported as one.
 */
export class UserError extends Error {
  override name = "UserError";
}
