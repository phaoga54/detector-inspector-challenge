import { describe, expect, it } from "@jest/globals";
import { UserError } from "../shared/errors";
import { describeFailure } from "./report-error";

/**
 * describeFailure decides what the command line says when a run fails, and
 * the exit code it ends with.
 */
describe("Reporting a failed run", () => {
  describe("when the user can act on it", () => {
    const report = describeFailure(new UserError("No table was found on the page."));

    it("prints the message as it was written, after the word Error", () => {
      expect(report.lines).toEqual(["Error: No table was found on the page."]);
    });

    it("ends with exit code 1", () => {
      expect(report.exitCode).toBe(1);
    });
  });

  // A fault in the program must not look like a problem with the page: the
  // user would go looking for a mistake they did not make.
  describe("when the program itself is at fault", () => {
    const bug = new TypeError("values is not iterable");
    const report = describeFailure(bug);

    it("says that it is a bug", () => {
      expect(report.lines[0]).toMatch(/this is a bug/i);
    });

    it("includes the error, so that it can be reported", () => {
      expect(report.lines.join("\n")).toContain("TypeError: values is not iterable");
    });

    it("ends with exit code 2, so a script can tell the two apart", () => {
      expect(report.exitCode).toBe(2);
    });

    it("copes with something thrown that is not an error", () => {
      expect(describeFailure("boom").lines.join("\n")).toContain("boom");
      expect(describeFailure("boom").exitCode).toBe(2);
    });
  });
});
