import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, describe, expect, it } from "@jest/globals";
import { fetchPage } from "./fetch-page";

/**
 * fetchPage takes what the user typed and returns the HTML of that page.
 *
 * Each test starts a web server on this machine that answers in one
 * particular way, so the requests are real and nothing depends on the
 * internet.
 */

const servers: Server[] = [];

// Starts a server that answers every request with `answer`, and returns its
// address.
async function serverThat(answer: RequestListener): Promise<string> {
  const server = createServer(answer);
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
}

afterAll(() => {
  for (const server of servers) {
    // Some tests leave a connection hanging on purpose.
    server.closeAllConnections();
    server.close();
  }
});

describe("Fetching the page at a URL", () => {
  it("returns the HTML of the page", async () => {
    const url = await serverThat((_request, response) => {
      response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      response.end("<table><tr><th>Mark</th></tr></table>");
    });

    expect(await fetchPage(url)).toBe("<table><tr><th>Mark</th></tr></table>");
  });

  // Wikipedia turns away requests that do not say who is asking.
  it("says which program is asking", async () => {
    const url = await serverThat((request, response) => {
      response.end(request.headers["user-agent"]);
    });

    expect(await fetchPage(url)).toMatch(/wikipedia-table-plotter/);
  });
});
