import js from "@eslint/js";
import tseslint from "typescript-eslint";

/**
 * Besides the usual checks, ESLint keeps the folders of src/ in their
 * places. The dependencies run one way only:
 *
 *     app  ──►  features  ──►  shared
 *
 * and a feature is used through its index.ts, never through a file inside
 * it. A broken rule fails "npm run lint" with the message given below.
 */

/** Builds one "this import is not allowed here" entry. */
const forbid = (regex, message) => ({ regex, message });

const boundaries = (files, ...patterns) => ({
  files,
  rules: { "no-restricted-imports": ["error", { patterns }] },
});

export default tseslint.config(
  { ignores: ["node_modules/"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,

  boundaries(
    ["src/shared/**/*.ts"],
    forbid("(^|/)(features|app)(/|$)", "shared/ is used by every feature and must not depend on one."),
  ),
  boundaries(
    ["src/features/**/*.ts"],
    // "../parse-number" is the feature's index.ts; "../parse-number/parse-number"
    // reaches past it. "../../shared/..." is the one folder outside that a
    // feature may import files from.
    forbid(
      "^(\\.\\./)+(?!shared/)[a-z-]+/.+",
      "Import another feature through its index.ts, e.g. \"../parse-number\".",
    ),
    forbid("(^|/)app(/|$)", "A feature must not know about app/, which is where features are joined."),
  ),
  boundaries(
    ["src/app/**/*.ts"],
    forbid("features/[a-z-]+/.+", "Import a feature through its index.ts, e.g. \"../features/draw-graph\"."),
  ),
);
