import { plotFromUrl } from "./plot-from-url";
import { describeFailure } from "./report-error";

/**
 * The command-line entry point: reads the URL from the arguments, runs the
 * program, and tells the user what happened.
 *
 * Results go to standard output and errors to standard error with a
 * non-zero exit code, so the program can be used in a script.
 */
async function main(): Promise<void> {
  const [url] = process.argv.slice(2);

  if (url === undefined) {
    console.error("Usage: npm start -- <url>");
    console.error(
      'Example: npm start -- "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression"',
    );
    process.exitCode = 1;
    return;
  }

  // "npm start" moves to the project folder before it starts the program,
  // and leaves the folder the user was in here. Without npm, that folder is
  // simply the current one.
  const usersFolder = process.env.INIT_CWD ?? process.cwd();

  try {
    const plot = await plotFromUrl(url, usersFolder, new Date());
    console.log(
      `Plotted the "${plot.header}" column: ${plot.valueCount} values from ${plot.rowCount} rows.`,
    );
    console.log(`Saved to ${plot.filePath}`);
  } catch (error) {
    const failure = describeFailure(error);
    for (const line of failure.lines) console.error(line);
    process.exitCode = failure.exitCode;
  }
}

void main();
