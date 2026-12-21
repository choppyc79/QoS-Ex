#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-or-later
# QoS-Ex check: does what is installed work as this version should?
# A testing tool: on a router that follows a testing branch (dev),
# QoS-Ex-install.sh keeps this file as /root/qos-ex-check.sh, from the
# same commit as what it checks. Run as root on the router:
#
#   sh /root/qos-ex-check.sh            read-only report: changes nothing
#   sh /root/qos-ex-check.sh match      the same, plus the game flows and the Ping Filter's
#                                       played server: run it while a match is on
#   sh /root/qos-ex-check.sh TEST ...   also runs the tests named; each one CHANGES something:
#     reload    a reload with nothing changed                no shaping gap
#     burst     three reloads at once                        no shaping gap
#     restart   stop, check nothing is left, start           shaping + Ping Filter off ~10 s
#     ifb       stop, rmmod ifb, start                       shaping off ~10 s
#     branch    update_branch unset, then put back           a settings change, undone
#     redial    ifup wan                                     the internet drops a few seconds
#     rules     each other rule set in turn, then back       a settings change, undone (three reloads)
#     queue     HTB for a moment, then back                  a settings change, undone; shaping off ~10 s twice
#     pfonly    both rates 0 for a moment, then back         a settings change, undone (two reloads):
#                                                            nothing shaped while it runs
#     try       Try first: Competitive for a moment, then    a settings change, undone: nothing the
#               Stop trying                                  Ping Filter decides is blocked meanwhile
#     update    two Update now at once                       runs the updater: installs what changed, if anything
#     speedtest Auto Setup's speed test and queue check      shaping and the Ping Filter off about a
#                                                            minute; traffic to Cloudflare (or LibreSpeed)
#     speedfallback  the same with test_url at a closed      the same; test_url staged for the run
#               port: all of it from LibreSpeed              (never committed), then reverted
#     debug     the sanitized debug report at the end        read-only
#
# Each result line starts PASS, FAIL, INFO or SKIP. Everything is also saved to
# /tmp/qos-ex-check.txt (until a reboot). The report holds LAN and game-server
# addresses and log lines: read it before you post it.

OUT=/tmp/qos-ex-check.txt
Q=/usr/sbin/qos-ex.sh PFB=/usr/sbin/qos-ex-pf.sh INIT=/etc/init.d/qos-ex
STAMP=/var/run/qos-ex-started PFR=/var/run/qos-ex-pingfilter
HOOK=/etc/hotplug.d/iface/99-qos-ex LOCK=/var/run/qos-ex-hotplug.lock
NP=0 NF=0

pass() { NP=$((NP + 1)); echo "PASS $*"; }
fail() { NF=$((NF + 1)); echo "FAIL $*"; }
info() { echo "INFO $*"; }
skip() { echo "SKIP $*"; }
sec()  { echo; echo "== $*"; }
ind()  { sed 's/^/     /'; }
# A key from a saved @@STATE@@ block: kv FILE KEY
kv()   { sed -n "/^@@STATE@@/,/^@@STATE_END@@/s/^$2=//p" "$1" | head -n 1; }
st()   { kv "$T/status" "$1"; }
pfk()  { kv "$T/pf" "$1"; }
ver()  { sed -n 's/^VERSION="\(.*\)"$/\1/p' "$1" 2>/dev/null | head -n 1; }
now()  { cut -d. -f1 /proc/uptime; }
sv()   { sed -n "s/^$1=//p" "$STAMP" 2>/dev/null | head -n 1; }
rootkind()      { tc qdisc show dev "$1" root 2>/dev/null | awk 'NR == 1 { print $2 }'; }
shaper_tables() { nft list tables 2>/dev/null | grep -cE '^table inet qos_ex_(simple|advanced|adaptive)$'; }
txq()  { ls -d /sys/class/net/"$1"/queues/tx-* 2>/dev/null | wc -l; }
lines() { echo $(($(cat "$1" 2>/dev/null | wc -l) + 0)); }
ifbs() { for _d in /sys/class/net/ifb*; do [ -e "$_d" ] && printf '%s ' "${_d##*/}"; done; }
cs()   { read -r _u _ < /proc/uptime; echo "${_u%.*}${_u#*.}"; }   # uptime in hundredths
hp()   { logread -e QoS-Ex-hotplug 2>/dev/null | grep -c "$1"; }
# The service through procd when it runs; the backend itself otherwise.
svc()  {
	if [ -x "$INIT" ] && ubus list service >/dev/null 2>&1; then "$INIT" "$@"
	else QOS_EX_SUPERVISED=1 "$Q" "$@"; fi
}
running() { "$Q" state > "$T/state" 2>/dev/null; [ "$(kv "$T/state" running)" = 1 ]; }
wait_running() {
	_i=0
	while [ "$_i" -lt "$1" ]; do running && return 0; sleep 1; _i=$((_i + 1)); done
	return 1
}

# The qos-ex package's version, empty when it is not installed.
pkgv() {
	if [ -f /lib/apk/db/installed ]; then
		awk '$0 == "P:qos-ex" { f = 1; next } f && /^V:/ { print substr($0, 3); exit } /^$/ { f = 0 }' /lib/apk/db/installed
	elif [ -f /usr/lib/opkg/status ]; then
		awk '$0 == "Package: qos-ex" { f = 1; next } f && /^Version: / { print $2; exit } /^$/ { f = 0 }' /usr/lib/opkg/status
	fi
}
# An installed part, from the qos-ex package: part NAME INSTALLED
part() {
	v=$(ver "$2")
	if [ ! -f "$2" ]; then fail "$1 missing ($2)"
	elif [ -n "$PV" ]; then pass "$1${v:+ $v}, from the qos-ex package $PV"
	else fail "$1${v:+ $v}: no qos-ex package installed - run: sh /root/QoS-Ex-install.sh"; fi
}

versions() {
	sec "Versions"
	info "router: $(cat /tmp/sysinfo/model 2>/dev/null), $(. /etc/openwrt_release 2>/dev/null; echo "$DISTRIB_DESCRIPTION"), kernel $(uname -r), up $(($(now) / 60)) min"
	PV=$(pkgv)
	part "shaper" "$Q"
	part "shaper library" /usr/lib/qos-ex/install.sh
	part "Ping Filter" "$PFB"
	# The app's stylesheet names its version.
	css=/www/luci-static/resources/qos-ex/qos-ex.css
	v=$(sed -n '1s/.*qos-ex-luci v\([0-9][0-9.]*\).*/\1/p' "$css" 2>/dev/null)
	if [ -z "$v" ]; then fail "LuCI app missing"
	elif [ -n "$PV" ]; then pass "LuCI app $v, from the qos-ex package $PV"
	else fail "LuCI app $v: no qos-ex package installed - run: sh /root/QoS-Ex-install.sh"; fi
	[ -f /usr/lib/qos-ex/live.sh ] && pass "/usr/lib/qos-ex/live.sh present (light counters)" || fail "/usr/lib/qos-ex/live.sh missing"
	info "update_branch=$(uci -q get qos-ex.settings.update_branch || echo unset), installed-ref=$(cat /etc/qos-ex/installed-ref 2>/dev/null || echo none)"
	# LuCI app 1.4.1.1: the release the manifest named at the last installer
	# run (installed-release) is what the banner shows beside the name.
	rl=$(cat /etc/qos-ex/installed-release 2>/dev/null)
	if [ -z "$rl" ]; then fail "no /etc/qos-ex/installed-release: the banner shows no release - run: sh /root/QoS-Ex-install.sh"
	elif ! r=$(ubus call qos-ex state 2>/dev/null); then info "ubus call qos-ex state failed (rpcd)"
	elif [ "$(jsonfilter -s "$r" -e '@.release' 2>/dev/null)" = "$rl" ]; then pass "the banner shows release v$rl (installed-release, LuCI app 1.4.1.1)"
	else fail "the banner's release ($(jsonfilter -s "$r" -e '@.release' 2>/dev/null)) is not installed-release ($rl)"; fi
	# LuCI app 1.4.1.2: the Status tile's title shows it too (the counters reply).
	if [ -n "$rl" ] && r=$(ubus call qos-ex counters 2>/dev/null); then
		r=$(jsonfilter -s "$r" -e '@.release' 2>/dev/null)
		if [ "$r" = "$rl" ]; then pass "the Status tile shows release v$rl (the counters reply, LuCI app 1.4.1.2)"
		else fail "the counters reply's release (${r:-none}) is not installed-release ($rl): the Status tile shows no release"; fi
	fi
	if r=$(ubus call qos-ex update_check 2>/dev/null); then
		info "update check: branch=$(jsonfilter -s "$r" -e '@.branch' 2>/dev/null) installed=$(jsonfilter -s "$r" -e '@.installed' 2>/dev/null)" \
			"latest luci=$(jsonfilter -s "$r" -e '@.luci' 2>/dev/null) pf=$(jsonfilter -s "$r" -e '@.pf' 2>/dev/null)" \
			"shaper=$(jsonfilter -s "$r" -e '@.shaper' 2>/dev/null) $(jsonfilter -s "$r" -e '@.error' 2>/dev/null)"
	else
		info "ubus call qos-ex update_check failed (rpcd)"
	fi
}

shaper() {
	sec "Shaper"
	"$Q" status > "$T/status" 2>&1
	s=""; for k in enabled running qdisc nft_mode wan wan_live ifb download_on shape_up shape_dn ul_kbps_eff dl_kbps_eff wash_down; do s="$s $k=$(st $k)"; done
	info "${s# }"
	if [ "$(st running)" = 1 ]; then pass "running"
	elif [ "$(st pf_only)" = 1 ]; then pass "running the Ping Filter only: both rates 0 (shaper 3.2.2.9)"
	else fail "not running (enabled=$(st enabled))"; fi
	for k in root_qdisc ingress_qdisc ifb_up ctinfo nft_table init hotplug; do
		off=0
		[ "$k" = root_qdisc ] && [ "$(st shape_up)" = 0 ] && off=1
		case "$k" in ingress_qdisc|ifb_up|ctinfo) [ "$(st shape_dn)" = 0 ] && off=1 ;; esac
		[ "$k" = nft_table ] && [ "$(st pf_only)" = 1 ] && off=1
		if [ "$off" = 1 ]; then info "$k: not shaped (that direction, or the Ping Filter only)"
		elif [ "$(st $k)" = 1 ]; then pass "health $k"
		else fail "health $k=$(st $k)"; fi
	done
	# Shaper 3.2.3.0: the service is qos-ex; an update took QoS-Ex out.
	o=""
	for x in /etc/init.d/QoS-Ex /etc/rc.d/[SK][0-9][0-9]QoS-Ex /etc/hotplug.d/iface/99-QoS-Ex /var/run/QoS-Ex-hotplug.lock; do
		[ -e "$x" ] && o="$o $x"
	done
	[ -z "$o" ] && pass "no QoS-Ex init script, rc.d link or ifup hook left: the service is qos-ex (shaper 3.2.3.0)" ||
		fail "left from the service's old name:$o"
	if ubus list service >/dev/null 2>&1; then
		ubus call service list > "$T/svc" 2>/dev/null
		jsonfilter -i "$T/svc" -e '@["QoS-Ex"]' >/dev/null 2>&1 && fail "procd still has a service named QoS-Ex" ||
			pass "procd has no service named QoS-Ex (shaper 3.2.3.0)"
		if [ "$(st running)" = 1 ] || [ "$(st pf_only)" = 1 ]; then
			[ "$(jsonfilter -i "$T/svc" -e '@["qos-ex"].instances.pingfilter.running' 2>/dev/null)" = true ] &&
				pass "procd runs the service as qos-ex, its Ping Filter instance up (shaper 3.2.3.0)" ||
				fail "procd runs no Ping Filter instance under qos-ex"
		fi
	fi
	case "$(st wan_match)" in
		1) pass "WAN $(st wan) is the internet line" ;;
		0) fail "WAN mismatch: set to $(st wan), the line is on $(st wan_live)" ;;
		*) info "wan_match=$(st wan_match)" ;;
	esac
	# Shaper 3.2.2.2: the line in use is the lowest-metric default route.
	ip -4 route show default > "$T/routes" 2>/dev/null
	n=$(grep -c '^default' "$T/routes")
	[ "$n" -gt 1 ] && { info "$n IPv4 default routes (more than one line):"; ind < "$T/routes"; }
	w=$(awk '$1 == "default" { d = ""; m = 0; for (i = 2; i < NF; i++) { if ($i == "dev") d = $(i + 1); else if ($i == "metric") m = $(i + 1) + 0 }
		if (d != "" && (b == "" || m < bm)) { b = d; bm = m } } END { print b }' "$T/routes")
	[ -z "$w" ] || { [ "$(st wan_live)" = "$w" ] && pass "wan_live $w: the lowest-metric default route (shaper 3.2.2.2)" || fail "wan_live=$(st wan_live), the lowest-metric default route is on $w"; }
	# Shaper 3.2.2.3: the speed test's routing rules (pref and table 900) go
	# when it ends.
	n=$(ip -4 rule show 2>/dev/null | grep -cE '^900:.* lookup 900( |$)')
	if [ "$n" = 0 ]; then pass "no speed-test routing rule left (shaper 3.2.2.3)"
	elif ! flock -n /var/run/qos-ex-autosetup.lock true 2>/dev/null; then info "a speed test is running: $n routing rule(s) for it"
	else fail "$n speed-test routing rule(s) left (ip -4 rule show: lookup 900)"; fi
	# Shaper 3.2.2.4: Auto Setup's queue check; its two options come with the
	# config top-up.
	v=$(uci -q get qos-ex.autosetup.fit_check) s=$(uci -q get qos-ex.autosetup.fit_sirq_pct)
	if [ -n "$v" ] && [ -n "$s" ]; then pass "autosetup.fit_check=$v, fit_sirq_pct=$s (shaper 3.2.2.4)"
	else fail "autosetup.fit_check / fit_sirq_pct missing (the config top-up adds them)"; fi
	# Shaper 3.3.0.7: a queue keeps up when it carries fit_min_pct of its rate;
	# CAKE is picked within fit_cake_margin of the best.
	v=$(uci -q get qos-ex.autosetup.fit_min_pct) s=$(uci -q get qos-ex.autosetup.fit_cake_margin)
	if [ -n "$v" ] && [ -n "$s" ]; then pass "autosetup.fit_min_pct=$v, fit_cake_margin=$s (shaper 3.3.0.7)"
	else fail "autosetup.fit_min_pct / fit_cake_margin missing (the config top-up adds them)"; fi
	# Shaper 3.2.2.7: the LibreSpeed backup's options, with the top-up.
	v=$(uci -q get qos-ex.autosetup.fallback) s=$(uci -q get qos-ex.autosetup.fallback_list)
	if [ -n "$v" ] && [ -n "$s" ]; then pass "autosetup.fallback=$v, fallback_list=$s (shaper 3.2.2.7)"
	else fail "autosetup.fallback / fallback_list missing (the config top-up adds them)"; fi
	grep -qE '^fit_(cake|hfsc|htb)=.' /var/run/qos-ex-autosetup 2>/dev/null &&
		info "last queue check: $(grep -E '^fitu?_(rate|cake|hfsc|htb)=' /var/run/qos-ex-autosetup | tr '\n' ' ')"
	# Shaper 3.2.2.5: the undo copy names the settings the apply changed.
	if [ -f /etc/qos-ex/autosetup.bak ]; then
		k=$(sed -n '1s/^# autosetup undo://p' /etc/qos-ex/autosetup.bak)
		if [ -n "$k" ]; then pass "Auto Setup's undo copy names what it puts back:$k (shaper 3.2.2.5)"
		else info "Auto Setup's undo copy is from an older shaper: undo puts back every setting Auto Setup can change"; fi
	fi
	[ "$(st offload_sw)$(st offload_hw)" = 00 ] && pass "flow offloading off" || fail "flow offloading on (sw=$(st offload_sw) hw=$(st offload_hw))"
	[ "$(st ct_acct)" = 1 ] && pass "nf_conntrack_acct on" || fail "nf_conntrack_acct=$(st ct_acct)"
	[ -z "$(st pkg_missing)" ] && pass "no package missing" || fail "packages missing: $(st pkg_missing)"
	[ -n "$(st ct_mark_users)" ] && info "the conntrack mark is also used by: $(st ct_mark_users)"
	# Multi-queue CAKE is gone (shaper 3.2.1.0): no status key, no setting.
	grep -q '^cake_mq=' "$T/status" && fail "status still reports cake_mq=$(st cake_mq)" || pass "no cake_mq in the status (multi-queue CAKE removed)"
	v=$(uci -q get qos-ex.cake.mq); [ -z "$v" ] && pass "cake.mq retired from the settings" || fail "cake.mq still set: $v"
	grep 'nat_ingress' "$T/status" | head -n 1 | sed 's/^ *//' | while read -r l; do info "$l"; done
}

