import { UserError } from "../shared/errors";

/** What the command line prints for a failed run, and how it ends. */
export interface FailureReport {
  lines: string[];
  exitCode: number;
}

/**
 * Decides what to say about a failed run.
 *
 * A UserError is something the user can act on, and its message says how.
 * Anything else is a fault in the program: it gets a different exit code
 * and the error itself, so that it is not mistaken for a problem with the
 * page.
 */
export function describeFailure(error: unknown): FailureReport {
  if (error instanceof UserError) {
    return { lines: [`Error: ${error.message}`], exitCode: 1 };
  }

  // The stack names the error and where it happened; something thrown that
  // is not an error has none.
  const details = error instanceof Error && error.stack ? error.stack : String(error);
  return {
    lines: ["Error: the program failed in a way it did not expect. This is a bug.", details],
    exitCode: 2,
  };
}
