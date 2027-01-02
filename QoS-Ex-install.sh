#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-or-later
# QoS-Ex installer (2.x): QoS-Ex comes as one package, qos-ex, from its own
# signed feed, apk on OpenWrt 25.12, opkg on 24.10. This script adds the
# feed's key and line for the branch, then installs or upgrades it with the
# router's own package manager. A router still on the 1.x script install
# is moved to it by itself: settings and Ping Filter lists stay.
# Safe to re-run; also works piped (wget ... | sh).
# The result -- and why, when it fails -- goes to the QoS-Ex log
# (/var/log/qos-ex.log, the app's Logs page) and to syslog.
#
# One-line install/upgrade over SSH: see README.md. After the first run this
# file is kept as /root/QoS-Ex-install.sh, so later upgrades are just:
#   sh /root/QoS-Ex-install.sh
#
# Everything runs from main(), called on the last line: when piped, sh has
# the whole script before anything executes.

usage() {
	cat <<'EOF'
sh QoS-Ex-install.sh [-t TOKEN] [-b REF] [-n] [-a] [-r] [-h]
  -t TOKEN  GitHub token (fine-grained, Contents: read on this repo). Also
            read from $GH_TOKEN, then /etc/qos-ex/gh-token. Only used to
            fetch this installer and its manifest; the feed is public.
  -b REF    branch: main, dev or v2 (testing 2.0.0) (default: the update
            branch set on System -> Maintenance; unset, the branch
            installed; else main). -b with a branch also makes it the
            update branch, so Update now in LuCI follows it.
  -n        check only: say what would be done, change nothing
  -a        reinstall the package
  -r        remove the QoS-Ex package, keep the settings (and the feed,
            so QoS-Ex can be put back from System -> Software)
  -h        this help
EOF
}

REPO="choppyc79/QoS-Ex"
FEED_BASE="${QOS_EX_FEED:-https://choppyc79.github.io/QoS-Ex}"
REF=""
DEST="/root"
TOKEN_FILE="/etc/qos-ex/gh-token"
LOG="/var/log/qos-ex.log"
SYSUP_CONF="/etc/sysupgrade.conf"
# The package (version = the release; the modules keep theirs in their
# scripts).
PKGS="qos-ex"
# The feed's public keys. This installer is checked against the branch's
# manifest (SHA256SUMS) before it runs, so the keys come with that check.
APK_KEY_FILE="/etc/apk/keys/qos-ex.pem"
OPKG_KEY_FILE="/etc/opkg/keys/567b40a06460019d"
APK_KEY='-----BEGIN PUBLIC KEY-----
MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAExU7Ic70Cadf2TxZMbmJtr3U9z/W4
YOxwXpVzhZoJ1GGIXT4PUwqXL/R1h5UpwaL8GwkDG4I73+jjq110Jri72A==
-----END PUBLIC KEY-----'
OPKG_KEY='untrusted comment: QoS-Ex feed key
RWRWe0CgZGABnbNqNt1Q4MB3Wqh/n1rVcLlitDQQXdo+cM1w6zUckn6P'

# The manifest's signature (SHA256SUMS.sig, usign). A router that has the key
# (/etc/qos-ex/usign.pub) holds the manifest to it: no good signature, no
# install. One without it gets the key (the feed's, above) only when this
# branch's manifest verifies with it, so a branch that is not signed yet
# never takes a router's updates away. Needs usign (opkg routers have it).
SIG_KEY="/etc/qos-ex/usign.pub"
_sig_check() {
	if ! command -v usign >/dev/null 2>&1; then
		[ -r "$SIG_KEY" ] && _warn "manifest signature not checked: usign is not installed"
		return 0
	fi
	_sk="$SIG_KEY"; [ -r "$_sk" ] || { _sk="$TMP/usign.pub"; printf '%s\n' "$OPKG_KEY" > "$_sk"; }
	if _get SHA256SUMS.sig "$TMP/SHA256SUMS.sig" && usign -V -q -m "$TMP/SHA256SUMS" -p "$_sk" -x "$TMP/SHA256SUMS.sig" >/dev/null 2>&1; then
		[ "$_sk" = "$SIG_KEY" ] && return 0
		mkdir -p "${SIG_KEY%/*}" && cp "$_sk" "$SIG_KEY" && _ok "manifest signature verified, key kept for later updates"
		return 0
	fi
	[ "$_sk" = "$SIG_KEY" ] || return 0
	die "the manifest on '$REF' has no good signature (${GET_ERR:-does not verify against $SIG_KEY}) - nothing changed. A merge is probably being signed: try again in a few minutes"
}

# $1 level (INFO / "ERR "), $2 text: the shaper's log line format.
_log() {
	echo "$(date '+%Y-%m-%d %H:%M:%S') [$1] update: $2" 2>/dev/null >> "$LOG"
	logger -t QoS-Ex "update: $2" 2>/dev/null
	return 0
}
# One line per step: ok, .. (a note), !! (a warning), XX (an error).
# Colour only on a terminal.
_B=""; _D=""; _G=""; _Y=""; _R=""; _0=""
if [ -t 1 ] && [ "${QOS_EX_NO_COLOR:-0}" != 1 ]; then
	_B=$(printf '\033[1m'); _D=$(printf '\033[2m'); _G=$(printf '\033[32m')
	_Y=$(printf '\033[33m'); _R=$(printf '\033[31m'); _0=$(printf '\033[0m')
