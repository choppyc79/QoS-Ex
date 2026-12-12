#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-or-later
#
# Build the QoS-Ex package with an unpacked OpenWrt SDK: the 25.12 SDK
# makes an .apk, the 24.10 SDK an .ipk. The same script runs in the
# feed workflow and on a desk.
# Usage: sh packaging/build.sh <sdk dir> <out dir> [release]
#   release = the number after -r in each version (the workflow passes the
#   branch's commit count, so every build is newer than the one before).
#   QX_LEAFLET = a folder holding leaflet.js / leaflet.css 1.9.4 (else they
#   are downloaded and checked against the sums the LuCI installer pins).
# Beside the package: modules.txt, the three modules' versions, which the
# feed's index adds to versions.txt (the LuCI app's update check).
set -eu
SDK=$1; OUT=$2; REL=${3:-1}
HERE=$(cd "$(dirname "$0")" && pwd)
PKGS="qos-ex"
[ -x "$SDK/scripts/feeds" ] || { echo "build: $SDK is not an OpenWrt SDK" >&2; exit 1; }
mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd)

# Links left by builds of the four packages before 2.0.0 went to one.
for p in qos-ex-shaper qos-ex-pf luci-app-qos-ex $PKGS; do rm -rf "$SDK/package/$p"; done
for p in $PKGS; do ln -s "$HERE/$p" "$SDK/package/$p"; done
cd "$SDK"
if [ ! -f .config.qx-base ]; then
	# Some SDKs come without a .config (24.10's): the SDK's defaults make one.
	[ -f .config ] || make defconfig >/dev/null
	cp .config .config.qx-base
fi
# Only our packages and what they pull in, from the SDK's own target lines:
# its default builds every package and kernel module it has (about 10
# minutes a run), and a .config once made keeps every one of them. The
# index is signed by the feed step, not here.
{ grep -v -e '^CONFIG_PACKAGE_' -e '^# CONFIG_PACKAGE_' \
	-e '^CONFIG_ALL' -e '^# CONFIG_ALL' -e 'CONFIG_SIGNED_PACKAGES' .config.qx-base
  for o in ALL ALL_KMODS ALL_NONSHARED SIGNED_PACKAGES; do echo "# CONFIG_$o is not set"; done
  for p in $PKGS; do echo "CONFIG_PACKAGE_$p=m"; done; } > .config
make defconfig >/dev/null
for p in $PKGS; do
	grep -q "^CONFIG_PACKAGE_$p=m" .config || { echo "build: $p could not be selected" >&2; exit 1; }
done

targets=""
for p in $PKGS; do targets="$targets package/$p/clean package/$p/compile"; done
touch "$OUT/.start"
# shellcheck disable=SC2086  # one word per make target
if ! QX_RELEASE=$REL make $targets V=s > "$OUT/build.log" 2>&1; then
	tail -n 40 "$OUT/build.log" >&2
	exit 1
fi
find bin/packages -name '*qos-ex*' \( -name '*.apk' -o -name '*.ipk' \) -newer "$OUT/.start" -exec cp {} "$OUT"/ \;
rm -f "$OUT/.start"
n=$(find "$OUT" -maxdepth 1 \( -name '*.apk' -o -name '*.ipk' \) | wc -l)
[ "$n" -eq 1 ] || { echo "build: $n packages, expected 1" >&2; ls "$OUT" >&2; exit 1; }
v() { sed -n 's/^VERSION="\([0-9.]*\)".*/\1/p' "$HERE/../$1" | head -n 1; }
printf 'luci-app-qos-ex %s\nqos-ex-pf %s\nqos-ex-shaper %s\n' \
	"$(v QoS-Ex-luci-app.sh)" "$(v QoS-Ex-PF.sh)" "$(v QoS-Ex.sh)" > "$OUT/modules.txt"
ls -l "$OUT"