nftables() {
	sec "nftables"
	n=$(shaper_tables)
	[ "$n" = 1 ] && pass "one shaper table ($(nft list tables 2>/dev/null | grep -oE 'qos_ex_(simple|advanced|adaptive)'))" || fail "$n shaper tables"
	nft list tables 2>/dev/null | grep -q 'qos_ex_pf$' && info "Ping Filter table qos_ex_pf loaded" || info "no Ping Filter table"
	[ -f /usr/share/nftables.d/ruleset-post/qos-ex.nft ] && pass "fw4 include present" || fail "fw4 include /usr/share/nftables.d/ruleset-post/qos-ex.nft missing"
	n=$(ls /var/run/qos-ex/qos_ex_*.nft 2>/dev/null | wc -l)
	[ "$n" = 1 ] && pass "one loaded rule-set file in /var/run/qos-ex" || fail "$n rule-set files in /var/run/qos-ex"
	for f in /var/run/qos-ex-nft.err /var/run/qos-ex-pingfilter-nft.err; do
		[ -s "$f" ] && { fail "nft error file $f:"; head -n 5 "$f" | ind; }
	done
}

queues() {
	sec "Queues (tc)"
	[ -s "$STAMP" ] || { fail "no start stamp: the shaper is not running"; return; }
	W=$(sv WAN) I=$(sv IFB) DLON=$(sv DLON) QD=$(st qdisc)
	if [ "$(st shape_up)" = 0 ]; then info "upload not shaped"
	else
		k=$(rootkind "$W")
		[ "$k" = "$QD" ] && pass "upload: $W root $k" || fail "upload: $W root ${k:-none} (want $QD)"
	fi
	if [ "$(st shape_dn)" = 0 ]; then info "download not shaped"
	else
		k=$(rootkind "$I")
		[ "$k" = "$QD" ] && pass "download: $I root $k" || fail "download: $I root ${k:-none} (want $QD)"
		if [ "$DLON" = lan ]; then
			tc qdisc show dev "$I" 2>/dev/null | grep -q clsact && pass "clsact on $I (download on the LAN device)" || fail "no clsact on $I"
			[ "$QD" = cake ] && { tc qdisc show dev "$I" root | grep -q nonat && pass "LAN-side CAKE runs nonat" || fail "LAN-side CAKE without nonat"; }
		else
			tc qdisc show dev "$W" 2>/dev/null | grep -q '^qdisc ingress' && pass "ingress qdisc on $W" || fail "no ingress qdisc on $W"
			info "$I: $(txq "$I") TX queue(s)"
		fi
	fi
	# Shaper 3.2.1.6: the fq_codel class queues get a whole MB, which tc
	# prints as "21Mb"; any other size it prints in bytes ("21756150b").
	case "$QD" in hfsc|htb)
		for d in "$W" "$I"; do
			m=$(tc qdisc show dev "$d" 2>/dev/null | sed -n 's/^qdisc fq_codel .* parent 1:1[1-5] .*memory_limit \([0-9]*[KMG]*b\) .*/\1/p' | sort -u | tr '\n' ' ')
			[ -n "$m" ] || continue
			case " $m" in
				*[0-9]b\ *) fail "$d fq_codel memory_limit ${m% } (want whole MB, e.g. 21Mb)" ;;
				*)          pass "$d fq_codel memory_limit ${m% }" ;;
			esac
		done ;;
	esac
	tc qdisc show dev "$W" root 2>/dev/null | head -n 1 | while read -r l; do info "WAN: $l"; done
	[ "$I" != "$W" ] && tc qdisc show dev "$I" root 2>/dev/null | head -n 1 | while read -r l; do info "download: $l"; done
	info "ifb devices: $(ifbs)"
}

# The download's ctinfo action follows the queue type and Wash DSCP Down
# (shaper 3.2.1.1; CAKE + wash without the state bit since 3.2.1.3).
dscp_restore() {
	sec "DSCP restore (shaper 3.2.1.1 - 3.2.1.3)"
	n=$(logread 2>/dev/null | grep -c 'cpmark refused')
	[ "$n" = 0 ] && pass "no 'cpmark refused' in the system log" || fail "$n 'cpmark refused' line(s) in the system log"
	tb=$(nft list tables 2>/dev/null | grep -oE 'qos_ex_(simple|advanced|adaptive)$' | head -n 1)
	if [ -n "$tb" ]; then
		n=$(nft list table inet "$tb" 2>/dev/null | grep -c 'chain set_')
		[ "$n" = 9 ] && pass "$tb: 9 DSCP setter chains" || fail "$tb: $n DSCP setter chains (want 9)"
	fi
	if [ "$tb" = qos_ex_adaptive ]; then
		n=$(nft list map inet qos_ex_adaptive dscp_of 2>/dev/null | grep -o 'jump set_' | wc -l)
		[ "$n" = 9 ] && pass "Adaptive dscp_of map: 9 marks" || fail "Adaptive dscp_of map: $n marks (want 9)"
	fi
	if [ "$(st shape_dn)" != 1 ] || [ ! -s "$STAMP" ]; then info "download not shaped: no restore"; return; fi
	W=$(sv WAN) I=$(sv IFB) QD=$(st qdisc) WD=$(st wash_down)
	if [ "$(sv DLON)" = lan ]; then
		cti() { tc -s filter show dev "$I" egress 2>/dev/null; }
	else
		cti() { tc -s filter show dev "$W" parent ffff: 2>/dev/null; }
		cti | grep -q "Redirect to device $I" && pass "$W ingress redirects to $I" || fail "no redirect to $I on $W ingress"
	fi
	l=$(cti | grep -E '(dscp|cpmark) 0x' | head -n 1)
	d=- c=-
	printf '%s\n' "$l" | grep -qE 'dscp 0x0*3f 0x0*80( |$)' && d=s
	printf '%s\n' "$l" | grep -qE 'dscp 0x0*3f (0x)?0+( |$)' && d=n
	printf '%s\n' "$l" | grep -qE 'cpmark 0x0*bf( |$)' && c=c
	case "$QD$WD" in
		cakeyes)        w=n- f="ctinfo dscp 63 (no state bit)" ;;
		cake*)          w=s- f="ctinfo dscp 63 128" ;;
		hfscyes|htbyes) w=-c f="ctinfo cpmark 0xbf (the mark only)" ;;
		*)              w=sc f="ctinfo dscp 63 128 cpmark 0xbf" ;;
	esac
	[ "$d$c" = "$w" ] && pass "$QD, wash_down=$WD: $f" || fail "$QD, wash_down=$WD: want $f"
	printf '%s\n' "$l" | sed 's/^[[:space:]]*//; s/ installed.*//' | ind
	a=$(cti | sed -n 's/.*\(DSCP set .*\)/\1/p' | head -n 1); sleep 3
	info "ctinfo $a; 3 s later: $(cti | sed -n 's/.*\(DSCP set .*\)/\1/p' | head -n 1)"
	case "$QD" in hfsc|htb)
		n=$(st ifb_filters)
		[ "$n" = 9 ] && pass "$I: 9 fw filters on the connmark" || fail "$I: $n classifying filters (want 9 fw)" ;;
	esac
	# CAKE shapes only its own device: with the download on the LAN device nft
	# washes what leaves by any other (shaper 3.2.1.2).
	if [ "$QD$WD" = cakeyes ] && [ "$(sv DLON)" = lan ]; then
		nft list table inet "$tb" 2>/dev/null | grep -q "oifname != \"$I\"" &&
			pass "WAN traffic that leaves by other devices is washed" || fail "no 'oifname != \"$I\"' wash rule"
	fi
}

# The EF check fixes (shaper 3.2.1.4 / 3.2.1.5): Gaming leaf sfq, Adaptive's
# byte guard, video-call UDP AF41 under CAKE.
# Shaper 3.3.1.0: the nft minor fixes, read off whichever of Simple / Adaptive
# is loaded (a missing part of a loaded table is a FAIL).
nft_minor() {
	if nft list table inet qos_ex_simple >/dev/null 2>&1; then
		r=$(nft list chain inet qos_ex_simple to_ef 2>/dev/null)
		if [ -n "$r" ]; then
			printf '%s\n' "$r" | grep -q '@ef_bytes' && pass "Simple: a gaming device's UDP is guarded, EF under the rate and AF11 over (shaper 3.3.1.0)" || fail "Simple: to_ef has no byte guard"
		else
			info "Simple: no gaming device set, no to_ef guard to check"
		fi
		n=$(nft list chain inet qos_ex_simple forward 2>/dev/null | grep -cE 'tcp dport \{.*\} jump set_af41')
		[ "$n" = 0 ] && pass "Simple: the video-call rule is UDP only (shaper 3.3.1.0)" || fail "Simple: $n TCP video-call rule(s) still in forward"
		nft list chain inet qos_ex_simple forward 2>/dev/null | grep -q 'sport .* jump set_le' && { nft list chain inet qos_ex_simple forward 2>/dev/null | grep 'sport .* jump set_le' | grep -q 'dport !=' && pass "Simple: a bulk source port counts only with a non-web destination (shaper 3.3.1.0)" || fail "Simple: a bulk source-port rule has no web-port exception"; }
		nft list chain inet qos_ex_simple ack_rules 2>/dev/null | grep -q 'jump ack_over' && pass "Simple: ACK thinning checks the slow rate first (shaper 3.3.1.0)"
	fi
	if nft list table inet qos_ex_adaptive >/dev/null 2>&1; then
		nft list chain inet qos_ex_adaptive forward 2>/dev/null | grep -q 'goto ack_cs0' && pass "Adaptive: a Bulk connection's pure ACKs leave Default (shaper 3.3.1.0)" || fail "Adaptive: no pure-ACK rule for Bulk connections in forward"
		nft list chain inet qos_ex_adaptive decide 2>/dev/null | grep 'svc_src' | grep -q 'proto-dst != @web_ports' && pass "Adaptive: a source-port Bulk match needs a non-web destination (shaper 3.3.1.0)" || { nft list chain inet qos_ex_adaptive decide 2>/dev/null | grep -q 'svc_src' && fail "Adaptive: the svc_src match has no web-port exception"; }
		mk=$(nft list chain inet qos_ex_adaptive st_46 2>/dev/null | sed -n 's/.*ct mark set .*\(0x[0-9a-f]*\).*/\1/p' | head -n 1)
		if [ -n "$mk" ]; then
			[ "$(printf '%s' "$mk" | cut -c4)" = 3 ] && pass "Adaptive, Wash DSCP Down off: a device's own EF runs the gaming guard (shaper 3.3.1.0)" || fail "Adaptive st_46 mark $mk has no guard flag"
		fi
		nft list chain inet qos_ex_adaptive ack_rules 2>/dev/null | grep -q 'jump ack_over' && pass "Adaptive: ACK thinning checks the slow rate first (shaper 3.3.1.0)"
	fi
}

