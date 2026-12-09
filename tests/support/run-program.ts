import { execFile } from "node:child_process";
import { join } from "node:path";

const projectFolder = join(__dirname, "..", "..");

export interface ProgramResult {
  exitCode: number;
  /** What the program printed for the user on success. */
  stdout: string;
  /** What the program printed for the user on failure. */
  stderr: string;
}

/**
 * Runs the program with the command the README gives the user, "npm start",
 * from the folder `cwd`. It never throws; a failed run is reported through
 * a non-zero exit code so a test can assert on it.
 *
 * Going through npm matters. npm moves to the project folder before it
 * starts the program, so only a run through npm shows whether the image
 * still lands in the folder the user was in.
 */
export function runProgram(cwd: string, ...args: string[]): Promise<ProgramResult> {
  return new Promise((resolve) => {
    // --prefix points npm at this project from any folder. --silent keeps
    // npm's own banner out of the output being checked.
    const npmArgs = ["--prefix", projectFolder, "--silent", "start", "--", ...args];
    execFile("npm", npmArgs, { cwd }, (error, stdout, stderr) => {
      const exitCode = error === null ? 0 : typeof error.code === "number" ? error.code : 1;
      resolve({ exitCode, stdout, stderr });
    });
  });
}
