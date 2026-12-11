#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-or-later
#
# Index and sign one feed folder of built QoS-Ex packages with an OpenWrt
# SDK's host tools: .apk files -> packages.adb signed by the EC key (apk,
# OpenWrt 25.12); .ipk files -> Packages, Packages.gz and Packages.sig
# signed by the usign key (opkg, OpenWrt 24.10). Runs in the feed workflow.
# Usage: sh packaging/index.sh <sdk dir> <feed folder> <apk key> <usign key>
#   The 25.12 SDK's tools do both (apk mkndx, usign, mkhash).
set -eu
SDK=$1; D=$2; AK=$3; UK=$4
B="$SDK/staging_dir/host/bin"
if [ ! -x "$B/apk" ] || [ ! -x "$B/usign" ]; then echo "index: $SDK has no apk / usign" >&2; exit 1; fi
cd "$D"
if ls ./*.apk >/dev/null 2>&1; then
	rm -f packages.adb
	"$B/apk" mkndx --allow-untrusted --sign-key "$AK" --output packages.adb ./*.apk
fi
if ls ./*.ipk >/dev/null 2>&1; then
	rm -f Packages Packages.gz Packages.sig
	MKHASH="$B/mkhash" bash "$SDK/scripts/ipkg-make-index.sh" . > Packages
	# usign's SHA-512 bug: the SDK pads Packages when (64 + size) % 128 is
	# 110 or 111 (its package/Makefile does the same).
	case "$(( (64 + $(wc -c < Packages)) % 128 ))" in 110|111) printf '\n\n' >> Packages ;; esac
	gzip -9nc Packages > Packages.gz
	"$B/usign" -S -m Packages -s "$UK"
fi
# versions.txt: "qos-ex <release>-r<build>", then each module's version
# with the same build ("qos-ex-shaper 3.3.0.0-r410", from the build's
# modules.txt), read by the installer and the LuCI app's update check (no
# package-manager run on the router).
for f in ./*.apk ./*.ipk; do
	[ -f "$f" ] || continue
	b=${f#./}
	case "$b" in
	*.apk) b=${b%.apk}; v=${b##*-}; b=${b%-*}; v=${b##*-}-$v; b=${b%-*} ;;
	*.ipk) b=${b%_*.ipk}; v=${b##*_}; b=${b%_*} ;;
	esac
	echo "$b $v"
	[ "$b" = qos-ex ] && [ -f modules.txt ] &&
		awk -v r="${v##*-}" 'NF == 2 { print $1, $2 "-" r }' modules.txt
done | sort > versions.txt
ls -l
cat versions.txt
