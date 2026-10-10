#!/usr/bin/env bash
set -euo pipefail

root=$(git rev-parse --show-toplevel)
src=${1:-$root}
out=${2:-$(mktemp -d)/scrub.git}
stop=$(<"$root/.claude/git-hooks/stopwords")
files_re=$(<"$root/.claude/git-hooks/agent-files")
names_re='(^|/)(CLAUDE|AGENTS)\.md$|PROMPT-|TASK-|(^|/)\.claude/|(^|/)\.agents/|^context/|^\.mcp\.json$'
trace_re='(С|с)кил(ы|а|ов|ам|ами|ах|у|ом|е|[ .,:;)]|$)|agent skills?'
agent_re='claude[- ]?code|claude\.md|codex|copilot|cursor[- ]?(ai|agent)|co-authored-by'

extra=()
if [[ -s $root/.claude/scrub-paths ]]; then
  while IFS= read -r p; do
    [[ -n $p ]] || continue
    p=${p%$'\r'}
    if [[ $p == *[*?[]* ]]; then
      extra+=(--path-glob "$p")
    else
      extra+=(--path "$p")
      names_re+="|^${p//./\.}"
    fi
  done <"$root/.claude/scrub-paths"
fi

subjects_file=$root/.claude/scrub-subjects.tsv
[[ -f $subjects_file ]] || subjects_file=/dev/null

[[ ! -e $out ]] || { echo "already exists: $out" >&2; exit 1; }
command -v uvx >/dev/null || { echo "uvx is required (https://docs.astral.sh/uv/)" >&2; exit 1; }

echo "== clone $src -> $out"
git clone --quiet --bare "$src" "$out"
cd "$out"
git for-each-ref --format='%(refname)' | { grep -vE '^refs/(heads|tags)/' || true; } \
  | xargs -r -n1 git update-ref -d

export SCRUB_STOP="$stop" SCRUB_FILES="$files_re" SCRUB_TRACE="$trace_re" SCRUB_SUBJECTS="$subjects_file"
callback=$(cat <<'PY'
import os, re
stop = re.compile(os.environ["SCRUB_STOP"], re.I)
files = re.compile(os.environ["SCRUB_FILES"])
trace = re.compile(os.environ["SCRUB_TRACE"], re.I)
subjects = {}
with open(os.environ["SCRUB_SUBJECTS"], encoding="utf-8") as fh:
    for row in fh:
        if "\t" in row:
            old, new = row.rstrip("\n").split("\t", 1)
            subjects[old.strip()] = new.strip()
text = message.decode()
text = re.sub(r"^Merge pull request #\d+ from [^/\s]+/(\S+)", r"Merge branch '\1'", text)
text = re.sub(r"[ \t]*\(#\d+\)", "", text)
text = re.sub(r"(?im)^[ \t]*(close[sd]?|fix(e[sd])?|resolve[sd]?|refs?|see|related|part of)\b[^\n]*#\d+[^\n]*\n?", "", text)
subject, _, body = text.partition("\n")
subject = subjects.get(subject.strip(), subject)
if stop.search(subject) or files.search(subject) or trace.search(subject):
    raise SystemExit("scrub: no replacement for subject, add it to .claude/scrub-subjects.tsv: " + subject)
def dirty(l):
    return bool(re.search(r"(^|[^\w&/])#\d+", l) or stop.search(l) or files.search(l) or trace.search(l)
                or re.match(r"\s*(co-authored-by|generated with)\b", l, re.I))
def clean(para):
    blocks = []
    for l in para.split("\n"):
        if l.lstrip().startswith(("- ", "* ")) or not blocks or not blocks[-1][0]:
            blocks.append([l.lstrip().startswith(("- ", "* ")), l])
        else:
            blocks[-1].append(l)
    if any(dirty(l) for b in blocks if not b[0] for l in b[1:]):
        return None
    return "\n".join(l for b in blocks if not any(dirty(x) for x in b[1:]) for l in b[1:])
paras = [p for p in map(clean, body.strip("\n").split("\n\n")) if p and p.strip()]
body = "\n\n".join(paras)
return (subject.rstrip() + ("\n\n" + body if body else "") + "\n").encode()
PY
)

replace=$(mktemp)
cat >"$replace" <<'RULES'
regex:(?m)^\.(claude|agents)/[^\n]*\n==>
regex:(?m)^context/[^\n]*\n==>
regex:(?m)^(PROMPT|TASK)-<id>\.md[^\n]*\n==>
regex:(?s)<!-- scrub:start -->.*?<!-- scrub:end -->\n\n?==>
regex: \(\[(AGENTS|CLAUDE)\.md\]\((\.\./)*(AGENTS|CLAUDE)\.md\)\)==>
regex: and `(AGENTS|CLAUDE)\.md`==>
regex: и `(AGENTS|CLAUDE)\.md`==>
RULES

echo "== rewriting history"
uvx git-filter-repo --force --quiet --invert-paths --replace-text "$replace" \
  --path .claude/ --path .agents/ --path context/ --path .mcp.json --path AGENTS.md --path CLAUDE.md \
  --path-glob '*/AGENTS.md' --path-glob '*/CLAUDE.md' \
  --path-glob '*/.claude/*' --path-glob '*/.agents/*' \
  --path-glob '*PROMPT-*.md' --path-glob '*TASK-*.md' \
  "${extra[@]}" \
  --message-callback "$callback"

echo "== verifying"
bad=0
revs=$(git rev-list --all)
if git log --all --format='%an %ae %cn %ce%n%B' | grep -niE "$stop" \
   || git log --all --format='%B' | grep -nE "$files_re|$trace_re|(^|[^[:alnum:]&/])#[0-9]+"; then
  echo "!! traces in authors or messages" >&2; bad=1
fi
if { git grep -liE "$agent_re" $revs -- . || true
     git grep -lE "$files_re|$trace_re" $revs -- . || true
   } | sort -u | grep .; then
  echo "!! traces in content (revision:file): fix in the source repo with a commit and rerun" >&2
  bad=1
fi
if git grep -l 'scrub:start' $revs -- . | grep .; then
  echo "!! unclosed scrub:start block" >&2; bad=1
fi
if printf '%s\n' $revs | xargs -n1 git ls-tree -r --name-only | sort -u | grep -E "$names_re"; then
  echo "!! scrubbed files are still in history" >&2; bad=1
fi
(( bad == 0 )) || { echo "scrub failed: $out" >&2; exit 1; }

cat <<MSG
== done: $out
Push manually, only after reviewing:
  git -C $out push <remote-url> --force --all
  git -C $out push <remote-url> --force --tags
GitHub keeps refs/pull/* of old PRs and does not allow rewriting them: if the repo had PRs,
submit into a NEW empty repository. Everyone re-clones after the push.
MSG
