'use strict';
'require view';
'require uci';
'require poll';
'require dom';
'require ui';
'require view.qos-ex._helpers as h';

// Lag Monitor (Network > QoS-Ex > Live > Lag Monitor): the router reads the
// Gaming class's own queue (what game packets wait: nothing of Lag Monitor's
// goes in that class), pings its gateway (Video class) and the internet in
// the Bulk class (what big downloads feel), the default class (what
// browsing and streaming feel) and, with HFSC or HTB, the Voice and Low
// classes, and logs each lag spike and lost connection
// with its cause. The data comes from the shim's `lagmon` method, which
// reads the ring files of the lagmon procd instance (the shaper's LAGMON
// block); the columns are those of its samples / minutes / events / hourly files.

var WIN = 300, DAY = 86400;

// The lines: [ label, sample column, colour class ].
// Col 2 is the Gaming queue's wait in ms (shaper 3.3.2.11: no game ping).
var LINES = [ [ _('Game queue'), 2, 'Gaming' ], [ _('Browsing'), 9, 'Default' ],
	[ _('Downloads'), 3, 'Bulk' ], [ _('Gateway'), 1, 'Video' ] ];
// Drawn only when the readings have them: the server played (the Ping Filter's
// ping, in a match) and the Voice and Low classes' pings (HFSC / HTB, shaper 3.3.2.22).
var MORE = [ [ _('Game server'), 8 ], [ _('Voice'), 15, 'Voice' ], [ _('Low'), 16, 'Low' ] ];
function lineCol(l) { return l[2] ? h.classColor(l[2], true) : 'var(--text-color-high, currentColor)'; }

// Col 11: the busiest core's softirq share in % (shaper 3.3.2.16), on a
// strip of its own under the pings, 0 to 100%.
var CPU_COL = 11;

// Cols 12-14: game packets a second up and down (null: none, no game runs) and
// the game packets dropped since the last reading (shaper 3.3.2.18).
var UP_COL = 12, DN_COL = 13, DROP_COL = 14;
// No packets in a reading: 0, along the bottom (a row of the time alone is a
// break: Lag Monitor did not run).
function packets(k) { return function(s) { return s[k] != null ? s[k] : s.length > 1 ? 0 : null; }; }
function playing(s) { return s[UP_COL] != null || s[DN_COL] != null; }
function drops(S) { return S.reduce(function(t, s) { return t + (s[DROP_COL] || 0); }, 0); }
function pps(v) { return v == null ? '\u2014' : Math.round(v) + '/s'; }

var CAUSE = h.lagCause, when = h.lagWhen;

function ms(v) { return (v == null) ? '\u2014' : v < 0 ? _('lost') : v + ' ms'; }
function last(S, k) {
	for (var i = S.length - 1; i >= 0; i--) if (S[i][k] != null) return S[i][k];
	return null;
}

// A ping's middle and 95th percentile over the last 5 minutes, lost ones left out.
function usual(S, k) {
	var v = S.map(function(s) { return s[k]; }).filter(function(x) { return x != null && x >= 0; }).sort(function(a, b) { return a - b; }), n = v.length;
	return n < 6 ? [] : [ E('span', { 'title': _('Last 5 minutes: half the pings were at or under the first figure, 95 in 100 at or under the second') },
		[ _('typical %d ms').format(v[Math.ceil(n * 0.5) - 1]) + ' \u00b7 ', E('span', { 'style': 'white-space:nowrap' }, _('95%% within %d ms').format(v[Math.ceil(n * 0.95) - 1])) ]), E('br') ];
}

function tile(label, value, sub) {
	return E('div', { 'class': 'qos-ex-tile' }, [
		E('div', { 'class': 'qos-ex-tile-l' }, label),
		E('div', { 'class': 'qos-ex-tile-v' }, [ value ]),
		E('div', { 'class': 'qos-ex-tile-sub' }, [].concat(sub || ''))
	]);
}

