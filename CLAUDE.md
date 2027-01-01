# QoS-Ex

Gaming QoS for OpenWrt 24.10+: a shaper (`QoS-Ex.sh`), a Ping Filter
(`QoS-Ex-PF.sh`), a LuCI app (`luci/`, `QoS-Ex-luci-app.sh`), an installer and
a package feed (`packaging/`). Owner: Ash. See `README.md` and `docs/`.

## Language rules

- Shell is **BusyBox ash** (POSIX `sh`, `#!/bin/sh`). No bashisms: no `[[ ]]`,
  arrays, `local -n`, `${var//x/y}`, `<<<`, `echo -e`. Scripts must pass
  `dash -n`, `bash --posix -n` and `busybox ash -n`.
- Follow OpenWrt practice: UCI for config (`uci -q`), procd for services,
  `/lib/functions.sh` helpers, `logger -t` for logs, `apk`/`opkg` aware code,
  nftables (not iptables), no extra dependencies unless the package gains
  them in `packaging/qos-ex/Makefile`.
- Every script keeps the `# SPDX-License-Identifier: GPL-3.0-or-later` header
  in its first 5 lines, LF line endings only (no CR bytes), and passes
  `shellcheck -s busybox -S warning -e SC3038,SC3045`.
- Python is not used here. LuCI views are plain JS (`node --check`) and JSON.

## Branches and PRs

- Work on a feature branch; PRs target **`dev`**. `main` is the release branch.
- Do not push to `main` or `dev` directly.

## Manifest and generated files (CI fails if stale)

- After editing anything under `luci/usr` or `luci/www`: `sh tools/mkluci.sh`
  (repacks `qos-ex-luci.tar.gz` and stamps `LUCI_TAR_SHA` in
  `QoS-Ex-luci-app.sh`).
- After changing any file listed in `SHA256SUMS`: `sh tools/mkmanifest.sh`,
  committed last. Never hand-edit `SHA256SUMS` or the tarball.
- Versions: each script has `VERSION="m.a.b.c"` (3 shaper, 2 Ping Filter,
  1 LuCI app); bump only what changed and add an entry to `docs/CHANGELOG.md`.

## Check before committing

```sh
for f in QoS-Ex.sh lib/install.sh QoS-Ex-PF.sh QoS-Ex-luci-app.sh QoS-Ex-install.sh qos-ex-check.sh tools/*.sh packaging/*.sh; do
  dash -n "$f" && busybox ash -n "$f" || echo "FAIL $f"
done
sh tools/mkluci.sh check && sh tools/mkmanifest.sh && git diff --exit-code SHA256SUMS
```

CI (`.github/workflows/lint.yml`) runs the same plus shellcheck and
`node --check` on the LuCI JS.

## Care

- These scripts run as root on users' routers and self-update from the repo:
  keep changes small, idempotent, and safe to re-run. Don't put secrets or
  tokens in argv, logs or committed files.
- Large generated or vendored files (`qos-ex-luci.tar.gz`, `docs/images/`)
  are not to be read or edited by hand.
