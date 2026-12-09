/**
 * Runs the number rule on every cell collected from the 12 Wikipedia pages
 * and prints what it reads and what it leaves.
 *
 *     npm run research
 *
 * cells.json holds each distinct cell text with the number of cells that
 * had it. See README.md in this folder for how it was collected.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseNumber } from "../src/features/parse-number";

interface Collected {
  collected: string;
  pages: { title: string; tables: number; cells: number }[];
  /** [text of the cell, how many cells had that text] */
  cells: [string, number][];
}

const data: Collected = JSON.parse(readFileSync(join(__dirname, "cells.json"), "utf8"));

// What a cell looks like, for the cells the rule does not read. The first
// pattern that fits names the kind.
const KINDS: [string, RegExp][] = [
  ["empty", /^$/],
  ["no digit at all", /^\D*$/],
  ["date with a month name", /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\b/i],
  ["range of two numbers", /\d\s*[–—-]\s*\d/],
  ["two whole numbers around a colon", /^\D*\d+:\d+\D*$/],
  ["number after a word (a label)", /^\p{L}[^\d]*\d/u],
  ["number followed by several words", /^\W*[\d.,]+\s+\S+\s+\S+/],
  ["several numbers", /\d\D+\d/],
];

const kindOf = (text: string) => KINDS.find(([, shape]) => shape.test(text))?.[0] ?? "other";

let read = 0;
const unread = new Map<string, { count: number; examples: string[] }>();
for (const [text, count] of data.cells) {
  if (parseNumber(text) !== null) {
    read += count;
    continue;
  }
  const kind = unread.get(kindOf(text)) ?? { count: 0, examples: [] };
  kind.count += count;
  if (kind.examples.length < 3 && text.length <= 40) kind.examples.push(text);
  unread.set(kindOf(text), kind);
}

const total = data.cells.reduce((sum, [, count]) => sum + count, 0);
const tables = data.pages.reduce((sum, page) => sum + page.tables, 0);

console.log(`Collected ${data.collected}: ${data.pages.length} pages, ${tables} tables, ${total} cells.`);
console.log(`Read as a number: ${read}`);
console.log(`Not read:         ${total - read}`);
for (const [kind, { count, examples }] of [...unread].sort((a, b) => b[1].count - a[1].count)) {
  console.log(`  ${String(count).padStart(6)}  ${kind.padEnd(36)} ${examples.map((e) => JSON.stringify(e)).join("  ")}`);
}
