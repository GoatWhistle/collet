import argparse
import datetime
import fnmatch
import os
import posixpath
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path

AGENT_DIRS = (
    ".claude",
    ".agents",
    ".codex",
    ".cursor",
    ".windsurf",
    ".continue",
    ".impeccable",
    ".playwright-mcp",
    ".superdesign",
    ".aider.tags.cache.v3",
)
AGENT_FILES = (
    "AGENTS.md",
    "AGENTS.override.md",
    "CLAUDE.md",
    "CLAUDE.local.md",
    "GEMINI.md",
    ".mcp.json",
    ".cursorrules",
    ".windsurfrules",
    ".claudeignore",
    ".aider.conf.yml",
    ".aider.chat.history.md",
    ".aider.input.history",
)
AGENT_GLOBS = ("PROMPT-*.md", "TASK-*.md")
SKIP_DIRS = {
    ".git",
    "node_modules",
    "dist",
    ".venv",
    "__pycache__",
    ".pytest_cache",
    ".mypy_cache",
    ".ruff_cache",
}
IGNORE_FILES = {".gitignore", ".dockerignore", ".prettierignore", ".eslintignore"}
JSON_FILES = re.compile(r"^(biome\.jsonc?|tsconfig.*\.json|package\.json|\.eslintrc\.json)$")
AGENT_DIR_RE = "|".join(re.escape(d) for d in AGENT_DIRS)
IGNORE_LINE = re.compile(
    rf"^\s*!?/?(?:\*\*/)?(?:{AGENT_DIR_RE}|context)(?:/.*)?\s*$|(?:^|/)(?:CLAUDE|AGENTS|GEMINI)(?:\.local|\.override)?\.md|\.mcp\.json|\.cursorrules|\.windsurfrules|\.claudeignore"
)
JSON_ITEM = re.compile(rf'^\s*"!?(?:\*\*/)?(?:{AGENT_DIR_RE})[^"]*",?\s*$')
SCRUB_BLOCK = re.compile(r"[ \t]*<!-- scrub:start -->.*?<!-- scrub:end -->[ \t]*\n?(?:\n(?=\n))?", re.S)
LINK = re.compile(r"(!?)\[([^\]]*)\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")
SEP_BEFORE = re.compile(r"[ \t]*(?:·|,|;)[ \t]*\n?[ \t]*$")
SEP_AFTER = re.compile(r"^[ \t]*(?:·|,|;)[ \t]*\n?[ \t]*")
LIST_ITEM = re.compile(r"^\s*(?:[-*+]|\d+\.)\s")
TRACE = re.compile(
    r"\.impeccable|claude[- ]?code|claude\.md|agents\.md|\bcodex\b|copilot|chatgpt|cursor[- ]?(?:ai|agent)|co-authored-by|generated (?:with|by) (?:claude|codex|chatgpt|an? ai)|ai[- ]generated|сгенерирован\S* (?:ии|нейросет)|\.claude/|\.agents/|scrub:(?:start|end)",
    re.I,
)
STYLE = re.compile(
    r"является|позволяет|уникальн|инновацион|в современном мире|играет ключевую роль|не просто [^,.]+, а|\bdelve|\bleverag|seamless|cutting-edge|game-changer|in today.s",
    re.I,
)
STYLE_LISTS = re.compile(r"(?:^|/)locales/[^/]+/video\.json$")
AGENT_PERSON = re.compile(
    r"claude|anthropic|codex|openai|chatgpt|copilot|cursor|devin|aider|gemini|\bgpt\b", re.I
)
TRAILER = re.compile(
    r"^(?:co-authored-by|signed-off-by|generated-by|assisted-by|helped-by|reviewed-by|on-behalf-of):",
    re.I | re.M,
)
TEXT_LIMIT = 2_000_000