ef_fixes() {
	sec "EF fixes (shaper 3.2.1.4 / 3.2.1.5)"
	v=$(st game_qdisc)
	case "$v" in
		sfq)   pass "Gaming leaf qdisc sfq" ;;
		pfifo) fail "Gaming leaf qdisc pfifo: an update from 3.2.1.4 or older moves it to sfq once (picked again since?)" ;;
		*)     info "Gaming leaf qdisc ${v:-unset} (picked by hand)" ;;
	esac
	grep -h 'game_qdisc' /var/log/qos-ex-update.log 2>/dev/null | tail -n 2 | ind
	QD=$(st qdisc)
	case "$QD" in hfsc|htb)
		for d in "$(sv WAN)" "$(sv IFB)"; do
			k=$(tc qdisc show dev "$d" parent 1:10 2>/dev/null | awk 'NR == 1 { print $2 }')
			[ -n "$k" ] || continue
			[ "$k" = "$v" ] && pass "$d 1:10 leaf $k" || fail "$d 1:10 leaf $k (want $v)"
		done ;;
	esac
	# Shaper 3.3.0.11: under HTB, Voice (1:11) ceils at 25% of the shaped rate.
	case "$QD" in htb)
		for d in "$(sv WAN)" "$(sv IFB)"; do
			p=$(tc class show dev "$d" 2>/dev/null | awk 'function b(s, n) { n = s + 0; if (s ~ /[Gg]/) n *= 1e9; else if (s ~ /[Mm]/) n *= 1e6; else if (s ~ /[Kk]/) n *= 1e3; return n }
				$1 == "class" { for (i = 1; i <= NF; i++) if ($i == "ceil") x[$3] = b($(i + 1)) }
				END { if (x["1:1"] > 0 && x["1:11"] > 0) printf "%d", x["1:11"] * 100 / x["1:1"] }')
			[ -n "$p" ] || continue
			[ "$p" -le 25 ] && pass "$d HTB 1:11 ceil is $p% of the shaped rate (shaper 3.3.0.11)" || fail "$d HTB 1:11 ceil is $p% of the shaped rate (want 25%)"
		done ;;
	esac
	nft_minor
	if ! nft list table inet qos_ex_adaptive >/dev/null 2>&1; then
		info "rule set $(st nft_mode): the guard and video-call checks need Adaptive (test 'rules')"; return
	fi
	r=$(nft list chain inet qos_ex_adaptive guard 2>/dev/null | grep '@guard_bytes')
	[ -n "$r" ] && pass "Adaptive gaming guard meters bytes too" || fail "Adaptive guard without @guard_bytes"
	printf '%s\n' "$r" | sed 's/^[[:space:]]*//' | ind
	# The last 0x... of the write is its value (from 3.2.2.2 nft lists `ct mark
	# set ct mark & <keep> | <value>`); the DSCP is in its last two digits.
	mk=$(nft list chain inet qos_ex_adaptive s_call 2>/dev/null | sed -n 's/.*ct mark set .*\(0x[0-9a-f]*\).*/\1/p' | head -n 1)
	w=32 nm=CS4; [ "$QD" = cake ] && w=34 nm=AF41
	[ -n "$mk" ] && [ $((0x${mk#"${mk%??}"} & 63)) = "$w" ] && pass "video-call UDP $nm under $QD" || fail "video-call UDP mark ${mk:-none} (want DSCP $w, $nm)"
	# Shaper 3.3.0.10: no TCP port is CS5 / CS4 (1:11 is UDP only; TCP is 1:12).
	n=$(nft list map inet qos_ex_adaptive svc 2>/dev/null | grep -oE 'tcp \. [0-9-]+ : goto s_(cs5|call)' | wc -l)
	[ "$n" = 0 ] && pass "Adaptive: no TCP port in CS5 / CS4 (1:11 is UDP only, shaper 3.3.0.10)" || fail "Adaptive: $n TCP port(s) in the service map go to CS5 / CS4"
	# Shaper 3.3.0.8: the call rule (udp_call_avgpkt) is off by default, and then
	# the rule set carries no a_call chain at all. On, it is AF41 under every
	# queue (shaper 3.3.0.9; CS4 would be 1:11, the Voice class, with voice).
	ca=$(uci -q get qos-ex.advanced.udp_call_avgpkt); ca=${ca:-0}
	r=$(nft list chain inet qos_ex_adaptive a_call 2>/dev/null)
	if [ "$ca" -gt 0 ] 2>/dev/null; then
		if printf '%s\n' "$r" | grep -q '@call_bytes'; then
			mk=$(printf '%s\n' "$r" | sed -n 's/.*ct mark set .*\(0x[0-9a-f]*\).*/\1/p' | head -n 1)
			[ -n "$mk" ] && [ $((0x${mk#"${mk%??}"} & 63)) = 34 ] && pass "Adaptive call rule on (udp_call_avgpkt $ca): AF41 under $QD, byte cap in a_call (shaper 3.3.0.9)" || fail "Adaptive a_call mark ${mk:-none} (want DSCP 34, AF41)"
		else
			fail "udp_call_avgpkt is $ca but Adaptive has no a_call chain with @call_bytes"
		fi
	else
		[ -z "$r" ] && pass "Adaptive call rule off (udp_call_avgpkt 0): no a_call chain (shaper 3.3.0.8)" || fail "udp_call_avgpkt is 0 but Adaptive has an a_call chain"
	fi
}

# Shaper 3.2.2.2: every conntrack-mark write keeps the bits QoS-Ex does not
# own (0x00ffff40: mwan3's line, other tools' bits); Adaptive's flags and
# generation sit in the top byte. nft lists a write folded, as
# `ct mark set ct mark & 0x00ffffee | 0x000000ae`.
ctmark() {
	sec "Conntrack mark (shaper 3.2.2.2)"
	tb=$(nft list tables 2>/dev/null | grep -oE 'qos_ex_(simple|advanced|adaptive)$' | head -n 1)
	[ -n "$tb" ] || { info "no shaper table"; return; }
	nft list table inet "$tb" > "$T/ctm" 2>/dev/null
	n=$(grep -cE 'ct mark set (0x|[0-9]|ip6? dscp map)' "$T/ctm")
	[ "$n" = 0 ] && pass "$tb: no write of the whole conntrack mark" || { fail "$tb: $n write(s) of the whole conntrack mark"; grep -E 'ct mark set (0x|[0-9]|ip6? dscp map)' "$T/ctm" | head -n 3 | sed 's/^[[:space:]]*//' | ind; }
	n=$(grep -c 'ct mark set ct mark & 0x' "$T/ctm")
	b=$(grep -o 'ct mark set ct mark & 0x[0-9a-f]*' "$T/ctm" | awk '{ h = substr($NF, 3); if (length(h) != 8 || substr(h, 3, 4) != "ffff") b++ } END { print b + 0 }')
	[ "$n" -gt 0 ] && [ "$b" = 0 ] && pass "$tb: all $n conntrack-mark writes keep bits 0x00ffff00" || fail "$tb: $b of $n conntrack-mark writes clear bits 0x00ffff00"
	if [ "$tb" = qos_ex_adaptive ]; then
		grep -qE 'ct mark & 0xf0000080 != 0x[0-9a-f]0000080 jump decide' "$T/ctm" && pass "Adaptive: generation and flags in the top byte" || fail "Adaptive: no top-byte generation test in its forward chain"
	else
		n=$(nft list chain inet "$tb" classify 2>/dev/null | grep -o 'goto cm_' | wc -l)
		[ "$n" = 18 ] && pass "$tb: classify writes through the cm_ chains (the nine marks, IPv4 and IPv6; shaper 3.3.0.3)" || fail "$tb: classify reaches the cm_ chains for $n codepoints (want 18: nine marks, IPv4 and IPv6)"
		nft list chain inet "$tb" forward 2>/dev/null | grep -q 'iifname != "[^"]*" oifname != "[^"]*" accept' && pass "$tb: routed LAN-to-LAN traffic skips the rules (shaper 3.3.0.3)" || fail "$tb: no LAN-to-LAN skip in its forward chain"
	fi
	# Shaper 3.3.0.5: counters only in the nine set_ chains (IPv4 and IPv6).
	n=$(awk '/^[[:space:]]*chain /{ c = $2 } /counter packets/ && c !~ /^set_/ { k++ } END { print k + 0 }' "$T/ctm")
	s=$(awk '/^[[:space:]]*chain /{ c = $2 } /counter packets/ && c ~ /^set_/ { k++ } END { print k + 0 }' "$T/ctm")
	[ "$n" = 0 ] && [ "$s" = 18 ] && pass "$tb: counters only in the set_ chains, 18 (shaper 3.3.0.5)" || fail "$tb: $n counter(s) outside the set_ chains, $s in them (want 0 and 18)"
	if ls /etc/rc.d/S*mwan3 >/dev/null 2>&1; then
		info "mwan3 enabled, mmx_mask $(uci -q get mwan3.globals.mmx_mask || echo '0x3F00 (default)')"
		[ -z "$(st ct_mark_users)" ] && pass "mwan3's mmx_mask is clear of QoS-Ex's bits (0xff0000bf)" || fail "mwan3's mmx_mask overlaps QoS-Ex's bits (ct_mark_users=$(st ct_mark_users))"
	fi
	# Connections marked before the update keep the old bits until they close.
	if command -v conntrack >/dev/null 2>&1; then
		n=$(conntrack -L 2>/dev/null | awk '{ for (i = 1; i <= NF; i++) if ($i ~ /^mark=/) { m = substr($i, 6) + 0; if (int(m / 256) % 256) o++ } } END { print o + 0 }')
		info "connections with mark bits 0x0000ff00 set: $n (3.2.2.2 sets none: mwan3's line, or marks from before the update)"
	fi
}

hook() {
	sec "ifup hook (shaper 3.2.0.8)"
	[ -f "$HOOK" ] || { fail "$HOOK missing"; return; }
	n=$(grep -c hp_again "$HOOK")
	[ "$n" = 4 ] && pass "the ifup hook replays an ifup that comes during a restart (shaper 3.3.1.2)" || fail "hook without the 3.3.1.2 replay (hp_again x$n)"
	grep -q 'a speed test is running, left for its end' "$HOOK" && pass "the hook waits for a speed test to end (shaper 3.3.1.2)" ||
		fail "hook without the speed test wait (shaper 3.3.1.2)"
	grep -q '_as_defer start "shaping starts' /usr/sbin/qos-ex.sh 2>/dev/null &&
		pass "start, stop and reload wait for a speed test to end (shaper 3.3.1.3)" || fail "start / stop / reload do not wait for a speed test (shaper 3.3.1.3)"
	grep -q 'qos-ex-autosetup.defer' "$INIT" 2>/dev/null &&
		pass "the init script starts no Ping Filter while a speed test holds the start back (shaper 3.3.1.4)" || fail "init script without the speed test check (shaper 3.3.1.4)"
	[ -e /var/run/qos-ex-autosetup.defer ] && ! flock -n /var/run/qos-ex-autosetup.lock true 2>/dev/null && info "a start / stop is waiting for the speed test: $(cat /var/run/qos-ex-autosetup.defer)"
	grep -q 'Ping Filter only, nothing to do' "$HOOK" && pass "the hook leaves the Ping Filter only alone on an ifup (shaper 3.2.2.9)" ||
		fail "hook without the Ping Filter only answer (shaper 3.2.2.9)"
	if [ -d "$LOCK" ]; then info "hotplug lock held ($(($(now) - $(cat "$LOCK/ts" 2>/dev/null || echo 0))) s old)"
	else pass "no hotplug lock held"; fi
	logread -e QoS-Ex-hotplug 2>/dev/null | tail -n 4 | ind
}

counters() {
	sec "Counters for the Status tile (LuCI 1.3.8.8)"
	r=$(ubus call qos-ex counters 2>/dev/null) || { fail "ubus call qos-ex counters failed"; return; }
	o=$(jsonfilter -s "$r" -e '@.output' 2>/dev/null) || { fail "the counters reply is not JSON"; return; }
	case "$o" in *@@COUNTERS@@*) pass "the counters reply carries the @@COUNTERS@@ block" ;; *) fail "no @@COUNTERS@@ block in the reply" ;; esac
	info "counters: $(printf '%s\n' "$o" | grep -E '^(qdisc|wan|ifb|ul_kbps|dl_kbps|qd_up|qd_down)=' | tr '\n' ' ')"
	# 10 calls in hundredths of a second = the average call in ms.
	a=$(cs); i=0; while [ $i -lt 10 ]; do ubus call qos-ex counters >/dev/null 2>&1; i=$((i + 1)); done
	b=$(cs); i=0; while [ $i -lt 10 ]; do "$Q" counters >/dev/null 2>&1; i=$((i + 1)); done
	c=$(cs)
	info "counters, average of 10 calls: $((b - a)) ms through rpcd (the light way), $((c - b)) ms through the whole backend"
}

# Both rates 0 (shaper 3.2.2.9): the Ping Filter only. Nothing of QoS-Ex's on
# any device and no shaper rule set; the pages read it from state and from
# the counters. Read-only.
pfonly() {
	sec "Ping Filter only (shaper 3.2.2.9)"
	"$Q" state > "$T/state" 2>/dev/null
	[ "$(kv "$T/state" pf_only)" = 1 ] && pass "state: pf_only=1 (running=$(kv "$T/state" running))" ||
		fail "state: pf_only=$(kv "$T/state" pf_only) under a Ping Filter only stamp"
	if grep -qE '^(WAN|IFB)=' "$STAMP"; then fail "the start stamp names a device: $(grep -E '^(WAN|IFB)=' "$STAMP" | tr '\n' ' ')"
	else pass "the start stamp names no device (another shaper's queue stays its own)"; fi
	n=$(shaper_tables)
	[ "$n" = 0 ] && pass "no shaper rule set loaded" || fail "$n shaper table(s) loaded"
	n=$(ls /var/run/qos-ex/qos_ex_*.nft 2>/dev/null | wc -l)
	[ "$n" = 0 ] && pass "no rule-set file in /var/run/qos-ex" || fail "$n rule-set file(s) in /var/run/qos-ex"
	o=""
	for d in $(ifbs); do
		a=""; [ -r "/sys/class/net/$d/ifalias" ] && read -r a < "/sys/class/net/$d/ifalias"
		[ "$a" = qos-ex ] && o="$o $d"
	done
	[ -z "$o" ] && pass "no IFB of QoS-Ex's" || fail "a QoS-Ex IFB is left:$o"
	w=$(uci -q get qos-ex.settings.wan); k=$(rootkind "$w")
	case "$k" in
		cake|cake_mq|hfsc|htb) info "$w root $k: another shaper's (QoS-Ex built none)" ;;
		*) pass "no shaping queue on $w (root ${k:-none})" ;;
	esac
	r=$(ubus call qos-ex counters 2>/dev/null); o=$(jsonfilter -s "$r" -e '@.output' 2>/dev/null)
	case "$o" in
		*pf_only=1*) pass "the counters reply says the Ping Filter only (Status tile, Stats)" ;;
		*) fail "no pf_only=1 in the counters reply" ;;
	esac
	if [ "$(uci -q get qos-ex.pingfilter.enabled)" = 1 ]; then
		p=$(cat "$PFR/daemon.pid" 2>/dev/null)
		[ -n "$p" ] && kill -0 "$p" 2>/dev/null && pass "the Ping Filter daemon runs (pid $p)" || fail "the Ping Filter is on, but no daemon runs"
		[ -e "$PFR/.stopped" ] && fail "the Ping Filter is parked (.stopped): the 3.2.2.8 fault" || pass "the Ping Filter is not parked"
		nft list tables 2>/dev/null | grep -q 'qos_ex_pf$' && pass "Ping Filter table qos_ex_pf loaded" || fail "no Ping Filter table"
	else
		info "the Ping Filter is off: set it up on Ping Filter -> Dashboard"
	fi
	logread -e QoS-Ex 2>/dev/null | grep 'Ping Filter only' | tail -n 3 | ind
}

# LuCI app 1.4.0.1: the lighter page calls. Read-only (a peek asks the Ping
# Filter for its list once, as LuCI's Status box does).
app_calls() {
	sec "Page calls (LuCI app 1.4.0.1)"
	r=$(ubus call qos-ex logs '{"shaper":5,"pf":5,"update":5}' 2>/dev/null)
	if [ -n "$(jsonfilter -s "$r" -e '@.shaper.output' 2>/dev/null)" ] && [ -n "$(jsonfilter -s "$r" -e '@.nft.output' 2>/dev/null)" ]; then
		pass "logs answers the three logs and the nft errors in one call"
	else
		fail "ubus call qos-ex logs: no shaper / nft part in the reply"
	fi
	# 10 rounds in hundredths of a second = the average round in ms.
	a=$(cs); i=0; while [ $i -lt 10 ]; do ubus call qos-ex logs '{"shaper":50,"pf":50,"update":50}' >/dev/null 2>&1; i=$((i + 1)); done
	b=$(cs); i=0
	while [ $i -lt 10 ]; do
		for s in shaper pf update; do ubus call qos-ex logdump "{\"lines\":50,\"src\":\"$s\"}" >/dev/null 2>&1; done
		ubus call qos-ex nfterr >/dev/null 2>&1; ubus call qos-ex pf_text '{"verb":"nfterr","ip":""}' >/dev/null 2>&1
		i=$((i + 1))
	done
	c=$(cs)
	info "System > Logs, one refresh, average of 10: $((b - a)) ms in one call, $((c - b)) ms as the five calls before"
	# The played server's telemetry: read by the shim, and through the Ping Filter script.
	ip=$(awk -F'\t' 'NR == 1 { print $1 }' "$PFR/live.tsv" 2>/dev/null); [ -n "$ip" ] || ip=192.0.2.1
	a=$(cs); i=0; while [ $i -lt 10 ]; do ubus call qos-ex pf_telemetry "{\"ip\":\"$ip\"}" >/dev/null 2>&1; i=$((i + 1)); done
	b=$(cs); i=0; while [ $i -lt 10 ]; do "$PFB" telemetry "$ip" >/dev/null 2>&1; i=$((i + 1)); done
	c=$(cs)
	info "pf_telemetry for $ip, average of 10: $((b - a)) ms through rpcd (read by the shim), $((c - b)) ms through the Ping Filter script"
	x=$(ubus call qos-ex pf_telemetry "{\"ip\":\"$ip\"}" 2>/dev/null | jsonfilter -e '@.samples[*]' 2>/dev/null | wc -l)
	y=$("$PFB" telemetry "$ip" 2>/dev/null | jsonfilter -e '@.samples[*]' 2>/dev/null | wc -l)
	[ "$x" = "$y" ] && pass "pf_telemetry: the shim and the Ping Filter script give the same $x sample(s)" \
		|| info "pf_telemetry: $x sample(s) by the shim, $y by the Ping Filter script (a sample can land between the two calls: run it again)"
	if [ -d "$PFR" ] && [ ! -e "$PFR/.viewer" ]; then
		ubus call qos-ex pf_servers '{"peek":true}' >/dev/null 2>&1
		[ -e "$PFR/.viewer" ] && info "the page-is-watching mark appeared after a peek: a QoS-Ex page open in a browser leaves it too - close it and run again" \
			|| pass "pf_servers with peek leaves no page-is-watching mark"
	else
		skip "peek: the mark is there now (a QoS-Ex page is open), or the Ping Filter has no run directory"
	fi
	# 1.4.0.2: live reads the queue from the start stamp (HFSC / HTB skip the
	# JSON probe). ubus prints the reply with its own spacing ("kind": "cake"):
	# read it with jsonfilter, never as text.
	q=$(sv QDISC); r=$(ubus call qos-ex live 2>/dev/null)
	case "$q" in
		hfsc|htb) [ -n "$(jsonfilter -s "$r" -e '@.tc.egress.text' 2>/dev/null)" ] && pass "live: the $q classes as text, by the start stamp (1.4.0.2)" \
			|| fail "live: no $q text in the reply" ;;
		cake) if [ -n "$(jsonfilter -s "$r" -e "@.tc.egress.qdisc[@.kind='cake'].kind" -e "@.tc.ingress.qdisc[@.kind='cake'].kind" 2>/dev/null)" ]; then
				pass "live: CAKE as tc JSON (1.4.0.2)"
			else fail "live: no CAKE in the reply"; fi ;;
		*) skip "live: the shaper is not running" ;;
	esac
	a=$(cs); i=0; while [ $i -lt 10 ]; do ubus call qos-ex live >/dev/null 2>&1; i=$((i + 1)); done
	b=$(cs)
	info "live (Stats asks every second), average of 10: $((b - a)) ms"
	# What one poll costs: the banner asks state, the Flows page conntrack.
	a=$(cs); i=0; while [ $i -lt 10 ]; do "$Q" state >/dev/null 2>&1; i=$((i + 1)); done
	b=$(cs); i=0; while [ $i -lt 10 ]; do "$Q" conntrack 50 >/dev/null 2>&1; i=$((i + 1)); done
	c=$(cs)
	info "backend calls, average of 10: state $((b - a)) ms, conntrack 50 $((c - b)) ms"
}

