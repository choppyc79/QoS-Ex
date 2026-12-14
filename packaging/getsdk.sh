#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-or-later
#
# Fetch OpenWrt's SDK for a release (x86/64: the packages are noarch, so one
# target serves every router), check it against the release's sha256sums,
# unpack it. A tarball already in <dl dir> with the right sum is reused.
# Usage: sh packaging/getsdk.sh <release> <dl dir> <sdk dir> [sha256]
#   sha256 = the tarball's sum as pinned (the feed workflow): the sums file
#   must list it, so a changed file on the mirror is refused.
set -eu
REL=$1; DL=$2; DST=$3; PIN=${4:-}
BASE="https://downloads.openwrt.org/releases/$REL/targets/x86/64"
mkdir -p "$DL"
line=$(curl -fsS --retry 3 --retry-delay 5 "$BASE/sha256sums" | grep -E ' \*?openwrt-sdk-[^ ]*\.tar\.(zst|xz)$' | head -n 1)
sum=${line%% *}; name=${line##* }; name=${name#\*}
if [ -z "$sum" ] || [ -z "$name" ]; then
	echo "getsdk: no SDK listed for $REL" >&2; exit 1
fi
if [ -n "$PIN" ] && [ "$sum" != "$PIN" ]; then
	echo "getsdk: $name is listed as $sum, pinned $PIN - refused" >&2; exit 1
fi
f="$DL/$name"
if [ ! -f "$f" ] || [ "$(sha256sum "$f" | cut -d' ' -f1)" != "$sum" ]; then
	curl -fsS --retry 3 --retry-delay 5 -o "$f" "$BASE/$name"
fi
[ "$(sha256sum "$f" | cut -d' ' -f1)" = "$sum" ] || { echo "getsdk: $name does not match its sha256" >&2; exit 1; }
rm -rf "$DST"; mkdir -p "$DST"
case "$name" in
	*.zst) tar --zstd -xf "$f" -C "$DST" --strip-components=1 ;;
	*.xz)  tar -xJf "$f" -C "$DST" --strip-components=1 ;;
esac
echo "getsdk: $name ok -> $DST"
