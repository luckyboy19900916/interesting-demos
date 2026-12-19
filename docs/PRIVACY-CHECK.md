# Repository privacy check

Install the official [Gitleaks v8.28.0 release](https://github.com/gitleaks/gitleaks/releases/tag/v8.28.0) for your OS/CPU; verify its archive against the release checksum. In a full clone, stage intended changes and run:

    sh scripts/check-privacy.sh

The script runs Gitleaks on the Git patch history reachable from HEAD and staged changes; an empty repository skips only the history stage. The Actions check runs the same script on pushes and pull requests, using read-only permissions, no configured repository secrets and no persisted checkout credentials. A scanner finding or scanner/install failure fails the job. Logs intentionally do not disclose matched content or paths. For private local triage, run the equivalent Gitleaks command directly with full redaction enabled; do not publish output.

This is a detector of known secret patterns, not an identity anonymizer. It does not certify author names, emails, private source paths, image metadata, binary media or archives. Untracked files, unstaged edits, and commits not reachable from the checked HEAD are out of scope. This check does not erase historical disclosures: revoke/rotate a confirmed credential before discussing history cleanup.

The push check runs after a push; it cannot retract content. Separately, once a successful check exists, protect the default branch with a rule requiring pull requests and the **Repository privacy scan** status check. Review changes to the workflow, scanner and its config in PRs with a trusted reviewer. This patch does not enable branch protection, change visibility or enforce a developer's local hook.
