#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-or-later
# The game list: the checker (_pf_games_check) and the loader (_pf_games_ports)
# cut out of QoS-Ex-PF.sh and run on small lists. Run: sh tools/test-games.sh
# shellcheck disable=SC2034  # the variables are read by functions cut out of QoS-Ex-PF.sh
cd "$(dirname "$0")/.." || exit 1
T=$(mktemp -d) || exit 1
trap 'rm -rf "$T"' EXIT
for f in _isnum _pf_ports_norm _pf_games_check _pf_games_ports _pf_auto_ports _pf_games_ref pf_games_refresh pf_ports_report pf_ports_report_url _pf_urlenc; do
	sed -n "/^$f() {/,/^}/p" QoS-Ex-PF.sh > "$T/f.$f"
	[ -s "$T/f.$f" ] || { echo "no $f in QoS-Ex-PF.sh"; exit 1; }
	# shellcheck disable=SC1090  # the function just cut out
	. "$T/f.$f"
done
FAIL=0
ok() { echo "ok   $1"; }
bad() { echo "FAIL $1"; FAIL=1; }
H='id	name	platform	ports	status	note'
row() { printf '%s\t%s\t%s\t%s\tconfirmed\t-\n' "$1" "$2" "$3" "$4"; }
chk() {   # name expect(0|1) file
	_pf_games_check "$3" > "$T/out" 2>&1; r=$?
	[ "$r" = "$2" ] && ok "$1" || { bad "$1 (exit $r, wanted $2)"; cat "$T/out"; }
}
{ echo "$H"; echo "# a comment"; row fortnite Fortnite ps5 "9100-9200, 15112"; row fortnite Fortnite pc 9100-9200; row other Other ps5 20000; } > "$T/good"
chk "valid list passes" 0 "$T/good"
{ echo "$H"; row a A ps5 9100; row a A ps5 9200; } > "$T/dup";            chk "duplicate id+platform fails" 1 "$T/dup"
{ echo "$H"; row a A ps5 3074; } > "$T/p3074";                           chk "port 3074 fails" 1 "$T/p3074"
{ echo "$H"; row a A ps5 3478-3479; } > "$T/pstun";                      chk "a refused range fails" 1 "$T/pstun"
{ echo "$H"; row a A ps5 70000; } > "$T/big";                            chk "port above 65535 fails" 1 "$T/big"
{ echo "$H"; row a A ps5 500; } > "$T/low";                              chk "port under 1024 fails" 1 "$T/low"
{ echo "$H"; row a A wii 9100; } > "$T/plat";                            chk "unknown platform fails" 1 "$T/plat"
{ echo "$H"; row a A ps5 9100-9200; row b B ps5 9150; } > "$T/shared";   chk "port shared on one platform fails" 1 "$T/shared"
{ echo "$H"; row a A ps5 9100-9200; row b B xbox 9150; } > "$T/shx";     chk "same port on two platforms passes" 0 "$T/shx"
{ echo "$H"; row a A ps5 20000-30000; } > "$T/wide";                     chk "range over 1000 ports fails" 1 "$T/wide"
{ echo "$H"; printf 'a\tA\tps5\t9100\n'; } > "$T/cols";                  chk "wrong column count fails" 1 "$T/cols"
: > "$T/empty";                                                          chk "empty file fails" 1 "$T/empty"
printf '<html>404</html>\n' > "$T/html";                                 chk "an HTML page fails" 1 "$T/html"
chk "the repo's games.tsv passes" 0 games.tsv

PF_GAMES_FILE=$T/good
eq() { [ "$2" = "$3" ] && ok "$1" || bad "$1 (got '$2', wanted '$3')"; }
eq "ticked game gives its ports" "$(_pf_games_ports fortnite:ps5)" "9100-9200 15112-15112"
eq "platform mismatch gives none" "$(_pf_games_ports fortnite:xbox)" ""
eq "unknown id gives none" "$(_pf_games_ports nothing:ps5)" ""
eq "two games join" "$(_pf_games_ports fortnite:pc other:ps5)" "9100-9200 20000-20000"
eq "the sixth game is ignored" "$(_pf_games_ports x1:ps5 x2:ps5 x3:ps5 x4:ps5 x5:ps5 other:ps5)" ""
PF_GAMES_FILE=$T/good
ports() { _pf_auto_ports "$1" "$2"; echo "$PF_AUTO_PORTS_AWK"; }
eq "no games, no ports: 3074 as before" "$(ports "" "")" "3074-3074"
eq "no games: the typed ports" "$(ports "30000-30070" "")" "30000-30070"
eq "a game drops generic 3074" "$(ports "3074" "fortnite:ps5")" "9100-9200 15112-15112"
eq "a game adds to extra ports" "$(ports "40000" "fortnite:ps5")" "40000-40000 9100-9200 15112-15112"
eq "a ticked game with no ports watches nothing" "$(ports "3074" "nothing:ps5")" ""
PF_GAMES_FILE=$T/none
eq "no file gives none" "$(_pf_games_ports fortnite:ps5)" ""

