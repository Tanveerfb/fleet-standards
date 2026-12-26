// Every visible string on a page, for the word ledger (the client-review skill). It runs inside
// a page, through a browser tool that evaluates JavaScript. Give the tool this whole file, then
// a last line:
//
//   await pageWords(["/", "/about"])      the pages, each in a frame, from the same origin
//   await pageWords()                     the page that is open
//
// Returns { "/": [{ in, tag, text }], … }: `in` is the nearest heading above the string. Labels
// nobody sees but a screen reader reads (alt, aria-label, placeholder, title) are listed with
// what they are. Where each string came from is the reader's to say: this only finds them all.

async function pageWords(routes = null) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const tidy = (s) => (s || "").replace(/\s+/g, " ").trim();
  function words(doc) {
    const win = doc.defaultView;
    const out = [];
    let heading = "";
    const BLOCK = /^(block|flex|grid|list-item|table|table-cell|table-row|table-caption|flow-root|inline-block|inline-flex|inline-grid)$/;
    const visit = (el) => {
      if (["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "SVG"].includes(el.tagName.toUpperCase())) return;
      const s = win.getComputedStyle(el);
      if (s.display === "none" || s.visibility === "hidden") return;
      const tag = el.tagName.toLowerCase();
      for (const a of ["alt", "aria-label", "placeholder", "title"]) if (tidy(el.getAttribute(a))) out.push({ in: heading, tag: `${tag} ${a}`, text: tidy(el.getAttribute(a)) });
      for (const pseudo of ["::before", "::after"]) {
        const c = win.getComputedStyle(el, pseudo).content;
        const text = /^"(.*)"$/.exec(c)?.[1];
        if (text && /\p{L}{2}/u.test(text)) out.push({ in: heading, tag: `${tag}${pseudo}`, text: tidy(text) });
      }
      // One string per line of text a reader sees: inline children belong to their parent.
      let run = "";
      const flush = () => {
        const text = tidy(run);
        run = "";
        if (!text) return;
        if (/^h[1-6]$/.test(tag)) heading = text;
        out.push({ in: /^h[1-6]$/.test(tag) ? "" : heading, tag, text });
      };
      for (const node of el.childNodes) {
        if (node.nodeType === 3) run += node.data;
        else if (node.nodeType === 1) {
          if (node.tagName === "BR") run += " ";
          else if (BLOCK.test(win.getComputedStyle(node).display) || ["IMG", "INPUT", "BUTTON", "SELECT", "TEXTAREA"].includes(node.tagName)) {
            flush();
            visit(node);
          } else if (win.getComputedStyle(node).display !== "none") run += node.innerText ?? node.textContent;
        }
      }
      flush();
    };
    visit(doc.body);
    return out;
  }
  if (!routes) return { [location.pathname]: words(document) };
  const all = {};
  for (const route of routes) {
    const frame = document.createElement("iframe");
    frame.style.cssText = "position:fixed;left:0;top:0;width:1280px;height:900px;border:0;z-index:2147483647;background:#fff";
    const loaded = new Promise((r) => (frame.onload = r));
    frame.src = route;
    document.body.append(frame);
    await Promise.race([loaded, sleep(15000)]);
    await sleep(300);
    try {
      all[route] = words(frame.contentWindow.document);
    } catch {
      all[route] = "refused to load in a frame: open it, and call pageWords() there";
    }
    frame.remove();
  }
  return all;
}
