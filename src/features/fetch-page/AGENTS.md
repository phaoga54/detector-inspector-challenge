# fetch-page

Turns what the user typed into the HTML of that page.

- **In:** a string from the command line. **Out:** the page as text.
- **Public:** `fetchPage(input, options?)` from `index.ts`.

## Rules of this folder

- Only `http:` and `https:` are fetched. `file:` would read the user's disk.
- Every way of not getting the page throws a `UserError` whose message says
  what the user can do. Never let a raw `fetch` error ("fetch failed",
  "terminated") reach the user.
- Recognise system errors by `name` or `code`, not with `instanceof Error`:
  under Jest, errors made inside Node are not instances of the test's `Error`.
- Do not use `response.text()`: it reads every page as UTF-8. Decode the
  bytes with the character set the server or the page names.

## Testing

Each test starts its own local server with `serverThat(...)` and gives it
one behaviour: refuse, hang, drop the connection, answer in ISO-8859-1.
Use `{ timeoutMs }` to keep a test of a slow server short.