gameflows() {
	sec "Game flows (shaper 3.2.0.7)"
	"$Q" conntrack 50 > "$T/ct" 2>/dev/null
	n=$(lines "$T/ct"); e=$(($(awk -F'\t' '$1 == "udp" && $6 == "ef"' "$T/ct" | wc -l) + 0))
	info "$n flows listed (cap 50), $e EF UDP"
	if [ "$e" -gt 0 ]; then
		f=$(head -n "$e" "$T/ct" | awk -F'\t' '$1 == "udp" && $6 == "ef"' | wc -l)
		[ "$f" = "$e" ] && pass "the $e EF UDP flow(s) come first" || fail "EF UDP flows not first ($f of the first $e rows)"
	else
		info "no EF UDP flow now (run with 'match' while a game is on)"
	fi
	head -n "${1:-3}" "$T/ct" | cut -f1-8 | tr '\t' ' ' | ind
}

# The addresses in @ping_blocked that are not on Always block (the list, or
# a server inside a listed prefix: its row reads blacklist).
pf_blk_extra() {
	_bl=" $(uci -q get qos-ex.pingfilter.blacklist) $(awk -F'\t' '$2 == "blacklist" { printf "%s ", $1 }' "$PFR/servers.tsv" 2>/dev/null) "
	nft list set inet qos_ex_pf ping_blocked 2>/dev/null | tr ',' '\n' \
		| awk '{ for (i = 1; i <= NF; i++) if ($i ~ /^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$/) print $i }' \
		| while read -r _ip; do case "$_bl" in *" $_ip "*) ;; *) printf '%s ' "$_ip" ;; esac; done
}

# Lag Monitor (shaper 3.3.1.6): the slice, its fw4 include, the procd
# instance, fresh readings, the marking table and the flash caps.
lagmon() {
	sec "Lag Monitor"
	_L=/var/run/qos-ex-lagmon
	[ -f /usr/lib/qos-ex/lagmon.sh ] && pass "lagmon.sh sliced from the shaper ($(lines /usr/lib/qos-ex/lagmon.sh) lines)" \
		|| fail "no /usr/lib/qos-ex/lagmon.sh (the shaper's install writes it)"
	grep -q 'include "/var/run/qos-ex-lagmon/\*.nft"' /usr/share/nftables.d/ruleset-post/qos-ex.nft 2>/dev/null \
		&& pass "the fw4 include brings the Lag Monitor table back" || fail "the fw4 include has no Lag Monitor line"
	_e=$(uci -q get qos-ex.lagmon.enabled)
	[ "$_e" = 1 ] || { info "Lag Monitor is off (lagmon.enabled=${_e:-unset})"; return 0; }
	case "$(uci -q get qos-ex.settings.enabled)" in
		1|[Yy][Ee][Ss]|[Oo][Nn]|[Tt][Rr][Uu][Ee]|[Ee][Nn][Aa][Bb][Ll][Ee][Dd]) ;;
		*) info "QoS-Ex is off: Lag Monitor waits for it"; return 0 ;;
	esac
	if ubus call service list '{"name":"qos-ex"}' 2>/dev/null | grep -q '"lagmon"'; then pass "procd runs the lagmon instance"
	else fail "procd has no lagmon instance (service not started, or an older init script)"; fi
	_s=""; { read -r _s < "$_L/status"; } 2>/dev/null
	# Shaper 3.3.2.4: nothing shaped (Ping Filter only, stopped) = it waits.
	if ! [ -f /var/run/qos-ex-started ] || grep -q '^MODE=pf' /var/run/qos-ex-started; then
		[ "$_s" = "en=1 run=0 noshape=1" ] && pass "nothing shaped: Lag Monitor waits (shaper 3.3.2.4)" \
			|| fail "nothing shaped, but Lag Monitor's status reads: ${_s:-none}"
		return 0
	fi
	_ts=$(echo "$_s" | sed -n 's/.* ts=\([0-9]*\).*/\1/p') _iv=$(echo "$_s" | sed -n 's/.* int=\([0-9]*\).*/\1/p')
	if [ -n "$_ts" ] && [ -n "$_iv" ] && [ $(($(date +%s) - _ts)) -le $((3 * _iv + 10)) ]; then
		pass "readings are fresh: $(echo "$_s" | sed 's/ ts=.*//')"
	else fail "no fresh readings in $_L/status (${_s:-none})"; fi
	[ "$(lines "$_L/samples")" -gt 0 ] && info "$(lines "$_L/samples") readings in RAM, $(lines "$_L/events") lag spikes, $(lines "$_L/hourly") hours"
	nft list table inet qos_ex_lagmon 2>/dev/null | grep -q 'ip length 128' \
		&& pass "the Gaming-class marking table is loaded" || fail "the Gaming-class marking table is not loaded"
	# Shaper 3.3.2.3: a small UDP query in the Gaming class beside the pings.
	_u=$(echo "$_s" | sed -n 's/.* udp=\([^ ]*\).*/\1/p')
	if [ -z "$_u" ]; then fail "status has no udp= (shaper 3.3.2.3 times a UDP query)"
	elif [ "$_u" = - ]; then info "the UDP reading is off (lagmon.udp_host)"
	else
		nft list table inet qos_ex_lagmon 2>/dev/null | grep -q "ip daddr $_u udp dport 53 ip length 61" \
			&& pass "the UDP query to $_u goes in the Gaming class (shaper 3.3.2.3)" || fail "no Gaming-class rule for the UDP query to $_u"
		_n=$(tail -n 20 "$_L/samples" 2>/dev/null | awk '$11 ~ /^[0-9]/ { n++ } END { print n + 0 }')
		[ "$_n" -gt 0 ] && pass "UDP readings: $_n of the last 20, low $(echo "$_s" | sed -n 's/.* ubase=\([^ ]*\).*/\1/p') ms" \
			|| fail "no UDP reading in the last 20 ($(echo "$_s" | sed -n 's/.*\(lost_udp=[0-9]*\).*/\1/p'))"
	fi
	for _f in events:330 hourly:792; do
		_n=$(lines "/etc/qos-ex/lagmon/${_f%:*}")
		[ "$_n" -le "${_f#*:}" ] && pass "flash ${_f%:*}: $_n lines (cap ${_f#*:})" || fail "flash ${_f%:*}: $_n lines, over the cap ${_f#*:}"
	done
	[ -s "$_L/events" ] && info "last spike: $(tail -n 1 "$_L/events")"
	return 0
}

