#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-or-later
# Replays Auto Setup's queue-check results through the real _as_fitq: the
# 18:43 and 20:21 runs of Ash's R6S (hfsc and htb held, cake short; then every
# upload queue short with cores to spare). Run: sh tools/test-fitq.sh
cd "$(dirname "$0")/.." || exit 1
T=$(mktemp -d) || exit 1
trap 'rm -rf "$T"' EXIT
for f in _as_fitq _as_fit_load _as_fit_held _as_fit_th _as_fit_mn _as_fit_mb _as_kv _as_note _isnum; do
	F=lib/install.sh; [ "$f" = _isnum ] && F=QoS-Ex.sh
	sed -n "/^$f() {/,/^}/p" "$F" > "$T/f.$f"
	[ -s "$T/f.$f" ] || { echo "no $f in $F"; exit 1; }
	# shellcheck disable=SC1090  # the function just cut out
	. "$T/f.$f"
done
_as_num() { case "$1" in fit_min_pct) echo 97 ;; fit_sirq_pct) echo 80 ;; fit_cake_margin) echo 10 ;; *) echo "$2" ;; esac; }
_as_fresh() { return 0; }
# shellcheck disable=SC2034  # read by the functions above
AS_WAN=w
# shellcheck disable=SC2034
AS_RUN=$T/run
OUT=""; _qsel=""; _w=""; _fcapd=""; _fcapu=""; _fnone=""; _fstop=""
fail=0
run() {   # the rates the page would need: $1 down, $2 up
	_qsel=""; _w=""; _fcapd=""; _fcapu=""; _fnone=""; _fstop=""
	_as_fitq "$1" "$2" > "$T/out"
	OUT=$(cat "$T/out")
}
ok() { echo "ok   $1"; }
bad() { echo "FAIL $1"; printf '%s\n' "$OUT"; fail=1; }
# 18:43: cake short on download, hfsc and htb pass both ways.
cat > "$T/run" <<'R'
phase=done
wan=w
fit_rate=2113756
fit_cake=fail,1281496,40,0,6
fit_hfsc=pass,2114819,45,0,9
fit_htb=pass,2108545,45,0,6
fitu_rate=1760856
fitu_cake=fail,1707510,61,0,6
fitu_hfsc=pass,1820636,51,0,6
fitu_htb=pass,1821877,50,0,6
R
run 2113756 1760856
if [ "$_qsel" = hfsc ] && [ -z "$_fcapd$_fcapu" ]; then ok "18:43 picks hfsc, rates uncut"; else bad "18:43: qsel=$_qsel capd=$_fcapd capu=$_fcapu"; fi
# 20:21: the upload load did not fill the rate: every queue short, cores spare.
cat > "$T/run" <<'R'
phase=done
wan=w
fit_rate=2061680
fit_cake=fail,1287534,45,0,7
fit_hfsc=pass,2054689,43,0,7
fit_htb=pass,2064463,44,0,6
fitu_rate=1804056
fitu_cake=fail,1123020,32,0,6
fitu_hfsc=fail,1129619,24,0,6
fitu_htb=fail,906730,21,0,6
R
run 2061680 1804056
if [ "$_qsel" = hfsc ] && [ -z "$_fcapd$_fcapu" ]; then ok "20:21 picks hfsc, rates uncut"; else bad "20:21: qsel=$_qsel capd=$_fcapd capu=$_fcapu"; fi
case "$OUT" in *"upload queue check never filled"*) ok "20:21 says why" ;; *) bad "20:21 gives no reason" ;; esac
case "$OUT" in *"download queue check never filled"*) bad "20:21 blames the download load" ;; *) ok "20:21 download is measured" ;; esac
# A real limit: every queue short with a core at the limit still counts.
cat > "$T/run" <<'R'
phase=done
wan=w
fit_rate=1000000
fit_cake=fail,400000,95,0,6
fit_hfsc=fail,500000,92,0,6
fit_htb=fail,600000,90,0,6
R
run 1000000 0
case "$OUT" in *"never filled"*) bad "busy cores are called the load" ;; *) ok "busy cores still count" ;; esac
if [ -n "$_fnone" ] || [ -n "$_fcapd" ]; then ok "busy cores: the rate is cut"; else bad "busy cores: not cut"; fi
exit $fail
