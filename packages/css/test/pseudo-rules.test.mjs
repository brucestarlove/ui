// A browser drops a whole rule when ONE selector in its list is one it doesn't know. `::checkmark`
// is new (Chrome 134, Safari 27; Firefox has none yet), so a list that joins it to a valid selector
// loses the valid one there: a current row that is also disabled stopped dimming its check mark.
// A real browser that supports `::checkmark` can't see this (both test engines do), so the rule is
// checked on the CSS itself: every rule that names `::checkmark` names it in every selector, so the
// rule stands alone.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const src = join(dirname(dirname(fileURLToPath(import.meta.url))), "src");

/** Every style rule's selector text (at any @media / @supports depth), comments and strings aside. */
export function rulePreludes(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');
  const preludes = [];
  let start = 0;
  let paren = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "(" || c === "[") paren++;
    else if (c === ")" || c === "]") paren--;
    else if (paren === 0 && c === "{") {
      const prelude = text.slice(start, i).trim();
      // A block that holds declarations or rules; at-rules are walked into, not listed.
      if (!prelude.startsWith("@")) preludes.push(prelude);
      start = i + 1;
    } else if (paren === 0 && (c === "}" || c === ";")) start = i + 1;
  }
  return preludes;
}

/** The selectors of a list, split at the commas that aren't inside (), [] */
export function splitSelectors(list) {
  const out = [];
  let paren = 0;
  let from = 0;
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (c === "(" || c === "[") paren++;
    else if (c === ")" || c === "]") paren--;
    else if (c === "," && paren === 0) { out.push(list.slice(from, i).trim()); from = i + 1; }
  }
  out.push(list.slice(from).trim());
  return out;
}

/** The lists that join `::checkmark` with a selector that lacks it. */
export const mixedCheckmarkLists = (css) =>
  rulePreludes(css).filter((p) => {
    const sels = splitSelectors(p);
    return sels.some((s) => s.includes("::checkmark")) && sels.some((s) => !s.includes("::checkmark"));
  });

function cssFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? cssFiles(path) : name.endsWith(".css") ? [path] : [];
  });
}

test("the parser finds a list that joins ::checkmark to a valid selector, and stands a lone one", () => {
  const mixed = "a:hover, b option:checked::checkmark { opacity: 1 }";
  assert.deepEqual(mixedCheckmarkLists(mixed), ["a:hover, b option:checked::checkmark"]);
  assert.deepEqual(mixedCheckmarkLists("@supports (x: y) { :where(s:not([a], [b]) option)::checkmark { opacity: 1 } }"), []);
  // Two ::checkmark selectors are one kind of selector: the rule stands or falls together.
  assert.deepEqual(mixedCheckmarkLists("a::checkmark, b::checkmark { opacity: 1 }"), []);
});

test("::checkmark stands in a rule of its own, in every stylesheet", () => {
  const files = cssFiles(src);
  let withCheckmark = 0;
  for (const file of files) {
    const css = readFileSync(file, "utf8");
    withCheckmark += rulePreludes(css).filter((p) => p.includes("::checkmark")).length;
    assert.deepEqual(mixedCheckmarkLists(css), [], `${relative(src, file)}: a selector list names ::checkmark beside a selector that lacks it`);
  }
  assert.ok(withCheckmark >= 2, "the select's check column and its dimmed form are styled (the scan found them)");
});