pingfilter() {
	sec "Ping Filter"
	"$PFB" status > "$T/pf" 2>&1
	s=""; for k in enabled master_enabled running activity block_mode threshold_ms ping_catch_ms hold_active trying lite offload total allowed blocked whitelist blacklist prereq_ok; do s="$s $k=$(pfk $k)"; done
	info "${s# }"
	if [ "$(pfk enabled)" = 1 ] && [ "$(pfk master_enabled)" = 1 ]; then
		[ "$(pfk running)" = 1 ] && pass "daemon running" || fail "on, but the daemon is not running"
		r=$(nft list chain inet qos_ex_pf enforce 2>/dev/null | sed -n '/hook forward/{n;s/^[[:space:]]*//;p;q}')
		[ "$r" = "meta l4proto != udp return" ] && pass "enforce starts with the UDP gate (2.0.9.0)" || fail "enforce starts with: ${r:-nothing}"
		# 2.0.9.9: the activity counters leave out the ports discovery leaves
		# out, and the first-packets hold holds only flows the device opened.
		c1=$(nft list chain inet qos_ex_pf seen 2>/dev/null)
		if printf '%s\n' "$c1" | grep 'update @' | grep -q 'dport != '; then
			n1=$(printf '%s\n' "$c1" | grep -c pf_udp); k1=$(printf '%s\n' "$c1" | grep pf_udp | grep -c -E '[ds]port != ')
			[ "$n1" -gt 0 ] && [ "$k1" = "$n1" ] && pass "the activity counters leave out the ignored ports, as discovery does (2.0.9.9)" \
				|| fail "the activity counters count the ignored ports ($k1 of $n1 counter rules leave them out)"
			# 2.1.0.4: a block leaves them alone too, by the port at the server's
			# end (dport on the way out, sport on the way back).
			c2=$(nft list chain inet qos_ex_pf enforce 2>/dev/null | grep ' drop' | grep -v pf-hold)
			n2=$(printf '%s\n' "$c2" | grep -c ' drop')
			k2=$(printf '%s\n' "$c2" | grep -c -E 'saddr @pf_gaming_src6? .*udp dport != |daddr @pf_gaming_src6? .*udp sport != ')
			if [ "$n2" -gt 0 ] && [ "$k2" = "$n2" ]; then pass "a block leaves the ignored ports alone ($n2 block rules, 2.1.0.4)"
			else fail "a block drops the ignored ports ($k2 of $n2 block rules leave them out)"; fi
		else
			info "no ignored ports: nothing to leave out of the activity counters or the blocks"
		fi
		case "$(nft list chain inet qos_ex_pf enforce 2>/dev/null | grep pf-hold)" in
			*'ct direction original ct original packets'*) pass "first-packets hold: only flows the device opened (2.0.9.9)" ;;
			*'ct original packets'*) fail "first-packets hold also holds flows a server opened (no ct direction original)" ;;
			'') info "no new-server hold (watch only, a mode being tried, or first_pkts 0)" ;;
			*) info "new-server hold: full hold" ;;
		esac
		# 2.1.0.8: Try first grades as a mode and blocks nothing but Always
		# block: no new-server hold, nothing else in @ping_blocked.
		if [ "$(pfk trying)" = 1 ]; then
			info "a mode is being tried (Try first): nothing it decides is blocked"
			if nft list chain inet qos_ex_pf enforce 2>/dev/null | grep -q pf-hold; then fail "a mode is being tried, but the new-server hold is in"
			else pass "no new-server hold while a mode is tried (2.1.0.8)"; fi
			x=$(pf_blk_extra)
			[ -z "$x" ] && pass "only Always block entries are blocked while a mode is tried (2.1.0.8)" \
				|| fail "blocked while a mode is tried, not on Always block: $(printf '%s' "$x" | cut -c1-200)"
		fi
		# Ping Catch (2.0.9.8): a server whose own ping is over the catch is let
		# in only inside the radius, or while it is played (blocked after it).
		# The Ping Filter's own functions, in a subshell: nothing is written.
		if [ "$(pfk block_mode)" = distance ] && [ "$(pfk ping_catch_ms)" -gt 0 ] 2>/dev/null; then
			# shellcheck disable=SC1091,SC2034,SC2317 # the Ping Filter's code reads them
			x=$(sed '/^case "\${1:-}" in$/,$d' "$PFB" > "$T/pf.lib"; . "$T/pf.lib"
				RUN_LOG=""; _pf_warn_once() { :; }; _pf_warn_clear() { :; }
				pf_load_config; PF_NOW=$(date +%s); _pf_lim; _pf_ir_fill "$PF_SERVERS_TSV"
				while IFS= read -r row <&3; do
					_pf_row "$row"
					[ "$PF_C_STATE" = allowed ] && _pf_src_measured "$PF_C_SRC" && [ "$PF_C_PING" -gt "$_LIM" ] 2>/dev/null || continue
					[ -f "$PF_RUN_DIR/.due-$PF_C_IP" ] && continue
					_pf_in_radius "$PF_C_IP" "$PF_C_LAT" "$PF_C_LON" && continue
					printf '%s %sms; ' "$PF_C_IP" "$PF_C_PING"
				done 3< "$PF_SERVERS_TSV" 2>/dev/null)
			[ -z "$x" ] && pass "Ping Catch: no server outside the radius let in with its own ping over the catch (2.0.9.8)" \
				|| fail "Ping Catch: let in outside the radius with its own ping over the catch: $(printf '%s' "$x" | cut -c1-300)"
			# Ping Catch (2.1.0.0): outside the radius a server gets in on its own
			# ping only. One with none waits in neither set (held), unless its /24
			# group lets it in or it was being played from before.
			# shellcheck disable=SC1091,SC2034,SC2317 # the Ping Filter's code reads them
			x=$(. "$T/pf.lib"
				RUN_LOG=""; _pf_warn_once() { :; }; _pf_warn_clear() { :; }
				pf_load_config; PF_NOW=$(date +%s); _pf_lim; _pf_ir_fill "$PF_SERVERS_TSV"
				if ! { _pf_hold_on && [ "$_HOLD" = first ]; }; then echo SKIP; exit 0; fi
				A=" $(pf_allow_ips 2>/dev/null | tr '\n' ' ') "
				while IFS= read -r row <&3; do
					_pf_row "$row"
					[ "$PF_C_STATE" = allowed ] || continue
					_pf_src_measured "$PF_C_SRC" && [ "$PF_C_PING" -gt 0 ] 2>/dev/null && continue
					case "$A" in *" $PF_C_IP "*) ;; *) continue ;; esac
					_pf_in_radius "$PF_C_IP" "$PF_C_LAT" "$PF_C_LON" && continue
					_pf_in_session "$PF_C_IP" && continue
					_pf_area_verdict "$PF_C_IP" "$PF_C_LAT" "$PF_C_LON"; [ "$_AV" = allowed ] && continue
					printf '%s ~%sms %s; ' "$PF_C_IP" "$PF_C_PING" "$PF_C_SRC"
				done 3< "$PF_SERVERS_TSV" 2>/dev/null)
			case "$x" in
				SKIP) info "Ping Catch with a country list, first_pkts 0 or a mode being tried: a server with no ping of its own is let in on its estimate" ;;
				'') pass "Ping Catch: no server outside the radius let in on no ping of its own (2.1.0.0)" ;;
				*) fail "Ping Catch: let in outside the radius on no ping of its own: $(printf '%s' "$x" | cut -c1-300)" ;;
			esac
		fi
		# 2.1.0.1: a measured server takes the location the cache holds during
		# play too (two a pass), so the servers near it can use its ping.
		n=$(awk -F'\t' -v gf="$PFR/geo-cache.tsv" '
			FILENAME == gf { if ($2 + 0 != 0 && $3 + 0 != 0) G[$1] = 1; next }
			($4 == "icmp" || $4 == "real") && ($5 + 0 == 0 || $6 + 0 == 0) && ($1 in G) { n++ }
			END { print n + 0 }' "$PFR/geo-cache.tsv" "$PFR/servers.tsv" 2>/dev/null)
		if [ "${n:-0}" = 0 ]; then pass "measured servers carry the location the cache holds (2.1.0.1)"
		else info "$n measured server(s) still to take the location the cache holds (two a pass)"; fi
		# 2.1.0.2: handshakes are timed from conntrack events, which another
		# kernel module can take (full-cone NAT built without shared events,
		# after a firewall stop or restart). A 3 s listen while the router looks
		# up a name no cache holds: the events reach a listener, or none.
		if [ "$(pfk hs_rtt)" = 1 ]; then
			conntrack -E -p udp -e NEW -o timestamp > "$T/ctev" 2>&1 & c=$!
			sleep 1; nslookup "qos-ex-check-$$.openwrt.org" >/dev/null 2>&1; sleep 2
			kill "$c" 2>/dev/null; wait "$c" 2>/dev/null
			n=$(grep -c '^\[' "$T/ctev")
			[ "$n" -gt 0 ] && pass "conntrack events reach listeners: $n new UDP flow(s) in 3 s (2.1.0.2)" \
				|| fail "no conntrack events reach listeners in 3 s: handshakes are not timed (a kernel module, full-cone NAT for example, holds them: rmmod nf_conntrack_netlink && modprobe nf_conntrack_netlink)"
			case "$(pfk hs_quiet)" in
				0) pass "the Ping Filter has not found its handshake listener quiet (hs_quiet=0, 2.1.0.2)" ;;
				1) fail "the Ping Filter says its handshake listener hears nothing (hs_quiet=1, 2.1.0.2)" ;;
				*) info "hs_quiet not reported (a Ping Filter older than 2.1.0.2)" ;;
			esac
			# 2.1.0.4: the listener leaves out the Ignore UDP ports set now (it
			# keeps the list it started with: a change starts it again). Each
			# read sits in braces: a process can end while the loop walks /proc,
			# and ash opens a file before a 2>/dev/null after it applies.
			lp=""; li=""
			for p in /proc/[0-9]*; do
				c=""; { read -r c < "$p/comm"; } 2>/dev/null; [ "$c" = awk ] || continue
				{ tr '\0' '\n' < "$p/cmdline"; } 2>/dev/null | grep -qx 'qos_ex_pf=handshake' || continue
				lp=${p#/proc/}; li=$({ tr '\0' '\n' < "$p/cmdline"; } 2>/dev/null | sed -n 's/^ign=//p'); break
			done
			li=$(printf '%s\n' "$li" | awk '{ for (i = 1; i <= NF; i++) { split($i, q, "-"); s = s (s == "" ? "" : ", ") (q[1] == q[2] ? q[1] : $i) } } END { print s }')
			if [ -z "$lp" ]; then info "the handshake listener is not running now"
			elif [ "$li" = "$(pfk ignore_ports)" ]; then pass "the handshake listener leaves out the Ignore UDP ports set now: ${li:-none} (2.1.0.4)"
			else fail "the handshake listener leaves out older Ignore UDP ports: ${li:-none}; set now: $(pfk ignore_ports)"; fi
			# 2.1.1.0: a server forgotten with x or Clear cache is forgotten by
			# the listener too (its program reads the .hsf- token files).
			if [ -n "$lp" ]; then
				if { tr '\0' '\n' < "/proc/$lp/cmdline"; } 2>/dev/null | grep -q 'hsf-'; then
					pass "the handshake listener drops a server forgotten with x or Clear cache (2.1.1.0)"
				else fail "the handshake listener keeps a forgotten server's figure (a listener older than 2.1.1.0)"; fi
			fi
			# 2.1.0.5: a 32-bit conntrack 1.4.8 prints its event times with no
			# usable fraction of a second (its 64-bit time to a 32-bit %ld): the
			# Ping Filter then times no first exchange here (hs_bad=1) and keeps
			# no handshake figure; elsewhere it takes none under 2 ms.
			x=$(awk '/^\[/ { n++; if ($1 !~ /^\[[0-9]+\.[0-9][0-9][0-9][0-9][0-9][0-9]\]$/ || substr($1, length($1) - 6, 6) == "000000") b++ } END { print n + 0, b + 0 }' "$T/ctev")
			hb=$(pfk hs_bad)
			if [ "${x%% *}" = 0 ]; then info "conntrack's event times not checked: no event in 3 s"
			elif [ "${x#* }" = "${x%% *}" ]; then
				info "conntrack on this router prints no usable times ($(grep -m 1 '^\[' "$T/ctev" | cut -f1)): a fault of its 32-bit build"
				case "$hb" in
					1) pass "the Ping Filter times no first exchange here (hs_bad=1, 2.1.0.5)" ;;
					0) if [ -n "$lp" ]; then fail "the Ping Filter still times first exchanges from these times (hs_bad=0)"; else info "hs_bad=0, no listener running"; fi ;;
					*) info "hs_bad not reported (a Ping Filter older than 2.1.0.5)" ;;
				esac
			else
				case "$hb" in
					0) pass "conntrack's event times carry a fraction of a second (2.1.0.5)" ;;
					1) info "the Ping Filter times no first exchange this boot (hs_bad=1), though conntrack's times look right now: a reboot times them again" ;;
					*) info "hs_bad not reported (a Ping Filter older than 2.1.0.5)" ;;
				esac
			fi
			x=$(awk -F'\t' '$4 == "real" { n++; if ($3 + 0 < 2) u++ } END { print n + 0, u + 0 }' "$PFR/servers.tsv" 2>/dev/null)
			if [ "$hb" = 1 ]; then
				if [ "${x%% *}" = 0 ] || [ -z "$x" ]; then pass "no handshake figure kept (hs_bad=1, 2.1.0.5)"
				else fail "${x%% *} handshake figure(s) kept, from times that are no use"; fi
			elif [ "${x#* }" = 0 ] || [ -z "$x" ]; then pass "no handshake figure under 2 ms in the list (2.1.0.5)"
			else fail "${x#* } handshake figure(s) under 2 ms in the list"; fi
		else
			info "handshake timing off (hs_rtt=$(pfk hs_rtt): Lite, or no conntrack tool)"
		fi
		# 2.1.1.1: the conntrack snapshot, taken every daemon loop (each second
		# in a match), hands its awk only the lines of the watched devices. The
		# Ping Filter's own function in a subshell, writing into this check's
		# files: 10 reads, the time of one.
		# shellcheck disable=SC1091,SC2034,SC2317 # the Ping Filter's code reads them
		x=$(sed '/^case "\${1:-}" in$/,$d' "$PFB" > "$T/pf.lib"; . "$T/pf.lib"
			RUN_LOG=""; _pf_warn_once() { :; }; _pf_warn_clear() { :; }
			pf_load_config; PF_CT_DST="$T/ct.dst"; PF_CT_TOT="$T/ct.tot"
			a=$(cs); i=0; while [ $i -lt 10 ]; do _pf_ct_snap; i=$((i + 1)); done
			echo "$(($(cs) - a)) $PF_CT_FRESH")
		n=$(cat /proc/sys/net/netfilter/nf_conntrack_count 2>/dev/null)
		# shellcheck disable=SC2016 # the code's own text, read literally
		if [ "${x#* }" != 1 ]; then
			info "conntrack snapshot not taken (no watched device with an address, or no conntrack table)"
		elif grep -q 'grep -F "\$@" "\$PF_CT_PROC"' "$PFB"; then
			pass "conntrack snapshot reads only the lines of the watched devices: $(lines "$T/ct.dst") row(s) from ${n:-?} entries, ${x%% *} ms a read (2.1.1.1)"
		else
			fail "conntrack snapshot reads every line (a Ping Filter older than 2.1.1.1): ${x%% *} ms a read, ${n:-?} entries"
		fi
		# 2.1.1.2: a server counts as played only once its own packets reach
		# game rate, so one first seen while another server of the same
		# device is played is judged on its own ping (no handoff). The Ping
		# Filter's own session tick and verdict in a subshell, on made-up
		# servers in this check's files: ping mode, an 85 ms limit, a new
		# server at 176 ms a second after another one at game rate.
		# shellcheck disable=SC1091,SC2034,SC2317 # the Ping Filter's code reads them
		x=$(sed '/^case "\${1:-}" in$/,$d' "$PFB" > "$T/pf.lib"; . "$T/pf.lib"
			RUN_LOG=""; _pf_warn_once() { :; }; _pf_warn_clear() { :; }
			pf_load_config; PF_RUN_DIR="$T/hof"; PF_CT_DST="$T/hof/ct"; PF_CT_FRESH=1
			PF_BLOCK_MODE=ping; PF_THRESHOLD_MS=85; PF_COUNTRIES=""; PF_TRYING=0; PF_USER_NOW=0
			mkdir -p "$PF_RUN_DIR"; n=$(date +%s)
			printf '192.0.2.10\t100\t%s\t%s\t%s\t10.0.0.9\n' $((n - 1)) $((n - 1)) $((n - 1)) > "$PF_RUN_DIR/.sess"
			echo $((n - 1)) > "$PF_RUN_DIR/.play-192.0.2.10"
			printf '192.0.2.10\t10.0.0.9\t150\t0\t1\n198.51.100.20\t10.0.0.9\t2\t0\t1\n' > "$PF_CT_DST"
			_pf_sess_tick "$n"; _pf_decide 198.51.100.20 "" 176 real "" "" "" 1 1
			p=no; [ -f "$PF_RUN_DIR/.play-198.51.100.20" ] && p=yes
			echo "$_V $p")
		if [ "$x" = "blocked no" ]; then
			pass "a server new while another is played is judged on its own ping: 176 ms blocked at 85 (2.1.1.2)"
		else
			fail "a server new while another is played is let in on trust, kept for its match (a Ping Filter older than 2.1.1.2): ${x:-no answer}"
		fi
	else
		info "Ping Filter off"
	fi
	m=$(uci -q get qos-ex.pingfilter.max_servers); m=${m:-250}
	n=$(lines "$PFR/prefix.tsv")
	[ "$n" -le 2000 ] && pass "/24 memory: $n rows (at most 2000)" || fail "/24 memory: $n rows (more than 2000)"
	n=$(lines "$PFR/telemetry-hist.tsv")
	[ "$n" -le $((m + 50)) ] && pass "play history: $n rows (at most $((m + 50)))" || fail "play history: $n rows (more than $((m + 50)))"
	# 2.1.0.6 / 2.1.0.7: no graded server or played match with more gaps than
	# can fit (a gap is a silence over 120 ms: 500 a minute at most), on the
	# router or in its copy on flash (a start puts that copy back when the
	# router's list is empty; 2.1.0.7 saves the drop at once).
	fl=""
	for f in "$PFR/telemetry-hist.tsv" "$PFR/sessions.tsv" /etc/qos-ex/pf-cache/telemetry.tsv /etc/qos-ex/pf-cache/sessions.tsv; do
		[ -s "$f" ] && fl="$fl $f"
	done
	if [ -z "$fl" ]; then
		info "no graded servers or played matches yet"
	else
		# shellcheck disable=SC2086 # file paths, no blanks
		x=$(awk -F'\t' '{ g = (FILENAME ~ /sessions/) ? $6 : $7 } $3 + 0 > 0 && g * 120 > $3 * 1000 { n++ } END { print n + 0 }' $fl 2>/dev/null)
		[ "${x:-0}" = 0 ] && pass "no grade or match with more gaps than can fit, live or on flash (2.1.0.7)" \
			|| fail "$x grade(s) or match(es) with more gaps than can fit (over 500 a minute), live or on flash"
	fi
	j=$("$PFB" matchmaking 2>/dev/null)
	jsonfilter -s "$j" -e '@.servers' >/dev/null 2>&1 && pass "matchmaking prints valid JSON (2.0.9.3)" || fail "matchmaking output is not JSON"
	n=$(logread 2>/dev/null | grep -c 'Terminated')
	[ "$n" = 0 ] && pass "no 'Terminated' in the system log" || fail "$n 'Terminated' line(s) in the system log"
	[ -f "$PFR/status" ] && info "PF status file present (a Dashboard is open)" || info "no PF status file (no Dashboard open)"
	info "server list: $(lines "$PFR/servers.tsv") rows live, $(lines /etc/qos-ex/pf-cache/servers.tsv) on flash"
	tail -n 5 /var/log/qos-ex-pf-daemon.log 2>/dev/null | ind
}

