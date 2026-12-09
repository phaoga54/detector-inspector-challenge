import { describe, expect, it } from "@jest/globals";
import { UserError } from "./errors";

/**
 * UserError marks a failure the program expects and can explain. The
 * command line prints its message as it is; any other error is reported as
 * a bug.
 */
describe("An error the user can act on", () => {
  it("carries the message written for the user", () => {
    expect(new UserError("No table was found on the page.").message).toBe(
      "No table was found on the page.",
    );
  });

  it("can be told apart from every other error", () => {
    expect(new UserError("x")).toBeInstanceOf(UserError);
    expect(new TypeError("x")).not.toBeInstanceOf(UserError);
    expect(new UserError("x").name).toBe("UserError");
  });

  it("is still an Error, so nothing that handles errors has to change", () => {
    expect(new UserError("x")).toBeInstanceOf(Error);
  });
});
