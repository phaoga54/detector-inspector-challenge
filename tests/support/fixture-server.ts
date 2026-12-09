import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { basename, join } from "node:path";

const fixturesDir = join(__dirname, "..", "fixtures");

export interface FixtureServer {
  /** Full URL for a file in tests/fixtures, e.g. urlFor("high-jump.html"). */
  urlFor(fileName: string): string;
  close(): Promise<void>;
}

/**
 * Serves the HTML files in tests/fixtures over real HTTP on a free local port.
 *
 * The acceptance tests use this so the program is exercised end to end,
 * including the download step, without depending on Wikipedia being reachable
 * or on its pages staying the same. A file that does not exist answers 404.
 */
export async function startFixtureServer(): Promise<FixtureServer> {
  const server = createServer(async (request, response) => {
    // basename() keeps a request from reading files outside tests/fixtures.
    const fileName = basename(request.url ?? "");
    try {
      const html = await readFile(join(fixturesDir, fileName), "utf8");
      response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      response.end(html);
    } catch {
      response.writeHead(404, { "content-type": "text/plain" });
      response.end("Not found");
    }
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;

  return {
    urlFor: (fileName) => `http://127.0.0.1:${port}/${fileName}`,
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      ),
  };
}