logs() {
	sec "Logs"
	tail -n 12 /var/log/qos-ex.log 2>/dev/null | ind
	n=$(logread 2>/dev/null | grep -i 'qos-ex' | grep -ciE 'error|fail')
	info "$n system-log line(s) from QoS-Ex with error or fail"
	logread 2>/dev/null | grep -i 'qos-ex' | grep -iE 'error|fail' | tail -n 5 | ind
	# Shaper 3.2.2.1: the debug report carries the system-log lines.
	"$Q" debug > "$T/debug" 2>&1
	grep -q '^--- system log (QoS-Ex' "$T/debug" && pass "the debug report carries QoS-Ex's system-log lines (shaper 3.2.2.1)" \
		|| fail "no system-log part in the debug report"
}

match() {
	sec "During a match"
	info "Ping Filter activity=$(pfk activity) (in a match: active)"
	gameflows 10
	for f in "$PFR"/.play-*; do
		[ -e "$f" ] || { info "no server in session"; break; }
		ip=${f##*.play-}
		nft get element inet qos_ex_pf ping_allowed "{ $ip }" >/dev/null 2>&1 &&
			pass "played server $ip is in @ping_allowed" || fail "played server $ip is not in @ping_allowed"
	done
	ls "$PFR"/.due-* >/dev/null 2>&1 && info "blocks waiting for the game to end: $(ls "$PFR"/.due-* | sed 's/.*\.due-//' | tr '\n' ' ')"
	if [ "$(pfk hold_active)" = 1 ]; then
		nft list chain inet qos_ex_pf enforce 2>/dev/null | grep -q 'ct original packets' &&
			pass "new-server hold lets the first packets pass (ct original packets)" || info "new-server hold: full hold"
	fi
	W=$(sv WAN)
	[ -n "$W" ] && tc -s qdisc show dev "$W" root 2>/dev/null | grep -E '^ +(Sent|backlog|pk_delay|av_delay|drops|marks) ' | ind
	info "Overview: does Gaming traffic read '↓ x · ↑ y · EF' and match the Gaming flow rows?"
}

test_reload() {
	sec "TEST reload (no shaping gap)"
	u=$(sv UPT); o=$(svc reload 2>&1); sleep 2
	printf '%s\n' "$o" | tail -n 3 | ind
	case "$o" in *"unchanged - kept"*) pass "rule set unchanged - kept" ;; *) info "no 'unchanged - kept' in the reload output" ;; esac
	[ "$(sv UPT)" = "$u" ] && pass "no restart (start stamp kept)" || fail "the shaper restarted (stamp $u -> $(sv UPT))"
	[ "$(shaper_tables)" = 1 ] && pass "one shaper table" || fail "$(shaper_tables) shaper tables"
}

test_burst() {
	sec "TEST burst: three reloads at once (no shaping gap)"
	u=$(sv UPT)
	for i in 1 2 3; do svc reload >/dev/null 2>&1 & done
	wait; sleep 2
	[ "$(shaper_tables)" = 1 ] && pass "one shaper table" || fail "$(shaper_tables) shaper tables"
	k=$(rootkind "$(sv WAN)"); case "$k" in cake|hfsc|htb) pass "WAN root $k" ;; *) fail "WAN root ${k:-none}" ;; esac
	[ "$(sv UPT)" = "$u" ] && pass "no restart" || info "the shaper restarted (stamp $u -> $(sv UPT))"
}

test_restart() {
	sec "TEST restart (shaping and Ping Filter off ~10 s)"
	W=$(sv WAN) I=$(sv IFB) DLON=$(sv DLON)
	t0=$(date '+%Y-%m-%d %H:%M:%S')
	svc stop >/dev/null 2>&1; sleep 2
	# 3.2.3.1: a stop writes one Stopped line to the log (it wrote two).
	ns=$(awk -v t="$t0" '($1 " " $2) >= t && $NF == "Stopped" { n++ } END { print n + 0 }' /var/log/qos-ex.log 2>/dev/null)
	if [ "$ns" = 1 ]; then pass "stopped: one Stopped line in the log (3.2.3.1)"
	else fail "stopped: ${ns:-no} Stopped lines in the log for one stop"; fi
	[ "$(shaper_tables)" = 0 ] && pass "stopped: no shaper table" || fail "stopped: $(shaper_tables) shaper table(s) left"
	k=$(rootkind "$W"); case "$k" in cake|cake_mq|hfsc|htb) fail "stopped: $W still has a $k root" ;; *) pass "stopped: $W root back to ${k:-none}" ;; esac
	if [ "$DLON" = lan ]; then
		tc qdisc show dev "$I" 2>/dev/null | grep -q clsact && fail "stopped: clsact left on $I" || pass "stopped: clsact gone from $I"
	elif [ -n "$I" ]; then
		ip link show "$I" >/dev/null 2>&1 && fail "stopped: $I still there" || pass "stopped: $I removed"
	fi
	[ -f "$STAMP" ] && fail "stopped: start stamp left" || pass "stopped: start stamp removed"
	n=$(ls /var/run/qos-ex/qos_ex_*.nft 2>/dev/null | wc -l)
	[ "$n" = 0 ] && pass "stopped: no rule-set file" || fail "stopped: $n rule-set file(s) left"
	t=$(now); svc start >/dev/null 2>&1
	# 3.2.1.7: once the init script has returned, nothing holds procd's qos-ex
	# lock (before, the Ping Filter's location check kept it up to 25 s).
	h=""
	for p in /proc/[0-9]*; do
		# A process gone before its name is read held nothing (seen in a VM).
		case "$(readlink "$p/fd/1000" 2>/dev/null)" in *procd_qos-ex.lock)
			c=$(cat "$p/comm" 2>/dev/null) && [ -n "$c" ] && h="$h $c/${p#/proc/}" ;; esac
	done
	[ -z "$h" ] && pass "started: procd's qos-ex lock free once the init script returned" || fail "started: procd's qos-ex lock still held by$h"
	wait_running 30 && pass "started: running again after $(($(now) - t)) s" || fail "started: not running after 30 s"
}

test_ifb() {
	sec "TEST ifb (shaping off ~10 s)"
	if [ "$(sv DLON)" = lan ] || [ "$(st shape_dn)" = 0 ]; then skip "the download is not on an IFB"; return; fi
	I=$(sv IFB)
	svc stop >/dev/null 2>&1; sleep 1
	rmmod ifb 2>/dev/null && info "ifb module unloaded" || info "rmmod ifb refused (still in use?)"
	svc start >/dev/null 2>&1
	wait_running 30 || fail "not running 30 s after the start"
	l=$(ifbs)
	[ "$l" = "$I " ] && pass "only $I exists (no ifb0 / ifb1)" || fail "ifb devices: $l(want only $I)"
}

