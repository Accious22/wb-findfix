#!/usr/bin/env node
/**
 * Assign every FF-XX issue to the member(s) of its Owner role, using scripts/github/team.json.
 * Members must already be repository collaborators (invitation accepted); GitHub silently
 * ignores assignees without access to a private repository, so this script reports them.
 *
 * Usage: node scripts/github/assign-issues.mjs [--repo owner/name]
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const GH = process.env.GH_PATH ||
  (process.platform === "win32" && existsSync("C:\\Program Files\\GitHub CLI\\gh.exe")
    ? "C:\\Program Files\\GitHub CLI\\gh.exe" : "gh");
const gh = (args, input) => {
  const r = spawnSync(GH, args, { input, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error((r.stderr || r.stdout).trim());
  return r.stdout;
};

const argv = process.argv.slice(2);
const team = JSON.parse(readFileSync(join(HERE, "team.json"), "utf8"));
const { issues } = JSON.parse(readFileSync(join(HERE, "issues.json"), "utf8"));
const me = JSON.parse(gh(["api", "user"])).login;
const REPO = argv.includes("--repo") ? argv[argv.indexOf("--repo") + 1] : `${me}/wb-findfix`;

// Who can be assigned right now?
const assignable = new Set();
for (const [role, user] of Object.entries(team)) {
  if (role.startsWith("_") || !user) continue;
  const r = spawnSync(GH, ["api", `repos/${REPO}/assignees/${user}`], { encoding: "utf8" });
  if (r.status === 0) assignable.add(user.toLowerCase());
  else console.log(`! ${user} (${role}) cannot be assigned yet: invite them and have them accept.`);
}

const byKey = Object.fromEntries(issues.map((i) => [i.key, i]));
const existing = gh(["api", "--paginate", `repos/${REPO}/issues?state=all&per_page=100`,
  "--jq", ".[] | select(.pull_request == null) | [.number, .title, ([.assignees[].login] | join(\",\"))] | @tsv"])
  .split("\n").filter(Boolean).map((l) => l.split("\t"));

let changed = 0;
for (const [number, title, current] of existing) {
  const key = title.match(/^(FF-\d{2}):/)?.[1];
  if (!key || !byKey[key]) continue;
  const have = new Set(current.split(",").filter(Boolean).map((s) => s.toLowerCase()));
  const want = byKey[key].owner.split(" and ").map((r) => team[r.trim()])
    .filter((u) => u && assignable.has(u.toLowerCase()) && !have.has(u.toLowerCase()));
  if (!want.length) continue;
  gh(["api", "-X", "POST", `repos/${REPO}/issues/${number}/assignees`, "--input", "-"],
    JSON.stringify({ assignees: want }));
  console.log(`#${number} ${key} → ${want.join(", ")}  (${byKey[key].owner})`);
  changed++;
}
console.log(`\nAssigned ${changed} issue(s).`);
