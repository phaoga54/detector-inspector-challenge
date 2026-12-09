import { UserError } from "../../shared/errors";

// Wikipedia turns away requests that do not name the program making them.
const USER_AGENT = "wikipedia-table-plotter/0.1 (coding challenge)";

// Long enough for a slow connection, short enough that the user is not left
// looking at a program that seems to have stopped.
const DEFAULT_TIMEOUT_MS = 30_000;

// "charset=ISO-8859-1", with or without quotes.
const CHARSET = /charset\s*=\s*["']?([\w-]+)/i;

// <meta charset="..."> and the older <meta http-equiv="Content-Type"
// content="text/html; charset=...">.
const META_CHARSET = /<meta[^>]+charset\s*=\s*["']?([\w-]+)/i;

// How much of the page is searched for that tag. The HTML standard asks
// for it within the first 1024 bytes.
const TOP_OF_PAGE_BYTES = 1024;

interface Options {
  /** How long to wait for the whole page. The tests ask for less. */
  timeoutMs?: number;
}

/**
 * Takes what the user typed and returns the HTML of that page.
 *
 * Every way of failing to get the page is thrown as an Error whose message
 * is written for the user, because the program prints it as it is.
 */
export async function fetchPage(input: string, options: Options = {}): Promise<string> {
  const url = webAddressFrom(input);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  // One limit for the whole page: the answer and everything after it.
  const signal = AbortSignal.timeout(timeoutMs);

  // fetch reports its failures in technical terms that differ between
  // systems ("fetch failed", "terminated"). Each is replaced by a message
  // that says what the user can do.
  const explain = (error: unknown, otherwise: string) =>
    new UserError(
      isTimeout(error) ? `${url.host} did not answer within ${timeoutMs / 1000} seconds.` : otherwise,
    );

  let response: Response;
  try {
    response = await fetch(url, { headers: { "user-agent": USER_AGENT }, signal });
  } catch (error) {
    throw explain(
      error,
      `Could not reach ${url.host}. Check the address and your internet connection.`,
    );
  }

  if (!response.ok) {
    throw new UserError(
      `The page could not be fetched: the server answered ${response.status} ${response.statusText}.`,
    );
  }

  try {
    // Not response.text(): it reads every page as UTF-8.
    const bytes = await response.arrayBuffer();
    return decoderFor(response.headers.get("content-type") ?? "", bytes).decode(bytes);
  } catch (error) {
    // The headers arrived, the rest did not.
    throw explain(
      error,
      `The connection to ${url.host} was lost before the whole page arrived. Try again.`,
    );
  }
}

/**
 * Picks the decoder for the character set the page is written in.
 *
 * The server may name it in the Content-Type header. If it does not, the
 * page may name it itself in a <meta> tag near the top, which can be read
 * before the character set is known because the tag is plain ASCII.
 */
function decoderFor(contentType: string, page: ArrayBuffer): TextDecoder {
  const top = new TextDecoder("latin1").decode(page.slice(0, TOP_OF_PAGE_BYTES));
  const named = contentType.match(CHARSET)?.[1] ?? top.match(META_CHARSET)?.[1];
  try {
    return new TextDecoder(named ?? "utf-8");
  } catch {
    // A name the decoder does not know. UTF-8 is what most pages use.
    return new TextDecoder("utf-8");
  }
}

// The error is recognised by its name, not with "instanceof Error": an
// error made inside Node's own code is not always an instance of the Error
// the calling code sees, for example under a test runner.
function isTimeout(error: unknown): boolean {
  return typeof error === "object" && error !== null && "name" in error && error.name === "TimeoutError";
}

/**
 * Reads the text as the address of a web page.
 *
 * Only http and https count. "file:" would read from the user's own disk,
 * and the other schemes do not lead to web pages.
 */
function webAddressFrom(input: string): URL {
  const url = URL.canParse(input) ? new URL(input) : null;
  if (url === null || !["http:", "https:"].includes(url.protocol)) {
    throw new UserError(
      `"${input}" is not a valid URL. Give the address of a web page, starting with http:// or https://.`,
    );
  }
  return url;
}
