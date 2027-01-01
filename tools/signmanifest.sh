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
# verify without usign (CI's lint job): usign's files are base64 of "Ed" + an
# 8-byte key number + the raw ed25519 key (32) or signature (64); openssl
# checks the same bytes.
ossl_verify() {
	_t=$(mktemp -d) || return 1
	sed -n 2p "$1" | base64 -d > "$_t/k" 2>/dev/null; sed -n 2p "$2" | base64 -d > "$_t/s" 2>/dev/null
	if [ "$(wc -c < "$_t/k")" = 42 ] && [ "$(wc -c < "$_t/s")" = 74 ] &&
	   [ "$(head -c 10 "$_t/k")" = "$(head -c 10 "$_t/s")" ] && [ "$(head -c 2 "$_t/k")" = Ed ]; then
		{ printf '\060\052\060\005\006\003\053\145\160\003\041\000'; tail -c 32 "$_t/k"; } > "$_t/pub.der"
		tail -c 64 "$_t/s" > "$_t/sig"
		openssl pkeyutl -verify -pubin -inkey "$_t/pub.der" -keyform DER -rawin -in SHA256SUMS -sigfile "$_t/sig" >/dev/null 2>&1; _r=$?
	else _r=1; fi
	rm -rf "$_t"; return $_r
}
HAVE_USIGN=1; command -v usign >/dev/null 2>&1 || HAVE_USIGN=""
case "${1:-}" in
sign)
	[ -n "$HAVE_USIGN" ] || { echo "signmanifest: usign not found (the OpenWrt SDK has it: staging_dir/host/bin)" >&2; exit 1; }
	[ -r "${2:-}" ] || { echo "usage: sh tools/signmanifest.sh sign <secret key file>" >&2; exit 1; }
	usign -S -m SHA256SUMS -s "$2" -x SHA256SUMS.sig
	usign -V -q -m SHA256SUMS -p keys/qos-ex-usign.pub -x SHA256SUMS.sig ||
		{ rm -f SHA256SUMS.sig; echo "signmanifest: signed, but keys/qos-ex-usign.pub does not verify it - wrong secret key" >&2; exit 1; }
	echo "signmanifest: SHA256SUMS.sig written and verified"
	;;
verify)
	if [ -n "$HAVE_USIGN" ]; then usign -V -q -m SHA256SUMS -p "${2:-keys/qos-ex-usign.pub}" -x SHA256SUMS.sig
	else command -v openssl >/dev/null 2>&1 && ossl_verify "${2:-keys/qos-ex-usign.pub}" SHA256SUMS.sig; fi ||
		{ echo "signmanifest: SHA256SUMS.sig is missing or does not verify SHA256SUMS (re-sign after any change)" >&2; exit 1; }
	echo "signmanifest: SHA256SUMS.sig verifies"
	;;
*)
	echo "usage: sh tools/signmanifest.sh sign <secret key file> | verify [public key]" >&2; exit 1
	;;
esac
