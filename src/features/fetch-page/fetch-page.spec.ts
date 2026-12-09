import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, describe, expect, it } from "@jest/globals";
import { UserError } from "../../shared/errors";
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

  // Each failure is reported in words the user can act on.
  describe("when the input is not the address of a web page", () => {
    it.each([
      ["plain words", "not a url"],
      ["nothing at all", ""],
      ["an address without a scheme", "en.wikipedia.org/wiki/High_jump"],
      // Only web pages are fetched. A file: address would read from the
      // user's own disk, which is never what this program is for.
      ["a file on this machine", "file:///etc/hosts"],
      ["a scheme that is not the web", "ftp://example.com/table.html"],
    ])("rejects %s as not a valid URL", async (_name, input) => {
      await expect(fetchPage(input)).rejects.toThrow(/not a valid URL/);
    });

    it("names the text that was rejected", async () => {
      await expect(fetchPage("not a url")).rejects.toThrow('"not a url"');
    });
  });

  describe("when the server does not give the page", () => {
    it("reports the status code when the server refuses", async () => {
      const url = await serverThat((_request, response) => {
        response.writeHead(404).end("Not found");
      });

      await expect(fetchPage(url)).rejects.toThrow(/404 Not Found/);
    });

    it("reports that the server could not be reached", async () => {
      // Port 1 is reserved and nothing listens on it.
      await expect(fetchPage("http://127.0.0.1:1/")).rejects.toThrow(
        "Could not reach 127.0.0.1:1. Check the address and your internet connection.",
      );
    });

    it("reports a connection that is lost while the page is arriving", async () => {
      const url = await serverThat((_request, response) => {
        response.writeHead(200, { "content-type": "text/html", "content-length": "1000" });
        response.write("<table>");
        // Later, so that the start of the page is on its way before the
        // connection goes.
        setTimeout(() => response.destroy(), 50);
      });

      await expect(fetchPage(url)).rejects.toThrow(/connection to 127\.0\.0\.1:\d+ was lost/);
    });

    // The program waits 30 seconds for a page. The tests ask for less, so
    // that they do not take that long.
    it.each([
      [
        "never answers",
        () => {
          // Nothing: the request is left hanging.
        },
      ],
      [
        "starts the page and never finishes it",
        ((_request, response) => {
          response.writeHead(200, { "content-type": "text/html" });
          response.write("<table>");
        }) satisfies RequestListener,
      ],
    ])("stops waiting for a server that %s", async (_name, answer) => {
      const url = await serverThat(answer);

      await expect(fetchPage(url, { timeoutMs: 200 })).rejects.toThrow(
        /did not answer within 0\.2 seconds/,
      );
    });
  });

  // Not every page is written in UTF-8. Read with the wrong alphabet, "ö"
  // and "€" turn into "�", in the title of the graph and in the file name.
  describe("reads the page in the character set it is written in", () => {
    // "Größe" as the bytes of ISO-8859-1, where ö is 0xF6 and ß is 0xDF.
    const latin1 = (text: string) => Buffer.from(text, "latin1");

    it("follows the character set named by the server", async () => {
      const url = await serverThat((_request, response) => {
        response.writeHead(200, { "content-type": "text/html; charset=ISO-8859-1" });
        response.end(latin1("<th>Größe</th>"));
      });

      expect(await fetchPage(url)).toBe("<th>Größe</th>");
    });

    it("follows the character set named at the top of the page", async () => {
      const url = await serverThat((_request, response) => {
        response.writeHead(200, { "content-type": "text/html" });
        response.end(latin1('<meta charset="iso-8859-1"><th>Größe</th>'));
      });

      expect(await fetchPage(url)).toContain("<th>Größe</th>");
    });

    it("follows the older way of naming it at the top of the page", async () => {
      const url = await serverThat((_request, response) => {
        response.writeHead(200, { "content-type": "text/html" });
        response.end(
          latin1(
            '<meta http-equiv="Content-Type" content="text/html; charset=windows-1252"><th>Größe</th>',
          ),
        );
      });

      expect(await fetchPage(url)).toContain("<th>Größe</th>");
    });

    it("reads a page that names no character set as UTF-8", async () => {
      const url = await serverThat((_request, response) => {
        response.writeHead(200, { "content-type": "text/html" });
        response.end("<th>Größe 高さ</th>");
      });

      expect(await fetchPage(url)).toBe("<th>Größe 高さ</th>");
    });

    it("reads a page that names an unknown character set as UTF-8", async () => {
      const url = await serverThat((_request, response) => {
        response.writeHead(200, { "content-type": "text/html; charset=klingon-1" });
        response.end("<th>Größe</th>");
      });

      expect(await fetchPage(url)).toBe("<th>Größe</th>");
    });
  });

  // The command line prints a UserError as it is and treats anything else
  // as a bug, so every way of not getting the page must be one.
  it.each([
    ["a bad address", "not a url"],
    ["an unreachable server", "http://127.0.0.1:1/"],
  ])("reports %s as an error the user can act on", async (_name, input) => {
    await expect(fetchPage(input)).rejects.toBeInstanceOf(UserError);
  });
});
