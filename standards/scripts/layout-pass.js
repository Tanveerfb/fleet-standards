// The layout pass's measuring function (rules/web.md §TESTING, the layout-pass skill). It runs
// inside a page, through a browser tool that evaluates JavaScript; it is not a command-line
// script. Load this file in any page of the site, then start the sweep without waiting for it
// (a browser tool may stop a call at 45 seconds; a sweep of a whole site takes longer):
//
//   layoutPass({ routes: ["/", "/about"], widths: [360, 390, 820, 1024, 1440] }); "started"
//
// and read it when it is done:
//
//   window.layoutPassState     { done, total, result }: `result` is null until the end
//
// Each route loads in a frame of each width, on the same origin. A route that refuses to be
// framed is listed under `refused`: open it at each width instead, and call `await layoutPass()`
// there, which measures the page as it is. A theme is the caller's: set it the way the site
// does, then call again.
//
// The result: { pages, refused, notReady, total, findings: [{ kind, where, detail, routes, widths }] },
// one finding per piece however many pages it is on, and `hidden` when the browser was not on
// screen, with what that can miss. It changes nothing in the site, and what it finds is
// measured, not judged: a finding can be meant.

async function layoutPass({ routes = null, widths = [360, 390, 820, 1024, 1440], height = 900, tap = 24, limit = 120 } = {}) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const found = new Map();
  const refused = new Set();
  const notReady = new Set();
  let pages = 0;
  let hidden = false;
  const state = (window.layoutPassState = { done: 0, total: routes ? routes.length * widths.length : 1, result: null });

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
      const key = `${kind}|${where}`;
      const f = found.get(key) ?? { kind, where, detail, routes: new Set(), widths: new Set() };
      f.routes.add(route);
      f.widths.add(width);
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
    const px = (n) => (Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1));

    // 1. The page scrolls sideways, and what pushes it.
    if (doc.documentElement.scrollWidth > vw + 1 && !hides(doc.documentElement) && !hides(doc.body)) {
      const wide = all.filter((el) => el.getBoundingClientRect().right > vw + 1 && shown(el) && !up(el, (p) => hides(p) || scrolls(p)));
      const outer = wide.filter((el) => !wide.includes(el.parentElement)).slice(0, 3);
      for (const el of outer.length ? outer : ["the page"]) add("sideways scroll", el, `the page is ${doc.documentElement.scrollWidth}px wide in ${vw}`);
    }

    // The ink of a line of text, not its line box: a big numeral's box covers the label above
    // it while the glyphs are nowhere near. Punctuation is left out: one comma's tail would stand
    // for the whole line.
    const pen = doc.createElement("canvas").getContext("2d");
    const ink = (s, raw) => {
      const text = raw.replace(/\p{P}/gu, "") || raw;
      pen.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      const m = pen.measureText(s.textTransform === "uppercase" ? text.toUpperCase() : text);
      const box = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
      if (!box) return [0, 0];
      return [(m.fontBoundingBoxAscent - m.actualBoundingBoxAscent) / box, (m.fontBoundingBoxDescent - m.actualBoundingBoxDescent) / box];
    };
    const texts = [];
    for (const el of all) {
      if (!ownText(el) || !shown(el)) continue;
      const s = css(el);
      // 2. Text cut by its own box, or past the edge of a box or a screen that hides it.
      if (hides(el) && el.scrollWidth > el.clientWidth + 1 && s.display !== "inline") add("text cut", el, s.textOverflow === "ellipsis" ? "ends in an ellipsis" : `${el.scrollWidth - el.clientWidth}px hidden at the side`);
      else if (/hidden|clip/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 3 && s.display !== "inline") add("text cut", el, s.webkitLineClamp && s.webkitLineClamp !== "none" ? "clamped to its lines" : `${el.scrollHeight - el.clientHeight}px hidden below`);
      for (const node of el.childNodes) {
        if (node.nodeType !== 3 || !node.data.trim()) continue;
        const [above, below] = ink(s, node.data.trim());
        const range = doc.createRange();
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) if (r.width > 1 && r.height > 1) texts.push({ el, l: r.left, r: r.right, t: r.top + r.height * above, b: r.bottom - r.height * below });
      }
    }
    for (const t of texts) {
      if (t.r <= vw + 1 && t.l >= -1) continue;
      if (up(t.el, scrolls) || scrolls(t.el)) continue; // a strip meant to scroll
      if (t.l >= vw || t.r <= 0) continue; // wholly off screen: a closed drawer, a marquee's tail
      add("text cut", t.el, t.r > vw + 1 ? `runs ${Math.round(t.r - vw)}px past the right edge` : `starts ${Math.round(-t.l)}px before the left edge`);
    }

    // 3. Text over text. Pinned bars pass over the page by design; what is at opacity 0 may be a
    // closed menu; and a picture made of letters (aria-hidden) is drawn that way.
    const decor = (el) => el.closest('[aria-hidden="true"]');
    const flat = texts.filter((t) => seen(t.el) && !pinned(t.el) && !decor(t.el)).slice(0, 1500).sort((a, b) => a.t - b.t);
    for (let i = 0; i < flat.length; i++) {
      for (let j = i + 1; j < flat.length && flat[j].t < flat[i].b - 2; j++) {
        const a = flat[i];
        const b = flat[j];
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
        const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
        if (w > 3 && h > 2) add("text over text", a.el, `over ${name(b.el)}`);
      }
    }

    // 4. Headings that are not level along a row of a grid or a flex line.
    const HEADINGS = "h1,h2,h3,h4,h5,h6,[role=heading]";
    for (const box of all) {
      const s = css(box);
      if (!/grid|flex/.test(s.display) || box.children.length < 2 || (/flex/.test(s.display) && s.flexDirection.startsWith("column"))) continue;
      const lines = [];
      for (const child of box.children) {
        if (!shown(child)) continue;
        const heading = child.matches(HEADINGS) ? null : child.querySelector(HEADINGS);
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

    // 5. Tap targets under the size WCAG 2.2 asks for (2.5.8), with its two exceptions that can
    // be measured: a link inside a sentence, and a small target with room round it (a circle of
    // that size on its centre touches no other target, nor another small one's circle).
    const targets = [];
    for (const el of doc.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=tab],[role=switch],[role=checkbox]")) {
      if (!shown(el)) continue;
      const r = el.getBoundingClientRect();
      const label = el.closest("label")?.getBoundingClientRect();
      const box = label && label.width * label.height > r.width * r.height ? label : r;
      const sentence = el.tagName === "A" && css(el).display === "inline" && [...(el.parentElement?.childNodes ?? [])].some((n) => n !== el && n.nodeType === 3 && n.data.trim().length > 1);
      targets.push({ el, box, small: box.width < tap || box.height < tap, sentence, x: box.left + box.width / 2, y: box.top + box.height / 2 });
    }
    for (const t of targets) {
      if (!t.small || t.sentence) continue;
      const near = targets.find((o) => {
        if (o === t || o.el.contains(t.el) || t.el.contains(o.el)) return false;
        if (o.small && Math.hypot(o.x - t.x, o.y - t.y) < tap) return true;
        const dx = Math.max(o.box.left - t.x, 0, t.x - o.box.right);
        const dy = Math.max(o.box.top - t.y, 0, t.y - o.box.bottom);
        return Math.hypot(dx, dy) < tap / 2;
      });
      if (near) add("small tap target", t.el, `${px(t.box.width)} × ${px(t.box.height)}px, and too close to ${name(near.el)}`);
    }

    // 6. Images that did not load.
    for (const img of doc.images) if ((img.currentSrc || img.src) && img.complete && !img.naturalWidth) add("broken image", `img ${clip(img.getAttribute("src"), 80)}`, "did not load");

    // Has a background, or a border above or below: a box a reader sees the edge of.
    const skinned = (el) => {
      const s = css(el);
      return !/^rgba\(0, 0, 0, 0\)$|^transparent$/.test(s.backgroundColor) || ["Top", "Bottom"].some((side) => parseFloat(s[`border${side}Width`]) > 0);
    };

    // 7. A section whose content starts a little off where its sisters' does. A big difference is
    // a layout; a few pixels are a slip. The site's own header and footer start on the page's edge
    // too: two more votes, so a page with two sections can still tell which is off.
    const votes = [...doc.querySelectorAll("header,footer")]
      .filter((e) => !e.closest("main") && shown(e))
      .map((e) => texts.filter((t) => e.contains(t.el) && t.l >= 0).reduce((min, t) => Math.min(min, t.l), Infinity))
      .filter(Number.isFinite)
      .map((x) => ({ x }));
    for (const parent of new Set([...doc.querySelectorAll("section")].map((x) => x.parentElement))) {
      const lefts = [...parent.children]
        .filter((c) => c.tagName === "SECTION" && shown(c))
        .map((c) => ({ c, h: c.querySelector(HEADINGS) }))
        .filter(({ h }) => h && shown(h) && /start|left/.test(css(h).textAlign))
        // A heading inside a card starts at the card's padding, not at the section's edge.
        .filter(({ c, h }) => !up(h, (p) => p !== c && c.contains(p) && skinned(p)))
        .map(({ c, h }) => ({ c, h, x: h.getBoundingClientRect().left }));
      if (!lefts.length) continue;
      if (parent.closest("main")) lefts.push(...votes);
      if (lefts.length < 3) continue;
      const usual = lefts.map((l) => Math.round(l.x)).sort((a, b) => a - b);
      const most = usual.find((x) => usual.filter((y) => Math.abs(y - x) <= 1).length > usual.length / 2);
      if (most === undefined) continue;
      for (const { h, x } of lefts) if (h && Math.abs(x - most) > 2 && Math.abs(x - most) <= 24) add("section off the edge", h, `starts ${px(Math.abs(x - most))}px ${x > most ? "right" : "left"} of the other sections`);
    }

    // 8. A box with a background or a border touching the block beside it, where the blocks
    // round it keep a gap (a code block against the paragraph above). A bare wrapper that one such
    // box fills counts as that box: a code block often sits in one, with its copy button.
    const boxed = (el) => {
      for (let e = el; e; ) {
        if (skinned(e)) return true;
        const inside = [...e.children].filter((c) => shown(c) && !/absolute|fixed/.test(css(c).position));
        if (inside.length !== 1 || ownText(e)) return false;
        const outer = e.getBoundingClientRect();
        const inner = inside[0].getBoundingClientRect();
        if (Math.abs(outer.top - inner.top) > 1 || Math.abs(outer.bottom - inner.bottom) > 1) return false;
        e = inside[0];
      }
      return false;
    };
    for (const box of all) {
      if (box.children.length < 4 || !/^(block|flow-root|flex)$/.test(css(box).display)) continue;
      const kids = [...box.children].filter((c) => shown(c) && !/absolute|fixed/.test(css(c).position)).map((c) => ({ c, r: c.getBoundingClientRect() }));
      const gaps = [];
      for (let i = 1; i < kids.length; i++) if (kids[i].r.top >= kids[i - 1].r.top + 4) gaps.push({ a: kids[i - 1].c, b: kids[i].c, gap: kids[i].r.top - kids[i - 1].r.bottom });
      if (gaps.length < 3) continue;
      const middle = gaps.map((g) => g.gap).sort((x, y) => x - y)[Math.floor(gaps.length / 2)];
      if (middle < 8) continue;
      for (const g of gaps) if (Math.abs(g.gap) < 1 && boxed(g.a) !== boxed(g.b)) add("blocks touching", boxed(g.a) ? g.a : g.b, `0px from ${name(boxed(g.a) ? g.b : g.a)}, where its neighbours keep ${Math.round(middle)}px`);
    }
  }

  // The page as a reader gets it: its content arrived, its pictures and fonts loaded, scrolled
  // through once.
  async function settle(win, route) {
    const doc = win.document;
    const style = doc.createElement("style");
    // A phone's scrollbar takes no room; a desktop frame's takes 15px of the width asked for.
    style.textContent = "html,body,*{scroll-behavior:auto!important} html{scrollbar-width:none!important} html::-webkit-scrollbar{display:none!important}";
    doc.head.append(style);
    // A streamed page (a Next.js route with loading.tsx or Suspense) fires `load` with its content
    // still hidden behind a skeleton; React swaps it in later, near a second in a hidden browser.
    // Measuring before that measures the waiting room.
    const waiting = () => doc.querySelector('[hidden][id^="S:"], template[id^="B:"]');
    const heading = () => [...doc.querySelectorAll("h1,h2,[role=heading]")].some((h) => h.getBoundingClientRect().height > 1);
    for (let i = 0; i < 100 && (waiting() || !heading()); i++) await sleep(50);
    if (waiting() || !heading()) notReady.add(route);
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

  async function framed(route, width) {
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
    if (win) {
      await settle(win, route);
      measure(win, route, width);
      pages++;
    } else refused.add(route);
    frame.remove();
    state.done++;
  }

  if (!routes) {
    const undo = await settle(window, location.pathname);
    measure(window, location.pathname, document.documentElement.clientWidth);
    undo();
    pages = 1;
    state.done = 1;
  } else {
    // A page's widths side by side: most of the time is waiting for it to load.
    for (const route of routes) await Promise.all(widths.map((width) => framed(route, width)));
  }
  const findings = [...found.values()]
    .map((f) => ({ ...f, widths: [...f.widths].sort((a, b) => a - b), routes: f.routes.size > 6 ? [...[...f.routes].slice(0, 5), `and ${f.routes.size - 5} more`] : [...f.routes] }))
    .sort((a, b) => a.kind.localeCompare(b.kind));
  state.result = {
    pages,
    refused: [...refused],
    notReady: [...notReady],
    ...(hidden ? { hidden: "the browser was not on screen: content a page adds only on scroll was not measured" } : {}),
    total: findings.length,
    findings: findings.slice(0, limit),
  };
  return state.result;
}
