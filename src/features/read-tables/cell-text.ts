import type { CheerioAPI } from "cheerio";
import type { Element } from "domhandler";

// Parts of a cell that the reader of the page never sees as its text:
// style sheets and scripts, and the footnote markers Wikipedia adds as
// <sup class="reference">[1]</sup>.
const NOT_CELL_TEXT = "style, script, sup.reference";

// Characters that show nothing on the page. They are not allowed in an SVG
// picture or in a file name, which is where a header ends up. Tab and line
// break are left for the step that turns all white space into single spaces.
// eslint-disable-next-line no-control-regex -- matching control characters is the purpose of this pattern
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g;

// Elements the page shows on a line of their own.
const BLOCKS = "p, div, li, dd, dt, tr, h1, h2, h3, h4, h5, h6";

/** The text of a cell as it is shown on the page, on one line. */
export function visibleText($: CheerioAPI, cell: Element): string {
  const copy = $(cell).clone();
  copy.find(NOT_CELL_TEXT).remove();
  copy.find("[hidden]").remove();
  copy
    .find("[style]")
    .filter((_, element) => isHidden($(element).attr("style")))
    .remove();
  // The page shows these on lines of their own. Without a space in their
  // place, "<li>1</li><li>2</li>" would be read as the number 12.
  copy.find("br").replaceWith(" ");
  copy.find(BLOCKS).before(" ").after(" ");
  return copy.text().replace(CONTROL_CHARACTERS, "").replace(/\s+/g, " ").trim();
}

// Wikipedia hides sort keys with an inline style, written with or without a
// space after the colon.
function isHidden(style: string | undefined): boolean {
  return /display:\s*none/i.test(style ?? "");
}