fi
_ok()   { printf '  %sok%s  %s\n' "$_G" "$_0" "$*"; }
_info() { printf '  %s..  %s%s\n' "$_D" "$*" "$_0"; }
_warn() { printf '  %s!!%s  %s\n' "$_Y" "$_0" "$*"; }
die() {
	printf '  %sXX%s  %s\n' "$_R" "$_0" "$*" >&2; _log "ERR " "FAILED - $*"
	# The feed line as it was, when the packages did not change.
	[ -n "$FEED_FILE" ] && [ -z "$FEED_KEEP" ] && { cat "$TMP/.feed" > "$FEED_FILE"; } 2>/dev/null
	exit 1
}
# VERSION= of a script (first 40 lines), empty if absent.
_ver() { head -n 40 "$1" 2>/dev/null | sed -n 's/^VERSION="\([0-9][0-9.]*\)".*/\1/p' | head -n 1; }
# "v1 -> v2"; the one version when there was none before, or the same.
_vv() { if [ -n "$1" ] && [ "$1" != "$2" ]; then echo "v$1 -> v$2"; else echo "v$2"; fi; }

# $1 repo path, $2 out. With a token, the Contents API (raw media type).
# Without one, raw.githubusercontent.com: the API allows only 60 anonymous
# calls an hour per internet address; raw has no such limit, but may serve
# a file up to 5 min old after a push, and the manifest check refuses that.
# curl first, its headers read from a file (curl -H @file), so the token is
# not in the process list. wget (uclient-fetch, BusyBox or GNU) takes headers
# only as arguments, so it is the fallback: used when curl is missing or
# failed, and then the token does show in the process list for that request.
# $3 = attempts (default 2). On failure GET_ERR is the downloader's last line.
_get() {
	case "$AUTH" in
	Authorization*) _u="https://api.github.com/repos/$REPO/contents/$1?ref=$REF" ;;
	*) _u="https://raw.githubusercontent.com/$REPO/$REF/$1" ;;
	esac
	_acc="Accept: application/vnd.github.raw"; GET_ERR=""; _try=0
	_hf="$TMP/.hdr"
	( umask 077; { [ -n "$AUTH" ] && printf '%s\n' "$AUTH"; printf '%s\n' "$_acc"; } > "$_hf" )
	while [ "$_try" -lt "${3:-2}" ]; do
		[ "$_try" -gt 0 ] && sleep 2
		_try=$((_try + 1))
		if [ -n "$HAVE_CURL" ]; then
			curl -fsSL --connect-timeout 10 --max-time 120 -o "$2" \
				-H "@$_hf" "$_u" 2>"$TMP/.err" && { rm -f "$_hf"; return 0; }
		fi
		if [ -n "$HAVE_WGET" ]; then
			wget -T 20 -O "$2" --header="$AUTH" \
				--header="$_acc" "$_u" 2>"$TMP/.err" && { rm -f "$_hf"; return 0; }
		fi
	done
	rm -f "$_hf"
	GET_ERR=$(tail -n 1 "$TMP/.err" 2>/dev/null | tr -d '\r')
	return 1
}

