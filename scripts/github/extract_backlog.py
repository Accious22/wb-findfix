"""Convert "FindFIX Sprint Backlog.docx" into scripts/github/issues.json.

Usage:
    python scripts/github/extract_backlog.py "docs/source/FindFIX Sprint Backlog.docx"

Only needed when the backlog document changes. The setup script reads issues.json.
"""
import json
import re
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"

PERIOD_BY_SPRINT = {0: "Prelim", 1: "Prelim", 2: "Prelim", 3: "Midterm", 4: "Midterm",
                    5: "Pre-Final", 6: "Pre-Final", 7: "Final", 8: "Final"}
META_RE = re.compile(
    r"^Week: (?P<week>\d+) \| Sprint: (?P<sprint>\d+) \| Owner: (?P<owner>[^|]+?) \| "
    r"Track: (?P<track>[^|]+?) \| Priority: (?P<priority>[MSC]) \| Est: (?P<est>\d+)$")
TITLE_RE = re.compile(r"^(FF-\d{2}): (.+)$")
REQ_RE = re.compile(r"\b(?:REQ-[A-Z]+-\d+|SEC-\d+(?: to \d+)?|PER-\d+|USE-\d+|REL-\d+|BR-\d+|ETH-\d+)\b")


def paragraphs(docx: Path):
    root = ET.fromstring(zipfile.ZipFile(docx).read("word/document.xml"))
    for p in root.find(W + "body").iter(W + "p"):
        style = p.find(f"{W}pPr/{W}pStyle")
        text = "".join(t.text or "" for t in p.iter(W + "t")).strip()
        if text:
            yield (style.get(W + "val") if style is not None else ""), text


def slug(title: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    return "-".join(s.split("-")[:5])


def main(src: str) -> None:
    issues, cur, sprint_goals = [], None, {}
    current_sprint = None
    for style, text in paragraphs(Path(src)):
        if style == "Heading2" and text.startswith("Sprint "):
            current_sprint = int(text.split()[1])
            sprint_goals[current_sprint] = {"title": text, "goal": ""}
        elif text.startswith("Period:") and current_sprint is not None:
            sprint_goals[current_sprint]["goal"] = text.split("Sprint goal:", 1)[-1].strip()
        elif style == "Heading3" and TITLE_RE.match(text):
            key, title = TITLE_RE.match(text).groups()
            cur = {"key": key, "title": title, "criteria": []}
            issues.append(cur)
        elif cur is None:
            continue
        elif META_RE.match(text):
            m = META_RE.match(text).groupdict()
            cur.update(week=int(m["week"]), sprint=int(m["sprint"]), owner=m["owner"].strip(),
                       track=m["track"].strip(), priority=m["priority"], estimate=int(m["est"]),
                       period=PERIOD_BY_SPRINT[int(m["sprint"])])
        elif text.startswith("Goal:"):
            cur["goal"] = text[len("Goal:"):].strip()
        elif text.startswith("☐"):
            cur["criteria"].append(text.lstrip("☐").strip())
        elif text.startswith("References:"):
            refs, _, deps = text[len("References:"):].partition("| Depends on:")
            cur["references"] = refs.strip()
            cur["dependsOn"] = deps.strip() or "None"
            cur["requirementIds"] = ", ".join(dict.fromkeys(REQ_RE.findall(refs)))
            prefix = "docs" if cur["track"].startswith("Docs") else "feature"
            cur["branch"] = f"{prefix}/{slug(cur['title'])}"

    for i in issues:
        missing = {"week", "goal", "references"} - i.keys()
        if missing or len(i["criteria"]) == 0:
            sys.exit(f"{i['key']}: incomplete block ({missing or 'no criteria'})")
    out = Path(__file__).with_name("issues.json")
    out.write_text(json.dumps({"sprints": sprint_goals, "issues": issues}, indent=2,
                              ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(issues)} issues to {out}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "docs/source/FindFIX Sprint Backlog.docx")
