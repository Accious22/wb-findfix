#!/usr/bin/env node
/**
 * FindFIX GitHub setup (implements "FindFIX Kanban Setup" sections 1-10 and issue FF-01).
 *
 * Creates or updates, idempotently:
 *   - the repository (dev branch, dev as default branch, branch protection, collaborators)
 *   - labels and the Sprint 0 to Sprint 8 milestones
 *   - the "FindFIX Sprint Board" GitHub Project (Board layout) with Status columns,
 *     custom fields, and views
 *   - the 84 issues FF-01 to FF-84 from scripts/github/issues.json, added to the board
 *     with every field set and Status = Backlog
 *
 * Requirements: GitHub CLI logged in with the project scope:
 *   gh auth login --scopes "repo,project,read:org"
 *
 * Usage:
 *   node scripts/github/setup-project.mjs --start 2026-12-07 [options]
 *
 * Options:
 *   --start YYYY-MM-DD   First day of Week 1 / Sprint 0 (required)
 *   --owner LOGIN        User or organization that owns the repo and project (default: you)
 *   --repo NAME          Repository name (default: wb-findfix)
 *   --public             Create the repository as public (default: private)
 *   --ready-sprint N     Put sprint N's issues in Ready instead of Backlog (e.g. 0)
 *   --skip-issues        Set up repo and board only
 *   --dry-run            Print what would happen without changing anything
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECT_TITLE = "FindFIX Sprint Board";

// ---------- arguments ----------
const argv = process.argv.slice(2);
const flag = (n) => argv.includes(`--${n}`);
const opt = (n, d) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : d);
const START = opt("start");
const DRY = flag("dry-run");
const REPO_NAME = opt("repo", "wb-findfix");
const READY_SPRINT = opt("ready-sprint");
if (!START || !/^\d{4}-\d{2}-\d{2}$/.test(START)) {
  console.error("Missing --start YYYY-MM-DD (first day of Week 1). See the header of this file.");
  process.exit(1);
}

// ---------- gh helpers ----------
const GH = process.env.GH_PATH ||
  (process.platform === "win32" && existsSync("C:\\Program Files\\GitHub CLI\\gh.exe")
    ? "C:\\Program Files\\GitHub CLI\\gh.exe" : "gh");

function gh(args, input) {
  const r = spawnSync(GH, args, { input, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw r.error;
  if (r.status !== 0) {
    const err = new Error(`gh ${args.slice(0, 3).join(" ")} failed: ${(r.stderr || r.stdout).trim()}`);
    err.stderr = r.stderr + r.stdout;
    throw err;
  }
  return r.stdout;
}
const rest = (method, path, body) =>
  JSON.parse(gh(["api", "-X", method, path, ...(body ? ["--input", "-"] : [])],
    body ? JSON.stringify(body) : undefined) || "null");
function graphql(query, variables = {}) {
  const res = JSON.parse(gh(["api", "graphql", "--input", "-"], JSON.stringify({ query, variables })));
  if (res.errors) throw new Error(res.errors.map((e) => e.message).join("; "));
  return res.data;
}
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const log = (s) => console.log(s);
const warn = (s) => console.log(`  ! ${s}`);
function step(label, fn) {
  log(`\n== ${label}`);
  if (DRY) return log("  (dry run, skipped)");
  return fn();
}
function tryStep(label, fn) {
  try { return fn(); } catch (e) { warn(`${label}: ${e.message.split("\n")[0]}`); }
}

// ---------- dates ----------
const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const sprintStart = (n) => addDays(START, 14 * n);
const sprintEnd = (n) => addDays(START, 14 * n + 13);

// ---------- static configuration (from FindFIX Kanban Setup) ----------
const data = JSON.parse(readFileSync(join(HERE, "issues.json"), "utf8"));
const team = JSON.parse(readFileSync(join(HERE, "team.json"), "utf8"));

const STATUS = [
  ["Backlog", "GRAY", "Planned in a later sprint"],
  ["Ready", "BLUE", "In the current sprint and ready to be picked up"],
  ["In Progress", "YELLOW", "Actively being worked on (maximum 2 per member)"],
  ["In Review", "PURPLE", "Pull request open, waiting for a teammate review (within 1 day)"],
  ["Testing", "ORANGE", "Merged into dev, acceptance checklist being verified"],
  ["Done", "GREEN", "All acceptance criteria met and merged"],
];
const PRIORITY = { M: "M (Must)", S: "S (Should)", C: "C (Could)" };
const SELECT_FIELDS = {
  Week: Array.from({ length: 18 }, (_, i) => [`Week ${i + 1}`, "GRAY", `Sprint ${Math.floor(i / 2)}`]),
  Period: [["Prelim", "BLUE", "Weeks 1-6"], ["Midterm", "GREEN", "Weeks 7-10"],
    ["Pre-Final", "ORANGE", "Weeks 11-14"], ["Final", "RED", "Weeks 15-18"]],
  "Owner role": [["PM", "PURPLE", "Project Manager"], ["FE Lead", "BLUE", "Frontend Lead"],
    ["BE Lead", "GREEN", "Backend / Database Lead"], ["Support Dev", "ORANGE", "Support Developer (Full-Stack)"]],
  Track: [["UI", "BLUE", ""], ["Backend", "GREEN", ""], ["Database", "YELLOW", ""],
    ["Docs and Testing", "GRAY", ""]],
  Priority: [[PRIORITY.M, "RED", "Must"], [PRIORITY.S, "YELLOW", "Should"], [PRIORITY.C, "GRAY", "Could"]],
};
const LABELS = [
  ["frontend", "1d76db", "UI screens and components"],
  ["backend", "0e8a16", "API routes, server logic, scheduled jobs"],
  ["database", "fbca04", "Tables, RLS, migrations, seed data"],
  ["docs", "c5def5", "Documentation, diagrams, reports"],
  ["testing", "bfd4f2", "Test cases, UAT, regression"],
  ["bug", "d73a4a", "Defects found in testing"],
  ["priority: M", "b60205", "MoSCoW: Must"],
  ["priority: S", "d93f0b", "MoSCoW: Should"],
  ["priority: C", "c2e0c6", "MoSCoW: Could"],
  ["blocked", "000000", "Waiting on another issue"],
  ["release", "5319e7", "Release pull request dev → main (Project Manager)"],
  ["uat", "006b75", "User acceptance testing feedback"],
];
const TRACK_FIELD = { UI: "UI", Backend: "Backend", Database: "Database", Docs: "Docs and Testing",
  "Docs and Testing": "Docs and Testing", "UI and Backend": "UI" };
const TRACK_LABELS = { UI: ["frontend"], Backend: ["backend"], Database: ["database"], Docs: ["docs"],
  "Docs and Testing": ["docs", "testing"], "UI and Backend": ["frontend", "backend"] };
const ownerRoles = (owner) => owner.split(" and ").map((s) => s.trim());

// ---------- 0. identity ----------
log("Checking GitHub CLI login...");
const me = JSON.parse(gh(["api", "user"])).login;
const OWNER = opt("owner", me);
const REPO = `${OWNER}/${REPO_NAME}`;
if (!team.PM) team.PM = me; // the person running this script is the Project Manager
const auth = spawnSync(GH, ["auth", "status"], { encoding: "utf8" });
const scopes = `${auth.stdout}${auth.stderr}`;
if (!/project/.test(scopes)) {
  console.error('Your gh token lacks the "project" scope. Run: gh auth refresh -s project');
  process.exit(1);
}
log(`Logged in as ${me}. Target: ${REPO}, project "${PROJECT_TITLE}", Week 1 starts ${START}.`);

// ---------- 1. repository ----------
step("1. Repository", () => {
  let repo = tryStep("lookup", () => rest("GET", `repos/${REPO}`));
  if (!repo) {
    log(`  creating ${REPO}`);
    gh(["repo", "create", REPO, flag("public") ? "--public" : "--private",
      "--description", "FindFIX: Verified On-Demand Home and Tech Repair Concierge"]);
    repo = rest("GET", `repos/${REPO}`);
  }
  const main = tryStep("main branch", () => rest("GET", `repos/${REPO}/git/ref/heads/main`));
  if (!main) return warn("main has no commits yet. Push the code first, then re-run.");
  if (!tryStep("dev lookup", () => rest("GET", `repos/${REPO}/git/ref/heads/dev`))) {
    rest("POST", `repos/${REPO}/git/refs`, { ref: "refs/heads/dev", sha: main.object.sha });
    log("  created branch dev from main");
  }
  // Squash merges for feature PRs into dev; merge commits for dev → main releases.
  rest("PATCH", `repos/${REPO}`, { default_branch: "dev", delete_branch_on_merge: true,
    has_projects: true, has_issues: true, allow_squash_merge: true, allow_merge_commit: true,
    allow_rebase_merge: false, squash_merge_commit_title: "PR_TITLE" });
  log("  default branch set to dev");
  for (const b of ["main", "dev"]) {
    // See docs/pm/repository-settings.md. enforce_admins is off so the repo admin (PM) can
    // bypass in an emergency; everyone else must go through a reviewed PR with green CI.
    const ok = tryStep(`protect ${b}`, () => rest("PUT", `repos/${REPO}/branches/${b}/protection`, {
      required_status_checks: { strict: true, contexts: ["check"] },
      enforce_admins: false, restrictions: null,
      required_pull_request_reviews: { required_approving_review_count: 1, dismiss_stale_reviews: true,
        require_code_owner_reviews: false },
      allow_force_pushes: false, allow_deletions: false, required_conversation_resolution: true,
    }));
    if (ok) log(`  protected ${b}: PR + 1 approval + CI "check", no direct or force pushes`);
    else warn(`Branch protection for ${b} needs a public repo or GitHub Pro/Team for private repos.`);
  }
  for (const [role, user] of Object.entries(team)) {
    if (role.startsWith("_") || !user || user.toLowerCase() === me.toLowerCase()) continue;
    tryStep(`invite ${user}`, () => rest("PUT", `repos/${REPO}/collaborators/${user}`, { permission: "push" }));
    log(`  invited ${user} (${role})`);
  }
});

// ---------- 5. labels ----------
step("5. Labels", () => {
  for (const [name, color, description] of LABELS) {
    gh(["label", "create", name, "--repo", REPO, "--color", color, "--description", description, "--force"]);
  }
  log(`  ${LABELS.length} labels ready`);
});

// ---------- 6. milestones ----------
const milestones = {};
step("6. Milestones", () => {
  const existing = JSON.parse(gh(["api", `repos/${REPO}/milestones?state=all&per_page=100`]));
  for (let n = 0; n <= 8; n++) {
    const title = `Sprint ${n}`;
    const s = data.sprints[n];
    const body = { title, due_on: `${sprintEnd(n)}T23:59:59Z`,
      description: `${s.title}. Goal: ${s.goal} (${sprintStart(n)} to ${sprintEnd(n)})` };
    const found = existing.find((m) => m.title === title);
    milestones[n] = found ? rest("PATCH", `repos/${REPO}/milestones/${found.number}`, body).number
      : rest("POST", `repos/${REPO}/milestones`, body).number;
  }
  log("  Sprint 0 to Sprint 8 ready");
});

// ---------- 2. project ----------
let project; // { id, number }
step("2. Project", () => {
  const list = JSON.parse(gh(["project", "list", "--owner", OWNER, "--format", "json", "--limit", "100"]));
  project = list.projects.find((p) => p.title === PROJECT_TITLE);
  if (!project) {
    project = JSON.parse(gh(["project", "create", "--owner", OWNER, "--title", PROJECT_TITLE, "--format", "json"]));
    log(`  created project #${project.number}`);
  } else log(`  found project #${project.number}`);
  tryStep("link repo", () => gh(["project", "link", String(project.number), "--owner", OWNER, "--repo", REPO]));
  tryStep("description", () => graphql(`mutation($id:ID!,$d:String!,$r:String!){updateProjectV2(input:{projectId:$id,shortDescription:$d,readme:$r}){projectV2{id}}}`,
    { id: project.id, d: "FindFIX sprint board: FF-01 to FF-84, Sprints 0-8 (Weeks 1-18)",
      r: "Workflow: Backlog → Ready → In Progress → In Review → Testing → Done.\n\nSee docs/kanban-setup.md and docs/developer-guide.md in the repository." }));
});

const FIELDS_QUERY = `query($id:ID!){node(id:$id){... on ProjectV2{
  fields(first:50){nodes{
    ... on ProjectV2FieldCommon{id name dataType}
    ... on ProjectV2SingleSelectField{options{id name}}
    ... on ProjectV2IterationField{configuration{iterations{id title startDate}}}}}
  views(first:30){nodes{id name number layout}}}}}`;
const loadProject = () => graphql(FIELDS_QUERY, { id: project.id }).node;
const opts = (list) => list.map(([name, color, description]) => ({ name, color, description }));

// ---------- 3 & 4. status columns and custom fields ----------
let fields = {};
step("3-4. Status columns and custom fields", () => {
  let p = loadProject();
  const byName = (n) => p.fields.nodes.find((f) => f.name === n);
  const status = byName("Status");
  const names = status.options.map((o) => o.name).join("|");
  if (names !== STATUS.map((s) => s[0]).join("|")) {
    graphql(`mutation($f:ID!,$o:[ProjectV2SingleSelectFieldOptionInput!]){updateProjectV2Field(input:{fieldId:$f,singleSelectOptions:$o}){clientMutationId}}`,
      { f: status.id, o: opts(STATUS) });
    log("  Status columns: " + STATUS.map((s) => s[0]).join(" → "));
  }
  if (!byName("Sprint")) {
    const iterations = Array.from({ length: 9 }, (_, n) => ({ title: `Sprint ${n}`, startDate: sprintStart(n), duration: 14 }));
    graphql(`mutation($p:ID!,$c:ProjectV2IterationFieldConfigurationInput){createProjectV2Field(input:{projectId:$p,dataType:ITERATION,name:"Sprint",iterationConfiguration:$c}){clientMutationId}}`,
      { p: project.id, c: { startDate: START, duration: 14, iterations } });
    log("  Sprint iteration field: Sprint 0 to Sprint 8 (2 weeks each)");
  }
  for (const [name, options] of Object.entries(SELECT_FIELDS)) {
    if (byName(name)) continue;
    graphql(`mutation($p:ID!,$n:String!,$o:[ProjectV2SingleSelectFieldOptionInput!]){createProjectV2Field(input:{projectId:$p,dataType:SINGLE_SELECT,name:$n,singleSelectOptions:$o}){clientMutationId}}`,
      { p: project.id, n: name, o: opts(options) });
    log(`  ${name} field`);
  }
  for (const [name, type] of [["Requirement ID", "TEXT"], ["Estimate", "NUMBER"]]) {
    if (byName(name)) continue;
    graphql(`mutation($p:ID!,$n:String!){createProjectV2Field(input:{projectId:$p,dataType:${type},name:$n}){clientMutationId}}`,
      { p: project.id, n: name });
    log(`  ${name} field`);
  }
  p = loadProject();
  for (const f of p.fields.nodes) if (f.name) fields[f.name] = f;
});

// ---------- 8. views ----------
const manual = [];
step("8. Views", () => {
  const VIEWS = [
    ["Sprint Board", "BOARD_LAYOUT", "sprint:@current", "Column by Status (default)"],
    ["Backlog", "TABLE_LAYOUT", "", 'Group by: Sprint; Sort by: Week'],
    ["My Items", "TABLE_LAYOUT", "assignee:@me", ""],
    ["By Owner", "BOARD_LAYOUT", "sprint:@current", 'Column by: "Owner role"'],
    ["Roadmap", "ROADMAP_LAYOUT", "", 'Group by: Period; Date fields: Sprint'],
    ["Priority", "TABLE_LAYOUT", `priority:"${PRIORITY.M}"`, "Group by: Priority"],
    // Project Manager views
    ["PM Tasks", "TABLE_LAYOUT", 'owner-role:PM', "Group by: Sprint; Sort by: Week"],
    ["Review Queue", "TABLE_LAYOUT", 'status:"In Review"', "Show fields: Assignees, Linked pull requests, Reviewers"],
    ["Testing Queue", "TABLE_LAYOUT", "status:Testing", "Sort by: Week"],
    ["Blocked", "TABLE_LAYOUT", "label:blocked -status:Done", ""],
  ];
  let views = loadProject().views.nodes;
  for (const [name, layout, filter, note] of VIEWS) {
    let v = views.find((x) => x.name === name);
    if (!v && name === "Sprint Board") v = views.find((x) => /^View \d+$/.test(x.name)); // reuse default view
    tryStep(`view ${name}`, () => {
      if (!v) {
        v = graphql(`mutation($p:ID!,$n:String!){createProjectV2View(input:{projectId:$p,name:$n,layout:${layout}}){projectV2View{id name number}}}`,
          { p: project.id, n: name }).createProjectV2View.projectV2View;
      }
      graphql(`mutation($v:ID!,$n:String!,$f:String){updateProjectV2View(input:{viewId:$v,name:$n,layout:${layout},filter:$f}){clientMutationId}}`,
        { v: v.id, n: name, f: filter });
      log(`  ${name} (${layout.replace("_LAYOUT", "").toLowerCase()}${filter ? `, filter ${filter}` : ""})`);
    });
    if (note && !note.includes("default")) manual.push(`View "${name}": ${note}`);
  }
});

// ---------- 10. issues ----------
function issueBody(i, keyToNumber = {}) {
  const deps = i.dependsOn === "None" ? "None"
    : i.dependsOn.replace(/FF-\d{2}/g, (k) => (keyToNumber[k] ? `${k} (#${keyToNumber[k]})` : k));
  return [
    "## Goal", i.goal, "",
    "## Acceptance criteria", ...i.criteria.map((c) => `- [ ] ${c}`), "",
    "## References", i.references, "",
    "## Depends on", deps, "",
    `**Owner:** ${i.owner}`,
    `**Planned:** Week ${i.week} (Sprint ${i.sprint}, ${i.period})`,
    `**Branch:** \`${i.branch}\`, pull request into \`dev\`, reviewed by a teammate.`,
    `**Priority:** ${PRIORITY[i.priority]} · **Estimate:** ${i.estimate} points`,
  ].join("\n");
}

if (!flag("skip-issues")) step(`10. Issues (${data.issues.length})`, () => {
  const existing = gh(["api", "--paginate", `repos/${REPO}/issues?state=all&per_page=100`,
    "--jq", ".[] | select(.pull_request == null) | [.number, .title] | @tsv"])
    .split("\n").filter(Boolean).map((l) => l.split("\t"));
  const keyToNumber = {};
  for (const [num, title] of existing) {
    const m = title.match(/^(FF-\d{2}):/);
    if (m) keyToNumber[m[1]] = Number(num);
  }
  const opt = (field, name) => {
    const o = fields[field].options.find((x) => x.name === name);
    if (!o) throw new Error(`No option "${name}" in field ${field}`);
    return o.id;
  };
  const iteration = (n) => fields.Sprint.configuration.iterations.find((x) => x.title === `Sprint ${n}`)?.id;
  const created = [];

  for (const i of data.issues) {
    if (keyToNumber[i.key]) { log(`  ${i.key} exists as #${keyToNumber[i.key]}, skipped`); continue; }
    const assignees = ownerRoles(i.owner).map((r) => team[r]).filter(Boolean);
    const issue = rest("POST", `repos/${REPO}/issues`, {
      title: `${i.key}: ${i.title}`,
      body: issueBody(i, keyToNumber),
      labels: [...TRACK_LABELS[i.track], `priority: ${i.priority}`],
      milestone: milestones[i.sprint],
      ...(assignees.length ? { assignees } : {}),
    });
    keyToNumber[i.key] = issue.number;
    created.push(i);

    const itemId = graphql(`mutation($p:ID!,$c:ID!){addProjectV2ItemById(input:{projectId:$p,contentId:$c}){item{id}}}`,
      { p: project.id, c: issue.node_id }).addProjectV2ItemById.item.id;

    const status = READY_SPRINT !== undefined && Number(READY_SPRINT) === i.sprint ? "Ready" : "Backlog";
    const values = [
      ["Status", { singleSelectOptionId: opt("Status", status) }],
      ["Sprint", { iterationId: iteration(i.sprint) }],
      ["Week", { singleSelectOptionId: opt("Week", `Week ${i.week}`) }],
      ["Period", { singleSelectOptionId: opt("Period", i.period) }],
      ["Owner role", { singleSelectOptionId: opt("Owner role", ownerRoles(i.owner)[0]) }],
      ["Track", { singleSelectOptionId: opt("Track", TRACK_FIELD[i.track]) }],
      ["Priority", { singleSelectOptionId: opt("Priority", PRIORITY[i.priority]) }],
      ["Estimate", { number: i.estimate }],
      ...(i.requirementIds ? [["Requirement ID", { text: i.requirementIds }]] : []),
    ];
    // One request sets every field: aliased mutations u0..uN.
    const mutation = "mutation($p:ID!,$i:ID!," + values.map((_, k) => `$f${k}:ID!,$v${k}:ProjectV2FieldValue!`).join(",") + "){" +
      values.map((_, k) => `u${k}:updateProjectV2ItemFieldValue(input:{projectId:$p,itemId:$i,fieldId:$f${k},value:$v${k}}){clientMutationId}`).join(" ") + "}";
    const vars = { p: project.id, i: itemId };
    values.forEach(([f, v], k) => { vars[`f${k}`] = fields[f].id; vars[`v${k}`] = v; });
    graphql(mutation, vars);
    log(`  #${issue.number} ${i.key}: ${i.title}  [${status}, Sprint ${i.sprint}, Week ${i.week}]`);
    sleep(1000); // stay under GitHub's content-creation rate limit
  }

  // Second pass: link forward dependencies (e.g. FF-10 depends on FF-11) now that numbers exist.
  for (const i of created) {
    if (i.dependsOn === "None") continue;
    rest("PATCH", `repos/${REPO}/issues/${keyToNumber[i.key]}`, { body: issueBody(i, keyToNumber) });
  }
  if (created.length) log(`  linked dependencies on ${created.filter((i) => i.dependsOn !== "None").length} issues`);
});

// ---------- 9. what the API cannot do ----------
log(`\n== Done. Board: https://github.com/${OWNER.includes("/") ? OWNER : (OWNER === me ? `users/${me}` : `orgs/${OWNER}`)}/projects/${project?.number ?? "?"}`);
log("\nFinish these in the browser (the GitHub API does not expose them):");
[
  ...manual,
  "Project → ⋯ → Workflows: Item added → Status Backlog; Pull request linked to issue → In Review;",
  "  Pull request merged → Testing; Item closed → Done; Auto-archive Done items older than 14 days.",
  "Project → ⋯ → Settings → Manage access: invite the team; keep visibility Private.",
].forEach((s) => log(`  - ${s}`));