# The package manager, as the router has it: apk (25.12) or opkg (24.10).
# _pm_run LABEL ARGS...: one ok line; its output only on failure. Each run
# in its own session (setsid): an SSH session that closes mid-install sends
# SIGHUP to its process group, which would stop apk / opkg half way. A
# download the feed no longer has (a deploy between the list and the file:
# each feed keeps one build) or that was cut off gets two retries, each
# after the list is read again.
_ss=""; command -v setsid >/dev/null 2>&1 && _ss=setsid
# The package lists. _one=1: QoS-Ex's feed alone, all an update needs when
# no new package comes with it (OpenWrt's own lists are most of an update's
# time when their server is slow); else every feed. apk works from our feed
# only ($_pf); opkg cannot read one feed, so its list and signature are
# fetched here, checked with opkg's own key check and put where opkg keeps
# them. Our list not read: every feed.
_one=""; _pf=""
_refresh() {
	if [ "$_one" = 1 ]; then
		case "$PM" in
		apk)
			echo "$_feed/packages.adb" > "$TMP/.repo"; _pf="--repositories-file $TMP/.repo"
			# shellcheck disable=SC2086  # two words
			$_ss apk $_pf update > "$TMP/.upd" 2>&1 </dev/null 8>&- && return 0 ;;
		opkg)
			_ql=/var/opkg-lists/qos_ex
			_fetch "$_feed/Packages.gz" "$TMP/.lst" && _fetch "$_feed/Packages.sig" "$TMP/.sig" &&
				opkg-key verify "$TMP/.sig" "$TMP/.lst" >/dev/null 2>&1 &&
				mkdir -p "${_ql%/*}" && cp "$TMP/.lst" "$_ql" && cp "$TMP/.sig" "$_ql.sig" && return 0 ;;
		esac
	fi
	_one=""; _pf=""
	# opkg keeps the last list when the new one does not load: see _listed.
	[ "$PM" != opkg ] || rm -f /var/opkg-lists/qos_ex /var/opkg-lists/qos_ex.sig
	$_ss "$PM" update > "$TMP/.upd" 2>&1 </dev/null 8>&-
}
# Before a package of OpenWrt's own is added.
_all_feeds() { [ "$_one" != 1 ] || { _one=""; _refresh; }; }
# The version the feed's list offers.
_offer() {
	case "$PM" in
	apk) apk $_pf policy qos-ex 2>/dev/null | awk -v f="$_feed/" '/^  [^ ]/ { v = $1; sub(/:$/, "", v) } index($1, f) == 1 { print v; exit }' ;;
	opkg) zcat /var/opkg-lists/qos_ex 2>/dev/null | awk '/^Package: / { p = ($2 == "qos-ex") } p && /^Version: / { print $2; exit }' ;;
	esac
}
# Did the feed's list load? Without it (apk: with the last one it kept) both
# go on and call QoS-Ex up to date.
_listed() {
	case "$PM" in
	apk)  [ -s "$TMP/.upd" ] && ! grep -q "^\(WARNING\|ERROR\): .*$_feed/" "$TMP/.upd" ;;
	opkg) [ -s /var/opkg-lists/qos_ex ] ;;
	esac
}
# Can that version be installed from the lists read? One that needs a package
# no list has is passed over by both: apk fails only when asked for the very
# version, opkg only says so.
_sim() {
	_v=$(_offer)
	case "$PM" in
	apk)
		# shellcheck disable=SC2086  # two words, or none
		[ -n "$_v" ] && apk $_pf add -s "qos-ex=$_v" ;;
	opkg) opkg install --noaction qos-ex ;;
	esac > "$TMP/.sim" 2>&1 </dev/null 8>&- || return 1
	! grep -q 'cannot find dependency .* for qos-ex' "$TMP/.sim"
}
_pm_try() {
	_pt=1
	while :; do
		# shellcheck disable=SC2086  # two words, or none
		$_ss "$PM" $_pf "$@" > "$TMP/.pm" 2>&1 </dev/null 8>&-; _rc=$?
		[ "$_rc" != 0 ] && [ "$_pt" -lt 3 ] &&
			grep -qi '[^r0-9-]404[^0-9]\|failed to download\|network error\|unable to fetch\|connection aborted\|wget: exited with error [48]\|wget returned [48]' "$TMP/.pm" || return "$_rc"
		_pt=$((_pt + 1))
		_refresh
	done
}
_pm_tail() { grep -v '^Downloading\|^Signature check passed' "$TMP/.pm" | tail -n 15 | sed 's/^/      /' >&2; }
_pm_run() {
	_lbl="$1"; shift
	if _pm_try "$@"; then _ok "$_lbl"; return 0; fi
	printf '  %sXX%s  %s (%s exit %s)\n' "$_R" "$_0" "$_lbl" "$PM" "$_rc" >&2
	_pm_tail
	return "$_rc"
}
# opkg (24.10) cannot move between builds in place (-a, another branch):
# it removes first, and the package's removal step stops the service, puts
# flow offloading back as it was before QoS-Ex and drops pkg-parts. So the
# new build is downloaded and checked against the signed list before
# anything is removed; after the removal offload.prev and pkg-parts are put
# back, the file is installed, and offloading goes off again if QoS-Ex had
# turned it off. A failed install puts the old feed back and installs from
# it. $1 = what is removed, $2 = what is installed (for the ok lines).
_opkg_swap() {
	# The file the signed list names (opkg's own download will not take a
	# build older than the one installed: a switch back to main).
	_x=$(zcat /var/opkg-lists/qos_ex 2>/dev/null | awk '/^Package: / { p = ($2 == "qos-ex") }
		p && /^Filename: / { f = $2 } p && /^SHA256sum: / { s = $2 } END { print f, s }')
	_fn=${_x%% *}; _sum=${_x#* }
	case "$_fn" in qos-ex_*.ipk) ;; *)
		grep -i 'qos.ex\|signature\|error' "$TMP/.upd" 2>/dev/null | grep -v 'check passed' | tail -n 6 | sed 's/^/      /' >&2
		die "the $REF feed's signed list did not load (no network to $FEED_BASE, or the feed is being published) - nothing changed; try again in a few minutes" ;;
	esac
	_ipk="$TMP/$_fn"
	if ! _fetch "$_feed/$_fn" "$_ipk"; then
		# Deployed since the list was read: the list again, once.
		_refresh
		_x=$(zcat /var/opkg-lists/qos_ex 2>/dev/null | awk '/^Package: / { p = ($2 == "qos-ex") }
			p && /^Filename: / { f = $2 } p && /^SHA256sum: / { s = $2 } END { print f, s }')
		_fn=${_x%% *}; _sum=${_x#* }; _ipk="$TMP/$_fn"
		case "$_fn" in qos-ex_*.ipk) _fetch "$_feed/$_fn" "$_ipk" ;; *) false ;; esac ||
			die "could not download $_fn from $_feed - nothing changed; try again in a few minutes"
	fi
	if [ -z "$_sum" ] || [ "$_sum" != "$(sha256sum "$_ipk" | cut -d' ' -f1)" ]; then
		die "$_fn does not match the feed's signed list - nothing changed; try again"
	fi
	_ok "downloaded and checked ${_ipk##*/}"
	rm -f "$TMP/.offp" "$TMP/.parts"
	cp /etc/qos-ex/offload.prev "$TMP/.offp" 2>/dev/null
	cp /etc/qos-ex/pkg-parts "$TMP/.parts" 2>/dev/null
	# shellcheck disable=SC2086  # one word per package
	_pm_run "removed $1 (settings kept)" remove $PKGS || die "removing the package failed - see the lines above"
	_opkg_back
	if ! _pm_run "installed $2" install "$_ipk"; then
		# Back to the build of the feed it came from.
		cat "$TMP/.feed" > "$FEED_FILE" 2>/dev/null
		$_ss "$PM" update > "$TMP/.upd" 2>&1 </dev/null 8>&-
		_opkg_back
		if _pm_run "installed again from the feed it came from" install qos-ex; then
			_opkg_off; die "install of $2 failed - QoS-Ex is back from the feed it came from"
		fi
		die "install of $2 failed, and QoS-Ex could not be put back: run sh /root/QoS-Ex-install.sh again (settings are kept)"
	fi
	_opkg_off
}
_opkg_back() {
	mkdir -p /etc/qos-ex 2>/dev/null
	[ -f "$TMP/.offp" ] && cp "$TMP/.offp" /etc/qos-ex/offload.prev 2>/dev/null
	[ -f "$TMP/.parts" ] && cp "$TMP/.parts" /etc/qos-ex/pkg-parts 2>/dev/null
	return 0
}
# QoS-Ex had turned offloading off (offload.prev kept): off again.
_opkg_off() {
	[ -f "$TMP/.offp" ] && [ -x /usr/sbin/qos-ex.sh ] &&
		/usr/sbin/qos-ex.sh disable_offload >/dev/null 2>&1 </dev/null 8>&-
	return 0
}
# $1 URL -> $2 file (from the feed).
_fetch() {
	{ [ -n "$HAVE_WGET" ] && wget -q -T 20 -O "$2" "$1" 2>/dev/null; } ||
		{ [ -n "$HAVE_CURL" ] && curl -fsSL --connect-timeout 10 --max-time 60 -o "$2" "$1" 2>/dev/null; }
}
_autostart() { for _f in /etc/rc.d/S[0-9][0-9]qos-ex /etc/rc.d/S[0-9][0-9]QoS-Ex; do [ -e "$_f" ] && return 0; done; return 1; }
# Installed version of package $1 with its build (3.3.0.0-r392: test
# builds of a branch differ only there), empty if not installed.
_pv() {
	case "$PM" in
	apk)  apk info -v 2>/dev/null | sed -n "s/^$1-\([0-9][^-]*-r[0-9]*\)$/\1/p" | head -n 1 ;;
	opkg) opkg list-installed 2>/dev/null | sed -n "s/^$1 - \([0-9][^-]*-r[0-9]*\)$/\1/p" | head -n 1 ;;
	esac
}
_pvs() { _vr=$(_pv qos-ex); }
# Is version $1 older than $2?
_older() {
	case "$PM" in
	apk)  [ "$(apk version -t "$1" "$2" 2>/dev/null)" = "<" ] ;;
	opkg) opkg compare-versions "$1" '<<' "$2" ;;
	esac
}
# The modules' versions, from their installed scripts; _lsum = the LuCI
# app's stylesheet (its stamp moves with every build of the app).
_css=/www/luci-static/resources/qos-ex/qos-ex.css
_mods() {
	_vs=$(_ver /usr/sbin/qos-ex.sh); _vp=$(_ver /usr/sbin/qos-ex-pf.sh)
	_vl=$(sed -n '1s/.*qos-ex-luci v\([0-9][0-9.]*\).*/\1/p' "$_css" 2>/dev/null)
	_lsum=$(sha256sum "$_css" 2>/dev/null | cut -c1-16)
}