def run(args: list[str], cwd: Path, check: bool = True) -> str:
    result = subprocess.run(args, cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if check and result.returncode != 0:
        raise SystemExit(f"strip-ai: {' '.join(args[:3])} failed:\n{result.stderr.strip()}")
    return result.stdout


def read_text(path: Path) -> str | None:
    if path.stat().st_size > TEXT_LIMIT:
        return None
    try:
        with open(path, encoding="utf-8", newline="") as fh:
            return fh.read()
    except (UnicodeDecodeError, OSError):
        return None


def write_text(path: Path, text: str) -> None:
    with open(path, "w", encoding="utf-8", newline="") as fh:
        fh.write(text)


def walk(root: Path) -> tuple[list[str], list[str], list[str]]:
    files: list[str] = []
    dirs: list[str] = []
    agent_dirs: list[str] = []
    for current, subdirs, names in os.walk(root):
        rel = Path(current).relative_to(root).as_posix()
        prefix = "" if rel == "." else f"{rel}/"
        keep = []
        for d in subdirs:
            if d in SKIP_DIRS:
                continue
            if d in AGENT_DIRS:
                agent_dirs.append(prefix + d)
                continue
            keep.append(d)
            dirs.append(prefix + d)
        subdirs[:] = keep
        files.extend(prefix + n for n in names)
    return files, dirs, agent_dirs


def scrub_lines(root: Path) -> list[str]:
    file = root / ".claude" / "scrub-paths"
    if not file.exists():
        return []
    return [line.strip().strip("/") for line in file.read_text(encoding="utf-8").splitlines() if line.strip()]


def is_glob(pattern: str) -> bool:
    return any(c in pattern for c in "*?[")


def find_targets(root: Path, extra: list[str]) -> list[str]:
    files, dirs, agent_dirs = walk(root)
    found = set(agent_dirs)
    for f in files:
        name = posixpath.basename(f)
        if name in AGENT_FILES or any(fnmatch.fnmatch(name, g) for g in AGENT_GLOBS):
            found.add(f)
    if (root / "context").is_dir():
        found.add("context")
    for pattern in extra:
        if is_glob(pattern):
            found.update(p for p in files + dirs if fnmatch.fnmatch(p, pattern))
        elif (root / pattern).exists():
            found.add(pattern)
    for d in sorted(dirs, key=lambda x: -x.count("/")):
        content = [f for f in files if f.startswith(d + "/")]
        if content and all(f in found or any(f.startswith(t + "/") for t in found) for f in content):
            found.add(d)
    ordered = sorted(found)
    return [p for p in ordered if not any(p.startswith(o + "/") for o in ordered if o != p)]


def inside(path: str, targets: list[str]) -> bool:
    return any(path == t or path.startswith(t + "/") for t in targets)


def resolve(md: str, href: str) -> str | None:
    if "{{" in href or href.startswith(("#", "mailto:")) or "://" in href:
        return None
    target = href.split("#", 1)[0].split("?", 1)[0]
    if not target:
        return None
    joined = posixpath.normpath(posixpath.join(posixpath.dirname(md), target))
    return None if joined.startswith("..") else joined.strip("/")


def drop_links(md: str, text: str, targets: list[str], notes: list[str]) -> str:
    for m in reversed(
        [m for m in LINK.finditer(text) if (r := resolve(md, m.group(3))) and inside(r, targets)]
    ):
        before, after = text[: m.start()], text[m.end() :]
        sep_before, sep_after = SEP_BEFORE.search(before), SEP_AFTER.match(after)
        if sep_before:
            text = before[: sep_before.start()] + after
        elif sep_after:
            text = before + after[sep_after.end() :]
        else:
            text = before + ("" if m.group(1) else m.group(2)) + after
            if not m.group(1):
                notes.append(f"{md}: link to a removed page became plain text: «{m.group(2)}»")
    return text


def prune_markdown(md: str, text: str, targets: list[str], notes: list[str]) -> str:
    out: list[str] = []
    paragraph: list[str] = []
    fence = False

    def flush() -> None:
        if paragraph:
            joined = drop_links(md, "\n".join(paragraph), targets, notes)
            if joined.strip():
                out.extend(joined.split("\n"))
            paragraph.clear()

    for line in text.split("\n"):
        if line.lstrip().startswith(("```", "~~~")):
            flush()
            fence = not fence
            out.append(line)
        elif fence:
            out.append(line)
        elif line.lstrip().startswith("|") or LIST_ITEM.match(line):
            flush()
            links = list(LINK.finditer(line))
            hits = [m for m in links if (r := resolve(md, m.group(3))) and inside(r, targets)]
            if hits and hits[0].start() == links[0].start():
                continue
            out.append(drop_links(md, line, targets, notes) if hits else line)
        elif not line.strip():
            flush()
            out.append(line)
        else:
            paragraph.append(line)
    flush()
    return "\n".join(out)


def transform(rel: str, text: str, targets: list[str], notes: list[str]) -> str:
    name = posixpath.basename(rel)
    if name in IGNORE_FILES:
        text = "".join(
            line for line in text.splitlines(keepends=True) if not IGNORE_LINE.search(line.rstrip("\r\n"))
        )
    if JSON_FILES.match(name):
        kept = "".join(
            line for line in text.splitlines(keepends=True) if not JSON_ITEM.match(line.rstrip("\r\n"))
        )
        text = re.sub(r",(\s*\])", r"\1", kept) if kept != text else text
    if "scrub:start" in text:
        text = SCRUB_BLOCK.sub("", text)
    if rel.endswith(".md"):
        text = prune_markdown(rel, text, targets, notes)
    return text


def plan_edits(root: Path, targets: list[str]) -> tuple[dict[str, str], list[str]]:
    files, _, _ = walk(root)
    edits: dict[str, str] = {}
    notes: list[str] = []
    for rel in files:
        if inside(rel, targets):
            continue
        text = read_text(root / rel)
        if text is None:
            continue
        new = transform(rel, text, targets, notes)
        if new != text:
            edits[rel] = new
    return edits, notes


def apply_cleanup(root: Path, targets: list[str], edits: dict[str, str]) -> None:
    base = root.resolve()
    for rel, text in edits.items():
        write_text(root / rel, text)
    for rel in targets:
        path = root / rel
        if not path.resolve().is_relative_to(base) and not path.is_symlink():
            print(f"strip-ai: refusing to touch {rel} outside the repository", file=sys.stderr)
            continue
        if path.is_dir() and not path.is_symlink():
            shutil.rmtree(path)
        elif path.exists() or path.is_symlink():
            path.unlink()
        parent = path.parent
        while parent != root and parent.is_dir() and not any(parent.iterdir()):
            parent.rmdir()
            parent = parent.parent


def scan(root: Path) -> tuple[list[str], list[str], list[str]]:
    files, _, _ = walk(root)
    traces: list[str] = []
    style: list[str] = []
    broken: list[str] = []
    for rel in files:
        text = read_text(root / rel)
        if text is None:
            continue
        for no, line in enumerate(text.splitlines(), 1):
            if TRACE.search(line):
                traces.append(f"{rel}:{no}: {line.strip()[:120]}")
        if (
            rel.endswith((".md", ".html", ".json"))
            and not STYLE_LISTS.search(rel)
            and (count := len(STYLE.findall(text)))
        ):
            style.append(f"{rel}: {count}")
        if rel.endswith(".md"):
            fence = False
            for no, line in enumerate(text.splitlines(), 1):
                if line.lstrip().startswith(("```", "~~~")):
                    fence = not fence
                    continue
                for m in [] if fence else LINK.finditer(line):
                    target = resolve(rel, m.group(3))
                    if target and not (root / target).exists():
                        broken.append(f"{rel}:{no}: {m.group(3)}")
    return traces, style, broken


def report_tree(traces: list[str], style: list[str], broken: list[str], notes: list[str]) -> bool:
    for title, items in (
        ("plain-text leftovers of removed links, reread", notes),
        ("AI-style wording to reread by hand (file: count)", style),
    ):
        if items:
            print(f"\n-- {title}:\n   " + "\n   ".join(items))
    clean = True
    for title, items in (("traces left, fix by hand", traces), ("broken links", broken)):
        if items:
            clean = False
            print(f"\n!! {title}:\n   " + "\n   ".join(items))
    if clean:
        print("\n== working tree: no AI traces, no broken links")
    return clean


def agent_path(path: str, extra: list[str]) -> bool:
    parts = path.split("/")
    name = parts[-1]
    return (
        any(p in AGENT_DIRS for p in parts[:-1])
        or name in AGENT_FILES
        or any(fnmatch.fnmatch(name, g) for g in AGENT_GLOBS)
        or path.startswith("context/")
        or any(
            fnmatch.fnmatch(path, e) if is_glob(e) else path == e or path.startswith(e + "/") for e in extra
        )
    )


def history_report(root: Path, extra: list[str]) -> int:
    if run(["git", "rev-parse", "--verify", "-q", "HEAD"], root, check=False).strip() == "":
        print("\n== history: no commits yet")
        return 0
    log = run(["git", "log", "--all", "--format=%h%x1f%an%x1f%ae%x1f%cn%x1f%ce%x1f%s%x1f%b%x1e"], root)
    commits = [c.strip("\n").split("\x1f") for c in log.split("\x1e") if c.strip()]
    bodies = [c for c in commits if c[6].strip()]
    trailers = [c for c in commits if TRAILER.search(c[6])]
    people = [c for c in commits if AGENT_PERSON.search(" ".join(c[1:5]))]
    subjects = [c for c in commits if TRACE.search(c[5]) or re.search(r"(^|\s|\()#\d+", c[5])]
    names = run(["git", "log", "--all", "--format=@%h", "--name-only"], root)
    touched: set[str] = set()
    current = ""
    for line in names.splitlines():
        if line.startswith("@"):
            current = line[1:]
        elif line and agent_path(line, extra):
            touched.add(current)
    issues = {
        "commits with a description body": [f"{c[0]} {c[5]}" for c in bodies],
        "commits with co-author or other trailers": [f"{c[0]} {c[5]}" for c in trailers],
        "commits authored or committed by an agent": [
            f"{c[0]} {c[1]} <{c[2]}> / {c[3]} <{c[4]}>" for c in people
        ],
        "subjects with #N or agent mentions": [f"{c[0]} {c[5]}" for c in subjects],
        "commits that touch agent files": sorted(touched),
    }
    print(f"\n== history: {len(commits)} commits")
    total = 0
    for title, items in issues.items():
        total += len(items)
        mark = "!!" if items else "ok"
        print(
            f"   {mark} {title}: {len(items)}"
            + "".join(f"\n        {i}" for i in items[:5])
            + ("\n        …" if len(items) > 5 else "")
        )
    return total


def filter_repo_command(root: Path) -> list[str]:
    if subprocess.run(["git", "filter-repo", "--version"], cwd=root, capture_output=True).returncode == 0:
        return ["git", "filter-repo"]
    if shutil.which("uvx"):
        return ["uvx", "git-filter-repo"]
    raise SystemExit("strip-ai: --history needs git-filter-repo (pip install git-filter-repo) or uv (uvx)")


def rewrite_history(root: Path, extra: list[str], subjects: dict[str, str], stamp: str) -> None:
    name = run(["git", "config", "user.name"], root, check=False).strip()
    email = run(["git", "config", "user.email"], root, check=False).strip()
    if not name or not email:
        raise SystemExit(
            "strip-ai: set git config user.name and user.email first: agent commits are reassigned to them"
        )
    command = filter_repo_command(root)
    bundle = Path(tempfile.gettempdir()) / f"strip-ai-history-{stamp}.bundle"
    run(["git", "bundle", "create", str(bundle), "--all"], root)
    print(f"\n== history backup: {bundle}")
    remotes = dict(
        line.split()[:2]
        for line in run(["git", "remote", "-v"], root).splitlines()
        if line.endswith("(fetch)")
    )
    paths: list[str] = ["--path", "context/"]
    for d in AGENT_DIRS:
        paths += ["--path", f"{d}/", "--path-glob", f"*/{d}/*"]
    for f in AGENT_FILES:
        paths += ["--path", f, "--path-glob", f"*/{f}"]
    for g in AGENT_GLOBS:
        paths += ["--path-glob", f"*{g}"]
    for e in extra:
        paths += ["--path-glob", e] if is_glob(e) else ["--path", e]
    rules = Path(tempfile.gettempdir()) / f"strip-ai-rules-{stamp}.txt"
    rules.write_text(
        "regex:(?s)<!-- scrub:start -->.*?<!-- scrub:end -->\\n?==>\n"
        f"regex:(?m)^!?/?(\\*\\*/)?({AGENT_DIR_RE})(/[^\\n]*)?\\n==>\n"
        "regex:(?m)^context/?\\n==>\n",
        encoding="utf-8",
    )
    callback = f"""
import re
person = re.compile({AGENT_PERSON.pattern!r}, re.I)
trace = re.compile({TRACE.pattern!r}, re.I)
subjects = {subjects!r}
text = commit.message.decode("utf-8", "replace").strip()
subject = text.split("\\n", 1)[0].strip() if text else ""
subject = re.sub(r"^Merge pull request #\\d+ from [^/\\s]+/(\\S+)", r"Merge branch '\\1'", subject)
subject = re.sub(r"\\s*\\(#\\d+\\)", "", subject)
subject = re.sub(r"(^|\\s)#\\d+\\b", r"\\1", subject).strip()
subject = subjects.get(subject, subject)
if not subject or trace.search(subject) or re.search(r"(CLAUDE|AGENTS)\\.md|\\.claude/|\\.agents/", subject):
    head = re.match(r"^([a-z]+)(\\([^)]*\\))?!?:", subject)
    subject = (head.group(1) if head else "chore") + ": update project files"
commit.message = (subject + "\\n").encode()
if person.search((commit.author_name + b" " + commit.author_email).decode("utf-8", "replace")):
    commit.author_name, commit.author_email = {name.encode()!r}, {email.encode()!r}
if person.search((commit.committer_name + b" " + commit.committer_email).decode("utf-8", "replace")):
    commit.committer_name, commit.committer_email = {name.encode()!r}, {email.encode()!r}
"""
    result = subprocess.run(
        [
            *command,
            "--force",
            "--invert-paths",
            *paths,
            "--replace-text",
            str(rules),
            "--commit-callback",
            callback,
        ],
        cwd=root,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    rules.unlink(missing_ok=True)
    if result.returncode != 0:
        raise SystemExit(
            f"strip-ai: history rewrite failed, nothing pushed; restore: git fetch {bundle} '+refs/*:refs/*'\n{result.stderr.strip()}"
        )
    existing = run(["git", "remote"], root).split()
    for remote, url in remotes.items():
        if remote not in existing:
            run(["git", "remote", "add", remote, url], root)
    run(["git", "reset", "--hard", "-q"], root)
    print(
        "== history rewritten in place: subjects only, no trailers, agent authors reassigned, agent files removed from every commit"
    )
    print(f"   restore if needed: git fetch {bundle} '+refs/*:refs/*' && git reset --hard")
    targets = " ".join(remotes) or "<remote>"
    print(
        f"   publish (you decide): git push --force --all {targets.split()[0]} && git push --force --tags {targets.split()[0]}"
    )
    print("   GitHub keeps refs/pull/* of old PRs: if the repo had PRs, push into a new empty repository")


def simulate(root: Path) -> Path:
    sim = Path(tempfile.mkdtemp(prefix="strip-ai-sim-"))
    listed = run(["git", "ls-files", "-z", "-co", "--exclude-standard"], root).split("\0")
    for rel in filter(None, listed):
        src = root / rel
        if src.is_file():
            dest = sim / rel
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dest)
    return sim


def main() -> int:
    parser = argparse.ArgumentParser(
        prog="strip-ai.sh",
        description="Remove every AI trace from the working tree and, with --history, from the git history.",
    )
    parser.add_argument(
        "--apply",
        action="store_true",
        help="change the repository; without it, a dry run on a temporary copy",
    )
    parser.add_argument(
        "--history",
        action="store_true",
        help="with --apply: commit the cleanup and rewrite the whole history in place (backup bundle first)",
    )
    parser.add_argument(
        "--allow-dirty",
        action="store_true",
        help="allow --apply on a tree with uncommitted changes (not with --history)",
    )
    args = parser.parse_args()
    root = Path(run(["git", "rev-parse", "--show-toplevel"], Path.cwd()).strip())
    extra = scrub_lines(root)
    subjects_file = root / ".claude" / "scrub-subjects.tsv"
    subjects = (
        dict(
            line.split("\t", 1)
            for line in subjects_file.read_text(encoding="utf-8").splitlines()
            if "\t" in line
        )
        if subjects_file.exists()
        else {}
    )
    targets = find_targets(root, extra)
    edits, _ = plan_edits(root, targets)
    print(f"== remove ({len(targets)}):" + "".join(f"\n   {t}" for t in targets))
    print(
        f"== edit ({len(edits)}): scrub blocks, ignore and config entries, links to removed pages"
        + "".join(f"\n   {e}" for e in edits)
    )
    if not args.apply:
        sim = simulate(root)
        try:
            sim_targets = find_targets(sim, extra)
            sim_edits, notes = plan_edits(sim, sim_targets)
            apply_cleanup(sim, sim_targets, sim_edits)
            print("\n== dry run on a temporary copy, the repository is untouched")
            clean = report_tree(*scan(sim), notes)
        finally:
            shutil.rmtree(sim, ignore_errors=True)
        issues = history_report(root, extra)
        print(
            "\nNext: "
            + ("fix the lines above, then " if not clean else "")
            + "--apply cleans the tree"
            + (", --apply --history also rewrites the history" if issues else "")
        )
        return 0 if clean else 1
    dirty = run(["git", "status", "--porcelain"], root).strip()
    if dirty and (args.history or not args.allow_dirty):
        raise SystemExit(
            "strip-ai: the git tree has uncommitted changes; commit them first (git is the undo)"
            + ("" if args.history else " or pass --allow-dirty")
        )
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    backup = Path(tempfile.gettempdir()) / f"strip-ai-backup-{stamp}.tar.gz"
    with tarfile.open(backup, "w:gz") as tar:
        for rel in [*targets, *edits]:
            if (root / rel).exists():
                tar.add(root / rel, arcname=rel)
    print(f"\n== backup of removed and edited files: {backup}")
    edits, notes = plan_edits(root, targets)
    apply_cleanup(root, targets, edits)
    if run(["git", "config", "--get", "core.hooksPath"], root, check=False).strip().startswith(".claude/"):
        run(["git", "config", "--unset", "core.hooksPath"], root)
        print("== core.hooksPath unset")
    clean = report_tree(*scan(root), notes)
    if args.history:
        if run(["git", "status", "--porcelain"], root).strip():
            hooks = tempfile.mkdtemp(prefix="strip-ai-hooks-")
            run(["git", "add", "-A"], root)
            run(
                ["git", "-c", f"core.hooksPath={hooks}", "commit", "-q", "-m", "chore: tidy repository"], root
            )
            shutil.rmtree(hooks, ignore_errors=True)
        rewrite_history(root, extra, subjects, stamp)
        history_report(root, extra)
    print(f"\nRestore the files: tar -xzf {backup} -C {root}")
    return 0 if clean else 1


if __name__ == "__main__":
    sys.exit(main())
