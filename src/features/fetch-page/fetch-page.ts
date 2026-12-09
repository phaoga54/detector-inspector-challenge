// Wikipedia turns away requests that do not name the program making them.
const USER_AGENT = "wikipedia-table-plotter/0.1 (coding challenge)";

/**
 * Takes what the user typed and returns the HTML of that page.
 */
export async function fetchPage(input: string): Promise<string> {
  const response = await fetch(input, { headers: { "user-agent": USER_AGENT } });
  return response.text();
}