# The feed's key and line for $REF. Our line only: other lines stay. The
# file as it was is kept in $TMP: die() puts it back until FEED_KEEP is set
# (the packages came from the new feed).
_feed_set() {
	case "$PM" in apk) FEED_FILE=/etc/apk/repositories.d/customfeeds.list ;; *) FEED_FILE=/etc/opkg/customfeeds.conf ;; esac
	cat "$FEED_FILE" > "$TMP/.feed" 2>/dev/null || : > "$TMP/.feed"
	case "$PM" in
	apk)
		mkdir -p "${APK_KEY_FILE%/*}" /etc/apk/repositories.d || return 1
		printf '%s\n' "$APK_KEY" > "$APK_KEY_FILE" || return 1
		_fl=/etc/apk/repositories.d/customfeeds.list
		{ grep -vF "$FEED_BASE/" "$_fl" 2>/dev/null; echo "$FEED_BASE/$REF/apk/packages.adb"; } > "$_fl.qx" &&
			mv -f "$_fl.qx" "$_fl" ;;
	opkg)
		mkdir -p "${OPKG_KEY_FILE%/*}" || return 1
		printf '%s\n' "$OPKG_KEY" > "$OPKG_KEY_FILE" || return 1
		_fl=/etc/opkg/customfeeds.conf
		{ grep -v '^src/gz qos_ex ' "$_fl" 2>/dev/null; echo "src/gz qos_ex $FEED_BASE/$REF/opkg"; } > "$_fl.qx" &&
			mv -f "$_fl.qx" "$_fl" ;;
	esac
}