# --- refresh: the repo's files come from a folder; uci, msg and err are stubs ---
msg() { :; }
err() { echo "$*" >> "$T/errs"; }
uci() { echo "$UBR"; }
UBR=dev; eq "ref from the update branch setting" "$(_pf_games_ref)" "dev"
UBR=""; eq "ref falls back to main" "$(_pf_games_ref)" "main"
UCI_CFG=qos-ex; PF_RUN_DIR=$T/run; PF_GAMES_ETC=$T/etc/games.tsv
mkdir -p "$T/repo" "$T/etc"
_pf_fetch() {   # secs, then wget args: -T n -qO file url
	for _a in "$@"; do _u=$_a; done; _o=""
	while [ $# -gt 0 ]; do [ "$1" = -qO ] && { _o=$2; break; }; shift; done
	[ -f "$T/repo/${_u##*/}" ] || return 1
	cp "$T/repo/${_u##*/}" "$_o"
}
sums() { ( cd "$T/repo" && sha256sum games.tsv | sed 's/ [ *]/  /' > SHA256SUMS ); }
cp "$T/good" "$T/repo/games.tsv"; sums
echo old > "$T/etc/games.tsv"
pf_games_refresh quiet; r=$?
[ "$r" = 0 ] && cmp -s "$T/good" "$T/etc/games.tsv" && ok "a good list replaces the old" || bad "good list not installed (exit $r)"
echo old > "$T/etc/games.tsv"; echo tampered >> "$T/repo/games.tsv"
pf_games_refresh quiet; r=$?
[ "$r" != 0 ] && [ "$(cat "$T/etc/games.tsv")" = old ] && ok "a checksum mismatch keeps the old list" || bad "mismatch accepted (exit $r)"
printf '<html>404</html>\n' > "$T/repo/games.tsv"; sums
pf_games_refresh quiet; r=$?
[ "$r" != 0 ] && [ "$(cat "$T/etc/games.tsv")" = old ] && ok "an HTML page keeps the old list" || bad "html accepted (exit $r)"
cp "$T/p3074" "$T/repo/games.tsv"; sums
pf_games_refresh quiet; r=$?
[ "$r" != 0 ] && [ "$(cat "$T/etc/games.tsv")" = old ] && ok "a list the checker rejects keeps the old list" || bad "bad list accepted (exit $r)"
rm -f "$T/repo/games.tsv" "$T/repo/SHA256SUMS"
pf_games_refresh quiet; r=$?
[ "$r" != 0 ] && [ "$(cat "$T/etc/games.tsv")" = old ] && ok "no reply keeps the old list" || bad "failed fetch changed the list (exit $r)"

# --- the recorder's report and the Report link ---
PF_GAMES_ETC=$T/good; PF_GAMES_PKG=$T/none; PF_RUN_DIR=$T/run2; mkdir -p "$PF_RUN_DIR"
PF_PORTS_TSV=$T/ports.tsv
printf '1000\t9150\t50000\t60\t3000\t50.0\t1\n1100\t12345\t50001\t90\t4000\t44.4\t0\n' > "$PF_PORTS_TSV"
pf_ports_report > "$T/rep"
grep -q '9150.*fortnite:ps5,fortnite:pc$' "$T/rep" && ok "a play on a listed port names its games" || { bad "game column"; cat "$T/rep"; }
grep -q '12345.*[[:space:]]-$' "$T/rep" && ok "a play on no listed port shows -" || bad "no-game column"
U=$(pf_ports_report_url fortnite ps5)
case "$U" in https://github.com/choppyc79/QoS-Ex/issues/new?template=game_ports.yml\&labels=game-list\&title=Game%20ports%3A%20\&game=fortnite\&platform=ps5\&ports=*) ok "the report link names the form, game and platform" ;; *) bad "report link: $U" ;; esac
case "$U" in *" "*|*"	"*) bad "report link has a raw blank" ;; *) ok "the report link has no raw blanks" ;; esac
[ "${#U}" -lt 7000 ] && ok "the report link is short enough" || bad "report link is ${#U} long"
case "$U" in *%09*) ok "the report link carries the plays" ;; *) bad "report link has no plays" ;; esac
case "$U" in *\&body=Game:%20fortnite%0APlatform:%20ps5*%60%60%60*) ok "the report link also carries the text for a blank issue" ;; *) bad "report link has no body: $U" ;; esac
case "$(pf_ports_report_url 'x&y=1' 'ps5;rm')" in *game=xy1\&platform=ps5rm\&*) ok "the game and platform are cleaned" ;; *) bad "game/platform not cleaned" ;; esac
exit $FAIL
