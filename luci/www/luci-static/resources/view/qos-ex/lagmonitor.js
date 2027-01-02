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
// the Bulk class (what big downloads feel) and the default class (what
// browsing and streaming feel), and logs each lag spike and lost connection
// with its cause. The data comes from the shim's `lagmon` method, which
// reads the ring files of the lagmon procd instance (the shaper's LAGMON
// block); the columns are those of its samples / minutes / events / hourly files.

var WIN = 300, DAY = 86400;
var PAD_L = 46, PAD_R = 8, PAD_T = 10, PAD_B = 20;

function svgEl(name, attrs) {
	var el = document.createElementNS('http://www.w3.org/2000/svg', name);
	for (var k in attrs) if (attrs[k] != null) el.setAttribute(k, attrs[k]);
	return el;
}
function scale(v) {
	if (!(v > 0)) v = 1;
	var raw = v / 4, p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), m = raw / p;
	var step = p * (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10);
	return { max: Math.ceil(v / step - 1e-9) * step, step: step };
}

// The lines: [ label, sample column, colour class ].
// Col 2 is the Gaming queue's wait in ms (shaper 3.3.2.11: no game ping).
var LINES = [ [ _('Game queue'), 2, 'Gaming' ], [ _('Browsing'), 9, 'Default' ],
	[ _('Downloads'), 3, 'Bulk' ], [ _('Gateway'), 1, 'Video' ] ];

// Col 11: the busiest core's softirq share in % (shaper 3.3.2.16), on a
// strip of its own under the pings, 0 to 100%.
var CPU_COL = 11;

var CAUSE = h.lagCause, when = h.lagWhen;

function ms(v) { return (v == null) ? '\u2014' : v < 0 ? _('lost') : v + ' ms'; }
function last(S, k) {
	for (var i = S.length - 1; i >= 0; i--) if (S[i][k] != null) return S[i][k];
	return null;
}