# The 1.x script install's files, without its settings (/etc/config/qos-ex,
# /etc/qos-ex: Ping Filter lists, Auto Setup copy) or the /root copies
# (they are the way back if the package install fails; _move_done removes
# them).
_move_rm() {
	rm -f /usr/sbin/qos-ex.sh /usr/sbin/qos-ex-pf.sh \
		/etc/init.d/qos-ex /etc/init.d/QoS-Ex \
		/etc/rc.d/[SK][0-9][0-9]qos-ex /etc/rc.d/[SK][0-9][0-9]QoS-Ex \
		/etc/hotplug.d/iface/99-qos-ex /etc/hotplug.d/iface/99-QoS-Ex \
		/usr/share/nftables.d/ruleset-post/qos-ex.nft \
		/etc/uci-defaults/99-qos-ex-reinstall /etc/sysctl.d/90-qos-ex-pf.conf \
		/usr/share/luci/menu.d/luci-app-qos-ex.json /usr/share/rpcd/acl.d/luci-app-qos-ex.json \
		/usr/libexec/rpcd/qos-ex /usr/libexec/qos-ex-menu-refresh \
		/www/luci-static/resources/view/status/include/35_qos-ex*.js 2>/dev/null
	rm -rf /usr/lib/qos-ex /www/luci-static/resources/qos-ex \
		/www/luci-static/resources/view/qos-ex 2>/dev/null
}
# After a good move: the /root copies and their sysupgrade lines go; the
# installer and /etc/qos-ex stay kept.
_move_done() {
	rm -f "$DEST/QoS-Ex.sh" "$DEST/QoS-Ex-PF.sh" "$DEST/QoS-Ex-luci-app.sh" \
		"$DEST/qos-ex-luci.tar.gz" "$DEST/lib/install.sh" "$DEST/qos-ex-check.sh" 2>/dev/null
	rmdir "$DEST/lib" 2>/dev/null
	[ -f "$SYSUP_CONF" ] || return 0
	grep -vxF -e /root/QoS-Ex.sh -e /root/lib/install.sh -e /root/QoS-Ex-PF.sh \
		-e /root/QoS-Ex-luci-app.sh -e /root/qos-ex-luci.tar.gz -e /root/qos-ex-check.sh \
		-e /etc/uci-defaults/99-qos-ex-reinstall "$SYSUP_CONF" > "$SYSUP_CONF.qx"
	[ $? -le 1 ] && chmod 644 "$SYSUP_CONF.qx" && mv -f "$SYSUP_CONF.qx" "$SYSUP_CONF"
	rm -f "$SYSUP_CONF.qx" 2>/dev/null
	return 0
}
# This installer in /root for `sh /root/QoS-Ex-install.sh`, and the two
# paths sysupgrade keeps.
_keep_self() {
	if [ -s "$TMP/QoS-Ex-install.sh" ]; then
		cp "$TMP/QoS-Ex-install.sh" "$DEST/.QoS-Ex-install.sh.new" 2>/dev/null &&
			chmod 755 "$DEST/.QoS-Ex-install.sh.new" &&
			mv -f "$DEST/.QoS-Ex-install.sh.new" "$DEST/QoS-Ex-install.sh"
	fi
	[ -n "$(tail -c 1 "$SYSUP_CONF" 2>/dev/null)" ] && echo "" >> "$SYSUP_CONF"
	for _p in /etc/qos-ex/ /root/QoS-Ex-install.sh; do
		grep -qxF "$_p" "$SYSUP_CONF" 2>/dev/null || echo "$_p" >> "$SYSUP_CONF"
	done
	return 0
}
# The check script (a testing tool): kept as /root/qos-ex-check.sh on a
# testing branch (dev, v2), from the same commit as the manifest; main
# removes it. Not a package: it rides with this installer, as in 1.x.
_check_script() {
	_c="$DEST/qos-ex-check.sh"
	_w=""; [ "$REF" != main ] && _w=$(awk '$2 == "qos-ex-check.sh" { print $1; exit }' "$TMP/SHA256SUMS")
	if [ -z "$_w" ]; then rm -f "$_c"; return 0; fi
	if _get qos-ex-check.sh "$TMP/qos-ex-check.sh" &&
		[ "$(sha256sum "$TMP/qos-ex-check.sh" | cut -d' ' -f1)" = "$_w" ] &&
		cp "$TMP/qos-ex-check.sh" "$_c.new" && chmod 755 "$_c.new" && mv -f "$_c.new" "$_c"; then
		return 0
	fi
	rm -f "$_c.new"
	_warn "the check script could not be fetched (${GET_ERR:-it does not match the manifest}) - run the installer again for it"
}
# The LuCI app changed: LuCI sessions end. Run from Maintenance (Update
# now), the page's job ends them 8 s after it has shown the end; over SSH,
# now.
_end_sessions() {
	if [ "${QOS_EX_KEEP_SESSIONS:-0}" = 1 ]; then : > /var/run/qos-ex-logout; return 0; fi
	ubus -t 5 wait_for session >/dev/null 2>&1
	ubus call session list 2>/dev/null |
		sed -n 's/.*"ubus_rpc_session": *"\([0-9a-f]\{32\}\)".*/\1/p' |
		while read -r _sid; do
			[ "$_sid" = 00000000000000000000000000000000 ] ||
				ubus call session destroy "{\"ubus_rpc_session\":\"$_sid\"}" >/dev/null 2>&1
		done
}
_svc() { [ -x /etc/init.d/qos-ex ] && /etc/init.d/qos-ex "$1" >/dev/null 2>&1 </dev/null 8>&-; }

