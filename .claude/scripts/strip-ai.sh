#!/usr/bin/env bash
set -euo pipefail

here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d "${TMPDIR:-/tmp}/strip-ai.XXXXXX")
trap 'rm -rf "$work"' EXIT
cp "$here/strip_ai.py" "$work/strip_ai.py"

for py in python3 python; do
  if command -v "$py" >/dev/null 2>&1 && "$py" -c 'import sys; sys.exit(sys.version_info < (3, 10))' >/dev/null 2>&1; then
    PYTHONIOENCODING=utf-8 "$py" -I "$work/strip_ai.py" "$@"
    exit
  fi
done
echo "strip-ai: Python 3.10+ is required" >&2
exit 2
