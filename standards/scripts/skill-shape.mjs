// Does a SKILL.md load, and can a person set it off? One reader for the fleet's own skills
// (tests/run.mjs), a project's (skill-index.mjs), and a skill checkpoint has just written.

/** Codex skips a skill whose description is over 1,024 characters, silently. */
export const DESCRIPTION_BUDGET = 800;

/** { name, description, plain, error } from a SKILL.md's frontmatter. */
export function frontmatter(source) {
  // A Windows checkout with autocrlf has CRLF in the working tree; the frontmatter is the same.
  const text = (source ?? "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const front = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text)?.[1];
  if (front === undefined) return { name: null, description: "", plain: false, error: "no frontmatter block" };
  const name = /^name:\s*(.+)$/m.exec(front)?.[1]?.trim().replace(/^(["'])(.*)\1$/, "$2") ?? null;
  const raw = /^description:[ \t]*(.*(?:\n[ \t]+.*)*)/m.exec(front)?.[1] ?? "";
  const first = raw.split("\n")[0].trim();
  if (/^[>|][+-]?$/.test(first)) {
    // A block value: its indented lines, joined.
    return { name, description: raw.split("\n").slice(1).map((l) => l.trim()).join(" ").trim(), plain: false, error: null };
  }
  const joined = raw.split("\n").map((l) => l.trim()).join(" ").trim();
  const quoted = /^"((?:[^"\\]|\\.)*)"$/.exec(joined) ?? /^'((?:[^']|'')*)'$/.exec(joined);
  if (quoted) return { name, description: quoted[1].replace(/\\"/g, '"').replace(/''/g, "'"), plain: false, error: null };
  // An unquoted YAML value starts a comment at " #": everything after it is gone from the list
  // a session sees (seen in Claude Code 2.1.322, 2026-12-26).
  const comment = / #/.exec(joined);
  // It also cannot hold ": " or start with a quote or an indicator. Claude Code reads such a
  // value now, but once loaded the skill with empty metadata, silently (checkpoint and relay
  // shipped that way until v3.9.0), and another agent's parser may still.
  const unsafe = /: |:$/.exec(joined)?.[0] ?? /^["'`@%&*!|>{[]/.exec(joined)?.[0];
  return {
    name,
    description: comment ? joined.slice(0, comment.index) : joined,
    plain: true,
    error: comment ? `an unquoted " #" cuts the description off after ${comment.index} characters: quote it or reword it` : null,
    unportable: unsafe ? `holds ${JSON.stringify(unsafe)} unquoted, which strict YAML refuses` : null,
  };
}

/**
 * The phrases a person would say: what the description quotes, but not a word it quotes to
 * explain (`"MAX" means …`, `"git" = commit`) or to rule out (`"git CPR" alone does not …`).
 */
export const triggers = (description) =>
  [...(description ?? "").matchAll(/["“]([^"”“]{2,80})["”](?!\s*=|\s+(?:means|alone|also|does|doesn't|brings|stands|refers)\b)/g)].map((m) => m[1].trim().replace(/[.,;]$/, ""));

/**
 * Shape faults of one skill, as [flag, detail]; empty when it loads and can be set off.
 * `strict` adds what only another agent's parser would refuse: the fleet's own skills run
 * everywhere (§TOOLS), a project's run in Claude Code first.
 */
export function shapeProblems(folder, source, { strict = false } = {}) {
  const { name, description, error, unportable } = frontmatter(source);
  const found = [];
  if (strict && unportable) found.push(["does not load everywhere", `the description ${unportable}`]);
  if (error) found.push(["does not load whole", error]);
  if (name !== folder) found.push(["does not load", `its name is "${name ?? "missing"}", its folder "${folder}"`]);
  if (!description) found.push(["no trigger words", "no description"]);
  else {
    if (description.length > DESCRIPTION_BUDGET) found.push(["does not load", `description of ${description.length} characters, over ${DESCRIPTION_BUDGET}: Codex drops a skill past 1,024`]);
    if (!triggers(description).length) found.push(["no trigger words", "the description quotes no phrase a person would say"]);
  }
  return found;
}