main() {
	TOKEN="$GH_TOKEN"; NOINST=0; ALL=0; REMOVE=0
	while getopts "t:b:narh" o; do
		case "$o" in
		t) TOKEN="$OPTARG" ;;
		b) REF="$OPTARG" ;;
		n) NOINST=1 ;;
		a) ALL=1 ;;
		r) REMOVE=1 ;;
		*) usage; exit 1 ;;
		esac
	done
	# No -b: the update branch (qos-ex.settings.update_branch); unset, the
	# branch installed (v2 too: a router testing 2.0.0 stays on it); else
	# main. The LuCI app's update check takes the same one.
	if [ -z "$REF" ]; then
		REF=$(uci -q get qos-ex.settings.update_branch 2>/dev/null)
		case "$REF" in main|dev|v2) ;; *)
			REF=""; [ -r /etc/qos-ex/installed-ref ] && read -r REF < /etc/qos-ex/installed-ref
			case "$REF" in dev|v2) ;; *) REF=main ;; esac ;;
		esac
	fi
	if [ -z "$QOS_EX_REEXEC" ]; then
		case "$REF" in
		main) _rl="branch main" ;;
		dev)  _rl="branch dev (testing, not a release)" ;;
		*)    _rl="$REF (testing, not a release)" ;;
		esac
		printf '%sQoS-Ex installer · %s%s\n' "$_B" "$_rl" "$_0"
	fi

	[ "$(id -u)" = 0 ] || die "run as root"
	[ -f /etc/openwrt_release ] || die "not OpenWrt"
	if command -v apk >/dev/null 2>&1; then PM=apk; ADD=add; DEL=del
	elif command -v opkg >/dev/null 2>&1; then PM=opkg; ADD=install; DEL=remove
	else die "no package manager (apk or opkg) on this router"; fi

	# One update at a time (SSH, Update now): flock on fd 8, dropped by the
	# kernel when this run ends or dies. Every child gets 8>&-.
	if [ -z "$QOS_EX_REEXEC" ] && command -v flock >/dev/null 2>&1; then
		exec 8>/var/run/qos-ex-update.lock
		flock -n 8 || die "an update is already running - try again when it has finished"
	fi
	TMP="$(mktemp -d /tmp/qos-ex-dl.XXXXXX)" || die "mktemp failed"
	trap 'rm -rf "$TMP"' EXIT
	trap 'exit 1' INT TERM

	# -r: the package goes, settings, Ping Filter lists and the feed stay.
	if [ "$REMOVE" = 1 ]; then
		# An own-firmware 1.x package named qos-ex has the shaper's version
		# (3.x): that is not this package.
		case "$(_pv qos-ex)" in ''|3.*.*.*) die "no QoS-Ex package installed - nothing to remove" ;; esac
		[ "$NOINST" = 1 ] && { _info "check only (-n): would remove qos-ex"; exit 0; }
		_pm_run "removed qos-ex" "$DEL" qos-ex || die "removing the package failed - see the lines above"
		_end_sessions
		rm -f /etc/qos-ex/installed-ref /etc/qos-ex/installed-release 2>/dev/null
		_ok "kept /etc/config/qos-ex and /etc/qos-ex (settings, Ping Filter lists) and the feed"
		_log INFO "package removed - settings kept"
		printf '%sQoS-Ex removed.%s Put it back with: sh /root/QoS-Ex-install.sh\n' "$_G" "$_0"
		exit 0
	fi

	case "$REF" in main|dev|v2) ;; *)
		die "no QoS-Ex package feed for '$REF' (feeds: main, dev, v2)" ;;
	esac

	command -v curl >/dev/null 2>&1 && HAVE_CURL=1
	command -v wget >/dev/null 2>&1 && HAVE_WGET=1
	[ -n "$HAVE_CURL$HAVE_WGET" ] || die "need wget (uclient-fetch) or curl"

	# This installer and its manifest, from GitHub: a token first when there
	# is one, then the repo as public.
	_saved=""; _src=""; _terr="none saved"; _aerr=""
	[ -r "$TOKEN_FILE" ] && read -r _saved < "$TOKEN_FILE"
	[ -n "$TOKEN" ] || TOKEN="$_saved"
	if [ -n "$TOKEN" ]; then
		AUTH="Authorization: Bearer $TOKEN"
		if _get QoS-Ex-install.sh "$TMP/QoS-Ex-install.sh" 1; then _src="private (token)"
		else _terr="${GET_ERR:-no reply}"; _warn "GitHub token refused ($_terr) - trying the repo as public"; fi
	fi
	if [ -z "$_src" ]; then
		AUTH="X-QoS-Ex: anon"
		if _get QoS-Ex-install.sh "$TMP/QoS-Ex-install.sh"; then _src="public"; TOKEN=""
		else _aerr="${GET_ERR:-no reply}"; fi
	fi
	[ -n "$_src" ] || die "no access to $REPO at '$REF' - token: $_terr; public: $_aerr. No network/HTTPS (need ca-bundle + libustream-mbedtls), or GitHub is limiting this address - try again later"
	[ -n "$QOS_EX_REEXEC" ] || _ok "GitHub $REPO, $_src"
	read -r _l < "$TMP/QoS-Ex-install.sh"
	case "$_l" in '#!'*) ;; *) die "QoS-Ex-install.sh: not a script (bad token or ref?)" ;; esac
	sh -n "$TMP/QoS-Ex-install.sh" || die "QoS-Ex-install.sh: syntax check failed"
	_get SHA256SUMS "$TMP/SHA256SUMS" ||
		die "could not fetch the release manifest SHA256SUMS (${GET_ERR:-no reply}) - nothing changed; try again"
	_want="$(awk '$2 == "QoS-Ex-install.sh" { print $1; exit }' "$TMP/SHA256SUMS")"
	if [ -z "$_want" ] || [ "$_want" != "$(sha256sum "$TMP/QoS-Ex-install.sh" | cut -d' ' -f1)" ]; then
		die "QoS-Ex-install.sh does not match the release manifest - an update is probably being published. Nothing changed; try again in a few minutes"
	fi

	_sig_check

	# Run as a file, this is the installer of the last update: hand over to
	# the one just fetched, once (QOS_EX_REEXEC), the token in the environment.
	case "$0" in *install.sh)
		if [ -z "$QOS_EX_REEXEC" ] && [ -f "$0" ] && ! cmp -s "$0" "$TMP/QoS-Ex-install.sh"; then
			_info "the installer changed - running the new one"
			set -- -b "$REF"
			[ "$NOINST" = 1 ] && set -- "$@" -n
			[ "$ALL" = 1 ] && set -- "$@" -a
			GH_TOKEN="$TOKEN" QOS_EX_REEXEC=1 sh "$TMP/QoS-Ex-install.sh" "$@"
			exit $?
		fi ;;
	esac
	if [ "$NOINST" != 1 ] && [ -n "$TOKEN" ] && [ "$TOKEN" != "$_saved" ]; then
		mkdir -p "${TOKEN_FILE%/*}"
		( umask 077; printf '%s\n' "$TOKEN" > "$TOKEN_FILE" ) && chmod 600 "$TOKEN_FILE"
	fi

	# What is here now: the package, the 1.x script install, or nothing. An
	# own-firmware build of 1.x carries a package named qos-ex at the
	# shaper's version (3.x): that is the script install too.
	_pvs; _mods
	_wrap=""; case "$_vr" in 3.*.*.*) _wrap=1; _vr="" ;; esac
	if [ -n "$_vr" ]; then MODE=upgrade
	elif [ -n "$_wrap" ] || [ -e /usr/sbin/qos-ex.sh ]; then MODE=move
	else MODE=fresh; fi
	_os=$_vs; _op=$_vp; _ol=$_vl; _or=$_vr; _olsum=$_lsum
	_feed="$FEED_BASE/$REF/$PM"
	if [ "$NOINST" = 1 ]; then
		_info "check only (-n): $PM, feed $_feed, would $( case $MODE in
			upgrade) echo "upgrade the QoS-Ex package" ;;
			move) echo "move the 1.x script install to the package (settings kept)" ;;
			*) echo "install QoS-Ex" ;; esac)"
		exit 0
	fi

	_feed_set || die "could not write the feed's key and line for $PM"
	_ok "feed: $_feed (signed, key installed)"
	[ "$MODE" = upgrade ] && _one=1
	_refresh
	[ "$_one" != 1 ] || _sim || { _one=""; _refresh; }
	_listed || {
		grep -i 'qos.ex\|signature\|error' "$TMP/.upd" | grep -v 'check passed' | tail -n 6 | sed 's/^/      /' >&2
		die "the $REF feed's signed list did not load (no network to $FEED_BASE, a wrong signature, or the feed is being published) - nothing changed; try again in a few minutes"
	}
	# The feed must offer QoS-Ex before anything is changed.
	[ "$_one" = 1 ] || _sim || {
		grep -i 'qos.ex\|untrusted\|signature\|error' "$TMP/.upd" "$TMP/.sim" | tail -n 8 | sed 's/^[^:]*://; s/^/      /' >&2
		die "the feed cannot install QoS-Ex now (no network to $FEED_BASE, a package it needs is in no feed, or the feed is being published) - nothing changed; try again in a few minutes"
	}

	trap ':' HUP
	# Running before: shaping, or the service up with the Ping Filter alone
	# (shaping that did not start); then the update leaves it running.
	_was=0; { [ -f /var/run/qos-ex-started ] || [ -f /var/run/qos-ex-pingfilter/.procd ]; } && _was=1
	case "$MODE" in
	fresh)
		_pm_run "installed from the feed" "$ADD" qos-ex || die "install failed - see the lines above" ;;
	upgrade)
		_iref=""; [ -r /etc/qos-ex/installed-ref ] && read -r _iref < /etc/qos-ex/installed-ref
		# shellcheck disable=SC2086  # one word per package
		if [ "$ALL" = 1 ]; then
			# opkg reinstalls by removing first (_opkg_swap): the removal
			# step takes the service out, the install puts it back enabled.
			_auto=0; _autostart && _auto=1
			case "$PM" in
			apk)
				# apk fix -r reinstalls only a build the feed still has
				# ("unavailable, skipped", exit 0): the feed's build first.
				_pm_run "on the $REF feed's build" add "qos-ex=$_v" || die "reinstall failed - see the lines above"
				if ! _pm_run "reinstalled" fix -r $PKGS || grep -q 'unavailable' "$TMP/.pm"; then
					die "reinstall failed - see the lines above"
				fi
				_pm_run "following the $REF feed" add $PKGS || die "reinstall failed - see the lines above" ;;
			opkg) _opkg_swap "the package" "the feed's build" ;;
			esac
			[ "$_auto" = 1 ] || _svc disable
		elif [ -n "$_iref" ] && [ "$_iref" != "$REF" ]; then
			# Another branch: its feed's build, older or newer. apk takes it
			# pinned (name=version: only it moves), then unpinned so later
			# upgrades follow; opkg cannot go back a version, so the new
			# build is fetched first, then the old one removed (settings
			# stay) and the new one installed (_opkg_swap).
			case "$PM" in
			apk)
				_pm_run "switched $_iref -> $REF" add "qos-ex=$_v" || die "switch failed - see the lines above"
				_pm_run "following the $REF feed" add $PKGS || die "switch failed - see the lines above" ;;
			opkg)
				_auto=0; _autostart && _auto=1
				_opkg_swap "the $_iref package" "from the $REF feed"
				[ "$_auto" = 1 ] || _svc disable ;;
			esac
		else
			# Our package only: never the router's own (apk add -u would
			# upgrade its dependencies too).
			# A switch that failed half way leaves apk on one version: freed first.
			if [ "$PM" = apk ] && ! grep -qxF qos-ex /etc/apk/world; then
				_pm_run "following the $REF feed" add $PKGS || die "upgrade failed - see the lines above"
			fi
			_pm_run "checked the feed for updates" upgrade $PKGS ||
				die "upgrade failed - see the lines above"
			_pvs; _older "$_vr" "$_v" && die "the feed has v$_v but v$_vr is still installed - run sh /root/QoS-Ex-install.sh again"
		fi ;;
	move)
		_auto=0; _autostart && _auto=1
		_info "moving the 1.x script install to the package (settings and Ping Filter lists kept)"
		for _s in qos-ex QoS-Ex; do
			[ -x /etc/init.d/$_s ] && /etc/init.d/$_s stop >/dev/null 2>&1 </dev/null 8>&-
		done
		# The own-firmware 1.x package's removal runs `uninstall keep`.
		if [ -n "$_wrap" ]; then
			_pm_run "1.x package removed" "$DEL" qos-ex ||
				die "could not remove the 1.x qos-ex package - nothing else changed"
		fi
		_move_rm
		# The shaper being replaced: the package's setup step moves the
		# defaults that changed since (pkg_setup, uci_migrate).
		[ -z "$_os" ] || { mkdir -p /etc/qos-ex && echo "version $_os" > /etc/qos-ex/pkg-parts; } 2>/dev/null
		if ! _pm_run "installed from the feed" "$ADD" qos-ex; then
			# Put the script install back from the /root copies.
			if [ -f "$DEST/QoS-Ex.sh" ] && ( cd "$DEST" && QOS_EX_FETCHED=1 sh QoS-Ex.sh install ) </dev/null >"$TMP/.back" 2>&1 8>&-; then
				[ "$_was" = 1 ] && /usr/sbin/qos-ex.sh start >/dev/null 2>&1 </dev/null 8>&-
				die "install from the feed failed - the 1.x script install is back as it was"
			fi
			die "install from the feed failed, and the 1.x script install could not be put back: run sh /root/QoS-Ex-install.sh again"
		fi
		_move_done
		[ "$_auto" = 1 ] || _svc disable ;;
	esac

	FEED_KEEP=1
	# Running as before: an upgrade restarts only what changed, a new
	# install starts the service; one that was off stays off (a fresh
	# install starts only when set up and enabled).
	[ "$MODE" != fresh ] && [ "$_was" = 0 ] && _svc stop
	# The Ping Filter's jitter tap needs a tcpdump. The package cannot ask
	# for one (tcpdump-mini or full tcpdump: OpenWrt has no "either" need),
	# so as in 1.x the small one is added only when neither is there.
	if ! command -v tcpdump >/dev/null 2>&1; then
		_all_feeds
		_pm_run "tcpdump-mini added (the Ping Filter's jitter readings)" "$ADD" tcpdump-mini ||
			_warn "no tcpdump: the Ping Filter grades without jitter readings until tcpdump-mini is installed"
	fi
	# speedtest-go (with jsonfilter) is Auto Setup's optional speed test
	# engine, used when installed. Not a dependency of the
	# package: it is built only for some targets, and a router without it in
	# its feed must still install. Tried when 16 MB of the writable flash is
	# free; a miss is noted with its reason, and Auto Setup uses its
	# built-in test.
	if ! command -v speedtest-go >/dev/null 2>&1 &&
	   [ "$(df -k /overlay 2>/dev/null | awk 'NR == 2 { print $4 + 0 }')" -ge 16384 ] 2>/dev/null; then
		_all_feeds
		if _pm_try "$ADD" speedtest-go jsonfilter; then
			_ok "speedtest-go added (Auto Setup's optional speed test engine)"
		elif grep -qi "speedtest-go (no such package)\|unknown package 'speedtest-go'" "$TMP/.pm"; then
			_info "speedtest-go is not in this router's package feeds: Auto Setup uses its built-in speed test"
		else
			_warn "speedtest-go did not install ($PM exit $_rc): Auto Setup uses its built-in speed test"
			_pm_tail
		fi
	fi
	_keep_self
	_check_script
	_pvs; _mods
	if [ -z "$_vr" ] || [ -z "$_vs" ] || [ -z "$_vp" ] || [ -z "$_vl" ]; then
		die "QoS-Ex missing after the install - run sh /root/QoS-Ex-install.sh -a"
	fi
	for _x in "LuCI app:$_ol:$_vl" "Ping Filter:$_op:$_vp" "shaper:$_os:$_vs"; do
		_n=${_x%%:*}; _a=${_x#*:}; _a=${_a%%:*}; _b=${_x##*:}
		if [ "$_a" = "$_b" ]; then _info "$_n v$_b unchanged"; else _ok "$_n $(_vv "$_a" "$_b")"; fi
	done
	[ "$_olsum" != "$_lsum" ] && _end_sessions
	_got="app v$_vl · PF v$_vp · shaper v$_vs"
	if [ "$MODE" = upgrade ] && [ "$_or" = "$_vr" ]; then
		_ok "already up to date"
		_log INFO "already up to date ($PM, $REF) - $_got"
	else
		case "$MODE" in fresh) _w=installed ;; move) _w="moved to the package" ;; *) _w=updated ;; esac
		printf '%sQoS-Ex %s: %s%s\n' "$_G" "$_w" "$_got" "$_0"
		[ "$MODE" = fresh ] && [ "$(uci -q get qos-ex.autosetup.done)" != 1 ] &&
			echo "  Next: open LuCI -> Network -> QoS-Ex to run Auto Setup."
		[ "$MODE" != fresh ] && [ "$_olsum" != "$_lsum" ] && echo "  Next: log in to LuCI again - the app was updated."
		_log INFO "OK ($PM, $REF) - $_w: $_got"
	fi
	_ref_done
	exit 0
}

