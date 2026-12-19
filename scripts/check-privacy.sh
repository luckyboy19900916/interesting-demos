#!/bin/sh
# Run from anywhere in this working tree. No files or secrets are uploaded.
set -eu
cd "$(git rev-parse --show-toplevel)"
v=$(gitleaks version)
case "$v" in 8.28.0|v8.28.0) ;; *) echo 'Requires Gitleaks 8.28.0' >&2; exit 2 ;; esac
scan() {
  # Avoid publishing finding text, paths or authors even if an error is unexpected.
  if gitleaks git --no-banner --redact=100 --no-color --exit-code=7 "$@" . >/dev/null 2>&1; then
    return 0
  else
    rc=$?
    if [ "$rc" = 7 ]; then echo 'Privacy scan: potential secret; investigate privately.' >&2
    else echo 'Privacy scan could not complete.' >&2; fi
    return "$rc"
  fi
}
if git rev-parse --verify --quiet HEAD >/dev/null; then
  if [ "$(git rev-parse --is-shallow-repository)" = true ]; then
    echo 'Full history is required; shallow clone refused.' >&2; exit 2
  fi
  scan --log-opts=HEAD
fi
scan --pre-commit --staged
echo 'Privacy scan passed for reachable HEAD history and staged changes.'
