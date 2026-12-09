# Wikipedia Table Plotter

My solution to the Detector Inspector Software Engineer Challenge
(see [CHALLENGE.md](CHALLENGE.md)).

The program takes the URL of a web page, finds the tables on it, picks one
numeric column, plots its values, and saves the graph as a PNG image.

![The graph made from the challenge page](docs/example-output.png)

*The `Mark` column of
[Women's high jump world record progression](https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression),
as drawn by the program.*

## How to run

You need [Node.js](https://nodejs.org) 20.19 or later. Nothing else has to
be installed on the machine.

```bash
npm install
```

```bash
npm start -- "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression"
```

The program prints what it plotted and where it saved the image:

```
Plotted the "Mark" column: 57 values from 57 rows.
Saved to /the/folder/you/are/in/Mark - 20261209-101000.png
```

- The image is saved in the folder you run the command from. It is named
  after the column and the time, and never replaces an image that is
  already there.
- Keep the URL in quotes: characters such as `&` and `(` mean something to
  the shell.
- When there is nothing to plot, the program prints one line that starts
  with `Error:`, exits with a non-zero code, and saves no image.

## How to test

```bash
npm test
```

320 tests with [Jest](https://jestjs.io), a few seconds, no internet
connection needed: every page they use is served by a web server the tests
start on this machine.

| Command | What it checks |
| --- | --- |
| `npm test` | The behaviour: acceptance tests and unit tests |
| `npm run lint` | ESLint: code quality, and the boundaries between folders |
| `npm run typecheck` | TypeScript, in strict mode |
| `npm run check` | All three, one after the other |

| Kind of test | Where | What they check |
| --- | --- | --- |
| Acceptance | [tests/acceptance](tests/acceptance) | The six scenarios in [docs/bdd-scenarios.md](docs/bdd-scenarios.md). Each test runs `npm start`, the command above, from an empty folder, and looks at what it prints, its exit code and the file it saves. |
| Unit | beside the code: `x.spec.ts` next to `x.ts` | One feature each. A test name states a rule, so the list of test names reads as the specification. |

## Architecture

The program is a pipeline. Each step is a feature in its own folder, and
one file joins them:

```
URL ──► HTML ──► tables ──► one numeric column ──► picture (SVG) ──► PNG file
   fetch-page  read-tables     choose-column         draw-graph      save-image
                               └─ parse-number
```

```
src/
  app/                    joins the features into the program
    cli.ts                the command line: arguments, messages, exit code
    plot-from-url.ts      the pipeline above, one line per step
    report-error.ts       what to say when a run fails, and the exit code
  features/
    fetch-page/           URL → HTML
    read-tables/          HTML → tables of plain text
    parse-number/         one cell → a number and its unit
    choose-column/        tables → the one column to plot
      rules/              one file per rule that makes a column unfit
    draw-graph/           column → SVG
    save-image/           SVG → PNG → file
  shared/
    table.ts              the data that passes between features
    errors.ts             UserError: a failure the user can act on
tests/                    acceptance tests, fixtures, helpers
```

Every feature folder holds the same four things: the code, its tests beside
it, an `index.ts` that is the only way in, and an `AGENTS.md` with the rules
of that folder for whoever changes it next, person or AI assistant.

Three rules hold the structure together, and ESLint enforces them
([eslint.config.mjs](eslint.config.mjs)):

1. **Dependencies run one way:** `app → features → shared`.
2. **A feature is used through its `index.ts`**, never through a file
   inside it. What is not exported there is free to change.
3. **Only `app` knows the order of the steps.** A feature does not know who
   calls it or what happens to its result.

Three more decisions:

- **Features are plain functions that pass plain data.** No classes, no
  framework: a step takes a value and returns one, which is what makes each
  of them testable alone.
- **The graph is drawn as SVG first.** SVG is text, so a test can read back
  where every point was put. Making the PNG is then a mechanical step.
- **Two kinds of failure.** One the user can act on (a bad URL, no table)
  is a `UserError` with a message written for them. Anything else is a bug,
  and `cli.ts` reports it as one, with a different exit code. The image
  file is written last, so neither kind leaves a file behind.

This is more structure than a program of this size needs. It is the
structure I would want if it grew: a second kind of chart, a second source
of tables, or a new rule each have one obvious place to go.

Few dependencies: `cheerio` reads the HTML and `@resvg/resvg-js` makes the
PNG; neither needs a browser or a system library. `tsx` runs the TypeScript
directly, so there is no build step.

## How it was built

1. **BDD.** The six scenarios in
   [docs/bdd-scenarios.md](docs/bdd-scenarios.md) came first, in
   Given / When / Then form, from the user's point of view.
2. **Failing acceptance tests.** Each scenario became one automated test with
   the same name, committed before any program code. They stay red until
   the commit that joins the features together.
3. **TDD, one rule at a time.** Each rule got a failing test, then the code
   that makes it pass. When a feature was done, its long file was split up
   with the tests left untouched.

`git log --reverse --oneline` is the record of it. The subject of each
commit says which kind of step it is:

| Commit subject | What the commit holds | Count |
| --- | --- | ---: |
| `Test: <a rule> (red)` | Only tests. Every new test in it fails. | 85 |
| `<what the code does> (green)` | The code that makes them pass. Every unit test passes, the linter is clean and the code typechecks. | 85 |
| `Test: <a rule>`, without `(red)` | Tests that passed as soon as they were written, because the code already behaved that way. They pin a behaviour down, and the commit message says they were never red. | 19 |
| `Refactor: <what moved>` | A change of structure. No test is added or changed. | 4 |

The remaining seven commits are the brief, the scenarios, the setup, the
research data and script, the notes in each feature, and this README.

The labels were not left to judgement. A small script ran the tests before
every commit and refused the commit when a `(red)` commit held a test that
already passed, when a `(green)` commit left a unit test failing or the
linter or typecheck unhappy, or when a test that used to pass had stopped
passing.

The commit history was rebuilt after the program was finished. The steps
were replayed in order, one rule at a time, with the tests run at every
commit, which is why the commits are seconds apart. It shows the order of
the work, not the time it took.

The scenarios are not run with Cucumber: with six of them, a second tool and
a layer of step definitions would cost more than they give. The tests carry
the scenario names and the Given / When / Then lines as comments.

## Where the effort went

The brief says to keep it simple, and what the program does is: one column,
a line graph, the row number on the horizontal axis.

The exception is reading a number from a cell, which goes well past what a
three-hour exercise needs. That was a choice. A program that plots a wrong
point without saying so is worse than one that plots nothing, and real
cells are messier than `2.09`: `1.485 m (4 ft 10+1⁄4 in)[1]`, `$900
million`, `2:01:39`, `[97]`. So I collected 23,790 cells from 12 Wikipedia
pages first and built the rule on what they showed. The data and a script
that reruns the rule on it are in [research/](research/README.md); the
rules, each with its reason, are in
[docs/assumptions.md](docs/assumptions.md).

## Known limits

- The horizontal axis is the number of the row. It does not use a date or a
  name from another column, so the graph tells a story only when the rows
  are in a meaningful order, as in a record progression. In a table sorted
  by size it shows the sorting.
- A column of years or of row numbers is never plotted. On a page whose
  only numbers are years, the program answers that it found no numeric
  column, and says why.
- The rules cannot know what a column means. A column of postcodes looks
  like a column of measurements and would be plotted; a rank that starts at
  51 is not recognised as a counter; bare four-digit heights (`1500`,
  `1820`) are taken for years and skipped.
- One row far above the rest, such as a `World` total above the countries,
  flattens every other point.
- A column written the European way (`562.764` for half a million) is
  recognised only when one of its cells shows it, as `3.782.202` does.
  Otherwise it is plotted a thousand times too small.
- `1:22.5` is read as a time of 82.5 seconds; a ratio written that way would
  be misread. A race time without a fraction of a second (`1:48`) is not
  read at all.
- A one-word name that starts with a number (`50 Cent`) reads as a number
  with a unit. A column needs more than half of its cells to be numbers, so
  one such cell does not make a column numeric.
- A value with a two-word unit (`5 sq mi`), a number written in words, and
  `1×10−4` are not read.
- The graph writes its text with a font found on the system. On a machine
  with no fonts, the line is drawn but the labels are missing.
- Pages that build their tables with JavaScript show no table to this
  program.
- With more time: a date or name column on the horizontal axis, a bar chart
  for ranked lists, and a `--column` option to choose the column by name.
