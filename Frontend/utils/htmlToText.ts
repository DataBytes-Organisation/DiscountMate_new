/**
 * Convert an HTML product description (as scraped from retailer sites) into
 * readable plain text for a React Native <Text>.
 *
 * The result is plain text only: it is never rendered as HTML, so there is no
 * HTML injection / XSS risk (no dangerouslySetInnerHTML, no WebView).
 *
 * - <br>, <br />, <p>, <div>, headings  -> line breaks
 * - <li>                                -> "• " bullet on its own line
 * - <script>/<style> blocks and comments -> removed with their content
 * - all other tags                      -> removed, text kept
 * - common HTML entities                -> decoded (&amp; -> &, &#39; -> ', ...)
 * - null / undefined / non-string       -> ""
 */

const NAMED_ENTITIES: Record<string, string> = {
   amp: "&",
   lt: "<",
   gt: ">",
   quot: '"',
   apos: "'",
   nbsp: " ",
   ndash: "–",
   mdash: "—",
   hellip: "…",
   lsquo: "‘",
   rsquo: "’",
   ldquo: "“",
   rdquo: "”",
   bull: "•",
   middot: "·",
   deg: "°",
   copy: "©",
   reg: "®",
   trade: "™",
};

export function decodeHtmlEntities(input: string): string {
   return input.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z][a-z0-9]*);/gi, (match, code: string) => {
      if (code[0] === "#") {
         const isHex = code[1] === "x" || code[1] === "X";
         const value = parseInt(code.slice(isHex ? 2 : 1), isHex ? 16 : 10);
         if (!Number.isFinite(value) || value <= 0 || value > 0x10ffff) return match;
         try {
            return String.fromCodePoint(value);
         } catch {
            return match;
         }
      }
      const named = NAMED_ENTITIES[code.toLowerCase()];
      return named !== undefined ? named : match;
   });
}

export function htmlToText(input: unknown): string {
   if (typeof input !== "string" || input.length === 0) return "";

   let text = input;

   // Remove content that must never be shown.
   text = text.replace(/<!--[\s\S]*?-->/g, "");
   text = text.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "");

   // Structural tags become line breaks / bullets.
   text = text.replace(/<br\s*\/?>/gi, "\n");
   text = text.replace(/<li\b[^>]*>/gi, "\n• ");
   text = text.replace(/<\/?(p|div|ul|ol|li|h[1-6]|tr|table)\b[^>]*>/gi, "\n");

   // Drop every other tag but keep its text. Only real tags (starting with a
   // letter or "/") are matched, so text such as "5 < 10" is left alone.
   text = text.replace(/<\/?[a-z][^>]*>/gi, "");

   text = decodeHtmlEntities(text);

   // Tidy whitespace.
   text = text.replace(/\r\n?/g, "\n");
   text = text.replace(/[ \t\f\v ]+/g, " ");
   text = text.replace(/ *\n */g, "\n");
   text = text.replace(/\n+(?=• )/g, "\n"); // no blank lines between bullets
   text = text.replace(/\n{3,}/g, "\n\n"); // at most one blank line
   return text.trim();
}