// Is shaping working: what game packets gain in delay while the line is busy
// (either way over full_pct of its shaped rate), over the readings held since
// the shaper started. The Gaming queue's wait plus the gateway ping's rise over
// its lowest: rates set too high queue in the modem, past the router's own
// queue. A gateway that does not answer: the browsing ping stands in (it waits
// in its own class too, so it can only read worse). null = no rates, n = busy
// readings (under 6 is no grade yet).
function shapeGrade(d) {
	var dl = d.dl | 0, ul = d.ul | 0, full = (+uci.get('qos-ex', 'lagmon', 'full_pct') || 60) / 100;
	if (!(dl > 0 || ul > 0)) return null;
	var S = (d.samples || []).filter(function(s) { return s[0] >= (d.since || 0); });
	var busy = S.filter(function(s) { return (dl > 0 && s[4] >= dl * full) || (ul > 0 && s[5] >= ul * full); });
	var vals = function(R, k) { return R.map(function(s) { return s[k]; }).filter(function(v) { return v != null && v >= 0; }); };
	var avg = function(a) { return a.reduce(function(t, v) { return t + v; }, 0) / a.length; };
	var rise = function(k) { var b = vals(busy, k); return b.length ? avg(b) - Math.min.apply(null, vals(S, k)) : null; };
	var r = { n: busy.length, int: d.int || 5 };
	if (r.n < 6) return r;
	var q = vals(busy, 2), line = rise(1);
	r.web = line == null;
	if (r.web) line = rise(9);
	if (line == null) return r;
	r.game = Math.round((q.length ? avg(q) : 0) + line);
	r.bulk = rise(3) == null ? null : Math.round(rise(3));
	r.g = h.riseGrade(r.game);
	return r;
}

// The stored 24 hours, one row each 5 minutes in the samples' columns. An
// empty row goes in where Lag Monitor did not run, so no line crosses it.
function dayRows(R) {
	var out = [];
	R.forEach(function(r, i) {
		if (i && r[0] - R[i - 1][0] > 300) out.push([ R[i - 1][0] + 300 ]);
		out.push(r);
	});
	return out;
}

// The chart of the last 5 minutes or 24 hours: one line a stream, the game's
// packets while there are any, and the router CPU below. ev: the lag spikes, marked over the readings they cover (of the 24
// hours, a row covers 5 minutes).
function paintChart(ch, S, base, thr, win, ev, int) {
	var day = win === DAY, step = day ? 300 : 0, now = S.length ? S[S.length - 1][0] : 0;
	S = S.filter(function(s) { return now - s[0] <= win; });
	if (!day && S.length) win = h.chWin(now - S[0][0], win);
	ev = ev.filter(function(e) { return e[1] >= now - win; });
	function val(k) { return function(s) { return s[k] != null && s[k] >= 0 ? s[k] : null; }; }
	function spike(s) { return ev.some(function(e) { return s[0] + step >= e[0] && s[0] <= e[1]; }); }
	var lines = LINES.concat(MORE.filter(function(l) { return S.some(function(s) { return s[l[1]] != null; }); }));
	var games = S.some(playing), dn = packets(DN_COL), up = packets(UP_COL);
	ch.set({ S: S, x: function(s) { return s[0]; }, win: win, gap: day ? 0 : Math.max(15, 3 * int),
		tip: function(s) {
			var ago = Math.round(now - s[0]), cpu = val(CPU_COL)(s);
			return h.chTip(day ? when(s[0]) : ago ? _('%d s ago').format(ago) : _('now'), lines.map(function(l) { return [ lineCol(l), l[0], ms(s[l[1]]) ]; }).concat(!games || s[DROP_COL] == null && !playing(s) ? [] : [
				[ h.classColor('Gaming'), _('Game packets down'), pps(dn(s)) ], [ h.classColor('Video'), _('Game packets up'), pps(up(s)) ] ], s[DROP_COL] > 0 ? [
				[ 'var(--qx-bad)', _('Game packets dropped'), s[DROP_COL] ] ] : [], [
				[ 'var(--qx-acc)', _('Router CPU'), cpu != null ? cpu + '%' : '\u2014' ] ])).concat(spike(s) ? [ E('div', { 'class': 'qos-ex-warn-text' }, _('Lag spike')) ] : []);
		},
		plots: [
			{ title: _('Ping'), mark: _('lag spike'), h: 200, min: 10, fill: LINES[2][0], fmt: h.chMs, marks: spike,
				keys: lines.map(function(l) { return { n: l[0], col: lineCol(l), val: val(l[1]) }; }), ref: base != null ? [ base + thr, _('Lag line') + ' ' + (base + thr) + ' ms' ] : null }
			].concat(!games ? [] : [ { title: _('Game packets'), mark: _('dropped'), h: 110, min: 10, fill: _('Down'), fmt: pps, marks: function(s) { return s[DROP_COL] > 0; },
				keys: [ { n: _('Down'), col: h.classColor('Gaming'), val: dn }, { n: _('Up'), col: h.classColor('Video'), val: up } ] } ], [
			{ title: _('Router CPU'), note: _('busiest core, softirq'), h: 76, strip: 1, max: 100, axis: 1, fill: _('CPU'), keys: [ { n: _('CPU'), col: 'var(--qx-acc)', val: val(CPU_COL) } ],
				fmt: function(v) { return v == null ? '\u2014' : Math.round(v) + '%'; } } ]) });
}

