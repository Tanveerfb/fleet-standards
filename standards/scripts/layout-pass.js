// The layout pass's measuring function (rules/web.md §TESTING, the layout-pass skill). It runs
// inside a page, through a browser tool that evaluates JavaScript; it is not a command-line
// script. Give the tool this whole file, then a last line:
//
//   await layoutPass({ routes: ["/", "/about"], widths: [360, 390, 820, 1024, 1440] })
//
// from any page of the site, on the same origin. Each route loads in a frame of each width, so
// one call sweeps the site. A route that refuses to be framed is listed under `refused`: open
// it at each width instead, and call `await layoutPass()` there, which measures the page as it
// is. A theme is the caller's: set it the way the site does, then call again.
//
// Returns { pages, refused, total, findings: [{ kind, route, widths, where, detail }] }, and
// `hidden` when the browser was not on screen, with what that can miss. It changes
// nothing in the site, and what it finds is measured, not judged: a finding can be meant.

async function layoutPass({ routes = null, widths = [360, 390, 820, 1024, 1440], height = 900, tap = 24, limit = 120 } = {}) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const found = new Map();
  const refused = [];
  let pages = 0;
  let hidden = false;

  const clip = (s, n = 48) => (s = (s || "").replace(/\s+/g, " ").trim()).slice(0, n) + (s.length > n ? "…" : "");
  const name = (el) => {
    const id = el.id ? `#${el.id}` : "";
    const cls = !id && typeof el.className === "string" ? el.className.trim().split(/\s+/).filter((c) => c && !/[:[\]/]/.test(c)).slice(0, 2).map((c) => `.${c}`).join("") : "";
    const text = clip(el.innerText || el.getAttribute("aria-label") || el.alt || "", 40);
    return `${el.tagName.toLowerCase()}${id || cls}${text ? ` "${text}"` : ""}`;
  };

  function measure(win, route, width) {
    const doc = win.document;
    const vw = doc.documentElement.clientWidth;
    const css = (el) => win.getComputedStyle(el);
    const add = (kind, el, detail) => {
      const where = typeof el === "string" ? el : name(el);
      const key = `${kind}|${route}|${where}`;
      const f = found.get(key) ?? { kind, route, widths: [], where, detail };
      if (!f.widths.includes(width)) f.widths.push(width);
      found.set(key, f);
    };
    const all = [...doc.body.querySelectorAll("*")].filter((el) => !["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"].includes(el.tagName));
    const seen = (el) => !el.checkVisibility || el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    const shown = (el) => {
      // Opacity 0 counts as shown: a block that fades in on scroll has its layout already.
      if (el.checkVisibility && !el.checkVisibility({ visibilityProperty: true })) return false;
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1; // a screen-reader-only label is 1px
    };
    const up = (el, test) => {
      for (let p = el.parentElement; p && p !== doc.documentElement; p = p.parentElement) if (test(p)) return p;
      return null;
    };
    const scrolls = (el) => /auto|scroll/.test(css(el).overflowX) && el.scrollWidth > el.clientWidth + 1;
    const hides = (el) => /hidden|clip/.test(css(el).overflowX);
    const pinned = (el) => /fixed|sticky/.test(css(el).position) || Boolean(up(el, (p) => /fixed|sticky/.test(css(p).position)));
    const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());

    // 1. The page scrolls sideways, and what pushes it.
    if (doc.documentElement.scrollWidth > vw + 1 && !hides(doc.documentElement) && !hides(doc.body)) {
      const wide = all.filter((el) => el.getBoundingClientRect().right > vw + 1 && shown(el) && !up(el, (p) => hides(p) || scrolls(p)));
      const outer = wide.filter((el) => !wide.includes(el.parentElement)).slice(0, 3);
      for (const el of outer.length ? outer : ["the page"]) add("sideways scroll", el, `the page is ${doc.documentElement.scrollWidth}px wide in ${vw}`);
    }

    const texts = [];
    for (const el of all) {
      if (!ownText(el) || !shown(el)) continue;
      const s = css(el);
      // 2. Text cut by its own box, or past the edge of a box or a screen that hides it.
      if (hides(el) && el.scrollWidth > el.clientWidth + 1 && s.display !== "inline") add("text cut", el, s.textOverflow === "ellipsis" ? "ends in an ellipsis" : `${el.scrollWidth - el.clientWidth}px hidden at the side`);
      else if (/hidden|clip/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 3 && s.display !== "inline") add("text cut", el, s.webkitLineClamp && s.webkitLineClamp !== "none" ? "clamped to its lines" : `${el.scrollHeight - el.clientHeight}px hidden below`);
      for (const node of el.childNodes) {
        if (node.nodeType !== 3 || !node.data.trim()) continue;
        const range = doc.createRange();
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) if (r.width > 1 && r.height > 1) texts.push({ el, l: r.left, r: r.right, t: r.top, b: r.bottom });
      }
    }
    for (const t of texts) {
      if (t.r <= vw + 1 && t.l >= -1) continue;
      if (up(t.el, scrolls) || scrolls(t.el)) continue; // a strip meant to scroll
      if (t.l >= vw || t.r <= 0) continue; // wholly off screen: a closed drawer, a marquee's tail
      add("text cut", t.el, t.r > vw + 1 ? `runs ${Math.round(t.r - vw)}px past the right edge` : `starts ${Math.round(-t.l)}px before the left edge`);
    }

    // 3. Text over text. Pinned bars pass over the page by design.
    // What is at opacity 0 may be a closed menu, so it is left out of this one.
    const flat = texts.filter((t) => seen(t.el) && !pinned(t.el)).slice(0, 1500).sort((a, b) => a.t - b.t);
    for (let i = 0; i < flat.length; i++) {
      for (let j = i + 1; j < flat.length && flat[j].t < flat[i].b - 2; j++) {
        const a = flat[i];
        const b = flat[j];
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
        const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
        // Line boxes of tight headings touch; letters do not until about a third of a line.
        if (w > 3 && h > Math.min(a.b - a.t, b.b - b.t) * 0.34) add("text over text", a.el, `over ${name(b.el)}`);
      }
    }

    // 4. Headings that are not level along a row of a grid or a flex line.
    for (const box of all) {
      const s = css(box);
      if (!/grid|flex/.test(s.display) || box.children.length < 2 || (/flex/.test(s.display) && s.flexDirection.startsWith("column"))) continue;
      const lines = [];
      for (const child of box.children) {
        if (!shown(child)) continue;
        const heading = child.matches("h1,h2,h3,h4,h5,h6") ? null : child.querySelector("h1,h2,h3,h4,h5,h6,[role=heading]");
        if (!heading || !shown(heading)) continue;
        const top = child.getBoundingClientRect().top;
        let line = lines.find((l) => Math.abs(l.top - top) < 3);
        if (!line) lines.push((line = { top, heads: [] }));
        line.heads.push({ heading, y: heading.getBoundingClientRect().top });
      }
      for (const { heads } of lines) {
        if (heads.length < 2) continue;
        const ys = heads.map((h) => h.y);
        const off = Math.max(...ys) - Math.min(...ys);
        if (off > 2) add("headings not level", heads.find((h) => h.y === Math.max(...ys)).heading, `${Math.round(off)}px lower than its neighbours, in ${name(box).split(" ")[0]}`);
      }
    }

    // 5. Tap targets under the size WCAG 2.2 asks for; a link inside a sentence is exempt.
    for (const el of doc.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=tab],[role=switch],[role=checkbox]")) {
      if (!shown(el)) continue;
      if (el.tagName === "A" && css(el).display === "inline" && [...(el.parentElement?.childNodes ?? [])].some((n) => n !== el && n.nodeType === 3 && n.data.trim().length > 1)) continue;
      const r = el.getBoundingClientRect();
      const label = el.closest("label")?.getBoundingClientRect();
      const w = Math.max(r.width, label?.width ?? 0);
      const h = Math.max(r.height, label?.height ?? 0);
      if (w < tap || h < tap) add("small tap target", el, `${Math.round(w)} × ${Math.round(h)}px`);
    }

    // 6. Images that did not load.
    for (const img of doc.images) if ((img.currentSrc || img.src) && img.complete && !img.naturalWidth) add("broken image", `img ${clip(img.getAttribute("src"), 80)}`, "did not load");
  }

  // Reveal-on-scroll content and lazy images need the page scrolled through first.
  async function settle(win) {
    const doc = win.document;
    const style = doc.createElement("style");
    // A phone's scrollbar takes no room; a desktop frame's takes 15px of the width asked for.
    style.textContent = "html,body,*{scroll-behavior:auto!important} html{scrollbar-width:none!important} html::-webkit-scrollbar{display:none!important}";
    doc.head.append(style);
    await Promise.race([doc.fonts?.ready, sleep(1500)]);
    for (const img of doc.images) img.loading = "eager";
    // A hidden browser pane paints about once a second, and nothing that waits for the screen
    // (a reveal on scroll) happens in time. So nothing here waits for it: what is still at
    // opacity 0 is measured where it will be. Only content a page adds on scroll is missed then.
    if (!hidden) hidden = await Promise.race([new Promise((r) => win.requestAnimationFrame(() => r(false))), sleep(300).then(() => true)]);
    const start = win.scrollY;
    for (let y = 0; y < Math.min(doc.documentElement.scrollHeight, 30000); y += win.innerHeight * 0.8) {
      win.scrollTo(0, y);
      await sleep(40);
    }
    win.scrollTo(0, 0);
    await Promise.race([Promise.all([...doc.images].filter((i) => !i.complete).map((i) => new Promise((r) => (i.onload = i.onerror = r)))), sleep(3000)]);
    await sleep(60);
    for (const a of doc.getAnimations?.() ?? []) {
      try {
        a.finish(); // an endless one throws, and is left running
      } catch {}
    }
    return () => {
      style.remove();
      win.scrollTo(0, start);
    };
  }

  if (!routes) {
    const undo = await settle(window);
    measure(window, location.pathname, document.documentElement.clientWidth);
    undo();
    pages = 1;
  } else {
    for (const route of routes) {
      for (const width of widths) {
        const frame = document.createElement("iframe");
        // On screen and on top: a frame out of view is not painted, and nothing in it reveals.
        frame.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:${height}px;border:0;z-index:2147483647;background:#fff`;
        const loaded = new Promise((r) => (frame.onload = r));
        frame.src = route;
        document.body.append(frame);
        await Promise.race([loaded, sleep(15000)]);
        let win = null;
        try {
          win = frame.contentWindow.document.body && frame.contentWindow.location.href !== "about:blank" ? frame.contentWindow : null;
        } catch {}
        if (!win) {
          refused.push(route);
          frame.remove();
          break;
        }
        await settle(win);
        measure(win, route, width);
        pages++;
        frame.remove();
      }
    }
  }
  const findings = [...found.values()];
  return { pages, refused, ...(hidden ? { hidden: "the browser was not on screen: content a page adds only on scroll was not measured" } : {}), total: findings.length, findings: findings.slice(0, limit) };
}
