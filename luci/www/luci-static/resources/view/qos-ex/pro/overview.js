'use strict';
'require view';
'require uci';
'require ui';
'require poll';
'require dom';
'require view.qos-ex._helpers as h';

// QoS-Ex Pro Overview: the same
// data and polling as the old Overview, laid out as a game HUD: a big
// ping, the bufferbloat grade, LED-segment rate meters, traffic by class.
// Overview: what a player wants at a glance. The match being played (Now
// Playing: its figures only; the graphs are on the Ping Filter Dashboard),
// one switch each for
// the shaper and Ping Filter, the line and the gaming traffic, the game
// stream itself (EF UDP flows), the gaming queue as the shaper runs it, and
// one line per area linking to where it is set. Health and updates sit in
// their own card at the bottom; problems show at the top only when there is
// one.

function listCount(v) {
	if (Array.isArray(v)) return v.filter(function(x) { return String(x || '').trim(); }).length;
	return (v && String(v).trim()) ? 1 : 0;
}

// A card is replaced only when its inputs changed, so an idle page makes no
// DOM writes. `build` runs only on a change.
	// Radar: rings at a quarter, a half and the whole of the scale, the home
	// radius dashed, every located server at its distance and bearing from
	// home (a server beyond the scale sits on the rim). Allowed = a filled
	// dot, would block / held = a dashed ring, blocked = a cross, so the
	// state reads without colour; the server in play pulses. Rebuilt only
	// when what it shows changed.
function colorFor(state) {
	if (/^(allowed|whitelist)$/.test(state)) return 'var(--qx-good, #22f2a0)';
	if (/^(blocked|blacklist)$/.test(state)) return 'var(--qx-bad, #ff7a7a)';
	if (state === 'cached') return 'var(--text-color-low, #9aa0a6)';
	return 'var(--qx-ok, #ffb020)';
}

function drawRadar(box, j, view) {
		if (!box) return;
		var hl = parseFloat(j.home_lat), hg = parseFloat(j.home_lon), pfOn = j.enabled === 1 || j.enabled === '1';
		var home = (isFinite(hl) && isFinite(hg) && !(hl === 0 && hg === 0)) ? [ hl, hg ] : null;
		var rad = parseInt(j.home_radius_km, 10) || 1000, bm = String(j.block_mode || 'ping'), all = j.servers || [], pps = parseInt(j.active_pps, 10) || 20, ps = parseInt(j.play_start, 10) || 0;
		var rows = (pfOn && home) ? h.pfVisible(all, ps).filter(function(r) {
			return h.pfLocated(r) && r.state !== 'cached';
		}) : [];
		var playIp = pfOn ? h.liveIp(view, all, pps) : null;
		var sig = JSON.stringify([ home, rad, bm, pfOn, playIp, rows.map(function(r) {
			return [ r.ip, r.state, r.lat, r.lon, r.ip === playIp ? h.pfPing(r) : r.ping ];
		}) ]);
		if (box.__sig === sig) return;
		box.__sig = sig;
		if (!home) {
			dom.content(box, E('div', { 'class': 'qx-sub' }, _('Turn the Ping Filter on and pin your home on its Map, and the servers around it show here.')));
			return;
		}
		var ns = 'http://www.w3.org/2000/svg', C = 260, RR = 240;
		var scale = Math.max(rad * 1.5, 300);
		function el(tag, a, parent) {
			var n = document.createElementNS(ns, tag);
			Object.keys(a || {}).forEach(function(k) {
				if ((k === 'fill' || k === 'stroke') && /^var\(/.test(String(a[k]))) n.style[k] = a[k]; else n.setAttribute(k, a[k]);
			});
			if (parent) parent.appendChild(n);
			return n;
		}
		var svg = el('svg', { 'viewBox': '0 0 520 520', 'class': 'pro-radar-svg' + (playIp ? ' live' : ''), 'role': 'img',
			'aria-label': _('Radar of the servers around your home') });
		var rg = el('radialGradient', { 'id': 'pro-radar-rg' }, el('defs', {}, svg));
		[ [ 0, 0.14 ], [ 1, 0.02 ] ].forEach(function(g) { el('stop', { 'offset': g[0], 'stop-opacity': g[1], 'style': 'stop-color:var(--qx-acc)' }, rg); });
		el('circle', { 'cx': C, 'cy': C, 'r': RR, 'fill': 'url(#pro-radar-rg)' }, svg);
		[ 0.25, 0.5, 0.75, 1 ].forEach(function(f) { el('circle', { 'cx': C, 'cy': C, 'r': RR * f, 'class': 'pro-radar-ring' + (f === 1 ? ' rim' : '') }, svg); });
		[ [ C, C - RR + 14, 'N' ], [ C + RR - 14, C, 'E' ], [ C, C + RR - 14, 'S' ], [ C - RR + 14, C, 'W' ] ].forEach(function(p) {
			el('text', { 'x': p[0], 'y': p[1] + 4, 'text-anchor': 'middle', 'class': 'pro-radar-nesw' }, svg).textContent = p[2];
		});
		// A tick every 10 degrees, longer every 30.
		for (var deg = 0; deg < 360; deg += 10) {
			if (deg % 90 === 0) continue;
			var dx = Math.sin(deg * Math.PI / 180), dy = Math.cos(deg * Math.PI / 180), tl = RR - (deg % 30 ? 6 : 12);
			el('line', { 'x1': (C + RR * dx).toFixed(1), 'y1': (C + RR * dy).toFixed(1), 'x2': (C + tl * dx).toFixed(1), 'y2': (C + tl * dy).toFixed(1), 'class': 'pro-radar-tick' }, svg);
		}
		// The sweep: a line turning round the home with a fading trail behind it.
		// The radar is redrawn whenever a ping moves, which would restart the turn at
		// the top each time: the sweep keeps one clock (a negative delay) instead.
		var sw = el('g', { 'class': 'pro-radar-sweep' }, svg), N = 30, STEP = 1.6;
		// Turned by SVG's own animation, not CSS: no stylesheet or reduced-motion setting
		// can stop it, and it is only drawn while a gaming device plays.
		if (playIp) {
			sw.style.display = 'inline';
			el('animateTransform', { 'attributeName': 'transform', 'type': 'rotate', 'from': '0 ' + C + ' ' + C, 'to': '360 ' + C + ' ' + C,
				'dur': '6s', 'begin': '-' + ((Date.now() % 6000) / 1000).toFixed(2) + 's', 'repeatCount': 'indefinite' }, sw);
		}
		for (var si = 0; si < N; si++) {
			var a0 = -(si + 1) * STEP * Math.PI / 180, a1 = -si * STEP * Math.PI / 180;
			el('path', { 'class': 'pro-radar-trail', 'style': 'opacity:' + (0.24 * Math.pow(1 - si / N, 2)).toFixed(3),
				'd': 'M' + C + ' ' + C + 'L' + (C + RR * Math.sin(a0)).toFixed(1) + ' ' + (C - RR * Math.cos(a0)).toFixed(1) +
					'A' + RR + ' ' + RR + ' 0 0 1 ' + (C + RR * Math.sin(a1)).toFixed(1) + ' ' + (C - RR * Math.cos(a1)).toFixed(1) + 'Z' }, sw);
		}
		el('line', { 'x1': C, 'y1': C, 'x2': C, 'y2': C - RR, 'class': 'pro-radar-beam' }, sw);
		// The radius ring only where the radius is used: distance mode.
		if (rad && bm === 'distance') {
			var rr = Math.min(1, rad / scale) * RR;
			el('circle', { 'cx': C, 'cy': C, 'r': rr, 'class': 'pro-radar-rad' }, svg);
			var t = el('text', { 'x': C + 6, 'y': C - rr + 14, 'class': 'pro-radar-txt rad' }, svg);
			t.textContent = rad + ' km';
		}
		[ 0.5, 1 ].forEach(function(f) {
			var t = el('text', { 'x': C + (f === 1 ? 12 : 6), 'y': C - RR * f + (f === 1 ? 18 : -6), 'class': 'pro-radar-txt' }, svg);
			t.textContent = Math.round(scale * f) + ' km';
		});
		function pos(r) {
			var p1 = home[0] * Math.PI / 180, p2 = parseFloat(r.lat) * Math.PI / 180, dl = (parseFloat(r.lon) - home[1]) * Math.PI / 180;
			var th = Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl));
			var d = h.haversineKm(home[0], home[1], parseFloat(r.lat), parseFloat(r.lon));
			var q = Math.min(1, d / scale) * (d > scale ? 0.97 : 1) * RR;
			return [ C + q * Math.sin(th), C - q * Math.cos(th) ];
		}
		var near = null;
		rows.forEach(function(r) {
			var p = pos(r), st = String(r.state || ''), col = colorFor(st), g = el('g', { 'class': 'pro-radar-pt' }, svg);
			var tt = el('title', {}, g);
			tt.textContent = r.ip + ' ' + [ r.city, r.country ].filter(Boolean).join(', ') + (r.ping > 0 ? ' ' + r.ping + ' ms' : '') + ' ' + st;
			if (/^(blocked|blacklist)$/.test(st)) {
				el('path', { 'd': 'M' + (p[0] - 4) + ' ' + (p[1] - 4) + 'l8 8m0-8l-8 8', 'stroke': col, 'stroke-width': 2.4, 'fill': 'none' }, g);
			} else if (/^(held|would|matchmaking)$/.test(st)) {
				el('circle', { 'cx': p[0], 'cy': p[1], 'r': 6, 'fill': 'none', 'stroke': col, 'stroke-width': 2, 'stroke-dasharray': '3 3' }, g);
			} else {
				el('circle', { 'cx': p[0], 'cy': p[1], 'r': r.ip === playIp ? 14 : 10, 'fill': col, 'fill-opacity': 0.18 }, g);
				el('circle', { 'cx': p[0], 'cy': p[1], 'r': r.ip === playIp ? 7 : 5, 'fill': col, 'class': 'pro-radar-dot' }, g);
			}
			if (r.ip === playIp) {
				svg.insertBefore(el('line', { 'x1': C, 'y1': C, 'x2': p[0], 'y2': p[1], 'stroke': col, 'stroke-width': 2 }), svg.querySelector('.pro-radar-pt'));
				el('circle', { 'cx': p[0], 'cy': p[1], 'r': 11, 'fill': 'none', 'stroke': col, 'stroke-width': 2, 'class': 'pro-radar-play' }, g);
				near = { p: p, r: r };
			}
		});
		el('circle', { 'cx': C, 'cy': C, 'r': 13, 'class': 'pro-radar-halo' }, svg);
		el('circle', { 'cx': C, 'cy': C, 'r': 6, 'class': 'pro-radar-home' }, svg);
		var ht = el('text', { 'x': C, 'y': C + 30, 'text-anchor': 'middle', 'class': 'pro-radar-txt home' }, svg);
		ht.textContent = _('Home');
		var out = [ svg ];
		if (near) {
			// The label sits on the side away from home, or toward it near the rim.
			var rt = (near.p[0] > C) === (Math.abs(near.p[0] - C) < RR * 0.4), tx = near.p[0] + (rt ? 16 : -16), an = rt ? 'start' : 'end';
			var a = el('text', { 'x': tx, 'y': near.p[1], 'text-anchor': an, 'class': 'pro-radar-txt play' }, svg);
			a.textContent = (near.r.city || near.r.ip) + (h.pfPing(near.r) ? ', ' + h.pfPing(near.r) + ' ms' : '');
			var b = el('text', { 'x': tx, 'y': near.p[1] + 16, 'text-anchor': an, 'class': 'pro-radar-txt' }, svg);
			b.textContent = _('in play');
		}
		out.push(E('div', { 'class': 'pro-radar-key qx-sub' }, [
			E('span', {}, [ E('i', { 'class': 'pro-k-ok' }), _('allowed') ]),
			E('span', {}, [ E('i', { 'class': 'pro-k-held' }), _('held or would block') ]),
			E('span', {}, [ '\u2715 ', _('blocked') ]),
			E('span', {}, [ '- - ', _('home radius') ]) ]));
		dom.content(box, out);
	}