// Prime Time: the average browsing ping for each hour of the day over the last
// DAYS days, drawn W px wide (the card's width: no stretched text). Not the
// Gaming queue's wait: that is 0 ms in nearly every hour, so no bar showed.
function primeTime(hourly, days, W) {
	var from = Date.now() / 1000 - days * 86400, sum = [], cnt = [], i;
	for (i = 0; i < 24; i++) { sum[i] = 0; cnt[i] = 0; }
	hourly.forEach(function(r) {
		if (r[0] < from || r[8] == null) return;
		var hr = new Date(r[0] * 1000).getHours();
		sum[hr] += r[8]; cnt[hr]++;
	});
	var avg = sum.map(function(s, k) { return cnt[k] ? s / cnt[k] : null; });
	var have = avg.filter(function(a) { return a != null; });
	W = Math.max(280, Math.round(W || 680));
	var H = 190, L = 50, T = 24, B = H - 22, bw = (W - L) / 24, v, y;
	var sc = h.chScale(Math.max((have.length ? Math.max.apply(null, have) : 10) * 1.05, 4));
	var svg = h.svg('svg', { 'viewBox': '0 0 ' + W + ' ' + H, 'style': 'height:' + H + 'px', 'role': 'img', 'aria-label': _('Average browsing ping by hour') });
	for (v = 0; v <= sc.max + sc.step / 2; v += sc.step) {
		y = Math.round(B - (B - T) * v / sc.max) + 0.5;
		h.svg('line', { 'class': v ? 'qx-ch-grid' : 'qx-ch-base', 'x1': L, 'x2': W, 'y1': y, 'y2': y }, svg);
		h.svg('text', { 'x': L - 8, 'y': y + 3.5, 'text-anchor': 'end' }, svg, v + ' ms');
	}
	var best = -1, worst = -1, bars = [], fills = [ '#12a48a', 'var(--qx-good)', 'var(--qx-bad)' ].map(function(c, i) { return h.chFade(svg, c, i ? 1 : 0.8, i ? 0.55 : 0.3); });
	avg.forEach(function(a, k) {
		if (a == null) return;
		if (best < 0 || a < avg[best]) best = k;
		if (worst < 0 || a > avg[worst]) worst = k;
	});
	function hr(k) { return (k < 10 ? '0' : '') + k + ':00'; }
	function ping(a) { return h.chMs(Math.round(a * 10) / 10); }
	var note = have.length < 2 ? _('Not enough history yet: each hour adds a bar.')
		: _('Best hour to play: %s (%s). Worst: %s (%s).').format(hr(best), ping(avg[best]), hr(worst), ping(avg[worst]));
	// The line under the chart reads the hour pointed at.
	var read = E('div', { 'class': 'qx-lm-read' }, note);
	avg.forEach(function(a, k) {
		var x = L + k * bw + bw * 0.16, w = bw * 0.68, mid = (x + w / 2).toFixed(1);
		if (k % 3 === 0 && (W > 500 || k % 6 === 0)) h.svg('text', { 'x': mid, 'y': H - 5, 'text-anchor': 'middle' }, svg, hr(k));
		if (a == null) return;
		y = Math.min(B - 2, B - (B - T) * a / sc.max);
		var r = Math.min(6, w / 2, B - y), end = have.length > 1 && (k === best || k === worst);
		bars[k] = h.svg('path', { 'class': 'qx-lm-bar', 'fill': fills[!end ? 0 : k === best ? 1 : 2], 'd': 'M' + x.toFixed(1) + ',' + B + 'V' + (y + r).toFixed(1) +
			'q0,-' + r + ' ' + r + ',-' + r + 'h' + (w - 2 * r).toFixed(1) + 'q' + r + ',0 ' + r + ',' + r + 'V' + B + 'z' }, svg);
		if (end) h.svg('text', { 'class': 'qx-ch-n', 'x': mid, 'y': (y - 7).toFixed(1), 'text-anchor': 'middle' }, svg, ping(a));
		var hit = h.svg('rect', { 'x': (L + k * bw).toFixed(1), 'y': 0, 'width': bw.toFixed(1), 'height': H, 'fill': 'transparent' }, svg);
		hit.addEventListener('pointerenter', function() {
			bars.forEach(function(b, n) { b.style.opacity = n === k ? 1 : 0.45; });
			read.textContent = _('%s\u2013%s: %s average, from %d day(s)').format(hr(k), hr((k + 1) % 24), ping(a), cnt[k]);
		});
		// A finger leaves as it lifts: its hour stays up until another is tapped.
		hit.addEventListener('pointerleave', function(ev) {
			if (ev.pointerType === 'touch') return;
			bars.forEach(function(b) { b.style.opacity = ''; });
			read.textContent = note;
		});
	});
	return [ E('div', { 'class': 'qos-ex-muted' }, _('Average browsing ping for each hour of the day, last %d days. Lower is better.').format(days)),
		E('div', { 'class': 'qx-ch' }, E('span', { 'class': 'qx-ch-p' }, [ svg ])), read ];
}

