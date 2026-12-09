import { Resvg } from "@resvg/resvg-js";

/**
 * Turns an SVG picture into the bytes of a PNG image file.
 *
 * resvg draws the picture itself and ships as a ready-made binary, so the
 * program needs neither a browser nor a graphics library installed on the
 * machine. It writes text with the fonts of the system it runs on.
 */
export function toPng(svg: string): Buffer {
  return new Resvg(svg).render().asPng();
}
