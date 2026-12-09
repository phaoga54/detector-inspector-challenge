// Wikipedia turns away requests that do not name the program making them.
const USER_AGENT = "wikipedia-table-plotter/0.1 (coding challenge)";

/**
 * Takes what the user typed and returns the HTML of that page.
 */
export async function fetchPage(input: string): Promise<string> {
  const url = webAddressFrom(input);

  let response: Response;
  try {
    response = await fetch(url, { headers: { "user-agent": USER_AGENT } });
  } catch {
    // fetch reports a refused connection and an unknown host in technical
    // terms that differ between systems. The user can act on the same
    // advice in both cases.
    throw new Error(`Could not reach ${url.host}. Check the address and your internet connection.`);
  }

  if (!response.ok) {
    throw new Error(
      `The page could not be fetched: the server answered ${response.status} ${response.statusText}.`,
    );
  }

  try {
    return await response.text();
  } catch {
    // The headers arrived, the rest did not.
    throw new Error(
      `The connection to ${url.host} was lost before the whole page arrived. Try again.`,
    );
  }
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
    throw new Error(
      `"${input}" is not a valid URL. Give the address of a web page, starting with http:// or https://.`,
    );
  }
  return url;
}