function tile(label, value, sub) {
	return E('div', { 'class': 'qos-ex-tile' }, [
		E('div', { 'class': 'qos-ex-tile-l' }, label),
		E('div', { 'class': 'qos-ex-tile-v' }, [ value ]),
		E('div', { 'class': 'qos-ex-tile-sub' }, [ sub || '' ])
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

// The chart of the last 5 minutes or 24 hours: one line a stream, newest on the
// right, and the router CPU on its own strip below. Pointing at either shows
// that moment's figures. sw: the buttons that pick which.
var CPU_H = 76;
function makeChart(H, sw) {
	function key(l) {
		return E('span', { 'class': 'qx-lm-key' }, [ E('i', { 'class': 'sw', 'style': 'background:' + h.classColor(l[2]) }), ' ', l[0] ]);
	}
	function part(ph) {
		var p = { H: ph, body: svgEl('g', {}), cross: svgEl('line', { 'class': 'qos-ex-ch-cross', 'y1': PAD_T, 'y2': ph - PAD_B, 'visibility': 'hidden' }),
			svg: svgEl('svg', { 'class': 'qos-ex-chart', 'style': 'height:' + ph + 'px' }) };
		p.svg.appendChild(p.body); p.svg.appendChild(p.cross);
		p.svg.addEventListener('mousemove', function(ev) { ch.hx = ev.clientX - p.svg.getBoundingClientRect().left; hover(ch); });
		p.svg.addEventListener('mouseleave', function() { ch.hx = null; hover(ch); });
		return p;
	}
	var ch = { W: 680, hx: null, S: [], xs: [], win: WIN, title: E('b', {}), tip: E('div', { 'class': 'qos-ex-ch-tip' }) };
	ch.ping = part(H); ch.cpu = part(CPU_H);
	ch.node = E('div', { 'class': 'qos-ex-chart-wrap' }, [
		E('div', { 'class': 'qos-ex-chart-h' }, [ E('span', { 'class': 'qx-pfctl' }, [ ch.title ].concat(sw)), ' ',
			E('span', { 'class': 'qos-ex-muted' }, LINES.map(key)) ]),
		E('div', { 'class': 'qos-ex-ch-plot' }, [ ch.ping.svg, ch.tip ]),
		E('div', { 'class': 'qos-ex-chart-h' }, [ E('b', {}, _('Router CPU')), ' ',
			E('span', { 'class': 'qos-ex-muted' }, _('busiest core, softirq')) ]),
		E('div', { 'class': 'qos-ex-ch-plot' }, [ ch.cpu.svg ]) ]);
	return ch;
}

function hover(ch) {
	var on = ch.hx != null && ch.xs.length, b = 0, i;
	if (on) for (i = 1; i < ch.xs.length; i++)
		if (Math.abs(ch.xs[i] - ch.hx) < Math.abs(ch.xs[b] - ch.hx)) b = i;
	[ ch.ping, ch.cpu ].forEach(function(p) {
		p.cross.setAttribute('visibility', on ? 'visible' : 'hidden');
		if (on) { p.cross.setAttribute('x1', ch.xs[b]); p.cross.setAttribute('x2', ch.xs[b]); }
	});
	ch.tip.style.display = on ? 'block' : 'none';
	if (!on) return;
	var s = ch.S[b], ago = Math.round(ch.S[ch.S.length - 1][0] - s[0]), cpu = s[CPU_COL];
	dom.content(ch.tip, [ E('div', { 'class': 'qos-ex-muted' }, ch.win === DAY ? when(s[0]) : ago ? _('%d s ago').format(ago) : _('now')) ].concat(LINES.map(function(l) {
		return E('div', {}, [ E('i', { 'class': 'sw', 'style': 'background:' + h.classColor(l[2]) }), l[0] + ' ', E('b', {}, ms(s[l[1]])) ]);
	}), [ E('div', { 'class': 'qos-ex-ch-tot' }, [ _('Router CPU') + ' ', E('b', {}, cpu != null && cpu >= 0 ? cpu + '%' : '\u2014') ]) ]));
	var tw = ch.tip.offsetWidth, x = ch.xs[b];
	ch.tip.style.left = (x + 14 + tw > ch.W ? Math.max(0, x - tw - 14) : x + 14) + 'px';
}

function paintChart(ch, S, base, thr, win) {
	var day = win === DAY;
	ch.win = win;
	ch.title.textContent = day ? _('Last 24 hours') : _('Last 5 minutes');
	var W = Math.round(ch.ping.svg.getBoundingClientRect().width) || ch.W;
	ch.W = W;
	var now = S.length ? S[S.length - 1][0] : 0, pw = W - PAD_L - PAD_R, mx = 0;
	S = S.filter(function(s) { return now - s[0] <= win; });
	S.forEach(function(s) { LINES.forEach(function(l) { if (s[l[1]] > mx) mx = s[l[1]]; }); });
	var ref = (base != null) ? base + thr : 0;
	function X(t) { return PAD_L + pw * (1 - (now - t) / win); }
	// One plot: gridlines and labels, then each line ([ column, colour, width ]), broken where a reading is missing.
	function plot(p, sc, fmt, lines) {
		var ph = p.H - PAD_T - PAD_B, g = svgEl('g', {}), v, y, t;
		function Y(v) { return PAD_T + ph * (1 - Math.min(1, Math.max(0, v) / sc.max)); }
		p.svg.setAttribute('viewBox', '0 0 ' + W + ' ' + p.H);
		for (v = 0; v <= sc.max + sc.step / 2; v += sc.step) {
			y = Y(v).toFixed(1);
			g.appendChild(svgEl('line', { 'class': v ? 'qos-ex-ch-grid' : 'qos-ex-ch-base', 'x1': PAD_L, 'x2': W - PAD_R, 'y1': y, 'y2': y }));
			t = svgEl('text', { 'class': 'qos-ex-ch-ax', 'x': PAD_L - 6, 'y': (+y + 3.5).toFixed(1), 'text-anchor': 'end' });
			t.textContent = v + fmt;
			g.appendChild(t);
		}
		[ [ PAD_L, 'start', day ? '\u221224 h' : '\u22125 min' ] ].concat(day ? [ 18, 12, 6 ].map(function(k) {
			return [ PAD_L + pw * (1 - k / 24), 'middle', '\u2212' + k + ' h' ];
		}) : [], [ [ W - PAD_R, 'end', _('now') ] ]).forEach(function(a) {
			t = svgEl('text', { 'class': 'qos-ex-ch-ax', 'x': a[0].toFixed(1), 'y': p.H - 5, 'text-anchor': a[1] });
			t.textContent = a[2];
			g.appendChild(t);
		});
		lines.forEach(function(l) {
			var segs = [ [] ], n = S.length, end = n ? S[n - 1][l[0]] : null;
			S.forEach(function(s) {
				var v = s[l[0]];
				if (v != null && v >= 0) segs[segs.length - 1].push([ X(s[0]), Y(v) ]);
				else segs.push([]);
			});
			h.chLine(g, segs, Y(0), l[1], { w: l[2], fill: 0.2 });
			if (end != null && end >= 0) h.chDot(g, X(now), Y(end), l[1]);
		});
		p.svg.replaceChild(g, p.body);
		p.body = g;
		return [ g, Y ];
	}
	var sc = scale(Math.max(mx * 1.1, ref * 1.05, 10));
	// The game queue is drawn last, over the others.
	var r = plot(ch.ping, sc, ' ms', LINES.slice().reverse().map(function(l) { return [ l[1], h.classColor(l[2]), l === LINES[0] ? 2.4 : 1.6 ]; }));
	if (ref > 0 && ref <= sc.max) {
		var y = r[1](ref).toFixed(1);
		r[0].appendChild(svgEl('line', { 'class': 'qos-ex-ch-ref', 'x1': PAD_L, 'x2': W - PAD_R, 'y1': y, 'y2': y }));
		var t = svgEl('text', { 'class': 'qos-ex-ch-ax', 'x': W - PAD_R - 12, 'y': (+y - 4).toFixed(1), 'text-anchor': 'end' });
		t.textContent = _('lag line');
		r[0].appendChild(t);
	}
	plot(ch.cpu, { max: 100, step: 50 }, '%', [ [ CPU_COL, 'var(--qx-acc)', 1.6 ] ]);
	ch.S = S; ch.xs = S.map(function(s) { return X(s[0]); });
	hover(ch);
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
	W = Math.max(320, Math.round(W || 680));
	var H = 170, pw = W - PAD_L - PAD_R, ph = H - PAD_T - PAD_B, bw = pw / 24, v, y, t;
	var mx = have.length ? Math.max.apply(null, have) : 10, sc = scale(Math.max(mx * 1.1, 10));
	var svg = svgEl('svg', { 'class': 'qos-ex-chart', 'style': 'height:' + H + 'px', 'viewBox': '0 0 ' + W + ' ' + H, 'preserveAspectRatio': 'none' });
	for (v = 0; v <= sc.max + sc.step / 2; v += sc.step) {
		y = (PAD_T + ph * (1 - v / sc.max)).toFixed(1);
		svg.appendChild(svgEl('line', { 'class': v ? 'qos-ex-ch-grid' : 'qos-ex-ch-base', 'x1': PAD_L, 'x2': W - PAD_R, 'y1': y, 'y2': y }));
		t = svgEl('text', { 'class': 'qos-ex-ch-ax', 'x': PAD_L - 6, 'y': (+y + 3.5).toFixed(1), 'text-anchor': 'end' });
		t.textContent = v + ' ms';
		svg.appendChild(t);
	}
	var best = -1, worst = -1;
	avg.forEach(function(a, k) {
		if (a == null) return;
		if (best < 0 || a < avg[best]) best = k;
		if (worst < 0 || a > avg[worst]) worst = k;
	});
	avg.forEach(function(a, k) {
		var x = PAD_L + k * bw + 1;
		if (a != null) {
			var hh = ph * a / sc.max, hr = function(n) { return (n < 10 ? '0' : '') + n + ':00'; };
			var bar = svgEl('rect', { 'class': 'qx-lm-bar' + (k === best ? ' best' : k === worst ? ' worst' : ''),
				'x': x.toFixed(1), 'width': (bw - 2).toFixed(1), 'y': (PAD_T + ph - hh).toFixed(1), 'height': hh.toFixed(1) });
			var tip = svgEl('title', {});
			tip.textContent = _('%s\u2013%s: %d ms average, from %d day(s)').format(hr(k), hr((k + 1) % 24), Math.round(a), cnt[k]);
			bar.appendChild(tip);
			svg.appendChild(bar);
		}
		if (k % 3 === 0) {
			var t = svgEl('text', { 'class': 'qos-ex-ch-ax', 'x': (x + bw / 2).toFixed(1), 'y': H - 5, 'text-anchor': 'middle' });
			t.textContent = (k < 10 ? '0' : '') + k + ':00';
			svg.appendChild(t);
		}
	});
	var note = have.length < 2 ? _('Not enough history yet: each hour adds a line.')
		: _('Best hour to play: %s:00 (%d ms). Worst: %s:00 (%d ms).').format(
			(best < 10 ? '0' : '') + best, Math.round(avg[best]), (worst < 10 ? '0' : '') + worst, Math.round(avg[worst]));
	var sw = function(c, txt) { return E('span', { 'class': 'qx-lm-key' }, [ E('i', { 'class': 'sw pt' + c }), ' ', txt ]); };
	var head = E('div', { 'class': 'qx-lm-pthead' }, [
		E('span', { 'class': 'qos-ex-muted' }, _('Average browsing ping for each hour of the day, last %d days. Lower is better.').format(days)),
		E('span', {}, [ sw(' best', _('Best hour')), sw(' worst', _('Worst hour')), sw('', _('Other hours')) ])
	]);
	return [ head, svg, E('div', { 'class': 'qos-ex-chart-note' }, note) ];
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
		view.chart = makeChart(170, winSw);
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
		var S = d.samples || [], ev = (d.events || []).slice().reverse(), lost = d.lost || {};
		// The server in play and its ping, from the newest sample: after a
		// match the server column reads "-" and no older ping shows.
		var srv = S.length ? S[S.length - 1][7] : null, sms = null;
		for (var si = S.length - 1; srv && srv !== '-' && si >= 0 && S[si][7] === srv; si--)
			if (S[si][8] != null) { sms = S[si][8]; break; }
		var gr = shapeGrade(d), ok = gr && gr.g;
		kids.push(E('div', { 'class': 'qos-ex-tiles' }, [
			tile(_('Shaping grade'), ok ? E('span', { 'class': 'qx-lm-gr ' + gr.g.band }, gr.g.grade) : '\u2014',
				ok ? _('games +%d ms on a busy line').format(gr.game) : _('needs a busy line')),
			tile(_('Game queue'), ms(last(S, 2)), _('Gaming class') + ' \u00b7 ' + _('wait of game packets')),
			tile(_('Browsing ping'), ms(last(S, 9)), _('Default class') + ' \u00b7 ' + _('lost %d').format(lost.web || 0)),
			tile(_('Downloads ping'), ms(last(S, 3)), _('Bulk class') + ' \u00b7 ' + _('lost %d').format(lost.def || 0)),
			tile(_('Gateway'), ms(last(S, 1)), d.gw && d.gw !== '-' ? d.gw : _('not found')),
			tile(_('Router CPU'), last(S, CPU_COL) != null ? last(S, CPU_COL) + '%' : '\u2014', _('busiest core, softirq')),
			tile(_('Server played'), sms != null ? ms(sms) : '\u2014', srv && srv !== '-' ? srv : _('from the Ping Filter, in a match'))
		]));
		if (!d.running) kids.push(E('p', { 'class': 'qos-ex-muted' }, _('Starting\u2026 the first readings come within a few seconds.')));
		kids.push(view.chart.node);
		if (view.win === DAY) kids.push(E('p', { 'class': 'qx-lm-sum qos-ex-muted' }, !view.day ? _('Reading\u2026')
			: view.day.length < 2 ? _('Not enough history yet: each 5 minutes adds a point.')
			: _('The highest minute in each 5. A reboot clears this chart.')));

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

		var sw = [ 7, 30 ].map(function(k) {
			return E('button', { 'class': 'cbi-button qx-mini' + (view.days === k ? ' sel' : ''),
				'click': function() { view.days = k; view.paint(view.last); } }, _('%d days').format(k));
		});
		kids.push(E('div', { 'class': 'cbi-section qos-ex-card' }, [
			E('h3', { 'class': 'qos-ex-card-title' }, [ _('Prime Time'), E('span', { 'class': 'qx-pfctl' }, sw) ])
		].concat(primeTime(view.hourly || [], view.days, view.root.clientWidth - 40))));

		dom.content(view.root, kids);
		paintChart(view.chart, view.win === DAY ? view.day || [] : S, d.base, +(uci.get('qos-ex', 'lagmon', 'thr_ms') || 30), view.win);
	},

	handleSave: null, handleSaveApply: null, handleReset: null
});