test_branch() {
	sec "TEST branch (update_branch unset, then put back)"
	o=$(uci -q get qos-ex.settings.update_branch) ref=$(cat /etc/qos-ex/installed-ref 2>/dev/null)
	uci -q delete qos-ex.settings.update_branch; uci commit qos-ex
	b=$(jsonfilter -s "$(ubus call qos-ex update_check 2>/dev/null)" -e '@.branch' 2>/dev/null)
	case "$ref" in
		main|dev) [ "$b" = "$ref" ] && pass "unset follows the branch installed ($b)" || fail "unset: updates follow '$b', installed '$ref'" ;;
		*) info "installed-ref '$ref', updates follow '$b'" ;;
	esac
	[ -n "$o" ] && uci set qos-ex.settings.update_branch="$o"
	uci commit qos-ex
	info "update_branch back to ${o:-unset}"
}

# Two Update now at once (LuCI app 1.4.0.0): one starts, the other is refused
# and nothing of it reaches the update log. Runs the updater for real: it
# installs only what changed (nothing on an up-to-date router); an update of
# the app logs LuCI out.
test_update() {
	sec "TEST update (two Update now at once)"
	ubus call qos-ex update_run > "$T/u1" 2>&1 &
	ubus call qos-ex update_run > "$T/u2" 2>&1
	wait
	ok=$(cat "$T/u1" "$T/u2" | grep -c '"ok": true') no=$(cat "$T/u1" "$T/u2" | grep -c 'already running')
	[ "$ok" = 1 ] && [ "$no" = 1 ] && pass "one started, one refused" || { fail "started $ok, refused $no (want 1 and 1)"; cat "$T/u1" "$T/u2" | ind; }
	[ "$ok" = 0 ] && return
	r=$(jsonfilter -s "$(ubus call qos-ex update_log 2>/dev/null)" -e '@.running' 2>/dev/null)
	[ "$r" = true ] && pass "update_log reads running while it works" || info "update_log running=$r (it may have ended already)"
	i=0
	while [ "$(jsonfilter -s "$(ubus call qos-ex update_log 2>/dev/null)" -e '@.running' 2>/dev/null)" = true ] && [ $i -lt 180 ]; do sleep 2; i=$((i + 2)); done
	L=/var/log/qos-ex-update.log
	rc=$(grep -c '^@@RC=' "$L" 2>/dev/null) bad=$(grep -c 'already running' "$L" 2>/dev/null)
	if [ "$rc" = 1 ] && [ "$bad" = 0 ] && grep -q '^@@RC=0' "$L"; then pass "the update log holds one run, ended @@RC=0, after $i s"
	else fail "update log: ${rc:-0} end marker(s), ${bad:-0} 'already running' line(s)"; tail -n 8 "$L" 2>/dev/null | ind; fi
	[ -e /var/run/qos-ex-update-run.lock ] && pass "the start lock exists (/var/run/qos-ex-update-run.lock)" || fail "no /var/run/qos-ex-update-run.lock"
}

# Adaptive for a moment (for a router on another rule set), then the rule set back.
test_rules() {
	sec "TEST rules: each other rule set in turn, then back"
	rm0=$(st nft_mode) ro=$(uci -q get qos-ex.settings.nft_mode)
	for m in simple advanced adaptive; do
		[ "$m" = "$rm0" ] && continue
		uci set qos-ex.settings.nft_mode=$m; uci commit qos-ex
		svc reload >/dev/null 2>&1; sleep 2
		"$Q" status > "$T/status" 2>&1
		[ "$(st nft_mode)" = $m ] && [ "$(shaper_tables)" = 1 ] && pass "$m loaded, one shaper table" || fail "nft_mode=$(st nft_mode), $(shaper_tables) shaper table(s)"
		dscp_restore; ef_fixes; ctmark
	done
	if [ -n "$ro" ]; then uci set qos-ex.settings.nft_mode="$ro"; else uci -q delete qos-ex.settings.nft_mode; fi
	uci commit qos-ex; svc reload >/dev/null 2>&1; sleep 2
	"$Q" status > "$T/status" 2>&1
	[ "$(st nft_mode)" = "$rm0" ] && [ "$(shaper_tables)" = 1 ] && pass "rule set back to $rm0" || fail "rule set $(st nft_mode), want $rm0"
}

# HTB for a moment (for a router on CAKE), then the queue type back. Each
# switch is a full restart: shaping off ~10 s.
test_queue() {
	sec "TEST queue: HTB for a moment, then back"
	q0=$(st qdisc) qo=$(uci -q get qos-ex.settings.qdisc)
	case "$q0" in hfsc|htb) info "already $q0: the sections above cover it"; return ;; esac
	uci set qos-ex.settings.qdisc=htb; uci commit qos-ex
	t0=$(now); svc reload >/dev/null 2>&1
	wait_running 30 && pass "HTB running after $(($(now) - t0)) s" || fail "HTB not running after 30 s"
	"$Q" status > "$T/status" 2>&1
	queues; dscp_restore; ef_fixes
	if [ -n "$qo" ]; then uci set qos-ex.settings.qdisc="$qo"; else uci -q delete qos-ex.settings.qdisc; fi
	uci commit qos-ex
	t0=$(now); svc reload >/dev/null 2>&1
	wait_running 30 && pass "running again after $(($(now) - t0)) s" || fail "not running 30 s after the switch back"
	"$Q" status > "$T/status" 2>&1
	[ "$(st qdisc)" = "$q0" ] && pass "queue type back to $q0" || fail "queue type $(st qdisc), want $q0"
}

# test pfonly: the rates as they were. Also from the exit trap, so a run
# stopped part-way does not leave both rates at 0.
rates_back() {
	[ -f "$T/rates" ] || return 0
	read -r _d _u < "$T/rates"
	rm -f "$T/rates"
	if [ "$_d" = - ]; then uci -q delete qos-ex.settings.download_kbps; else uci set qos-ex.settings.download_kbps="$_d"; fi
	if [ "$_u" = - ]; then uci -q delete qos-ex.settings.upload_kbps; else uci set qos-ex.settings.upload_kbps="$_u"; fi
	uci commit qos-ex
	svc reload >/dev/null 2>&1
}

# Both rates 0 for a moment (the Ping Filter only), then back: two reloads,
# nothing shaped in between; the Ping Filter stays up through both.
test_pfonly() {
	sec "TEST pfonly: both rates 0 for a moment, then back"
	[ "$(sv MODE)" = pf ] && { info "already the Ping Filter only: the section above covers it"; return; }
	running || { skip "the shaper is not running"; return; }
	d0=$(uci -q get qos-ex.settings.download_kbps) u0=$(uci -q get qos-ex.settings.upload_kbps)
	echo "${d0:--} ${u0:--}" > "$T/rates"
	p0=$(cat "$PFR/daemon.pid" 2>/dev/null)
	uci set qos-ex.settings.download_kbps=0; uci set qos-ex.settings.upload_kbps=0; uci commit qos-ex
	t0=$(now); svc reload >/dev/null 2>&1
	i=0; while [ "$i" -lt 20 ] && [ "$(sv MODE)" != pf ]; do sleep 1; i=$((i + 1)); done
	[ "$(sv MODE)" = pf ] && pass "the Ping Filter only $(($(now) - t0)) s after the reload" || fail "no Ping Filter only stamp 20 s after the reload"
	pfonly
	p=$(cat "$PFR/daemon.pid" 2>/dev/null)
	[ -z "$p0" ] || { [ "$p" = "$p0" ] && pass "the Ping Filter stayed up (pid $p0)" || info "the Ping Filter restarted (pid $p0 -> ${p:-none})"; }
	# The ifup hook by hand, as netifd runs it: nothing to do now.
	if [ "$(sv MODE)" = pf ]; then
		a0=$(hp 'Ping Filter only, nothing to do') r0=$(hp 'restarting QoS-Ex')
		ACTION=ifup INTERFACE=wan DEVICE="$(uci -q get qos-ex.settings.wan)" sh "$HOOK"; sleep 2
		if [ "$(hp 'Ping Filter only, nothing to do')" -gt "$a0" ] && [ "$(hp 'restarting QoS-Ex')" = "$r0" ]; then
			pass "ifup: the hook answers Ping Filter only, no restart"
		else fail "ifup: no Ping Filter only answer from the hook, or a restart"; fi
	fi
	rates_back
	t0=$(now)
	wait_running 30 && pass "shaping again $(($(now) - t0)) s after the rates came back" || fail "not shaping 30 s after the rates came back"
	[ "$(sv MODE)" = pf ] && fail "the stamp still says the Ping Filter only" || pass "the start stamp is a shaping one again"
	p=$(cat "$PFR/daemon.pid" 2>/dev/null)
	[ -z "$p0" ] || { [ "$p" = "$p0" ] && pass "the Ping Filter stayed up through both (pid $p0)" || info "the Ping Filter restarted (pid $p0 -> ${p:-none})"; }
}

# test try: what ran before the try. Also from the exit trap, so a run
# stopped part-way does not leave a mode tried.
try_back() {
	[ -f "$T/try" ] || return 0
	rm -f "$T/try"
	[ "$(uci -q get qos-ex.pingfilter.trying)" = 1 ] && "$PFB" try stop >/dev/null 2>&1
	return 0
}

# Try first (Ping Filter 2.1.0.8): Competitive tried for a moment, then Stop
# trying. Nothing the mode decides is blocked meanwhile; after it the mode,
# the limit, the base ping and the hold are as they were.
test_try() {
	sec "TEST try: Competitive tried for a moment, then stopped"
	"$PFB" status > "$T/pf" 2>&1
	{ [ "$(pfk enabled)" = 1 ] && [ "$(pfk running)" = 1 ]; } || { skip "the Ping Filter is not running"; return; }
	[ "$(pfk trying)" = 1 ] && { info "a mode is being tried already: the Ping Filter section covers it"; return; }
	m0=$(uci -q get qos-ex.pingfilter.block_mode) t0=$(uci -q get qos-ex.pingfilter.threshold_ms)
	b0=$(uci -q get qos-ex.pingfilter.base_ms) h0=$(pfk hold_active)
	: > "$T/try"
	"$PFB" try competitive >/dev/null 2>&1 || fail "pingfilter try competitive: rc $?"
	# The re-grade runs in the background: up to 20 s for the sets to follow.
	i=0; x=-
	while [ "$i" -lt 20 ]; do
		sleep 1; i=$((i + 1))
		x=$(pf_blk_extra)
		[ -z "$x" ] && break
	done
	"$PFB" status > "$T/pf" 2>&1
	[ "$(pfk trying)" = 1 ] && pass "trying=1 after try competitive (limit $(pfk threshold_ms) ms)" || fail "trying=$(pfk trying) after try competitive"
	if nft list chain inet qos_ex_pf enforce 2>/dev/null | grep -q pf-hold; then fail "the new-server hold is in while trying"
	else pass "no new-server hold while trying"; fi
	[ -z "$x" ] && pass "only Always block entries are blocked, $i s after the try" \
		|| fail "blocked while trying, not on Always block: $(printf '%s' "$x" | cut -c1-200)"
	j=$("$PFB" servers 2>/dev/null)
	[ "$(jsonfilter -s "$j" -e '@.trying' 2>/dev/null)" = 1 ] && pass "the servers JSON says trying" || fail "the servers JSON has no trying 1"
	n=$(jsonfilter -s "$j" -e '@.servers[@.state="blocked"].ip' 2>/dev/null | grep -c .)
	w=$(jsonfilter -s "$j" -e '@.servers[@.state="would"].ip' 2>/dev/null | grep -c .)
	[ "$n" = 0 ] && pass "no server reads blocked, $w read would block" || fail "$n server(s) read blocked while trying"
	rm -f "$T/try"
	"$PFB" try stop >/dev/null 2>&1 || fail "pingfilter try stop: rc $?"
	"$PFB" status > "$T/pf" 2>&1
	[ "$(pfk trying)" = 0 ] && pass "trying=0 after try stop" || fail "trying=$(pfk trying) after try stop"
	m=$(uci -q get qos-ex.pingfilter.block_mode) t=$(uci -q get qos-ex.pingfilter.threshold_ms) b=$(uci -q get qos-ex.pingfilter.base_ms)
	if [ "$m" = "$m0" ] && [ "$t" = "$t0" ] && [ "$b" = "$b0" ]; then pass "mode, limit and base ping as they were (${m0:-unset}, ${t0:-unset} ms, base ${b0:-unset})"
	else fail "after try stop: ${m:-unset} ${t:-unset} ms base ${b:-unset}, was ${m0:-unset} ${t0:-unset} ms base ${b0:-unset}"; fi
	[ -z "$(uci -q get qos-ex.pingfilter.try_back)" ] && pass "no try_back left" || fail "try_back still set: $(uci -q get qos-ex.pingfilter.try_back)"
	[ "$(pfk hold_active)" = "$h0" ] && pass "the new-server hold as before (hold_active=$h0)" || fail "hold_active=$(pfk hold_active), was $h0"
}

# Puts lagmon.enabled back after test_lagmon.
lm_back() {
	[ -f "$T/lm" ] || return 0
	read -r _v < "$T/lm"; rm -f "$T/lm"
	if [ "$_v" = - ]; then uci -q delete qos-ex.lagmon.enabled; else uci set qos-ex.lagmon.enabled="$_v"; fi
	uci commit qos-ex
	return 0
}

