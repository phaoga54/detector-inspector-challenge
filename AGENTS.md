# Working in this repository

For anyone changing this code, person or AI assistant. Each folder under
`src/features/` has its own `AGENTS.md` with what is particular to it; read
that one too before changing a feature.

## What the program does

`npm start -- <url>` fetches a web page, reads its tables, picks one numeric
column, draws it as a line graph and saves a PNG. The six scenarios in
[docs/bdd-scenarios.md](docs/bdd-scenarios.md) are the definition of done.

## Layout

```
src/
  app/        joins the features into the program; the only place that knows their order
  features/   one folder per step; each is used through its index.ts
  shared/     types and errors that pass between features
tests/        acceptance tests, their fixtures and helpers
```

Dependencies run one way: `app → features → shared`. A feature imports
another feature only through its `index.ts`. ESLint enforces both
([eslint.config.mjs](eslint.config.mjs)); do not work around it.

## Before you finish

```bash
npm run check
```

This runs the linter, the typecheck and every test. All three must pass.

## How changes are made here

1. A change in what the user sees starts in `docs/bdd-scenarios.md` and
   `tests/acceptance/`.
2. Every other change starts with a failing test beside the code:
   `x.ts` is tested by `x.spec.ts` in the same folder. Commit the test,
   then the code.
3. A test name states a rule in plain words ("a cell that is only a
   footnote marker holds no value"). Group the examples of one rule with
   `it.each`.
4. A comment says why, not what. If a rule exists because of a real cell
   or a real page, name it.
5. When something could be read in two ways, do not read it. A missing
   point on the graph is visible; a wrong point is not.
6. A failure the user can act on is thrown as `UserError` with a message
   written for them. Anything else is a bug and must not be caught.
7. A new assumption goes into [docs/assumptions.md](docs/assumptions.md) in
   the same commit as the code that makes it.

## Do not

- Add a dependency for something a few lines can do.
- Make a test pass by loosening it.
- Use the network in a test. Start a local server, as
  `src/features/fetch-page/fetch-page.spec.ts` does.