function fill(box, sig, build) {
	if (!box || box.__qosExSig === sig) return;
	box.__qosExSig = sig;
	h.scrollKeepAll(box, [ '.qx-hscroll' ], function() { dom.content(box, build()); });
}

// Live line: the Stats figures, sampled on this page's own poll. Same
// arithmetic as Stats: rate from counter deltas, delay of the highest
// priority class (CAKE tin average, else backlog / drain rate), drops +
// ECN marks over the window. The highest priority class is the gaming one
// (HFSC/HTB 1:10; CAKE's Voice tin, where EF lands).
var WIN = 300;
var RANK = [ 'Gaming', 'Voice', 'Video', 'Default', 'Best Effort', 'Low', 'Bulk' ];
function rank(n) {
	var k = RANK.indexOf(n), m = /^Tin (\d+)$/.exec(n || '');
	return k >= 0 ? k : m ? 20 - +m[1] : 3.5;
}

// A class's last minutes one way, drawn to its own peak: a quiet class reads
// as well as a busy one. Opens at a minute wide, so it fills from the start.
// Under 10 kbit/s stays low: a stray packet is not a peak.
function lane(S, n, col) {
	var W = 300, H = 34, now = S.length ? S[S.length - 1].t : 0, span = S.length ? Math.max(6e4, now - S[0].t) : 1, pk = 0;
	S.forEach(function(x) { pk = Math.max(pk, x.c[n] || 0); });
	var svg = h.svg('svg', { 'class': 'qx-ln-g', 'viewBox': '0 0 ' + W + ' ' + H, 'preserveAspectRatio': 'none', 'aria-hidden': 'true' });
	h.svg('path', { 'class': 'b', 'd': 'M0,' + (H - 1) + 'H' + W }, svg);
	if (S.length > 1) {
		var p = S.map(function(x) { return [ W - (now - x.t) * W / span, H - 1.5 - (H - 5) * (x.c[n] || 0) / Math.max(pk, 1e4) ]; }), d = h.chPath(p);
		h.svg('path', { 'd': d + 'L' + W + ',' + H + 'L' + p[0][0].toFixed(1) + ',' + H + 'Z', 'fill': h.chFade(svg, col, 0.5, 0.05) }, svg);
		h.svg('path', { 'class': 'l', 'd': d, 'stroke': col }, svg);
	}
	return { svg: svg, pk: pk };
}
function pct(v, of) { var p = of > 0 ? v * 100 / of : 0; return p > 0 && p < 1 ? '<1%' : Math.round(p) + '%'; }

// A segment meter with the same interface as h.qxGauge (svg node, set(frac)).
function segMeter() {
	var i = E('i'), box = E('div', { 'class': 'pro-seg', 'aria-hidden': 'true' }, [ i ]);
	return { svg: box, set: function(f) {
		i.style.width = Math.max(0, Math.min(100, (f || 0) * 100)).toFixed(1) + '%';
	} };
}
// The speed test's grade (h.bloat) with its rise each way, and the idle ping.
function bloat(r) {
	var b = h.bloat(r);
	function up(v) { return +v > 0 ? Math.max(0, v - b.idle) : null; }
	return b && { grade: b.grade, band: b.band, web: b.src === 'web', idle: +r.ping_idle || 0, dn: up(b.down), up: up(b.up) };
}

// Health checks: the dots from the light `state` every tick; the warnings
// need the full report (status).
var CHECKS = [
	[ 'root_qdisc',    _('Root qdisc on WAN') ],
	[ 'ingress_qdisc', _('Download hook (ingress or clsact)') ],
	[ 'ifb_up',        _('Download device present') ],
	[ 'ctinfo',        _('ctinfo DSCP restore') ],
	[ 'nft_table',     _('nftables table loaded') ],
	[ 'init',          _('procd init installed') ],
	[ 'hotplug',       _('Hotplug (ifup) hook') ]
];

// The Ping Filter mode in use, from the live settings (as the Dashboard).
function pfProfile(j) {
	return h.pfModeText(j, true);
}
// Gaming traffic sparkline: the EF game flows' rate (both directions) over
// the window (ctIngest).
function rateSpark(G) {
	return h.qxSpark((G || []).map(function(x) { return x.dn + x.up; }), function(hi) {
		return _('Gaming traffic over the last %d minutes, peak %s').format(WIN / 60, h.fmtRate(hi));
	});
}

// Game stream rows: the Flows table's columns, no detail row.
function fmtBits(n) { return n ? h.fmtRate(n * 8) : '0'; }
function updn(up, dn, fmt) {
	var f = fmt || String;
	return E('div', {}, [
		E('span', { 'class': up ? '' : 'qos-ex-muted' }, '↑ ' + f(up)), E('br'),
		E('span', { 'class': dn ? '' : 'qos-ex-muted' }, '↓ ' + f(dn)) ]);
}
var FCOLS = [ [ _('Class'), 0, '10.2ch' ], [ _('Proto'), 0, '7.7ch' ], [ _('Source'), 0, '16.2ch' ],
	[ _('Sport'), 1, '7.2ch' ], [ _('Destination'), 0, '16.2ch' ], [ _('Dport'), 1, '7.2ch' ],
	[ _('Rate'), 1, '14.2ch' ], [ _('pps'), 1, '7.2ch' ], [ _('Total'), 1, '12.2ch' ] ];
var FLOW_MAX = 6, CT_CAP = 50, CT_DEV = 200;
// "5 min", "3 h", "2 d": how long ago, from seconds.
function agoText(s) {
	return s < 90 ? _('just now') : s < 5400 ? Math.round(s / 60) + ' ' + _('min') : s < 172800 ? Math.round(s / 3600) + ' h' : Math.round(s / 86400) + ' d';
}
function msTxt(v) { return v == null ? '\u2014' : v < 0 ? _('lost') : (v < 10 && v % 1 ? v.toFixed(1) : Math.round(v)) + ' ms'; }
// Short names for the install checks (the Health card; CHECKS has the long ones).
var CHK_SHORT = { root_qdisc: _('Root qdisc'), ingress_qdisc: _('Ingress hook'), ifb_up: _('Download device'), ctinfo: _('DSCP restore'),
	nft_table: _('nftables'), init: _('Init script'), hotplug: _('Hotplug hook') };