return view.extend({
	load: function() {
		return Promise.all([
			uci.load('qos-ex').catch(function() {}),
			h.rpcSafe(h.callLagmon(true), {}),
			h.lanHints('')
		]);
	},

	render: function(res) {
		var view = this, d = res[1] || {}, hints = res[2] || {};
		view.names = {};
		Object.keys(hints).forEach(function(mac) {
			var x = hints[mac] || {};
			[].concat(x.ipaddrs || x.ipv4 || []).forEach(function(ip) {
				view.names[ip] = { mac: mac.toLowerCase(), name: x.name || ip };
			});
		});
		view.root = E('div', { 'class': 'qos-ex-scope qx-lm' });
		view.days = 7;
		// The hourly lines (30 days) come with the first answer, then every
		// 5 minutes: they change once an hour.
		view.hourly = null; view.hAt = 0;
		// The 24 hours are asked for only while they show, once a minute.
		view.win = WIN; view.day = null; view.dAt = 0;
		var winSw = [ [ WIN, _('5 min') ], [ DAY, _('24 h') ] ].map(function(o) {
			return E('button', { 'class': 'cbi-button qx-mini' + (o[0] === view.win ? ' sel' : ''), 'click': function(ev) {
				view.win = o[0];
				winSw.forEach(function(b) { b.classList.toggle('sel', b === ev.currentTarget); });
				view.paint(view.last || d);
				if (view.win === DAY && busy) again = true;
				else if (view.win === DAY) sample();
			} }, o[1]);
		});
		view.winSw = winSw;
		view.chart = h.chChart(3);
		view.paint(d);

		var RATES = [ [ 1, _('1s') ], [ 2, _('2s') ], [ 5, _('5s') ], [ 10, _('10s') ], [ 0, _('pause') ] ];
		var sec = h.liveRate('lagmonitor'), busy = false, again = false, handler = null, seen = false;
		// The first tick can come before LuCI puts the page in the document:
		// only a page that was shown and then left stops the poll.
		function gone() {
			if (document.body.contains(view.root)) { seen = true; return false; }
			return seen;
		}
		function sample() {
			if (busy || !document.body.contains(view.root)) return Promise.resolve();
			busy = true;
			return h.rpcSafe(h.callLagmon(Date.now() - view.hAt > 300000, view.win === DAY && Date.now() - view.dAt > 60000), {}).then(function(r) {
				busy = false;
				if (!r._err) view.paint(r);
				if (again) { again = false; return sample(); }
			}).catch(function() { busy = false; });
		}
		function arm() {
			if (handler) { poll.remove(handler); handler = null; }
			if (sec > 0) {
				handler = function() {
					if (gone()) {
						poll.remove(handler); handler = null;
						window.removeEventListener('resize', onResize);
						return Promise.resolve();
					}
					return document.hidden ? Promise.resolve() : sample();
				};
				poll.add(handler, sec);
			}
		}
		arm();
		var rateSel = E('select', { 'class': 'cbi-input-select' }, RATES.map(function(r) {
			return E('option', { 'value': String(r[0]) }, r[1]);
		}));
		rateSel.value = String(sec);
		rateSel.addEventListener('change', function(ev) {
			sec = parseInt(ev.target.value, 10) || 0;
			h.liveRateSet('lagmonitor', sec);
			arm();
			if (sec > 0) sample();
		});
		var rz = null;
		function onResize() {
			if (!document.body.contains(view.root)) { window.removeEventListener('resize', onResize); return; }
			if (rz) return;
			rz = window.requestAnimationFrame(function() { rz = null; view.paint(view.last || d); });
		}
		window.addEventListener('resize', onResize);
		window.requestAnimationFrame(function() { view.paint(view.last || d); });
		var ctl = E('span', { 'class': 'qx-pfctl' }, [ E('label', { 'class': 'qos-ex-chart-rate' }, [ _('refresh '), rateSel ]) ]);
		return E([], [ h.pageHead(_('Lag Monitor'), null, { tabctl: [ 'live', 'lagmonitor', ctl ] }), view.root ]);
	},

	// Settings changed from this page: saved and applied as Save & Apply does
	// (the procd reload trigger; the loop re-reads the config).
	setUci: function(fn) {
		return uci.load('qos-ex').then(function() {
			fn();
			return uci.save();
		}).then(function() { return ui.changes.apply(true); });
	},

	turnOn: function() {
		return this.setUci(function() {
			if (!uci.get('qos-ex', 'lagmon')) uci.add('qos-ex', 'lagmon', 'lagmon');
			uci.set('qos-ex', 'lagmon', 'enabled', '1');
		});
	},

	makeLow: function(dev) {
		var view = this;
		if (!confirm(_('Make %s Low priority? QoS-Ex reloads its rules.').format(dev.name))) return;
		return view.setUci(function() {
			var l = L.toArray(uci.get('qos-ex', 'ips', 'lowprio_mac'));
			if (l.indexOf(dev.mac) < 0) l.push(dev.mac);
			uci.set('qos-ex', 'ips', 'lowprio_mac', l);
		});
	},

	runAutoSetup: function() {
		return h.callAutosetupRun('again', '').then(function(r) {
			if (!(r && r.ok)) throw new Error((r && r.error) || '?');
			h.menuGo([ 'autosetup' ]);
		}).catch(function(e) { h.notifyErr(_('Run Auto Setup') + ': ' + ((e && e.message) || e)); });
	},

	// The fix for one event: a button, a link or a line of text.
	fix: function(ev) {
		var view = this, dev = view.names[ev[11]];
		switch (ev[9]) {
		case 'cpu':
			return E('button', { 'class': 'cbi-button qx-mini', 'click': function() { view.runAutoSetup(); } }, _('Run Auto Setup'));
		case 'queue':
			return E('a', { 'href': L.url('admin/network/qos-ex/setup') + '#line' }, _('Lower the rates'));
		case 'full':
			// A device in a list by its MAC or by a typed address.
			var inList = function(k) {
				var l = [].concat(L.toArray(uci.get('qos-ex', 'ips', k + '_mac')), L.toArray(uci.get('qos-ex', 'ips', k + '_ipv4')),
					L.toArray(uci.get('qos-ex', 'ips', k + '_ipv6'))).map(function(m) { return String(m).toLowerCase(); });
				return l.indexOf(dev.mac) >= 0 || l.indexOf(String(ev[11]).toLowerCase()) >= 0;
			};
			if (!dev || inList('gaming')) return E('span', { 'class': 'qos-ex-muted' }, _('A download filled the line'));
			if (inList('lowprio')) return E('span', { 'class': 'qos-ex-muted' }, _('Already Low priority'));
			return E('button', { 'class': 'cbi-button qx-mini', 'click': function() { view.makeLow(dev); } },
				[ _('Make %s Low priority').format(dev.name) ]);
		case 'drop':
			return h.qdiscCfg() === 'cake' ? E('span', { 'class': 'qos-ex-muted' }, _('More in the Voice tin than it can carry'))
				: E('a', { 'href': L.url('admin/network/qos-ex/setup') + '#queue' }, _('Raise the gaming rate'));
		case 'isp':
			return E('span', { 'class': 'qos-ex-muted' }, _("Your provider's network"));
		case 'down':
			return E('span', { 'class': 'qos-ex-muted' }, _('No answer from the gateway: your modem, the line or your provider'));
		case 'nonet':
			return E('span', { 'class': 'qos-ex-muted' }, _('The gateway still answered: a fault past it'));
		default:
			return E('span', { 'class': 'qos-ex-muted' }, _('On the route to the internet'));
		}
	},

	paint: function(d) {
		var view = this;
		if (h.uciBusy()) return;
		if (d._err && !view.last) {
			dom.content(view.root, E('div', { 'class': 'cbi-section qos-ex-card' }, [
				E('h3', { 'class': 'qos-ex-card-title' }, _('Lag Monitor')),
				E('p', { 'class': 'qos-ex-muted' }, _('No answer from the router yet; trying again.'))
			]));
			return;
		}
		if (d._err) return;
		if (Array.isArray(d.hourly)) { view.hourly = d.hourly; view.hAt = Date.now(); }
		if (Array.isArray(d.day)) { view.day = dayRows(d.day); view.dAt = Date.now(); }
		view.last = d;
		var main = String(uci.get('qos-ex', 'settings', 'enabled') || '');
		var on = /^(1|yes|on|true|enabled)$/i.test(main);
		var kids = [];
		if (d.enabled && !on) {
			dom.content(view.root, E('div', { 'class': 'cbi-section qos-ex-card' }, [
				E('h3', { 'class': 'qos-ex-card-title' }, _('Lag Monitor is waiting')),
				E('p', {}, _('QoS-Ex is off: Lag Monitor runs only while it is on.'))
			]));
			return;
		}
		// On, but the shaper is not running (Ping Filter only, or stopped).
		if (d.enabled && d.shaping === 0) {
			dom.content(view.root, E('div', { 'class': 'cbi-section qos-ex-card' }, [
				E('h3', { 'class': 'qos-ex-card-title' }, _('Lag Monitor is waiting')),
				E('p', {}, _('Nothing is shaped (Ping Filter only, or the shaper is stopped): Lag Monitor runs only while QoS-Ex shapes the line.'))
			]));
			return;
		}
		if (!d.enabled) {
			kids.push(E('div', { 'class': 'cbi-section qos-ex-card' }, [
				E('h3', { 'class': 'qos-ex-card-title' }, _('Lag Monitor is off')),
				on ? '' : E('p', {}, _('QoS-Ex is off: Lag Monitor runs only while it is on.')),
				E('button', { 'class': 'cbi-button cbi-button-action', 'click': ui.createHandlerFn(view, 'turnOn') }, _('Turn on'))
			]));
			dom.content(view.root, kids);
			return;
		}
		// Measured before the chart moves into the new cards: a layout read while
		// it is out of the page finds a shorter page, and the scroll jumps up.
		var pw = view.root.clientWidth - 40;
		var S = d.samples || [], ev = (d.events || []).slice().reverse(), lost = d.lost || {};
		// The server in play and its ping, from the newest sample: after a
		// match the server column reads "-" and no older ping shows.
		var srv = S.length ? S[S.length - 1][7] : null, sms = null;
		for (var si = S.length - 1; srv && srv !== '-' && si >= 0 && S[si][7] === srv; si--)
			if (S[si][8] != null) { sms = S[si][8]; break; }
		var now = S[S.length - 1], near = S.filter(function(s) { return now[0] - s[0] <= WIN; });
		var gr = shapeGrade(d), ok = gr && gr.g;
		function more(l, lost) { return last(near, l[1]) == null ? '' : tile(_('%s ping').format(l[0]), ms(last(near, l[1])), usual(near, l[1]).concat(_('%s class').format(l[0]) + ' \u00b7 ' + _('lost %d').format(lost || 0))); }
		kids.push(E('div', { 'class': 'qos-ex-tiles' }, [
			tile(_('Shaping grade'), ok ? E('span', { 'class': 'qx-lm-gr ' + gr.g.band }, gr.g.grade) : '\u2014',
				ok ? _('games +%d ms on a busy line').format(gr.game) : _('needs a busy line')),
			tile(_('Game queue'), ms(last(S, 2)), _('Gaming class') + ' \u00b7 ' + _('wait of game packets')),
			tile(_('Game packets'), now && playing(now) ? '\u2193' + (now[DN_COL] || 0) + ' \u2191' + (now[UP_COL] || 0) : '\u2014',
				(now && now[DROP_COL] == null ? _('not counted with this queue') : now && playing(now) ? (h.qdiscCfg() === 'cake' ? _('a second, calls too') : _('a second')) : _('no game running')) + (drops(near) ? ' \u00b7 ' + _('dropped %d').format(drops(near)) : '')),
			tile(_('Browsing ping'), ms(last(S, 9)), usual(near, 9).concat(_('Default class') + ' \u00b7 ' + _('lost %d').format(lost.web || 0))),
			tile(_('Downloads ping'), ms(last(S, 3)), usual(near, 3).concat(_('Bulk class') + ' \u00b7 ' + _('lost %d').format(lost.def || 0))),
			more(MORE[1], lost.voice), more(MORE[2], lost.low),
			tile(_('Gateway'), ms(last(S, 1)), usual(near, 1).concat(d.gw && d.gw !== '-' ? d.gw : _('not found'))),
			tile(_('Router CPU'), last(S, CPU_COL) != null ? last(S, CPU_COL) + '%' : '\u2014', _('busiest core, softirq')),
			tile(_('Server played'), sms != null ? ms(sms) : '\u2014', srv && srv !== '-' ? srv : _('from the Ping Filter, in a match'))
		]));
		if (!d.running) kids.push(E('p', { 'class': 'qos-ex-muted' }, _('Starting\u2026 the first readings come within a few seconds.')));
		kids.push(E('div', { 'class': 'cbi-section qos-ex-card' }, [
			E('h3', { 'class': 'qos-ex-card-title' }, [ view.win === DAY ? _('Last 24 hours') : _('Last 5 minutes'), E('span', { 'class': 'qx-pfctl' }, view.winSw) ]), view.chart.node,
			view.win !== DAY ? '' : E('div', { 'class': 'qx-lm-read qos-ex-muted' }, !view.day ? _('Reading\u2026')
			: view.day.length < 2 ? _('Not enough history yet: each 5 minutes adds a point.')
			: _('The highest minute in each 5. Saved once an hour: a power cut can lose the last one.')) ]));

		if (gr) kids.push(E('p', { 'class': 'qx-lm-sum' }, !ok
			? _('Shaping grade: start a big download for about a minute and it shows here.')
			: [ _('Shaping grade %s: with the line busy, game packets took %d ms longer').format(gr.g.grade, gr.game) +
				(gr.bulk != null ? _(' and downloads %d ms').format(gr.bulk) : '') +
				_(', from %d s of busy line.').format(gr.n * gr.int) + (gr.web ? ' ' + _('The gateway does not answer, so the browsing ping was used.') : '') + ' ',
				gr.game >= 60 ? E('a', { 'href': L.url('admin/network/qos-ex/setup') + '#line' }, _('Try lower rates')) : '' ]));

		// 24 hours in one line.
		var day = Date.now() / 1000 - 86400, n = 0, by = {}, top = null;
		(d.events || []).forEach(function(e) { if (e[0] >= day) { n++; by[e[9]] = (by[e[9]] || 0) + 1; } });
		Object.keys(by).forEach(function(c) { if (!top || by[c] > by[top]) top = c; });
		kids.push(E('p', { 'class': 'qx-lm-sum' }, !n ? _('No lag spikes in the last 24 hours.')
			: by[top] > 1 ? _('Last 24 hours: %d lag spikes, most often: %s.').format(n, CAUSE[top] || top)
			: _('Last 24 hours: %d lag spikes.').format(n)));

		var rows = ev.slice(0, 50).map(function(e) {
			var dev = view.names[e[11]];
			return E('tr', { 'class': 'tr' }, [
				E('td', { 'class': 'td' }, when(e[0])),
				E('td', { 'class': 'td right' }, h.lagRise(e)),
				E('td', { 'class': 'td right' }, Math.max(0, e[1] - e[0]) + ' s'),
				E('td', { 'class': 'td' }, [ (CAUSE[e[9]] || e[9]) + (e[9] === 'cpu' && e[15] != null ? ' (' + e[15] + '% softirq)' : '') ]),
				E('td', { 'class': 'td' }, [ dev ? dev.name : (e[11] && e[11] !== '-' ? e[11] : '\u2014') ]),
				E('td', { 'class': 'td' }, e[10] === 1 ? _('yes') : e[10] === 0 ? _('no') : '\u2014'),
				E('td', { 'class': 'td' }, [ view.fix(e) ])
			]);
		});
		kids.push(E('div', { 'class': 'cbi-section qos-ex-card' }, [
			E('h3', { 'class': 'qos-ex-card-title' }, _('Lag spikes')),
			E('div', { 'class': 'qos-ex-conn-wrap' }, [ E('table', { 'class': 'table qos-ex-conn' }, [
				E('tr', { 'class': 'tr table-titles' }, [ _('When'), _('Ping'), _('Lasted'), _('Cause'), _('Busiest device'), _('In a match'), _('Fix') ]
					.map(function(c, k) { return E('th', { 'class': 'th' + (k === 1 || k === 2 ? ' right' : '') }, c); }))
			].concat(rows.length ? rows : [ E('tr', { 'class': 'tr placeholder' }, [
				E('td', { 'class': 'td', 'colspan': '7' }, [ E('em', {}, _('None yet.')) ]) ]) ])) ])
		]));

		// Kept until it would differ, so pointing at an hour survives a refresh.
		var psig = [ view.hAt, view.days, pw ].join();
		if (view.primeSig !== psig) { view.primeSig = psig; view.prime = primeTime(view.hourly || [], view.days, pw); }
		var sw = [ 7, 30 ].map(function(k) {
			return E('button', { 'class': 'cbi-button qx-mini' + (view.days === k ? ' sel' : ''),
				'click': function() { view.days = k; view.paint(view.last); } }, _('%d days').format(k));
		});
		kids.push(E('div', { 'class': 'cbi-section qos-ex-card' }, [
			E('h3', { 'class': 'qos-ex-card-title' }, [ _('Prime Time'), E('span', { 'class': 'qx-pfctl' }, sw) ])
		].concat(view.prime)));

		dom.content(view.root, kids);
		paintChart(view.chart, view.win === DAY ? view.day || [] : S, d.base, +(uci.get('qos-ex', 'lagmon', 'thr_ms') || 30), view.win, d.events || [], d.int || 5);
	},

	handleSave: null, handleSaveApply: null, handleReset: null
});
