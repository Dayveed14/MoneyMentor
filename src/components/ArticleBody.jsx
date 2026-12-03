/**
 * Renders an article body. Blocks are separated by a blank line:
 *   "## Heading"            → section heading
 *   lines all starting "- " → bullet list (**bold** at the start of an item is kept)
 *   anything else           → paragraph
 * Plain text only: nothing is rendered as HTML.
 */
function inline(text) {
  // **bold** → <strong>, everything else as text
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  );
}

function bodyBlocks(body = "") {
  return body
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => {
      if (b.startsWith("## ")) return { type: "h2", text: b.slice(3).trim() };
      const lines = b.split("\n").map((l) => l.trim()).filter(Boolean);
      if (lines.every((l) => /^[-•*] /.test(l))) return { type: "ul", items: lines.map((l) => l.slice(2).trim()) };
      return { type: "p", text: lines.join(" ") };
    });
}

function ArticleBody({ body }) {
  return bodyBlocks(body).map((b, i) => {
    if (b.type === "h2") return <h2 key={i} className="bodyH2">{b.text}</h2>;
    if (b.type === "ul") return <ul key={i} className="bodyList">{b.items.map((t, j) => <li key={j}>{inline(t)}</li>)}</ul>;
    return <p key={i}>{inline(b.text)}</p>;
  });
}
export default ArticleBody;