return view.extend({
	// load() answers from the last-known replies when this browser tab has
	// them (h.loadC), so the page paints at once and the first poll brings
	// it up to date.
	load: function() {
		return Promise.all([
			uci.load('qos-ex'),
			h.loadC('state', h.callState),
			h.loadC('pf_servers', h.callPfServers, { servers: [] })
		]);
	},

	render: function(loaded) {
		var view = this;
		view.stOut = (loaded[1] && loaded[1].output) || '';
		view.pf    = loaded[2] || {};
		view.full  = {};
		view.names = {};
		view.macMap = {};
		view.ct = { prev: {}, t: 0, rows: [] };

		var head = h.pageHead(_('Overview'), null, { fed: true });
		h.barFeed(loaded[1]);

		view.boxes = {
			alert: E('div'),
			setup: E('div'),
			now:   E('div', { 'class': 'cbi-section qos-ex-card qx-now pro-now' }),
			bloat: E('div', { 'class': 'cbi-section qos-ex-card pro-bloat' }),
			cls:   E('div', { 'class': 'cbi-section qos-ex-card pro-cls' }),
			flows: E('div', { 'class': 'cbi-section qos-ex-card qx-gflow' }),
			radar: E('div', { 'class': 'cbi-section qos-ex-card pro-radar-card' }),
			servers: E('div', { 'class': 'cbi-section qos-ex-card pro-best' }),
			lag:     E('div', { 'class': 'cbi-section qos-ex-card pro-mini' }),
			devices: E('div', { 'class': 'cbi-section qos-ex-card pro-mini' }),
			speed:   E('div', { 'class': 'cbi-section qos-ex-card pro-mini' }),
			health:  E('div', { 'class': 'cbi-section qos-ex-card pro-mini' }),
			pfact:   E('div', { 'class': 'cbi-section qos-ex-card pro-mini' }),
			pfpk:    E('div', { 'class': 'cbi-section qos-ex-card pro-mini' }),
			updates: E('div', { 'class': 'cbi-section qos-ex-card pro-mini' })
		};
		// Kept across paints: the bars and the chart keep moving.
		view.clsBody = E('div', { 'class': 'qx-lns' });
		view.flowChart = h.chChart(1);
		dom.content(view.boxes.cls, [ E('h3', { 'class': 'qos-ex-card-title' }, [ _('Traffic by class'),
			E('span', { 'class': 'qos-ex-tools' }, h.go([ 'live', 'stats' ], _('Stats'))) ]), view.clsBody ]);
		var modsOn = h.proModules();
		view.modOn = function(m) { return modsOn.indexOf(m) >= 0; };
		view.lag = null; view.upd = [];

		// ---- Controls: one switch each, restart / reload under the shaper.
		function after(p) { return Promise.resolve(p).then(function(v) { view.poll(); return v; }); }
		var st0 = h.parseState(view.stOut).state;
		view.swQ = h.qxSwitch({
			label: _('Shaper'),
			on: (st0.enabled || uci.get('qos-ex', 'settings', 'enabled')) === '1',
			change: function(want) {
				return after(h.callAction(want ? 'enable' : 'disable').then(function(r) {
					var ok = !!(r && r.ok);
					if (ok && r.pending) h.notifyOk(_('Still working \u2014 the state below updates when it is done'));
					else if (ok) h.notifyOk(want ? _('Shaper on') : _('Shaper off — Ping Filter off too'));
					else h.notifyErr(want ? _('Could not start — check the WAN and speeds on Setup') : _('Could not stop'));
					return ok;
				}));
			}
		});
		view.swP = h.qxSwitch({
			label: _('Ping Filter'),
			on: view.pf.enabled === 1 || view.pf.enabled === '1',
			change: function(want) {
				return after(h.callPfAction(want ? 'enable' : 'disable', '', 0).then(function(r) {
					var ok = !!(r && r.ok);
					if (!ok) h.notifyErr(_('Action failed'));
					return ok;
				}));
			}
		});
		function small(label, verb, okMsg) {
			return E('button', { 'type': 'button', 'class': 'btn cbi-button qx-mini', 'disabled': h.ro() || null,
				'click': ui.createHandlerFn(view, function() {
					return after(h.callAction(verb).then(function(r) {
						(r && r.ok) ? h.notifyOk(r.pending ? _('Still working \u2014 the state below updates when it is done') : okMsg)
							: h.notifyErr(_('Action failed'));
					}));
				}) }, label);
		}
		// The Ping Filter only: Shape the line opens Auto Setup again (shown
		// only then, from paint).
		var shape = E('button', { 'type': 'button', 'class': 'btn cbi-button qx-mini', 'hidden': '', 'disabled': h.ro() || null,
			'click': ui.createHandlerFn(view, function() {
				return h.callAutosetupRun('again', '').then(function(r) {
					if (!(r && r.ok)) throw new Error((r && r.error) || '?');
					h.menuGo([ 'autosetup' ]);
				}).catch(function(e) {
					h.notifyErr(_('Run Auto Setup') + ': ' + _('failed') + ' (' + ((e && e.message) || e) + ')');
				});
			}) }, _('Shape the line…'));
		view.cq = { sub: E('div', { 'class': 'qx-ctl-sub' }), stat: E('div', { 'class': 'qx-ctl-stat' }), shape: shape,
			btns: E('div', { 'class': 'qx-ctl-btns' }, [
				small(_('Restart'), 'restart', _('Shaper restarted')),
				small(_('Reload rules'), 'reload', _('nft rules reloaded')), shape ]) };
		view.cp = { sub: E('div', { 'class': 'qx-ctl-sub' }), stat: E('div', { 'class': 'qx-ctl-stat' }) };
		var ctl = E('div', { 'class': 'cbi-section qos-ex-card qx-ctl' }, [
			E('div', { 'class': 'qx-ctl-row' }, [
				E('div', { 'class': 'qx-ctl-txt' }, [ E('div', { 'class': 'qx-label' }, [ _('Shaper'), E('span', { 'class': 'qx-right' }, h.go([ 'setup' ], _('Settings'))) ]), view.cq.sub, view.cq.stat ]),
				view.swQ ]),
			view.cq.btns,
			E('div', { 'class': 'qx-ctl-row' }, [
				E('div', { 'class': 'qx-ctl-txt' }, [ E('div', { 'class': 'qx-label' }, [ _('Ping Filter'), E('span', { 'class': 'qx-right' }, h.go([ 'pingfilter', 'dashboard' ], _('Dashboard'))) ]), view.cp.sub, view.cp.stat ]),
				view.swP ])
		]);

		// ---- Live tiles: static nodes, values written in place each paint.
		// Download / Upload are arc gauges (rate against the shaped rate,
		// h.qxGauge) with the figure inside the arc; the wide Gaming tile
		// keeps its sparkline.
		view.tv = {};
		view.gq = {};
		function tile(id, label, wide) {
			view.tv[id] = E('div', { 'class': 'qx-big' }, '—');
			view.tv[id + 's'] = E('div', { 'class': 'qx-sub' });
			if (wide) {
				view.tv[id + 'm'] = E('div', { 'class': 'qx-tile-spark' });
				return E('div', { 'class': 'qx-tile qx-wide', 'data-k': id }, [
					E('div', { 'class': 'qx-label' }, label),
					view.tv[id], view.tv[id + 's'], view.tv[id + 'm'] ]);
			}
			view.gq[id] = segMeter();
			return E('div', { 'class': 'qx-tile pro-tile', 'data-k': id }, [
				E('div', { 'class': 'qx-label' }, label),
				view.tv[id], view.gq[id].svg,
				view.tv[id + 's'] ]);
		}
		var tiles = E('div', { 'class': 'qx-tiles' }, [
			tile('dn', _('Download')), tile('up', _('Upload')), tile('gm', _('Gaming traffic'), true) ]);

		view.lt = { prev: null, pe: {}, S: { up: [], down: [] }, G: [], meta: {}, est: false, tc: null, cls: { up: {}, down: {} }, wait: { up: {}, down: {} } };
		view.idle = null;
		// A rate needs two samples: take the first now, the poll brings the second.
		view.sample().then(function() { view.paint(); });
		view.syncHist().then(function() { view.paint(); });

		// After the page is up: PF version + the addresses its MAC devices
		// hold, device names, GitHub versions (router's 1 h cache), and the
		// full report (health warnings).
		h.rpcSafe(h.callPfStatus(), {}).then(function(r) {
			var s = h.parseState((r && r.output) || '').state;
			Object.assign(view.macMap, h.pfMacMap(s));
			view.paint();
		});
		h.callHostHints().then(function(r) {
			Object.keys(r || {}).forEach(function(mac) {
				if (r[mac] && r[mac].name) view.names[String(mac).toLowerCase()] = r[mac].name;
			});
			view.macMap = Object.assign(h.hintMacMap(r), view.macMap);
			view.paint();
		}).catch(function() {});
		// The last speed test's pings, for the bufferbloat grade.
		h.rpcSafe(h.callAutosetup('result'), {}).then(function(r) {
			var kv = {};
			String((r && r.output) || '').split(/\n/).forEach(function(l) {
				var m = /^([a-z_]+)=(.*)$/.exec(l);
				if (m) kv[m[1]] = m[2];
			});
			view.idle = kv.phase === 'done' ? bloat(kv) : null;
			view.speed = kv.phase === 'done' ? kv : null;
			view.paint();
		});
		// Set up on other hardware (a config restored onto a new router),
		// only when Auto Setup recorded the hardware. The router judges it
		// (hw_changed: RAM may move a little with a new kernel), asked once
		// per login and recorded hardware (kept in this browser tab), not on
		// every visit: each ask is a run of the backend.
		var hwSet = uci.get('qos-ex', 'autosetup', 'hw'), hwKey = 'qosex:hwc:' + (L.env.sessionid || '');
		if (hwSet) {
			var hwc = null;
			try { hwc = JSON.parse(window.sessionStorage.getItem(hwKey) || 'null'); } catch (e) {}
			((hwc && hwc.set === hwSet) ? Promise.resolve(hwc.c) : h.callAutosetup('hw').then(function(r) {
				var m = /(^|\n)hw_changed=([01])/.exec((r && r.output) || '');
				if (m) try { window.sessionStorage.setItem(hwKey, JSON.stringify({ set: hwSet, c: m[2] })); } catch (e) {}
				return m ? m[2] : null;
			})).then(function(c) {
				view.hwChanged = c === '1';
				view.paint();
			}).catch(function() {});
		}
		h.loadC('status', h.callStatus).then(function(r) {
			view.full = h.parseState((r && r.output) || '').state;
			view.fullTicks = (r && r._cached) ? 12 : 0;
			view.paint();
		});

		if (view.modOn('updates')) h.rpcSafe(h.callUpdateCheck(1), {}).then(function(r) { view.updR = r; view.updDone = true; view.paint(); });
		view.paint();
		h.pollWhile(head, function() { return view.poll(); },
			!!((loaded[1] && loaded[1]._cached) || (loaded[2] && loaded[2]._cached)));

		// The modules the user picked (System > Theme): Now playing and the
		// every card follows settings.pro_mods.
		var b = view.boxes, mods = h.proModules(), on = function(m) { return mods.indexOf(m) >= 0; };
		b.ctl = ctl; b.traffic = tiles;
		view.lay = h.proLayout(mods);
		view.grid = E('div', { 'class': 'pro-grid' });
		view.layPaint(view.lay);
		return E([], [ head, b.alert, b.setup, view.layWrap() ]);
	},

	// ---- Layout: every card (Now playing, Bufferbloat, Shaper, Traffic tiles and the picked
	// modules) sits on a 12-column grid. On a wide screen, click a card: a grip at its top
	// drags it to another place and a handle in its corner sizes it (wider / narrower in
	// columns, taller from its content). Letting go saves the layout.
	layBox: function(m) { return this.boxes[m === 'queue' ? 'cls' : m]; },
	layPaint: function(lay) {
		var view = this;
		lay.forEach(function(x) {
			var el = view.layBox(x.m);
			if (!el) return;
			el.setAttribute('data-m', x.m);
			el.style.setProperty('--w', x.w);
			el.style.setProperty('--r', x.r);
			el.style.setProperty('--mh', x.mh ? x.mh + 'px' : '0px');
			view.grid.appendChild(el);
		});
	},
	// One shared grip, corner handle and outline, outside the cards (a card's content is
	// rebuilt as it updates, so nothing is kept inside one). Click a card to select it
	// (links and buttons in it still work); click elsewhere or press Esc to let go.
	layWrap: function() {
		var view = this, wrap = E('div', { 'class': 'pro-gridwrap' });
		view.layOut = E('div', { 'class': 'qx-lay-sel', 'hidden': '' });
		view.layGrip = E('div', { 'class': 'qx-lay-grip', 'hidden': '', 'title': _('Drag to move') }, '\u2807\u2807\u2807');
		view.laySz = E('div', { 'class': 'qx-lay-size', 'hidden': '', 'title': _('Drag to resize') });
		view.layGrip.addEventListener('pointerdown', function(ev) { if (view.laySel) view.layDrag(ev, view.laySel); });
		view.laySz.addEventListener('pointerdown', function(ev) { if (view.laySel) view.laySize(ev, view.laySel); });
		view.grid.addEventListener('click', function(ev) {
			var t = ev.target;
			while (t && t.parentNode !== view.grid) t = t.parentNode;
			if (t && window.innerWidth > 900 && !h.ro()) view.laySelect(t);
		});
		function out(ev) {
			if (view.laySel && !wrap.contains(ev.target) && !(ev.target.closest && ev.target.closest('.qx-lay-grip, .qx-lay-size'))) view.laySelect(null);
		}
		function esc(ev) { if (ev.key === 'Escape') view.laySelect(null); }
		function size() { view.layPlace(); }
		// A theme that swaps pages in place draws this page again: the last visit's listeners go.
		if (view.layOff) view.layOff();
		view.layOff = function() {
			document.removeEventListener('click', out);
			document.removeEventListener('keydown', esc);
			window.removeEventListener('resize', size);
			if (view.layRO) view.layRO.disconnect();
		};
		view.laySel = null;
		document.addEventListener('click', out);
		document.addEventListener('keydown', esc);
		window.addEventListener('resize', size);
		if (window.ResizeObserver) view.layRO = new ResizeObserver(function() { view.layPlace(); });
		wrap.appendChild(view.grid);
		[ view.layOut, view.layGrip, view.laySz ].forEach(function(n) { wrap.appendChild(n); });
		view.layWrapEl = wrap;
		return wrap;
	},
	laySelect: function(el) {
		var view = this;
		if (view.laySel && view.layRO) view.layRO.unobserve(view.laySel);
		view.laySel = el;
		if (el && view.layRO) view.layRO.observe(el);
		view.layPlace();
	},
	layPlace: function() {
		var view = this, el = view.laySel, on = !!el && window.innerWidth > 900;
		[ view.layOut, view.layGrip, view.laySz ].forEach(function(n) { n.hidden = !on; });
		if (!on) return;
		var w = view.layWrapEl.getBoundingClientRect(), r = el.getBoundingClientRect();
		var set = function(n, x, y, ww, hh) {
			n.style.left = (x - w.left) + 'px'; n.style.top = (y - w.top) + 'px';
			if (ww != null) { n.style.width = ww + 'px'; n.style.height = hh + 'px'; }
		};
		set(view.layOut, r.left, r.top, r.width, r.height);
		set(view.layGrip, r.left + r.width / 2 - view.layGrip.offsetWidth / 2, r.top - view.layGrip.offsetHeight / 2);
		set(view.laySz, r.right - 14, r.bottom - 14);
	},
	layRead: function() {
		return [].slice.call(this.grid.children).map(function(el) {
			return { m: el.getAttribute('data-m'), w: +el.style.getPropertyValue('--w') || 12, r: +el.style.getPropertyValue('--r') || 1,
				mh: parseInt(el.style.getPropertyValue('--mh'), 10) || 0 };
		});
	},
	// Follow the pointer until it is let go, then call done(); the page does not
	// act on clicks meanwhile.
	layTrack: function(move, done) {
		var g = this.grid, up = function() {
			g.classList.remove('qx-lay-busy');
			document.removeEventListener('pointermove', move);
			document.removeEventListener('pointerup', up);
			document.removeEventListener('pointercancel', up);
			done();
		};
		g.classList.add('qx-lay-busy');
		document.addEventListener('pointermove', move);
		document.addEventListener('pointerup', up);
		document.addEventListener('pointercancel', up);
	},
	layDrag: function(ev, el) {
		var view = this, g = view.grid, before = view.layString();
		if (ev.button) return;
		ev.preventDefault();
		el.classList.add('qx-lay-moving');
		view.layTrack(function(e) {
			var t = document.elementFromPoint(e.clientX, e.clientY);
			while (t && t.parentNode !== g) t = t.parentNode;
			if (!t || t === el) return;
			var r = t.getBoundingClientRect();
			var after = (e.clientY - r.top) / r.height > 0.5 && (e.clientX - r.left) / r.width > 0.5;
			g.insertBefore(el, after ? t.nextSibling : t);
			view.layPlace();
		}, function() {
			el.classList.remove('qx-lay-moving');
			view.layPlace();
			view.laySave(before);
		});
	},
	laySize: function(ev, el) {
		var view = this, g = view.grid, before = view.layString();
		if (ev.button) return;
		ev.preventDefault();
		var col = (g.getBoundingClientRect().width + 12) / 12,
			x0 = ev.clientX, y0 = ev.clientY,
			w0 = +el.style.getPropertyValue('--w') || 12, h0 = el.getBoundingClientRect().height, nat;
		el.style.setProperty('--mh', '0px');
		nat = el.getBoundingClientRect().height;
		el.style.setProperty('--mh', Math.round(h0) + 'px');
		view.layTrack(function(e) {
			var w = Math.max(h.LAY_W[0], Math.min(h.LAY_W[1], Math.round(w0 + (e.clientX - x0) / col)));
			var mh = Math.round((h0 + e.clientY - y0) / 20) * 20;
			el.style.setProperty('--w', w);
			el.style.setProperty('--mh', (mh <= nat + 10 ? 0 : Math.min(h.LAY_MH, mh)) + 'px');
			view.layPlace();
		}, function() { view.laySave(before); });
	},
	layString: function() { return h.layString(this.layRead()); },
	// Saved at once when a card is let go (nothing is sent if it did not change).
	laySave: function(before) {
		var view = this, v = view.layString();
		if (v === before) return;
		return h.callUiLayout(v).then(function(r) {
			if (!(r && r.ok)) throw new Error('refused');
			return h.uciReload();
		}).catch(function() {
			h.notifyErr(_('Could not save the layout'));
		});
	},

	// One live sample. Counters are cumulative: the first sample, or a
	// direction with no counters (stopped / unshaped), gives no rate.
	sample: function() {
		var view = this, L = view.lt;
		return h.liveSample().then(function(res) {
			if (res[0]._err) return;
			var c = h.parseCounters(res[0].output || ''), tc = res[1];
			var now = Date.now(), dt = L.prev ? (now - L.prev.t) / 1000 : 0, b = {};
			var cake = c.meta.qdisc === 'cake';
			L.meta = c.meta;
			L.est = !cake;
			L.tc = (tc && !tc._err) ? tc : null;
			[ 'down', 'up' ].forEach(function(d) {
				var rows = c.rows[d] || [], S = L.S[d], pe = L.pe[d];
				var td = tc ? (d === 'down' ? tc.ingress : tc.egress) : null;
				var q = h.cakeOf(td && td.qdisc);
				var bytes = 0, drops = 0, ecn = null, g = null, m, re = /\becn_mark:? (\d+)/g;
				rows.forEach(function(x) {
					bytes += x.bytes; drops += x.drops;
					if (!g || rank(x.name) < rank(g.name)) g = x;
				});
				if (!g) { L.S[d] = []; L.pe[d] = null; return; }
				b[d] = bytes;
				rows.forEach(function(x) { b[d + '#' + x.name] = x.bytes; });
				if (cake) {
					if (q) { ecn = 0; (q.tins || []).forEach(function(t) { ecn += +t.ecn_mark || 0; }); }
				} else if (td && td.text) {
					ecn = 0;
					while ((m = re.exec(td.text))) ecn += +m[1];
				}
				if (!L.prev || !(dt > 0.2) || !pe || L.prev.b[d] === undefined) { L.pe[d] = { drops: drops, ecn: ecn }; return; }
				var r = Math.max(0, bytes - L.prev.b[d]) * 8 / dt, dl = null;
				var shaped = (+(d === 'up' ? c.meta.ul_kbps : c.meta.dl_kbps) || 0) * 1000;
				// Each class's rate and wait: CAKE measures the wait, else backlog / drain rate.
				L.cls[d] = {}; L.wait[d] = {};
				rows.forEach(function(x) {
					var pb = L.prev.b[d + '#' + x.name];
					if (pb !== undefined) L.cls[d][x.name] = Math.max(0, x.bytes - pb) * 8 / dt;
					var drain = L.cls[d][x.name] || shaped;
					if (!cake) L.wait[d][x.name] = (x.backlog > 0 && drain > 0) ? Math.min(1000, x.backlog * 8000 / drain) : 0;
					// CAKE moves its average only as a packet leaves: an idle tin waits 0.
					else if (q && x.tin >= 0 && q.tins && q.tins[x.tin]) L.wait[d][x.name] = L.cls[d][x.name] || x.backlog > 0 ? (+q.tins[x.tin].avg_delay_us || 0) / 1000 : 0;
				});
				dl = L.wait[d][g.name];
				if (dl == null) dl = null;
				var ev = Math.max(0, drops - pe.drops) +
					((ecn != null && pe.ecn != null) ? Math.max(0, ecn - pe.ecn) : 0);
				L.pe[d] = { drops: drops, ecn: ecn != null ? ecn : pe.ecn };
				S.push({ t: now, r: r, dl: dl, ev: ev, c: L.cls[d] });
				while (S.length > 1 && S[0].t < now - WIN * 1000) S.shift();
			});
			L.prev = { t: now, b: b };
		});
	},

	// The game stream: EF-marked UDP rows of the connection table, with
	// rates from the change since the last read, each the way the LAN
	// device sees it (a flow opened from outside, a port forward, has its
	// original direction coming in). Their sum is the Gaming traffic tile,
	// whatever the queue type.
	ctIngest: function(text) {
		var C = this.ct, L = this.lt, now = Date.now() / 1000, dt = C.t ? now - C.t : 0, next = {}, rows = [], ub = 0, db = 0, devs = {};
		String(text || '').split(/\n/).forEach(function(line) {
			var r = h.ctRow(line);
			if (!r) return;
			r.key = r.fam + ':' + r.src + '/' + r.sport + '->' + r.dst + '/' + r.dport;
			var p = C.prev[r.key];
			next[r.key] = { up: r.upPkts, dn: r.dnPkts, ub: r.upBytes, db: r.dnBytes };
			if (!p || !(dt > 0)) return;
			r.upPps = Math.max(0, Math.round((r.upPkts - p.up) / dt));
			r.dnPps = Math.max(0, Math.round((r.dnPkts - p.dn) / dt));
			r.upBps = Math.max(0, Math.round((r.upBytes - p.ub) / dt));
			r.dnBps = Math.max(0, Math.round((r.dnBytes - p.db) / dt));
			var lanUp = h.isLan(r.src) || !h.isLan(r.rsrc);
			if (!lanUp) [ 'Pps', 'Bps', 'Pkts', 'Bytes' ].forEach(function(k) {
				var x = r['up' + k]; r['up' + k] = r['dn' + k]; r['dn' + k] = x;
			});
			// Per device (Top devices): the LAN end of the flow; LAN to LAN is not the line.
			var dip = lanUp ? r.src : r.rsrc;
			if (!(h.isLan(r.dst) && h.isLan(r.src)) && dip) {
				var dv = devs[dip] || (devs[dip] = { ip: dip, up: 0, dn: 0 });
				dv.up += r.upBps; dv.dn += r.dnBps;
			}
			if (r.proto !== 'udp' || r.dscp !== 'ef') return;
			ub += r.upBps; db += r.dnBps;
			if (r.upPps + r.dnPps > 0) rows.push(r);
		});
		C.prev = next; C.t = now;
		if (dt > 0) {
			L.G.push({ t: now * 1000, dn: db * 8, up: ub * 8 });
			while (L.G.length > 1 && L.G[0].t < (now - WIN) * 1000) L.G.shift();
		}
		C.devs = Object.keys(devs).map(function(k) { return devs[k]; }).filter(function(d) { return d.up + d.dn > 0; })
			.sort(function(a, z) { return (z.up + z.dn) - (a.up + a.dn); });
		C.rows = rows.sort(function(a, z) { return (z.upPps + z.dnPps) - (a.upPps + a.dnPps); });
		C.n = (C.n || 0) + 1;
	},

	// The play history, for the last match in the Ping card: asked between
	// matches only, at most twice a minute.
	syncHist: function() {
		var view = this, on = view.pf.enabled === 1 || view.pf.enabled === '1';
		if (!on || view.liveIp || Date.now() - (view.histAt || 0) < 30000) return Promise.resolve();
		view.histAt = Date.now();
		return h.callPfSessions().then(function(r) { if (r && r.sessions) view.hist = r.sessions; }).catch(function() {});
	},

	// One tick: shaper state, the PF snapshot, a fresh copy of UCI (edits on
	// other tabs or over SSH show without a reload), a live sample, the
	// connection table while the shaper runs. While PF is off its snapshot is re-read
	// every sixth tick only.
	poll: function() {
		var view = this, j = view.pf || {};
		var pfDue = !h.pfReal(j) || (j.enabled === 1 || j.enabled === '1') ||
			!(view.pfSkip = ((view.pfSkip || 0) + 1) % 6);
		var old = h.parseState(view.stOut).state;
		return Promise.all([
			h.uciReload(),
			h.rpcSafe(h.callState()),
			pfDue ? h.rpcSafe(h.callPfServers(), { servers: [] }) : null,
			view.sample(),
			h.running(old) ? h.rpcSafe(h.callConntrack(view.modOn('devices') ? CT_DEV : CT_CAP)) : null,
			view.modOn('lag') ? h.rpcSafe(h.callLagmon(false), {}) : null,
			view.syncHist()
		]).then(function(r) {
			if (r[5] && !r[5]._err) view.lag = r[5];
			if (!r[1]._err) { view.stOut = r[1].output || ''; h.barFeed(r[1]); }
			if (h.pfReal(r[2])) view.pf = r[2];
			if (r[4] && !r[4]._err) view.ctIngest(r[4].output);
			else if (!r[4]) view.ct = { prev: {}, t: 0, rows: [] };
			// The full report only when the shaper moved (a restart, a UCI
			// commit, a component flag) and once a minute regardless.
			var ns = h.parseState(view.stOut).state, moved = false;
			[ 'cfg_sum', 'root_qdisc', 'ingress_qdisc', 'ifb_up', 'ctinfo', 'nft_table',
			  'init', 'hotplug', 'wan' ].forEach(function(k) { if (ns[k] !== old[k]) moved = true; });
			view.fullTicks = (view.fullTicks || 0) + 1;
			if (!moved && view.fullTicks < 12) return;
			view.fullTicks = 0;
			return h.rpcSafe(h.callStatus()).then(function(s) {
				if (!s._err) view.full = h.parseState(s.output || '').state;
			});
		}).then(function() { view.paint(); });
	},

	paint: function() {
		// The poll is reading the config again: its own paint, at its end,
		// draws (this one would show the cards' empty states for a moment).
		if (h.uciBusy()) return;
		var view = this, b = view.boxes, tv = view.tv;
		var st = h.parseState(view.stOut).state, fu = view.full || {};
		var enabled = (st.enabled || uci.get('qos-ex', 'settings', 'enabled') || '0') === '1';
		var running = h.running(st);
		// The Ping Filter only (both rates 0): QoS-Ex runs, nothing is shaped.
		var pfo = st.pf_only === '1';
		var j = view.pf || {};
		var pfOn = j.enabled === 1 || j.enabled === '1';
		var act = (pfOn && (running || pfo)) ? (j.activity || 'idle') : 'off';
		var cnt = h.pfCounts(j);

		// ---- Needs attention: only when a check fails or a warning holds. -
		var warns = [];
		if (fu.wan_match === '0')
			warns.push([ _('WAN mismatch: set '), E('code', {}, [ fu.wan || '?' ]),
				_(', line is on '), E('code', {}, [ fu.wan_live || '?' ]) ]);
		if (fu.offload_sw === '1' || fu.offload_hw === '1')
			warns.push([ _('Flow offloading is on — classification bypassed. '),
				h.go([ 'system', 'maintenance' ], _('Turn it off')) ]);
		if (fu.ct_acct === '0')
			warns.push([ E('code', {}, 'nf_conntrack_acct'), _(' is off — restart the shaper') ]);
		if (view.hwChanged)
			warns.push([ _('These settings were made on other hardware. '), h.go([ 'system', 'maintenance' ], _('Run Auto Setup')) ]);
		var bad = !enabled || !view.stOut ? [] : CHECKS.filter(function(c) { return !h.compOff(st, c[0]) && st[c[0]] !== '1'; });
		fill(b.alert, JSON.stringify([ bad.map(function(c) { return c[0]; }), fu.wan_match, fu.wan, fu.wan_live,
			fu.offload_sw, fu.offload_hw, fu.ct_acct, !!view.hwChanged ]), function() {
			if (!bad.length && !warns.length) return [];
			return E('div', { 'class': 'cbi-section qos-ex-card qx-alert' }, [
				E('h3', { 'class': 'qos-ex-card-title' }, [ _('Needs attention'),
					E('span', { 'class': 'qos-ex-tools' }, h.go([ 'system', 'status' ], _('Status'))) ]),
				bad.length ? E('div', { 'class': 'qos-ex-checks' }, bad.map(function(c) {
					return E('div', { 'class': 'qos-ex-check bad' }, [ E('span', { 'class': 'dot' }), c[1] ]);
				})) : '',
				E('div', {}, warns.map(function(w) { return E('div', { 'class': 'qos-ex-warn-text qx-warn' }, w); }))
			]);
		});

		// ---- Get started: until the shaper is on and a device is picked. --
		var nGame = listCount(uci.get('qos-ex', 'ips', 'gaming_mac')) +
			listCount(uci.get('qos-ex', 'ips', 'gaming_ipv4')) + listCount(uci.get('qos-ex', 'ips', 'gaming_ipv6'));
		var haveHome = !!(uci.get('qos-ex', 'pingfilter', 'home_lat') && uci.get('qos-ex', 'pingfilter', 'home_lon'));
		var todo = [
			[ enabled, _('Set your line speeds, then turn the shaper on'), [ 'setup', '#line' ] ],
			[ nGame > 0, _('Pick your console or gaming PC'), [ 'setup', '#dev' ] ],
			[ haveHome, _('Optional: set your home on the map for the Ping Filter'), [ 'pingfilter', 'map' ] ]
		];
		// autosetup.done 0 (a fresh install, a reset, Maintenance -> Run Auto
		// Setup): the Auto Setup tab does the setup; this card points there.
		var asNew = uci.get('qos-ex', 'autosetup', 'done') === '0';
		fill(b.setup, asNew ? 'auto' : JSON.stringify(todo.map(function(t) { return t[0]; })), function() {
			if (asNew) return E('div', { 'class': 'cbi-section qos-ex-card qx-pfoff' }, [
				E('div', { 'class': 'qx-ctl-row' }, [
					E('div', { 'class': 'qx-ctl-txt' }, [
						E('div', { 'class': 'qx-now-title' }, _('Set up QoS-Ex')),
						E('div', { 'class': 'qx-sub' }, _('Auto Setup tests the line and suggests the settings.')) ]),
					E('a', { 'class': 'btn cbi-button cbi-button-action', 'href': h.tabUrl([ 'autosetup' ]) }, _('Auto Setup')) ]) ]);
			if (todo[0][0] && todo[1][0]) return [];
			return E('div', { 'class': 'cbi-section qos-ex-card qx-setup' }, [
				E('h3', { 'class': 'qos-ex-card-title' }, _('Get started')),
				E('ol', {}, todo.map(function(t) {
					return E('li', { 'class': t[0] ? 'done' : '' }, E('a', { 'href': h.tabUrl(t[2]) }, t[1]));
				}))
			]);
		});

		// ---- Now playing: the server the Dashboard shows (h.liveIp, the
		// shared picker with its hysteresis), scored and graded the same way.
		// A big ping: the server's in a match, else the last match's, else the
		// last speed test's idle ping. Figures only: the graphs are on the Dashboard.
		var liveIp = pfOn ? h.liveIp(view, j.servers || [], j.active_pps) : null;
		var lv = liveIp ? (j.servers || []).filter(function(r) { return r.ip === liveIp; })[0] : null;
		view.liveIp = lv ? lv.ip : null;
		var sc = lv ? h.score(lv) : -1, band = h.scoreBand(sc) || 'none';
		var lm = !lv && pfOn ? (view.hist || [])[0] : null, lmAge = lm ? h.fmtAge(lm.ts) : '', tried = (j.trying | 0) === 1;
		b.now.classList.toggle('playing', !!lv);
		fill(b.now, JSON.stringify([ pfOn, act, lv ? [ lv.ip, lv.city, lv.country, lv.ping, lv.ping_source, lv.jitter,
			lv.pps, lv.state, sc, lv.gname ] : null, cnt.live, cnt.allowed, cnt.blocked, cnt.would, tried, lm, lmAge, view.idle ? view.idle.idle : null, lv ? lv.lv : 0 ]), function() {
			var hd = E('div', { 'class': 'qx-label' }, [ lv ? E('span', { 'class': 'pf-badge-connected pf-live' }) : '',
				lv ? _('Now playing') : _('Ping'), E('span', { 'class': 'qx-right' }, h.go([ 'pingfilter', 'map' ], _('Map'))) ]);
			function big(v, cls, of) {
				return E('div', { 'class': 'pro-ping ' + (cls || '') }, [ E('span', { 'class': 'pro-ping-n' }, v), E('span', { 'class': 'pro-ping-u' }, v === '—' ? '' : ' ms' + (of ? ' ' + of : '')) ]);
			}
			function stat(v, k, tip) { return E('div', tip ? { 'class': 'pro-stat', 'title': tip } : { 'class': 'pro-stat' }, [ E('div', { 'class': 'qx-label' }, k), E('div', { 'class': 'qx-big qx-mid ' }, v) ]); }
			function graded(x) {
				return E('div', { 'class': 'pro-stat' }, [ E('div', { 'class': 'qx-label' }, _('Score')),
					E('div', { 'class': 'qx-big qx-mid ' + (h.scoreBand(x) || 'none'), 'title': _('Score %s').format(h.scoreTxt(x)) },
						h.grade(x) + (x >= 0 ? ' \u00b7 ' + x : '')) ]);
			}
			var idle = view.idle && view.idle.idle ? String(Math.round(view.idle.idle)) : '';
			if (!pfOn) return [ hd, idle ? big(idle, 'idle') : '',
				E('div', { 'class': 'qx-now-title' }, view.idle ? _('Idle ping') : _('Ping Filter is off')),
				E('div', { 'class': 'qx-sub' }, view.idle ? _('From the last speed test. Turn the Ping Filter on to see your game server here.')
					: _('Turn it on to see your game server and block bad ones.')) ];
			if (!lv) {
				var lp = lm ? lm.avg || lm.ping : 0;
				return [ hd, lp ? big(String(lp), 'idle', _('last match')) : idle ? big(idle, 'idle', _('idle')) : '',
					E('div', { 'class': 'qx-now-where' }, [
						E('div', { 'class': 'qx-now-title' }, act === 'matchmaking' ? _('Matchmaking…') : _('Waiting for a match')),
						E('div', { 'class': 'qx-sub' }, [ lm
							? [ _('Last match'), lm.gname, [ lm.city, lm.country ].filter(Boolean).join(', ') || lm.ip, lmAge,
								_('%d min').format(Math.max(1, Math.round((lm.ts - (lm.start || lm.ts - lm.dur)) / 60))) ].filter(Boolean).join(' \u00b7 ')
							: _('Start a game: its server shows here.') ]) ]),
					E('div', { 'class': 'pro-stats' }, (lm ? [
						graded(h.score({ ping: lm.ping, hist_jitter: lm.jitter, hist_dur: lm.dur, hist_gaps: lm.gaps })),
						stat([ '±' + (lm.jitter | 0), E('small', {}, ' ms') ], _('Packet jitter'), h.jitTip),
						stat(String(lm.gaps | 0), _('Packet gaps'), h.gapTip) ] : []).concat([
						stat(String(cnt.live), _('Servers seen')),
						stat(String(cnt.allowed), _('Allowed')),
						stat(String(tried ? cnt.would : cnt.blocked), tried ? _('Would block') : _('Blocked')) ])) ];
			}
			var where = [ lv.city, lv.country ].filter(Boolean).join(', ') || _('Unknown location');
			if (lv.gname) where = lv.gname + ' \u00b7 ' + where;
			var ok = /^(allowed|whitelist)$/.test(lv.state);
			var png = h.pfPing(lv), meas = lv.lv > 0 || /^(real|icmp)$/.test(lv.ping_source || '');
			return [ hd,
				big(png ? String(png) : '—', band),
				E('div', { 'class': 'qx-now-where' }, [
					E('div', { 'class': 'qx-now-title' }, [ where ]),
					E('div', { 'class': 'qx-sub' }, [ E('code', {}, [ lv.ip ]), ' ',
						E('span', { 'class': 'label pf-pill ' + (ok ? 'on' : 'off') }, [ lv.state || '?' ]),
						lv.lv > 0 && lv.ping > 0 && lv.ping < lv.lv ? ' ' + _('lowest %d ms').format(lv.ping) : '' ]) ]),
				E('div', { 'class': 'pro-stats' }, [
					stat([ '±' + (lv.jitter || 0), E('small', {}, ' ms') ], _('Packet jitter'), h.jitTip),
					stat([ String(lv.pps | 0), E('small', {}, ' pps') ], _('Packets')),
					stat(!meas ? _('estimate') : !(lv.lv > 0) && lv.ping_source === 'real' ? _('handshake') : _('ICMP'), _('Source')),
					graded(sc) ])
			];
		});

		// ---- Bufferbloat: the last speed test's grade (a ring, as the Dashboard's
		// grade rings), or a pointer to Auto Setup's test.
		var bl = view.idle;
		var blAge = view.speed ? Math.max(0, (+view.speed.now || 0) - (+view.speed.at || 0)) : -1;
		var BLW = { 'A+': _('Excellent'), 'A': _('Great'), 'B': _('Good'), 'C': _('Fair'), 'D': _('Poor'), 'F': _('Bad') };
		fill(b.bloat, JSON.stringify(bl ? [ bl.grade, bl.dn, bl.up, bl.idle, bl.web, Math.round(blAge / 60) ] : null), function() {
			if (!bl) return [ E('div', { 'class': 'qx-label' }, _('Bufferbloat')),
				E('div', { 'class': 'pro-ring none' }, '—'),
				E('div', { 'class': 'qx-sub' }, _('Not measured yet. Run the speed test on Auto Setup.')) ];
			return [ E('div', { 'class': 'qx-label' }, _('Bufferbloat')),
				E('div', { 'class': 'pro-ring ' + bl.band, 'title': bl.web ? _('The rise of web requests under load, from the last speed test') : _('The ping rise under load, from the last speed test') }, bl.grade),
				E('div', { 'class': 'qx-now-title' }, BLW[bl.grade] || ''),
				E('div', { 'class': 'qx-sub' }, (bl.dn != null ? '+' + Math.round(bl.dn) + ' ms ↓' : '') +
					(bl.dn != null && bl.up != null ? ' · ' : '') + (bl.up != null ? '+' + Math.round(bl.up) + ' ms ↑' : '') + ' ' + (bl.web ? _('web, under load') : _('under load'))),
				E('div', { 'class': 'qx-sub' }, [ bl.idle ? _('Idle ping %d ms').format(Math.round(bl.idle)) : '', blAge >= 0 ? _('tested %s ago').format(agoText(blAge)) : '' ].filter(Boolean).join(' · ')) ];
		});

		// ---- Traffic by class: each class's rate, both ways, in the colour the
		// whole app gives that class, each to its own peak so the busiest does
		// not hide the rest.
		var qWait = [ 'down', 'up' ].map(function(d) { var S = view.lt.S[d], x = S[S.length - 1]; return x && x.dl != null ? x.dl : null; });
		var qEv = 0;
		[ 'down', 'up' ].forEach(function(d) { view.lt.S[d].forEach(function(x) { qEv += x.ev || 0; }); });
		var cn = {};
		[ 'down', 'up' ].forEach(function(d) { Object.keys(view.lt.cls[d]).forEach(function(n) { cn[n] = 1; }); });
		cn = Object.keys(cn).sort(function(a, z) { return rank(a) - rank(z); });
		h.morphKids(view.clsBody, !running || pfo || !cn.length ? [ E('div', { 'class': 'qx-sub' },
			pfo ? _('Ping Filter only: nothing is shaped, so there are no classes.') : !running ? _('Shaper off.') : _('Measuring\u2026')) ]
		// Head: each way's total against its shaped rate. Then a lane a class.
		: (function() {
			var D = [ [ 'down', _('Download'), 'dl_kbps', '\u2193' ], [ 'up', _('Upload'), 'ul_kbps', '\u2191' ] ], tot = {};
			D.forEach(function(p) { tot[p[0]] = cn.reduce(function(t, n) { return t + (view.lt.cls[p[0]][n] || 0); }, 0); });
			return [ E('div', { 'class': 'qx-ln hd' }, [ E('span', {}, _('Class')) ].concat(D.map(function(p) {
				var sh = (+view.lt.meta[p[2]] || 0) * 1000, t = tot[p[0]];
				return E('div', {}, [ E('div', { 'class': 'qx-ln-h' }, [ E('span', {}, p[1]), E('span', {}, [ E('b', {}, h.chRate(t)), ' ' + (sh ? _('%s of %s').format(pct(t, sh), h.chRate(sh)) : _('not shaped')) ]) ]),
					sh ? E('div', { 'class': 'qx-ln-m' }, [ E('i', { 'style': 'width:' + Math.min(100, t * 100 / sh).toFixed(2) + '%' }) ]) : '' ]);
			})).concat([ E('span', { 'class': 'w', 'title': _('How long packets wait in the class: the longer of download and upload') }, _('Wait')) ])) ].concat(cn.map(function(n) {
				var w = [ view.lt.wait.down[n], view.lt.wait.up[n] ].filter(function(x) { return x != null; }), col = h.classColor(n);
				return E('div', { 'class': 'qx-ln' }, [ E('span', { 'class': 'n' }, [ E('i', { 'class': 'sw', 'style': 'background:' + col }), n ]) ].concat(D.map(function(p) {
					var v = view.lt.cls[p[0]][n] || 0, g = lane(view.lt.S[p[0]], n, col);
					return E('div', { 'class': 'qx-ln-c', 'title': _('%s, %s: %s now, peak %s. Drawn to its own peak.').format(n, p[1], h.fmtRate(v), h.fmtRate(g.pk)) }, [ E('i', { 'class': 'd' }, p[3]), E('span', {}, [ g.svg ]),
						E('span', { 'class': 'v' }, [ E('b', {}, h.chRate(v)), E('small', {}, pct(v, tot[p[0]]) + ' \u00b7 ' + _('peak %s').format(h.chRate(g.pk))) ]) ]);
				})).concat([ E('span', { 'class': 'w' }, h.chMs(w.length ? Math.max.apply(null, w) : null)) ]));
			}));
		})().concat([
			E('div', { 'class': 'qx-sub pro-cls-foot' }, _('Each graph has its own scale, up to its peak.') + ' ' + _('Gaming wait \u2193 %s \u00b7 \u2191 %s \u00b7 %d drops or marks in %d min').format(msTxt(qWait[0]), msTxt(qWait[1]), qEv, WIN / 60)) ]));

		// ---- Controls --------------------------------------------------
		var qd = String(h.qdiscDisplay(h.qdiscCfg())).toUpperCase(), nm = h.nftModeDisplay(uci.get('qos-ex', 'settings', 'nft_mode') || st.nft_mode || 'adaptive');
		var dlEff = st.dl_kbps_eff || '', ulEff = st.ul_kbps_eff || '', sr = h.shapedRates();
		function rate(eff, cfg) { return eff === '0' ? _('unshaped') : h.fmtMbps(eff || cfg) + ''; }
		h.setText(view.cq.sub, pfo ? _('Ping Filter only · both rates 0') : qd + ' · ' + nm);
		view.cq.stat.className = 'qx-ctl-stat ' + (running || pfo ? 'on' : enabled ? 'warn' : 'off');
		h.setText(view.cq.stat, running ? '● ' + _('Running') + (st.uptime_s ? ' · ' + h.fmtUptime(st.uptime_s) : '') +
				' · ↓ ' + rate(dlEff, sr.dn) + ' ↑ ' + rate(ulEff, sr.up) + ' Mbps'
			: pfo ? '● ' + _('Running') + (st.uptime_s ? ' · ' + h.fmtUptime(st.uptime_s) : '') + ' · ' + _('nothing shaped')
			: enabled ? '● ' + _('On, but not running — Restart') : '○ ' + _('Off'));
		view.cq.btns.hidden = !enabled;
		view.cq.shape.hidden = !pfo;
		view.swQ.qxSet(enabled, false);

		var devs = h.pfDevIps();
		var ready = devs.length > 0 && haveHome;
		h.setText(view.cp.sub, pfProfile(j));
		view.cp.stat.className = 'qx-ctl-stat ' + (!pfOn ? 'off' : !(running || pfo) ? 'warn' : act === 'active' ? 'play' : 'on');
		h.setText(view.cp.stat, !pfOn ? (ready ? '○ ' + _('Off')
				: '○ ' + _('Off — needs %s first').format(!devs.length && !haveHome ? _('a gaming device and your home')
					: !devs.length ? _('a gaming device') : _('your home')))
			: !(running || pfo) ? '● ' + _('Armed — runs when the shaper is on')
			: act === 'active' ? '⦿ ' + _('In match') : act === 'matchmaking' ? '⦾ ' + _('Matchmaking') : '● ' + _('Watching'));
		view.swP.qxSet(pfOn, !ready, ready ? '' : _('Set a gaming device and your home first: Ping Filter → Dashboard'));

		// ---- Live tiles: the line, and the EF game flows over the window.
		var LT = view.lt;
		[ [ 'down', 'dn', 'dl_kbps', dlEff ], [ 'up', 'up', 'ul_kbps', ulEff ] ].forEach(function(p) {
			var S = LT.S[p[0]], s = S[S.length - 1], sh = (+LT.meta[p[2]] || 0) * 1000;
			h.setText(tv[p[1]], s ? h.chRate(s.r) : '—');
			var pk = 0; S.forEach(function(x) { if (x.r > pk) pk = x.r; });
			var pc = s && sh ? s.r / sh : 0;
			h.setText(tv[p[1] + 's'], pfo ? _('not shaped') : !running ? _('shaper off') : p[3] === '0' ? _('not shaped')
				: sh ? _('%s of %s Mbit/s').format(pc < 0.01 ? '<1%' : Math.round(pc * 100) + '%', h.fmtMbps(sh / 1000)) + (pk ? ' \u00b7 ' + _('peak %s').format(h.chRate(pk)) : '') : '');
			view.gq[p[1]].set(s && sh ? s.r / sh : 0);
		});
		var G = LT.G, gl = G[G.length - 1];
		h.setText(tv.gm, gl ? h.chRate(gl.dn + gl.up) : '—');
		h.setText(tv.gms, pfo ? _('not shaped') : !running ? _('shaper off') : !gl ? _('measuring…')
			: '↓ ' + h.chRate(gl.dn) + ' · ↑ ' + h.chRate(gl.up) + ' · EF');
		var gsig = G.length + ':' + (gl ? gl.t : 0);
		if (tv.gmm.__sig !== gsig) { tv.gmm.__sig = gsig; dom.content(tv.gmm, rateSpark(G)); }

		// ---- Game stream: EF-marked UDP flows (the Flows rows, no detail).
		var gset = {};
		[].concat(uci.get('qos-ex', 'ips', 'gaming_ipv4') || [], uci.get('qos-ex', 'ips', 'gaming_ipv6') || [])
			.forEach(function(x) { x = String(x || '').trim().toLowerCase(); if (x) gset[x] = true; });
		[].concat(uci.get('qos-ex', 'ips', 'gaming_mac') || []).forEach(function(m) {
			(view.macMap[String(m || '').toLowerCase()] || []).forEach(function(ip) { gset[String(ip).toLowerCase()] = true; });
		});
		var pfm = {};
		(j.servers || []).forEach(function(s) { if (s && s.ip) pfm[s.ip] = s; });
		var C = view.ct, frows = (C.rows || []).slice(0, FLOW_MAX);
		fill(b.flows, JSON.stringify([ running, pfo, C.n | 0, frows.map(function(r) {
			var s = pfm[r.dst] || pfm[r.src];
			return [ r.key, r.upPps, r.dnPps, r.upBps, r.dnBps, s ? s.state + h.pfPing(s) : '' ];
		}), Object.keys(gset).length ]), function() {
			var title = E('h3', { 'class': 'qos-ex-card-title' }, [ _('Gaming flow'),
				E('span', { 'class': 'qos-ex-tools' }, h.go([ 'live', 'flows' ], _('Flows'))) ]);
			if (!frows.length) return [ title, E('div', { 'class': 'qx-sub qx-gflow-empty' },
				pfo ? _('Ping Filter only: nothing is shaped or marked, so no game stream here. Flows lists the connections.')
				: !running ? _('Shaper off — the game stream shows here while it runs.')
				: (C.n | 0) < 2 ? _('Measuring…')
				: _('No game traffic right now; it shows once a gaming device plays.')) ];
			// data-title: the theme's phone layout labels each stacked cell.
			function td(i, v) { return E('td', { 'class': 'td' + (FCOLS[i][1] ? ' right' : ''), 'data-title': FCOLS[i][0] }, [ v ]); }
			return [ title, view.flowChart.node, E('div', { 'class': 'qx-hscroll', 'tabindex': '0', 'role': 'region', 'aria-label': _('Gaming flow') }, E('table', { 'class': 'table qos-ex-conn qx-gflow' }, [
				E('tr', { 'class': 'tr table-titles' }, FCOLS.map(function(c) {
					return E('th', { 'class': 'th' + (c[1] ? ' right' : ''), 'style': 'width:' + c[2] }, c[0]);
				}))
			].concat(frows.map(function(r) {
				var game = !!(gset[r.src.toLowerCase()] || gset[(r.rsrc || '').toLowerCase()]);
				var s = pfm[r.dst] || pfm[r.src], ping = s ? h.pfPing(s) : 0;
				return E('tr', { 'class': 'tr flow' }, [
					E('td', { 'class': 'td', 'title': '1:10', 'data-title': FCOLS[0][0] }, [
						E('i', { 'class': 'sw', 'style': 'background:' + h.classColor('Gaming') }), 'Gaming', E('br'),
						E('code', {}, [ r.dscp ]) ]),
					td(1, (r.proto || '') + (r.fam === 'ipv6' ? ' v6' : '')),
					E('td', { 'class': 'td qos-ex-ip', 'title': r.src, 'data-title': FCOLS[2][0] }, [ r.src, game ? E('br') : '',
						game ? E('span', { 'class': 'label notice', 'title': _('configured gaming device') }, [ 'GAME' ]) : '' ]),
					td(3, r.sport),
					E('td', { 'class': 'td qos-ex-ip', 'title': r.dst, 'data-title': FCOLS[4][0] }, [ r.dst, s ? E('br') : '',
						s ? E('span', { 'class': 'label pf-badge ' + s.state, 'title': 'Ping Filter: ' + s.state },
							[ ping > 0 ? ping + ' ms' : String(s.state) ]) : '',
						s && s.country ? ' ' + s.country : '' ]),
					td(5, r.dport),
					td(6, updn(r.upBps, r.dnBps, fmtBits)),
					td(7, updn(r.upPps, r.dnPps)),
					td(8, updn(r.upBytes, r.dnBytes, h.fmtBytes))
				]);
			})))) ];
		});
		if (frows.length && gl) view.flowChart.set({ S: G, x: function(x) { return x.t / 1000; }, win: WIN,
			tip: function(x) {
				var s = Math.round((gl.t - x.t) / 1000);
				return h.chTip(s ? _('%d s ago').format(s) : _('now'), [ [ h.classColor('Bulk'), _('Down'), h.fmtRate(x.dn) ], [ h.classColor('Gaming'), _('Up'), h.fmtRate(x.up) ] ]);
			},
			plots: [ { title: _('Game traffic'), h: 120, min: 9e4, axis: 1, fmt: h.chAxis, vf: h.chRate, fill: _('Down'), keys: [
				{ n: _('Down'), col: h.classColor('Bulk'), val: function(x) { return x.dn; } }, { n: _('Up'), col: h.classColor('Gaming'), val: function(x) { return x.up; } } ] } ] });

		// ---- Radar: the servers around home, from the Ping Filter snapshot. ----
		var rbox = view.radarIn || (view.radarIn = E('div', { 'class': 'pro-radar' }));
		fill(b.radar, 'r', function() { return [ E('h3', { 'class': 'qos-ex-card-title' }, [ _('Radar'),
			E('span', { 'class': 'qos-ex-tools' }, h.go([ 'pingfilter', 'map' ], _('Map'))) ]), rbox ]; });
		drawRadar(rbox, j, view);

		// ---- Best servers: the lowest-ping servers the Ping Filter lets in. ----
		var best = (pfOn ? h.pfVisible(j.servers || [], parseInt(j.play_start, 10) || 0) : []).filter(function(r) {
			return r.ping > 0 && /^(allowed|whitelist)$/.test(r.state);
		}).sort(function(a, c) { return a.ping - c.ping; }).slice(0, 6);
		var lim = String(j.block_mode || 'ping') === 'distance' ? (parseInt(j.ping_catch, 10) || 0) : (parseInt(j.threshold, 10) || 0);
		var bplay = pfOn ? h.liveIp(view, j.servers || [], parseInt(j.active_pps, 10) || 20) : null;
		fill(b.servers, JSON.stringify([ pfOn, lim, bplay, best.map(function(r) { return [ r.ip, r.ping, r.city, r.country ]; }) ]), function() {
			var title = E('h3', { 'class': 'qos-ex-card-title' }, [ _('Best servers'),
				E('span', { 'class': 'qos-ex-tools' }, h.go([ 'pingfilter', 'servers' ], _('Servers'))) ]);
			if (!best.length) return [ title, E('div', { 'class': 'qx-sub' },
				pfOn ? _('No measured server yet: they appear as the Ping Filter times them.') : _('Turn the Ping Filter on to list the best game servers here.')) ];
			var full = Math.max(lim * 1.25, best[best.length - 1].ping * 1.2, 60);
			return [ title, E('div', { 'class': 'pro-best-list' }, best.map(function(r) {
				var i = E('i');
				i.style.width = Math.max(3, Math.min(100, r.ping * 100 / full)).toFixed(0) + '%';
				i.style.background = 'var(--qx-' + (lim > 0 && r.ping > lim ? 'bad' : r.ping <= 40 ? 'good' : 'ok') + ')';
				return E('div', { 'class': 'pro-best-row' + (r.ip === bplay ? ' play' : '') }, [
					E('span', { 'class': 'pro-best-n' }, [
						E('span', { 'class': 'pro-best-c' }, [ [ r.city, r.country ].filter(Boolean).join(', ') || r.ip ]),
						E('span', { 'class': 'pro-best-ip' }, [ E('code', {}, [ r.ip ]),
							r.ip === bplay ? E('span', { 'class': 'label pf-pill on' }, _('in play')) : '' ]) ]),
					E('div', { 'class': 'pro-seg pro-seg-s', 'aria-hidden': 'true' }, [ i ]),
					E('b', { 'class': 'pro-best-ms' }, r.ping + ' ms') ]);
			})) ];
		});

		// ---- The small cards: only those switched on (System > Theme). Each
		// shows its figures at a glance; all read what the page already has
		// (the poll's state, live sample, connection table and Lag Monitor
		// reply; the speed test and update check are asked once).
		function mini(title, link, kids) {
			return [ E('h3', { 'class': 'qos-ex-card-title' }, [ title, link ? E('span', { 'class': 'qos-ex-tools' }, link) : '' ]),
				E('div', { 'class': 'pro-mini-b' }, kids) ];
		}
		function line(a, b) { return E('div', { 'class': 'pro-mini-r' }, [ E('span', { 'class': 'qx-sub' }, [ a ]), E('b', {}, [ b ]) ]); }
		function note(t) { return E('div', { 'class': 'qx-sub' }, [ t ]); }
		function dot(cls) { return E('span', { 'class': 'dot' + (cls ? ' ' + cls : '') }); }

		// Lag Monitor: the game queue wait over the last 5 minutes (lagmon
		// columns as lagmonitor.js), the browsing ping, the gateway, losses
		// and the latest spike.
		if (view.modOn('lag')) {
			var d = view.lag, S = (d && d.samples) || [], EV = (d && d.events) || [], lk = h.go([ 'live', 'lagmonitor' ], _('Open'));
			var lastOf = function(k) { for (var i = S.length - 1; i >= 0; i--) if (S[i][k] != null) return S[i][k]; return null; };
			var stat = function(k) {
				var n = 0, sum = 0, mx = 0, from = S.length ? S[S.length - 1][0] - 300 : 0;
				S.forEach(function(x) { if (x[0] >= from && x[k] != null && x[k] >= 0) { n++; sum += x[k]; if (x[k] > mx) mx = x[k]; } });
				return n ? { avg: Math.round(sum / n), max: mx } : null;
			};
			var lev = EV.length ? EV[EV.length - 1] : null, lt = d && d.lost ? d.lost : {};
			fill(b.lag, JSON.stringify([ d ? [ d.enabled, d.running, d.shaping ] : null, S.slice(-60).map(function(x) { return [ x[2], x[9], x[1] ]; }), lev ? lev[0] : 0, EV.length, lt ]), function() {
				if (!d) return mini(_('Lag Monitor'), lk, [ note(_('Reading…')) ]);
				if (!d.enabled) return mini(_('Lag Monitor'), lk, [ note(_('Off. Turn it on to watch your ping for lag spikes.')) ]);
				if (d.shaping === 0 || !d.running) return mini(_('Lag Monitor'), lk, [ note(_('Waiting: it runs while the shaper runs.')) ]);
				var cut = Date.now() / 1000 - 86400, n = EV.filter(function(e) { return e[0] >= cut; }).length;
				var CAUSE = { cpu: _('router CPU'), queue: _('QoS-Ex queue'), full: _('line full'), isp: _('ISP network'), net: _('past the ISP'), down: _('connection lost'), nonet: _('internet lost'), drop: _('game packets dropped') };
				var gp = S.slice(-60).map(function(x) { return x[2] > 0 ? x[2] : 0; }), gs = stat(2);
				var lost = (lt.game | 0) + (lt.web | 0) + (lt.def | 0) + (lt.gw | 0) + (lt.udp | 0);
				return mini(_('Lag Monitor'), lk, [
					// In a box of its own: Footstrap widens a styled box that holds an svg.
					E('div', {}, h.qxSpark(gp, function(hi) { return _('Game queue wait over the last minutes, peak %d ms').format(hi); }, 10)),
					line(_('Game queue'), msTxt(lastOf(2)) + (gs ? ' \u00b7 ' + _('avg %d, peak %d').format(gs.avg, gs.max) : '')),
					line(_('Browsing ping'), msTxt(lastOf(9))), line(_('Gateway'), msTxt(lastOf(1))),
					note(!n ? _('No lag spikes in 24 hours.') + (lost ? ' ' + _('%d lost pings.').format(lost) : '')
						: _('%d spike(s) in 24 hours. Latest %s ago: %s, %s.').format(n, agoText(Math.max(0, Date.now() / 1000 - lev[0])),
							CAUSE[lev[9]] || lev[9], h.lagRise(lev))) ]);
			});
		}

		// Top devices: the busiest LAN devices from the connection table (the
		// busiest flows only, so a rate is a close estimate, not a meter).
		if (view.modOn('devices')) {
			var ipName = {};
			Object.keys(view.macMap).forEach(function(mac) {
				(view.macMap[mac] || []).forEach(function(ip) { if (view.names[mac]) ipName[String(ip).toLowerCase()] = view.names[mac]; });
			});
			var dl = (view.ct.devs || []), dtop = dl.length ? dl[0].up + dl[0].dn : 1, dsum = 0, dd = 0, du = 0;
			dl.forEach(function(x) { dsum += x.up + x.dn; dd += x.dn; du += x.up; });
			fill(b.devices, JSON.stringify([ running, pfo, view.ct.n | 0, dl.slice(0, 5).map(function(x) { return [ x.ip, Math.round((x.up + x.dn) / 1e3) ]; }), Object.keys(ipName).length ]), function() {
				var lk2 = h.go([ 'live', 'flows' ], _('Flows'));
				if (!dl.length) return mini(_('Top devices'), lk2, [ note(pfo ? _('Ping Filter only: no connection counts.') : !running ? _('Shaper off.') : (view.ct.n | 0) < 2 ? _('Measuring…') : _('No traffic right now.')) ]);
				function sh(n) { return h.fmtRate(n * 8).replace(/\s?([MkG])bit\/s/, '$1'); }
				return mini(_('Top devices'), lk2, [ E('div', { 'class': 'pro-cls-rows' }, dl.slice(0, 4).map(function(x) {
					var i = E('i');
					i.style.width = Math.max(3, Math.min(100, (x.up + x.dn) * 100 / dtop)).toFixed(0) + '%';
					return E('div', { 'class': 'pro-dev-row' }, [
						E('span', { 'class': 'pro-cls-n', 'title': x.ip }, [ ipName[x.ip.toLowerCase()] || x.ip ]),
						E('span', { 'class': 'pro-cls-v', 'title': _('Download, upload and share of the busiest flows') },
							'\u2193' + sh(x.dn) + ' \u2191' + sh(x.up) + ' \u00b7 ' + Math.round((x.up + x.dn) * 100 / dsum) + '%'),
						E('div', { 'class': 'pro-seg pro-seg-s', 'aria-hidden': 'true' }, [ i ]) ]);
				})), note(_('%d active \u00b7 \u2193 %s \u2191 %s in all').format(dl.length, sh(dd), sh(du))) ]);
			});
		}

		// Last speed test: the saved Auto Setup result.
		if (view.modOn('speed')) {
			var sp = view.speed, age = sp ? Math.max(0, (+sp.now || 0) - (+sp.at || 0)) : 0;
			var dKb = sp ? +sp.down_kbps || 0 : 0, uKb = sp ? +sp.up_kbps || 0 : 0;
			fill(b.speed, JSON.stringify([ sp ? [ dKb, uKb, Math.round(age / 60), sp.ping_idle, sp.streams ] : null, view.idle ? [ view.idle.grade, view.idle.dn, view.idle.up ] : '', dlEff, ulEff ]), function() {
				var lk3 = h.go([ 'autosetup' ], _('Test'));
				if (!sp) return mini(_('Last speed test'), lk3, [ note(_('Not tested yet. Run the speed test on Auto Setup.')) ]);
				function big(v, kb, eff, lbl) {
					var e = +eff || 0;
					return E('div', { 'class': 'pro-stat' }, [ E('div', { 'class': 'qx-label' }, lbl),
						E('div', { 'class': 'qx-big qx-mid' }, [ h.fmtMbps(kb), E('small', {}, ' Mbit/s') ]),
						E('div', { 'class': 'qx-sub' }, e && kb ? _('shaped %s (%d%%)').format(h.fmtMbps(e), Math.round(e * 100 / kb)) : _('not shaped')) ]);
				}
				var when = new Date(Date.now() - age * 1000);
				return mini(_('Last speed test'), lk3, [
					E('div', { 'class': 'pro-mini-2' }, [ big('dn', dKb, dlEff, _('Download')), big('up', uKb, ulEff, _('Upload')) ]),
					sp.ping_idle ? line(_('Idle ping'), msTxt(+sp.ping_idle)) : '',
					view.idle ? line(view.idle.web ? _('Bufferbloat, web requests') : _('Bufferbloat'), view.idle.grade + ' \u00b7 ' + (view.idle.dn != null ? '+' + Math.round(view.idle.dn) + ' \u2193' : '') +
						(view.idle.up != null ? ' +' + Math.round(view.idle.up) + ' \u2191 ms' : ' ms')) : '',
					note(_('Run %s ago').format(agoText(age)) + ', ' + when.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ' ' +
						when.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })) ]);
			});
		}

		// Health: each install check with its state, the first fault by name.
		if (view.modOn('health')) {
			var nBad = bad.length + warns.length;
			fill(b.health, JSON.stringify([ enabled, running, CHECKS.map(function(c) { return st[c[0]]; }), warns.length, st.uptime_s ? Math.round(st.uptime_s / 60) : 0, st.wan ]), function() {
				var lk4 = h.go([ 'system', 'status' ], _('Open'));
				if (!enabled) return mini(_('Health'), lk4, [ note(_('The shaper is off.')) ]);
				return mini(_('Health'), lk4, [ E('div', { 'class': 'pro-checks' }, CHECKS.map(function(c) {
						var off = h.compOff(st, c[0]), ok = off || st[c[0]] === '1';
						return E('span', { 'class': 'qos-ex-check ' + (ok ? 'ok' : 'bad'), 'title': c[1] }, [ dot(), CHK_SHORT[c[0]] || c[1] ]);
					})),
					warns.length ? E('div', { 'class': 'qos-ex-warn-text qx-warn' }, warns[0].map(function(n) { return n.cloneNode ? n.cloneNode(true) : n; })) : '',
					line(_('Shaper'), running ? _('Running') + (st.uptime_s ? ' \u00b7 ' + h.fmtUptime(st.uptime_s) : '') : _('Not running')),
					line(_('Line'), (st.wan || '?') + (st.qdisc ? ' \u00b7 ' + String(h.qdiscDisplay(st.qdisc)).toUpperCase() : '')),
					!nBad ? E('div', { 'class': 'qos-ex-check ok' }, [ dot(), _('All %d checks pass').format(CHECKS.length) ]) : E('div', { 'class': 'qos-ex-check bad' }, [ dot(), _('%d thing(s) need attention').format(nBad) ]) ]);
			});
		}

		// Ping Filter at a glance: what it does, the server in play, the counts.
		if (view.modOn('pfact')) {
			var nd = h.pfDevIps().length, held = 0, bestMs = 0;
			(j.servers || []).forEach(function(x) {
				if (x.state === 'held') held++;
				if (/^(allowed|whitelist)$/.test(x.state) && x.ping > 0 && (!bestMs || x.ping < bestMs)) bestMs = x.ping;
			});
			fill(b.pfact, JSON.stringify([ pfOn, act, cnt.live, cnt.allowed, cnt.blocked, held, nd, pfProfile(j), j.game || '', lv ? [ lv.ip, h.pfPing(lv) ] : 0, bestMs ]), function() {
				var lk5 = h.go([ 'pingfilter', 'dashboard' ], _('Open'));
				if (!pfOn) return mini(_('Ping Filter'), lk5, [ note(_('Off. It blocks game servers that are too far or too slow.')) ]);
				var where = lv ? lv.city || lv.country || lv.ip : '';
				return mini(_('Ping Filter'), lk5, [ line(_('Mode'), pfProfile(j)),
					line(_('Status'), (act === 'active' ? _('In match') : act === 'matchmaking' ? _('Matchmaking') : _('Watching')) + (j.game ? ' \u00b7 ' + j.game : '')),
					lv ? line(_('Playing on'), where + (h.pfPing(lv) ? ' \u00b7 ' + h.pfPing(lv) + ' ms' : '')) : '',
					line(_('Servers'), _('%d allowed \u00b7 %d blocked').format(cnt.allowed, cnt.blocked) + (held ? ' \u00b7 ' + _('%d held').format(held) : '')),
					bestMs ? line(_('Lowest ping'), bestMs + ' ms') : '',
					line(_('Devices watched'), String(nd)) ]);
			});
		}

		// Ping Filter packets, all servers together: game UDP let through and
		// stopped (while a mode is tried, "would be stopped") since the filter started.
		if (view.modOn('pfpk')) {
			var dk = j.drops || {}, tried = (j.trying | 0) === 1, udp = dk.udp | 0;
			var stop = tried ? dk.would | 0 : (dk.blocked | 0) + (dk.held | 0), acc = tried ? udp : Math.max(0, udp - stop);
			fill(b.pfpk, JSON.stringify([ pfOn, tried, acc, stop ]), function() {
				var lk7 = h.go([ 'pingfilter', 'servers' ], _('Open'));
				if (!pfOn) return mini(_('Ping Filter packets'), lk7, [ note(_('Off. Turn the Ping Filter on to count packets.')) ]);
				var all = tried ? acc : acc + stop;
				return mini(_('Ping Filter packets'), lk7, [ line(_('Accepted'), acc.toLocaleString()),
					line(tried ? _('Would be stopped') : _('Dropped'), stop.toLocaleString()),
					line(_('Share stopped'), all ? (Math.round(stop * 1000 / all) / 10) + '%' : '\u2014'),
					note(_('Game UDP, all servers, since the filter started.')) ]);
			});
		}

		// Updates: the installed and latest versions, from the router's
		// cached check (asked once when the page opens).
		if (view.modOn('updates')) {
			var ur = view.updR || {}, UN = { luci: _('LuCI app'), pf: _('Ping Filter'), shaper: _('Shaper') };
			var inst = { luci: '__VERSION__'.replace(/^v/, ''), pf: st.pf_ver || ur.i_pf || '', shaper: st.version || ur.i_shaper || '' };
			var newer = ur.checked && !ur.off && !ur.error ? h.updNewer(ur, { shaper: ur.i_shaper, pf: ur.i_pf, luci: inst.luci }) : [];
			fill(b.updates, JSON.stringify([ !!view.updDone, ur.checked, ur.off, ur.error, ur.branch, newer, inst ]), function() {
				var lk6 = h.go([ 'system', 'maintenance' ], _('Open'));
				if (!view.updDone) return mini(_('Updates'), lk6, [ note(_('Checking…')) ]);
				var rows = [ 'luci', 'pf', 'shaper' ].map(function(k) {
					var late = ur.pkg ? h.verMod(ur['f_' + k] || '') : (ur[k] || '');
					return line(UN[k], E([], [ 'v' + (inst[k] || '?'), newer.indexOf(k) >= 0 ? E('span', { 'class': 'pro-upd-new' }, [ ' \u2192 v' + late ]) : ' \u2713' ]));
				});
				return mini(_('Updates'), lk6, rows.concat(
					ur.off ? note(_('The automatic update check is off.')) : ur.error || !ur.checked ? note(_('Could not check GitHub just now.'))
					: newer.length ? E('div', { 'class': 'qos-ex-check bad' }, [ dot(), _('A newer version is out') ])
					: E('div', { 'class': 'qos-ex-check ok' }, [ dot(), _('Up to date') + (ur.branch ? ' \u00b7 ' + ur.branch : '') ]) ));
			});
		}
	},

	handleSave:      null,
	handleSaveApply: null,
	handleReset:     null
});
