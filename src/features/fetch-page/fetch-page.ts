/**
 * Takes what the user typed and returns the HTML of that page.
 */
export async function fetchPage(input: string): Promise<string> {
  const response = await fetch(input);
  return response.text();
}
