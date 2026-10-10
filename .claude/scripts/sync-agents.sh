#!/usr/bin/env bash
set -euo pipefail

root=$(git rev-parse --show-toplevel)
cd "$root"

mapfile -t sources < <(find . -maxdepth 3 -type d -path '*/.claude/skills' \
  -not -path './node_modules/*' -not -path '*/worktrees/*' | sort)

rm -rf .agents/skills
mkdir -p .agents/skills
declare -A owner=()
clashes=0

for src in "${sources[@]}"; do
  area=${src%/.claude/skills}
  area=${area#./}
  [[ $area == . ]] && area=root
  for skill in "$src"/*/; do
    [[ -f $skill/SKILL.md ]] || continue
    name=$(basename "$skill")
    if [[ -n ${owner[$name]:-} ]]; then
      printf 'skip %s from %s: name already taken by %s\n' "$name" "$area" "${owner[$name]}" >&2
      clashes=$((clashes + 1))
      continue
    fi
    owner[$name]=$area
    cp -R "$skill" ".agents/skills/$name"
  done
done

printf 'codex skills: %d in .agents/skills, %d name clashes skipped\n' "${#owner[@]}" "$clashes"
