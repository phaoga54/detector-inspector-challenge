// XML allows the tab, the line break and the carriage return among the
// control characters, and no others.
// eslint-disable-next-line no-control-regex -- matching control characters is the purpose of this pattern
const NOT_ALLOWED_IN_XML = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g;

// Text from the page must not be read as part of the picture's markup.
export function escapeXml(text: string): string {
  return text
    .replace(NOT_ALLOWED_IN_XML, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