# What is installed came from $REF: the Maintenance tab reads it to tell a
# branch switch from an update. A branch (main, dev, v2) is also the one
# updates follow from now on, as if picked on System -> Maintenance.
# The release (the package's own, else the manifest's) is what the banner
# shows beside the name.
_ref_done() {
	mkdir -p /etc/qos-ex 2>/dev/null
	echo "$REF" > /etc/qos-ex/installed-ref 2>/dev/null
	# The installed package's own release (2.x); the manifest's for a ref
	# with no package (it can be ahead of the feed while one is built).
	_rel=""; [ -r /usr/share/qos-ex/release ] && read -r _rel < /usr/share/qos-ex/release
	case "$_rel" in ''|*[!0-9.]*) _rel=$(sed -n '1s/.* release=\([0-9][0-9.]*\).*/\1/p' "$TMP/SHA256SUMS" 2>/dev/null) ;; esac
	if [ -n "$_rel" ]; then echo "$_rel" > /etc/qos-ex/installed-release 2>/dev/null
	else rm -f /etc/qos-ex/installed-release 2>/dev/null; fi
	case "$REF" in main|dev|v2)
		[ -f /etc/config/qos-ex ] && [ "$(uci -q get qos-ex.settings.update_branch)" != "$REF" ] &&
			uci -q set qos-ex.settings.update_branch="$REF" && uci -q commit qos-ex ;;
	esac
	return 0
}

main "$@"