test_lagmon() {
	sec "TEST lagmon: Lag Monitor on for up to 30 s (put back after)"
	[ -f /usr/lib/qos-ex/lagmon.sh ] || { skip "no /usr/lib/qos-ex/lagmon.sh"; return; }
	uci -q get qos-ex.lagmon >/dev/null || { skip "no lagmon section in the config"; return; }
	if [ "$(uci -q get qos-ex.lagmon.enabled)" != 1 ]; then
		echo "$(uci -q get qos-ex.lagmon.enabled || echo -)" > "$T/lm"
		uci set qos-ex.lagmon.enabled=1; uci commit qos-ex
	fi
	_i=0 _n=0
	while [ "$_i" -lt 30 ]; do
		sleep 1; _i=$((_i + 1))
		_n=$(lines /var/run/qos-ex-lagmon/samples)
		grep -q 'run=1' /var/run/qos-ex-lagmon/status 2>/dev/null && [ "$_n" -ge 3 ] && break
	done
	[ "$_n" -ge 3 ] && pass "readings after $_i s ($_n)" || fail "$_n readings after $_i s"
	[ "$(ps w | grep -c '[p]ing -4 -i .* -s 100 ')" -ge 1 ] && pass "Gaming-class ping running" || fail "no Gaming-class ping (-s 100)"
	[ "$(ps w | grep -c '[p]ing -4 -i .* -s 64 ')" = 1 ] && pass "Bulk-class ping running" || fail "no Bulk-class ping (-s 64)"
	[ "$(ps w | grep -c '[p]ing -4 -i .* -s 80 ')" = 1 ] && pass "default-class ping running" || fail "no default-class ping (-s 80)"
	nft list table inet qos_ex_lagmon 2>/dev/null | grep -q 'ip dscp set ef' && pass "pings marked EF by inet qos_ex_lagmon" \
		|| fail "inet qos_ex_lagmon not loaded"
	nft list table inet qos_ex_lagmon 2>/dev/null | grep 'ip length 92' | grep -q 'priority set 1:15' \
		&& pass "downloads ping marked LE, Bulk class (shaper 3.3.1.8)" || fail "downloads ping not marked for the Bulk class"
	nft list table inet qos_ex_lagmon 2>/dev/null | grep 'ip length 108' | grep -q 'priority set 1:13' \
		&& pass "browsing ping marked CS0, default class (shaper 3.3.1.9)" || fail "browsing ping not marked for the default class"
	lm_back
}

test_redial() {
	sec "TEST redial (the internet drops a few seconds)"
	ubus call network.interface.wan status >/dev/null 2>&1 || { skip "no network interface 'wan' (netifd)"; return; }
	W=$(sv WAN) QD=$(st qdisc)
	r0=$(hp 'restarting QoS-Ex') a0=$(hp 'already shaping')
	t=$(now); ifup wan; ok=0; i=0
	while [ $i -lt 60 ]; do
		sleep 2; i=$((i + 2))
		# A restart (PPPoE: the device is new), or "already shaping" (a WAN
		# device that stayed, e.g. DHCP on a port).
		if { [ "$(hp 'restarting QoS-Ex')" -gt "$r0" ] || [ "$(hp 'already shaping')" -gt "$a0" ]; } && [ ! -d "$LOCK" ]; then
			[ "$(rootkind "$W")" = "$QD" ] && { ok=1; break; }
		fi
	done
	[ "$ok" = 1 ] && pass "shaped again $(($(now) - t)) s after ifup ($W root $(rootkind "$W"))" || fail "not shaped 60 s after ifup ($W root $(rootkind "$W"))"
	sleep 8
	r=$(hp 'restarting QoS-Ex') a=$(hp 'already shaping')
	[ $((r - r0)) = 1 ] && pass "one restart for the redial" || info "$((r - r0)) restarts for one redial"
	info "$((a - a0)) 'already shaping' answer(s) (wan6 after wan, or a WAN device that stayed)"
	logread -e QoS-Ex-hotplug 2>/dev/null | tail -n 4 | ind
	ping -c 1 -W 3 1.1.1.1 >/dev/null 2>&1 && info "internet back (ping 1.1.1.1)" || info "no reply from 1.1.1.1 yet"
}

# The real speed test, its phases followed in its state file, then what it
# left: shaping as before, nothing of the queue check, no routing rule.
test_speedtest() {
	if [ -n "${SPT_NAME:-}" ]; then sec "TEST $SPT_NAME (shaping off about a minute)"
	else sec "TEST speedtest: Auto Setup's speed test and queue check (shaping off about a minute)"; fi
	R=/var/run/qos-ex-autosetup
	w0=0; running && w0=1
	W=$(st wan_live); [ -n "$W" ] || W=$(st wan)
	QD=$(rootkind "$W")
	: > "$T/phases"
	t=$(now)
	"$Q" autosetup speedtest > "$T/speed.out" 2>&1 &
	p=$!
	while kill -0 "$p" 2>/dev/null; do
		ph=$(sed -n 's/^phase=//p' "$R" 2>/dev/null) fn=$(sed -n 's/^fit_now=//p' "$R" 2>/dev/null)
		[ -n "$ph" ] && echo "$ph${fn:+:$fn}" >> "$T/phases"
		sleep 1
	done
	wait "$p"; rc=$?
	seen=$(uniq "$T/phases" | tr '\n' ' ')
	info "phases seen in $(($(now) - t)) s: $seen"
	if [ "$rc" = 0 ]; then pass "speed test finished"
	else fail "speed test rc=$rc: $(tail -n 2 "$T/speed.out" | tr '\n' ' ')"; fi
	for k in down up; do
		case " $seen " in *" $k "*) pass "the page is told the $k phase (shaper 3.2.2.4)" ;; *) fail "no $k phase in the state file" ;; esac
	done
	info "$(grep -E '^(down_kbps|up_kbps|cpu_down|sirq_down|sirqmax_down|drops_down|cpu_up|sirqmax_up|drops_up|limit_down|limit_up|bound|fail_down|fail_up|fails_down|fails_up|src_down|src_up|ls_server|var_down|var_up)=' "$R" | tr '\n' ' ')"
	if grep -q '^fail_down=' "$R"; then pass "the result keeps each direction's last fetch error (shaper 3.2.2.6)"
	else fail "no fail_down= in the result (shaper 3.2.2.6 keeps it)"; fi
	if grep -q '^fails_down=' "$R"; then pass "the result counts each direction's failed fetches (shaper 3.2.2.8)"
	else fail "no fails_down= in the result (shaper 3.2.2.8 keeps it)"; fi
	v=$(sed -n 's/^var_down=//p' "$R")
	case "$v" in
		'') if grep -q '^var_down=' "$R"; then info "how much the download moved: under 3 seconds measured (no figure)"
		    else fail "no var_down= in the result (shaper 3.3.2.0 keeps how much the rate moved)"; fi ;;
		*[!0-9]*) fail "var_down=$v is not a number" ;;
		*) pass "the result keeps how much the rate moved: download ${v}% (shaper 3.3.2.0)" ;;
	esac
	# Shaper 3.3.2.2: small web requests timed beside the ping (a line can
	# let ping through a queue that holds the rest).
	v=$(sed -n 's/^lat_idle=//p' "$R")
	if ! grep -q '^lat_idle=' "$R"; then fail "no lat_idle= in the result (shaper 3.3.2.2 times web requests)"
	elif [ -z "$v" ]; then info "no web request to the test server answered (lat_idle empty): the grade uses the ping"
	else pass "web requests timed: $(grep -E '^(ping|lat)_(idle|down|up)=' "$R" | tr '\n' ' ')(shaper 3.3.2.2)"; fi
	if [ "$(uci -q get qos-ex.autosetup.fit_check)" = 0 ]; then
		info "the queue check is off (autosetup.fit_check 0)"
	elif grep -qE '^fit_(cake|hfsc|htb)=(pass|fail),' "$R"; then
		pass "queue check: $(grep -E '^fit_(rate|cake|hfsc|htb)=' "$R" | tr '\n' ' ')"
		case " $seen " in *" fit:"*) pass "the page is told which queue is being checked" ;; *) fail "no fit phase in the state file" ;; esac
		# Shaper 3.3.0.7: all three queues, and the upload too.
		n=$(grep -cE '^fit_(cake|hfsc|htb)=(pass|fail|missing)' "$R")
		if [ "$n" = 3 ]; then pass "the download's queue check ran all three queues (shaper 3.3.0.7)"
		else fail "the download's queue check has $n of 3 queues: $(grep -E '^fit_' "$R" | tr '\n' ' ')"; fi
		if grep -qE '^fitu_(cake|hfsc|htb)=(pass|fail),' "$R"; then
			pass "upload queue check: $(grep -E '^fitu_(rate|cake|hfsc|htb)=' "$R" | tr '\n' ' ')"
			case " $seen " in *" fitu:"*) pass "the page is told the upload's queue check (shaper 3.3.0.7)" ;; *) fail "no fitu phase in the state file" ;; esac
		else fail "no upload queue check: $(grep -E '^fitu_' "$R" | tr '\n' ' ')"; fi
		# The queue Auto Setup picks from it, and what each holds.
		v=$(qos-ex.sh autosetup suggest 2>/dev/null)
		info "$(printf '%s\n' "$v" | grep -E '^(fitq\||(set|keep)\|settings\.qdisc\|)' | tr '\n' ' ')"
	elif grep -qE '^fit_(cake|hfsc|htb)=nodata,' "$R"; then
		info "queue check could not measure (its fetches kept failing, or under half its rate arrived): $(grep -E '^fit_(rate|cake|hfsc|htb)=' "$R" | tr '\n' ' ')"
	else
		fail "no queue checked: $(grep -E '^fit_' "$R" | tr '\n' ' ')"
	fi
	if [ "$w0" = 1 ]; then
		if wait_running 30; then pass "shaping running again ($(rootkind "$W") on $W)"
		else fail "shaping not running 30 s after the test"; fi
		if [ "$(rootkind "$W")" = "$QD" ]; then pass "$W root back to $QD"
		else fail "$W root $(rootkind "$W"), was $QD"; fi
	else
		if tc qdisc show dev "$W" 2>/dev/null | grep -q 'qdisc ingress '; then fail "an ingress qdisc is left on $W"
		else pass "no ingress qdisc left on $W"; fi
		n=0; for d in /sys/class/net/ifb*; do [ -r "$d/ifalias" ] && [ "$(cat "$d/ifalias")" = qos-ex ] && n=$((n + 1)); done
		if [ "$n" = 0 ]; then pass "no QoS-Ex IFB left"
		else fail "$n QoS-Ex IFB(s) left: $(ifbs)"; fi
	fi
	n=$(ip -4 rule show 2>/dev/null | grep -cE '^900:.* lookup 900( |$)')
	if [ "$n" = 0 ]; then pass "no speed-test routing rule left"
	else fail "$n speed-test routing rule(s) left"; fi
	grep 'queue check' "$T/speed.out" | ind
	"$Q" autosetup suggest 2>/dev/null | grep -E '^(set|keep)\|settings\.qdisc\|' | while read -r l; do info "Auto Setup's queue: $l"; done
}

# The speed test with test_url at a closed local port, for this run only
# (staged, never committed; reverted at the end, and by the exit trap on a
# stop): every part must come from a LibreSpeed server (shaper 3.2.2.7).
test_speedfallback() {
	R=/var/run/qos-ex-autosetup
	: > "$T/rv"
	uci -q set qos-ex.autosetup.test_url=http://127.0.0.1:9
	SPT_NAME="speedfallback: the speed test with test_url at a closed port"
	test_speedtest
	SPT_NAME=""
	uci -q revert qos-ex.autosetup.test_url; rm -f "$T/rv"
	if [ "$(sed -n 's/^src_down=//p' "$R")" = librespeed ] && [ "$(sed -n 's/^src_up=//p' "$R")" = librespeed ]; then
		pass "download and upload from LibreSpeed: $(sed -n 's/^ls_server=//p' "$R") (shaper 3.2.2.7)"
	else
		fail "not from LibreSpeed: $(grep -E '^(phase|src_down|src_up|ls_server|msg)=' "$R" | tr '\n' ' ')"
	fi
	if uci -q changes qos-ex | grep -q test_url; then fail "test_url still staged: run uci revert qos-ex.autosetup.test_url"
	else pass "test_url as it was (nothing staged)"; fi
}

main() {
	echo "QoS-Ex check $(date '+%Y-%m-%d %H:%M:%S'), script #$(sha256sum "$0" 2>/dev/null | cut -c1-10), arguments: ${*:-none}"
	versions; shaper
	# The Ping Filter only (both rates 0): no queue or rule set to check.
	if [ "$(sv MODE)" = pf ]; then pfonly
	else nftables; queues; dscp_restore; ef_fixes; ctmark; fi
	hook; counters; app_calls; gameflows; pingfilter; lagmon; logs
	for a in "$@"; do
		case "$a" in
			match) match ;;
			reload|burst|restart|ifb|branch|redial|rules|queue|pfonly|try|update|speedtest|speedfallback|lagmon) "test_$a" ;;
			debug) sec "Debug report (sanitized)"; cat "$T/debug" 2>/dev/null || "$Q" debug 2>&1 ;;
			*) sec "Unknown argument: $a" ;;
		esac
	done
	sec "Summary: $NP PASS, $NF FAIL"
}

[ "$(id -u)" = 0 ] || { echo "Run as root."; exit 1; }
# The work files and the report sit in a mktemp directory, and the report is
# then renamed into place: a fixed /tmp name is anyone's to plant. A run
# that is interrupted keeps what it had written.
T=$(mktemp -d /tmp/qos-ex-check.XXXXXX) || { echo "mktemp failed"; exit 1; }
trap 'rates_back; try_back; lm_back; [ -f "$T/rv" ] && uci -q revert qos-ex.autosetup.test_url; mv -f "$T/report" "$OUT" 2>/dev/null; rm -rf "$T"' EXIT
trap 'exit 1' INT TERM
main "$@" 2>&1 | tee "$T/report"
mv -f "$T/report" "$OUT" && { echo; echo "Saved to $OUT"; }
