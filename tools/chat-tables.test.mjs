import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../chat.js", import.meta.url), "utf8");
const render = vm.runInNewContext([
  source.match(/^function escapeHtml\([^]*?^}/m)[0],
  source.slice(source.indexOf("function renderInlineMarkdown"), source.indexOf("function renderWelcome")),
  "renderMarkdown",
].join("\n"));

test("Channel comparison renders all eight rows both flattened and on separate lines", () => {
  const sample = "Channel by channel\n\n| Channel | Official programmatic access | Practical route | |---|---|---| | Spotify | None for analytics | Spotify for Artists dashboard → CSV export | | Apple Music | ✅ Music Analytics API | API with generated keys | | Apple Podcasts | ❓ Not covered in my sources | Verify directly; assume CSV for now | | Amazon Music/Audible | ❓ Not covered in my sources | Verify directly; assume CSV for now | | Instagram | Native: Meta Business Suite | Aggregator or manual | | X | Native: X Analytics | Aggregator (Typefully is X-specific) or manual | | YouTube | Native: YouTube Studio | Aggregator or manual | | Website | ❓ Not covered | Likely GA4 or similar — verify |\n\nSpotify is the hard one";
  const table = sample.split("\n\n")[1];
  const rows = table.split("| |").map(line => line.replace(/^\||\|$/g, "").split("|").map(s => s.trim()));
  for (const text of [sample, sample.replaceAll("| |", "|\n|")]) {
    const html = render(text);
    assert.match(html, /^<p>Channel by channel<\/p>.*<table>/s);
    assert.match(html, /<\/table>.*<p>Spotify is the hard one<\/p>$/s);
    assert.deepEqual([...html.matchAll(/<t[hd]\b[^>]*>(.*?)<\/t[hd]>/g)].map(m => m[1]),
      rows.filter((_, i) => i !== 1).flat());
  }
});

test("Table streaming respects alignment, code, escaped pipes, fences and untrusted text", () => {
  const text = "A | B\r\n:--- | ---:\r\n**ok** | `a|b` \\| <img src=x onerror=alert(1)>\r\nEnd";
  const html = render(text);
  assert.match(html, /<th scope="col" class="align-right">B<\/th>/);
  assert.match(html, /<strong>ok<\/strong>.*<code>a\|b<\/code> \| &lt;img/);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /<p>End<\/p>$/);
  for (const fence of ["```", "~~~"]) {
    for (const end of ["", "\n" + fence]) assert.doesNotMatch(render(fence+"md\n"+text+end), /<table>/);
  }
  for (const input of ["A | B\n---", "| A | B | |---|---| | wrong |", "prose | a | | b | text", "a | b\n--- | --- | ---", "a | b\n-- | :"]) {
    assert.doesNotMatch(render(input), /<table>/);
  }
  assert.match(render("| A | B |\n|---|---|\n| 1 | 2 |\n| unfinished"), /<td>2<\/td>.*unfinished/s);
});
