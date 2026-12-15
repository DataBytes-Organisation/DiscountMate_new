import { htmlToText, decodeHtmlEntities } from "../htmlToText";

describe("htmlToText", () => {
   it("returns an empty string for missing or non-string input", () => {
      expect(htmlToText(null)).toBe("");
      expect(htmlToText(undefined)).toBe("");
      expect(htmlToText("")).toBe("");
      expect(htmlToText(42)).toBe("");
      expect(htmlToText({})).toBe("");
   });

   it("keeps plain-text descriptions unchanged", () => {
      const plain = "Smooth, sweet and fragrant honey. Made by Aussie bees.";
      expect(htmlToText(plain)).toBe(plain);
   });

   it("turns list items into bullets (juice description pattern)", () => {
      const html =
         "Brighten up your day.<li>No added sugar</li><br><li>No artificial colours</li><br><li>Served chilled</li><br>";
      expect(htmlToText(html)).toBe(
         "Brighten up your day.\n• No added sugar\n• No artificial colours\n• Served chilled"
      );
   });

   it("handles <p>, <br /> and mixed lists (A2 milk description pattern)", () => {
      const html =
         "<p>We source our A2 protein milk.<br /><br />Sealed in a long-life pack.<br /><br />Australia's Own is proudly made & owned.</p><li>Full Cream</li><br><li>Naturally A1 Protein Free</li><br>";
      const out = htmlToText(html);
      expect(out).not.toMatch(/<[^>]+>/);
      expect(out).toBe(
         "We source our A2 protein milk.\n\nSealed in a long-life pack.\n\nAustralia's Own is proudly made & owned.\n• Full Cream\n• Naturally A1 Protein Free"
      );
   });

   it("removes inline formatting tags but keeps their text", () => {
      expect(htmlToText("<b>Bold</b> and <span class=\"x\">span</span> and <a href=\"#\">link</a>")).toBe(
         "Bold and span and link"
      );
   });

   it("decodes common HTML entities", () => {
      expect(htmlToText("Fish &amp; Chips &ndash; 2&nbsp;pack &#39;fresh&#39; &#x2713;")).toBe(
         "Fish & Chips – 2 pack 'fresh' ✓"
      );
   });

   it("removes script/style blocks and comments together with their content", () => {
      const html = "Safe<script>alert('x')</script> text<style>p{color:red}</style><!-- hidden -->";
      expect(htmlToText(html)).toBe("Safe text");
   });

   it("does not turn encoded markup back into active HTML (output is plain text only)", () => {
      // Encoded tags are decoded to literal characters, which a React Native <Text>
      // shows as text; nothing is ever interpreted as HTML.
      expect(htmlToText("&lt;img src=x onerror=alert(1)&gt;")).toBe("<img src=x onerror=alert(1)>");
   });

   it("leaves a lone '<' in normal text alone", () => {
      expect(htmlToText("Less than 5 < 10 grams of sugar")).toBe("Less than 5 < 10 grams of sugar");
   });

   it("collapses extra whitespace and blank lines", () => {
      expect(htmlToText("  <p>One</p>\n\n\n<p>  Two   words </p>  ")).toBe("One\n\nTwo words");
   });
});

describe("decodeHtmlEntities", () => {
   it("leaves unknown or invalid entities untouched", () => {
      expect(decodeHtmlEntities("&unknown; &#0; &#xZZ;")).toBe("&unknown; &#0; &#xZZ;");
   });
});
