# save-image

Turns the picture into a PNG file on disk.

- **In:** an SVG string; then a folder, a column header, a time and the
  image bytes. **Out:** the path of the saved file.
- **Public:** `toPng(svg)` and `saveImage(folder, header, madeAt, image)`
  from `index.ts`.

## Rules of this folder

- The file name is `"<header> - <YYYYMMDD-HHmmss>.png"`. The header comes
  from a web page: replace what a file name cannot hold, strip dots and
  spaces from its ends, shorten it, and fall back to `column`.
- Never replace a file. Write with the `wx` flag and try the next name
  (`... (2).png`) when the name is taken. Do not check first and write
  after: two runs in the same second would both pass the check.
- `saveImage` is the last step of the program. Nothing that can fail may
  be added after it, or a failed run would leave a file behind.

## Testing

`save-image.spec.ts` writes into a temporary folder that is removed after
each test. `to-png.spec.ts` checks the PNG signature and size, and that the
picture `draw-graph` makes is one `toPng` accepts.
