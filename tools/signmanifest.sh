#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-or-later
# Signs the release manifest with usign (OpenWrt's signer, in the SDK:
# staging_dir/host/bin/usign), or checks the signature. Run from the repo
# root, after sh tools/mkmanifest.sh and before the commit: SHA256SUMS.sig
# must belong to the SHA256SUMS in the same commit.
#
#   sh tools/signmanifest.sh sign <secret key file>   writes SHA256SUMS.sig
#   sh tools/signmanifest.sh verify [public key]      default keys/qos-ex-usign.pub
#
# Routers check the signature only once /etc/qos-ex/usign.pub exists (the
# public key; see docs/BUILD.md). The secret key never goes in the repo.
set -e
[ -f SHA256SUMS ] || { echo "signmanifest: run from the repo root" >&2; exit 1; }
command -v usign >/dev/null 2>&1 || { echo "signmanifest: usign not found (the OpenWrt SDK has it: staging_dir/host/bin)" >&2; exit 1; }
case "${1:-}" in
sign)
	[ -r "${2:-}" ] || { echo "usage: sh tools/signmanifest.sh sign <secret key file>" >&2; exit 1; }
	usign -S -m SHA256SUMS -s "$2" -x SHA256SUMS.sig
	usign -V -q -m SHA256SUMS -p keys/qos-ex-usign.pub -x SHA256SUMS.sig ||
		{ rm -f SHA256SUMS.sig; echo "signmanifest: signed, but keys/qos-ex-usign.pub does not verify it - wrong secret key" >&2; exit 1; }
	echo "signmanifest: SHA256SUMS.sig written and verified"
	;;
verify)
	usign -V -q -m SHA256SUMS -p "${2:-keys/qos-ex-usign.pub}" -x SHA256SUMS.sig && echo "signmanifest: SHA256SUMS.sig verifies"
	;;
*)
	echo "usage: sh tools/signmanifest.sh sign <secret key file> | verify [public key]" >&2; exit 1
	;;
esac
