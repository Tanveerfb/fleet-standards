// The two scripts that run inside a page, as far as Node can test them, and who gets them.
// What they measure is checked in a browser, by hand: docs/maintainer.md, *The page scripts*.
// Alone: node tests/parts/browser-scripts.mjs

import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { S, check, finish, project, read, run, section } from "../lib.mjs";

section("Page scripts (layout-pass.js, page-words.js)");
for (const [file, fn] of [["layout-pass.js", "layoutPass"], ["page-words.js", "pageWords"]]) {
  const text = read(`standards/scripts/${file}`);
  let made = null;
  try {
    made = new Function(`${text}; return ${fn}`)();
  } catch {}
  check(`${file} parses, and defines ${fn}`, typeof made === "function");
  // Loaded with a <script> tag, it must leave the function on the page and do nothing else.
  const rest = text.replace(/^\/\/.*$/gm, "").trim();
  check(`${file} is one function and nothing that runs by itself`, rest.startsWith(`async function ${fn}(`) && rest.endsWith("}"));
}

section("Skills copied by the Rules line (copy-skills-to-project.mjs)");
{
  const script = join(S, "scripts", "copy-skills-to-project.mjs");
  const version = "**Version:** 1.0.0\n";
  const make = (name, line) => {
    const dir = project(name, { "project-rules.md": version, "CLAUDE.md": `- **Rules**: ${line}\n` });
    run("node", [script, dir]);
    return dir;
  };
  const has = (dir, skill) => existsSync(join(dir, ".claude", "skills", skill, "SKILL.md"));
  const ran = (dir, file) => existsSync(join(dir, ".claude", "fleet", "scripts", file));
  const web = make("web", "app, ui, node, web · Options: no-client");
  check("a web project gets layout-pass and its script, not client-review", has(web, "layout-pass") && ran(web, "layout-pass.js") && !has(web, "client-review") && !ran(web, "page-words.js"));
  const docs = make("docs", "non-application, ui · Options: client");
  check("a client project with no site gets client-review, not layout-pass", has(docs, "client-review") && ran(docs, "page-words.js") && !has(docs, "layout-pass"));
  writeFileSync(join(docs, "CLAUDE.md"), "- **Rules**: non-application, ui · Options: no-client\n");
  const after = run("node", [script, docs, "--check"]).stdout.replaceAll("\\", "/");
  check("the option dropped: the skill and its script are listed as stale", after.includes("- stale   .claude/skills/client-review/SKILL.md") && after.includes("- stale   .claude/fleet/scripts/page-words.js"), after);
}

finish();
