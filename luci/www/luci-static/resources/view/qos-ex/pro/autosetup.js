'use strict';
'require view';
'require uci';
'require ui';
'require dom';
'require view.qos-ex._helpers as h';

// QoS-Ex Pro Auto Setup: the page under a glance strip of what is set now.

// A glance strip above the page: the values most often looked for, from UCI
// (as text: E() with a string is innerHTML).
function glance(items) {
	return E('div', { 'class': 'pro-glance' }, items.map(function(x) {
		return E('div', { 'class': 'pro-stat' }, [ E('div', { 'class': 'qx-label' }, [ x[0] ]), E('div', { 'class': 'pro-glance-v' }, [ x[1] ]) ]);
	}));
}
function onoff(v) { return /^(1|yes|on|true|enabled)$/i.test(String(v || '')) ? _('on') : _('off'); }

// Auto Setup, its own tab while autosetup.done is 0: a fresh install, Reset
// to defaults, or System -> Maintenance -> Run Auto Setup. The menu shows
// the tab only then (menu.d uci depends) and Network -> QoS-Ex opens it
// first; Apply, Finish, Manual setup and a restore set done to 1 and it
// goes. The router check, the line's speed, the devices and the suggested
// settings: nothing changes until Apply. Nothing here polls but the speed
// test's progress, a file the router hands over as it is, so a small
// router gives the test all of its CPU. Backend: qos-ex.sh autosetup.

// key=value lines: the router check (suggest -p, probe) and the speed
// test's state file. The suggestion lines (set|... keep|... note|...) are
// not key=value.
function asKv(out) {
	var o = {};
	String(out || '').split(/\n/).forEach(function(l) {
		var m = /^([a-z0-9_]+)=(.*)$/.exec(l);
		if (m) o[m[1]] = m[2];
	});
	return o;
}
// suggest: "set|key|current|suggested|why", "keep|key|current|why" (shown
// to change, staying as they are), "alt|key|current|suggested|why" (what to
// pick should another queue be picked here), "note|text", "pfonly|text"
// (the Ping Filter only, offered instead) and "fitq|queue|down held|up
// held|down needed|up needed" (the queue check, kbps shaped) lines.
function asSuggestions(out) {
	var r = { set: [], keep: [], alt: [], note: [], pfonly: '', fitq: {} };
	String(out || '').split(/\n/).forEach(function(l) {
		var f = l.split('|');
		if (f[0] === 'set' && f.length >= 5) r.set.push({ key: f[1], cur: f[2], val: f[3], why: f.slice(4).join('|') });
		else if (f[0] === 'alt' && f.length >= 5) r.alt.push({ key: f[1], cur: f[2], val: f[3], why: f.slice(4).join('|') });
		else if (f[0] === 'fitq' && f.length >= 6) r.fitq[f[1]] = { hd: +f[2] || 0, hu: +f[3] || 0, nd: +f[4] || 0, nu: +f[5] || 0 };
		else if (f[0] === 'keep' && f.length >= 4) r.keep.push({ key: f[1], cur: f[2], val: f[2], why: f.slice(3).join('|'), keep: true });
		else if (f[0] === 'note' && f[1]) r.note.push(f.slice(1).join('|'));
		else if (f[0] === 'pfonly' && f[1]) r.pfonly = f.slice(1).join('|');
	});
	return r;
}

var AS_STEER = 'network.packet_steering';
var AS_NAMES = {
	'settings.wan': _('WAN device'),
	'settings.download_kbps': _('Download (line speed)'),
	'settings.upload_kbps': _('Upload (line speed)'),
	'settings.bw_headroom': _('Headroom'),
	'hfsc.game_qdisc': _('Gaming class queue (HFSC / HTB)'),
	'settings.mss': _('TCP MSS clamp'),
	'settings.linklayer': _('Link layer'),
	'settings.overhead': _('Overhead'),
	'cake.mpu': _('MPU'),
	'settings.qdisc': _('Queue'),
	'hfsc.default_qdisc': _('Leaf queue (HFSC / HTB)'),
	'settings.nft_mode': _('Rule set'),
	'settings.download_on': _('Download shaped on'),
	'settings.lan': _('LAN device'),
	'settings.live_refresh': _('Live pages refresh'),
	'pingfilter.lite': _('Ping Filter Lite'),
	'pingfilter.max_servers': _('Servers kept'),
	'pingfilter.persist_interval': _('Save the server list'),
	'network.packet_steering': _('Packet steering')
};
// The steps: 1 Line speed, 2 Devices, then the settings by what they set
// up (3 Shaper, 4 Rules, 5 This router: any key not named), 6 Review.
var STEP_KEYS = [ null, null,
	[ 'settings.qdisc', 'settings.download_kbps', 'settings.upload_kbps', 'settings.bw_headroom', 'hfsc.default_qdisc',
		'hfsc.game_qdisc', 'settings.download_on', 'settings.lan', 'settings.linklayer', 'settings.overhead', 'cake.mpu', 'settings.mss' ],
	[ 'settings.nft_mode' ],
	[ 'settings.wan', 'settings.live_refresh', 'pingfilter.lite', 'pingfilter.max_servers', 'pingfilter.persist_interval' ] ];
// What a field can be set to; a key with neither is shown only.
var CHOICES = {
	'settings.qdisc': [ 'cake', 'hfsc', 'htb' ],
	'settings.nft_mode': [ 'adaptive', 'simple', 'advanced' ],
	'settings.bw_headroom': [ '100', '95', '90', '85', '80', '75', '70' ],
	'hfsc.default_qdisc': [ 'fq_codel', 'sfq' ],
	'hfsc.game_qdisc': [ 'sfq', 'fq_codel', 'pfifo', 'bfifo' ],
	'settings.download_on': [ 'wan', 'lan' ],
	'settings.linklayer': [ 'ethernet', 'atm' ],
	'settings.mss': [ 'auto', 'off' ],
	'settings.live_refresh': [ '1', '2', '5', '10' ],
	'pingfilter.lite': [ '0', '1' ],
	'pingfilter.persist_interval': [ '3600', '21600', '43200', '86400' ]
};
// A number typed in: Mbit (sent as kbps), or a plain number in a range.
var INPUT = { 'settings.download_kbps': 'mbit', 'settings.upload_kbps': 'mbit',
	'settings.overhead': [ 0, 256 ], 'cake.mpu': [ 0, 256 ], 'pingfilter.max_servers': [ 50, 2000 ] };
// Shown to change, not suggested: no "suggested" mark.
var NOSUG = { 'hfsc.game_qdisc': true };
// The line types (step 1): overhead, MPU and Headroom follow the one picked.
// Auto: ADSL / VDSL from a DSL modem, Mobile from a mobile WAN, else Ethernet.
var LINE_TYPES = [ [ 'auto', _('Auto') ], [ 'fibre', _('Fibre / Ethernet') ], [ 'cable', _('Cable (DOCSIS)') ],
	[ 'vdsl', _('VDSL') ], [ 'adsl', _('ADSL') ], [ 'mobile', _('Mobile (4G / 5G)') ], [ 'sat', _('Satellite') ] ];
var RULES_WHY = {
	adaptive: _('Decides once per connection: the default, light on the CPU.'),
	simple: _('One class per connection (SimpleHFSCgamerscript): the lightest.'),
	advanced: _('Decides per packet: the most detail, the most CPU.')
};
var AS_LIMIT = { line: _('the line'), port: _('the WAN port'), router: _('the router\'s CPU') };
var TIER = { low: _('low-spec'), mid: _('mid-range'), high: _('high-end') };
var QN = { cake: 'CAKE', hfsc: 'HFSC', htb: 'HTB' };
// ARM cores by part number ("CPU part" in /proc/cpuinfo; Linux
// arch/arm*/include/asm/cputype.h), when the designer is Arm (41).
var ARM_CORE = { c05: 'A5', c07: 'A7', c08: 'A8', c09: 'A9', c0d: 'A12', c0e: 'A17', c0f: 'A15',
	d03: 'A53', d04: 'A35', d05: 'A55', d07: 'A57', d08: 'A72', d09: 'A73', d0a: 'A75', d0b: 'A76', d0d: 'A77', d41: 'A78' };
// The names consoles give the network (DHCP): set to Gaming when no gaming
// device is set yet. A guess the user sees before Apply.
var CONSOLE = /(^|[^a-z0-9])(ps[345]|playstation|xbox|nintendo|steam-?deck)/i;
var MAC = /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/;

function mbit(kbps) { return h.fmtMbps(kbps) + ' Mbit'; }
function steerName(v) {
	return v === '0' ? _('off') : v === '2' ? _('on, all CPUs') : v === '1' ? _('on') : _('default (on)');
}
// A setting's value as Setup shows it.
function shown(key, v) {
	if (v == null || v === '') return key === AS_STEER ? steerName('') : '—';
	switch (key) {
	case 'settings.download_kbps':
	case 'settings.upload_kbps': return v === '0' ? _('not shaped') : mbit(v);
	case 'settings.qdisc': return String(h.qdiscDisplay(v)).toUpperCase();
	case 'settings.bw_headroom': return v === '100' ? _('100% (off)') : v + '%';
	case 'settings.linklayer': return v === 'atm' ? _('ATM (ADSL)') : _('Ethernet');
	case 'settings.mss': return v === 'off' ? _('off') : _('auto');
	case 'settings.nft_mode': return h.nftModeDisplay(v);
	case 'settings.overhead':
	case 'cake.mpu': return v + ' ' + _('bytes');
	case 'settings.download_on': return v === 'lan' ? _('the LAN device') : _('the IFB off the WAN');
	case 'settings.live_refresh': return _('every %s s').format(v);
	case 'pingfilter.persist_interval': return _('every %s h').format(+(v / 3600).toFixed(1));
	case 'pingfilter.lite': return v === '1' ? _('on') : _('off');
	case AS_STEER: return steerName(v);
	}
	return v;
}
// MB as the router reports it: "512 MB", "7.7 GB".
function size(mb) {
	mb = +mb || 0;
	return mb >= 1024 ? +(mb / 1024).toFixed(1) + ' GB' : mb + ' MB';
}
// The rise under load over idle, graded as line tests grade bufferbloat:
// A+ under 5 ms, A under 30, B 60, C 200, D 400, else F. Two readings: the
// router's ping and small web requests to the test server (shaper 3.3.2.2:
// a line can let ping through a queue that holds the rest). The larger
// rise counts; the tile shows that reading's figures.
function bloat(r) {
	var b = null;
	[ [ 'ping', r.ping_idle, r.ping_down, r.ping_up ], [ 'web', r.lat_idle, r.lat_down, r.lat_up ] ].forEach(function(p) {
		var i = +p[1], d = +p[2], u = +p[3];
		if (!(i > 0) || !(d > 0 || u > 0)) return;
		var x = Math.max(0, d > 0 ? d - i : 0, u > 0 ? u - i : 0);
		if (!b || x > b.x) b = { src: p[0], x: x, idle: p[1], down: p[2], up: p[3] };
	});
	if (!b) return null;
	var x = b.x;
	b.grade = x < 5 ? 'A+' : x < 30 ? 'A' : x < 60 ? 'B' : x < 200 ? 'C' : x < 400 ? 'D' : 'F';
	b.band = x < 30 ? 'good' : x < 200 ? 'ok' : 'poor';
	return b;
}
// A test result as fresh as suggest takes it: under an hour old (now= is
// the router's uptime when the shim read the file, at= when it was written).
function age(r) { return +r.now - +r.at; }
function fresh(r) { return r.phase === 'done' && age(r) >= 0 && age(r) < 3600; }
// The CPU's cores by name (Cortex-A55 + Cortex-A76), else the model the CPU
// gives (MIPS, x86).
function coreNames(pr) {
	var n = String(pr.cpu_part || '').split(',').map(function(p) {
		var x = p.split(':');
		return x[0] === '41' && ARM_CORE[x[1]] ? 'Cortex-' + ARM_CORE[x[1]] : '';
	}).filter(Boolean);
	return n.length ? n.join(' + ') : (pr.cpu_model || '');
}
// The speed test's queue check: what each queue carried of the rate it was
// set to, each way (fit_ / fitu_<queue> = pass|fail,kbps,busiest core
// %,dropped,ping; fit_rate / fitu_rate = the rate set). Kept up: a pass
// that carried fit_min_pct of the rate (an older shaper passed at half).
function fitText(r) {
	var out = [], mn = +uci.get('qos-ex', 'autosetup', 'fit_min_pct') || 97;
	[ 'cake', 'hfsc', 'htb' ].forEach(function(q) {
		var x = [];
		[ [ 'fit_', '↓' ], [ 'fitu_', '↑' ] ].forEach(function(d) {
			var f = String(r[d[0] + q] || '').split(','), rt = +r[d[0] + 'rate'];
			if ((f[0] !== 'pass' && f[0] !== 'fail') || !rt) return;
			var ok = f[0] === 'pass' && +f[1] * 100 >= rt * mn;
			x.push(d[1] + ' ' + _('%d of %d').format(Math.floor(+f[1] / 1000), Math.floor(rt / 1000)) +
				' (' + (ok ? _('kept up') : _('short')) + ')');
		});
		if (x.length) out.push(QN[q] + ' ' + x.join(' '));
	});
	return out.length ? _('Queue check, Mbit carried of the rate set:') + ' ' + out.join(' · ') : '';
}
// The queues' names in the Queue field, with what each holds here (fitq).
function qdiscLabel(fq, q) {
	var x = fq && fq[q];
	if (!x) return QN[q];
	var t = [];
	if (x.nd) t.push('↓ ' + Math.floor(x.hd / 1000));
	if (x.nu) t.push('↑ ' + Math.floor(x.hu / 1000));
	return QN[q] + ' — ' + _('holds %s Mbit').format(t.join(' '));
}

return view.extend({
	load: function() {
		return Promise.all([
			uci.load('qos-ex'),
			h.rpcSafe(h.callState()),
			h.rpcSafe(h.callAutosetup('result'))
		]);
	},

	render: function(loaded) {
		var view = this;
		// The banner gets one state now and does not poll: nothing competes
		// with the speed test for the router's CPU.
		var head = h.pageHead(_('Auto Setup'), 'none', { fed: true });
		h.barFeed(loaded[1]);
		var st0 = h.parseState((loaded[1] && loaded[1].output) || '').state;
		// Running either way: shaping, or the Ping Filter only.
		view.running = h.running(st0) || st0.pf_only === '1';
		view.pfm = false;
		view.res = asKv(loaded[2] && loaded[2].output);
		view.pr = {};
		view.sg = null;
		view.typed = null;
		view.pick = null;
		view.peak = 0;
		// Set up before on this config (Run Auto Setup): Manual setup is
		// "keep what is there".
		view.again = !!uci.get('qos-ex', 'autosetup', 'hw');

		// ---- The choice: Auto Setup, Manual setup, or a settings file. ----
		var mTitle = view.again ? _('Keep current settings') : _('Manual setup');
		view.manual = function() {
			return h.callAutosetupRun('skip', '').then(function(r) {
				if (!(r && r.ok)) throw new Error((r && r.error) || 'rc=' + ((r && r.rc) || '?'));
				h.menuGo(view.again ? [ 'overview' ] : [ 'setup', '#line' ]);
			}).catch(function(e) { h.notifyErr(_('Action failed') + ': ' + ((e && e.message) || e)); });
		};
		function choice(cls, title, text, fn) {
			return E('div', { 'class': 'qx-mode' + cls }, E('button', { 'type': 'button', 'class': 'qx-mode-hd',
				'click': ui.createHandlerFn(view, fn) }, [ E('b', {}, title), E('span', {}, text) ]));
		}
		view.intro = E('div', { 'class': 'cbi-section qos-ex-card qx-pfoff' }, [
			E('div', { 'class': 'qx-now-title' }, _('Set up QoS-Ex')),
			E('div', { 'class': 'qx-sub' }, _('Nothing changes until you apply or restore.')),
			E('div', { 'class': 'qx-as-pick' }, [
				choice(' qx-as-rec', _('Auto Setup'), _('Tests the line and suggests every setting for this router.'), function() {
					view.open();
					return view.runTest(true);
				}),
				choice('', _('Ping Filter only'), _('No shaping: only filters game servers by ping or distance.'), function() {
					return view.pfOnly();
				}),
				choice('', mTitle, view.again ? _('Change nothing and close Auto Setup.')
					: _('Start from the defaults; set the line and devices on Setup.'), view.manual),
				choice('', _('Restore a settings file'), _('A QoS-Ex Settings.cfg saved from Maintenance.'), function() { h.cfgRestore(); })
			])
		]);

		// ---- Your router: what the check found. --------------------------
		view.rt = {};
		function rtile(id, label) {
			var t = view.rt[id] = { lab: E('div', { 'class': 'qx-label' }, label),
				big: E('div', { 'class': 'qx-big qx-mid' }, '…'), sub: E('div', { 'class': 'qx-sub' }) };
			return E('div', { 'class': 'qx-tile' }, [ t.lab, t.big, t.sub ]);
		}
		view.rtWarn = E('div');
		var router = E('div', { 'class': 'cbi-section qos-ex-card' }, [
			E('h3', { 'class': 'qos-ex-card-title' }, _('Your router')),
			E('div', { 'class': 'qx-tiles qx-as-tiles' }, [ rtile('dev', _('Router')), rtile('cpu', _('CPU')),
				rtile('mem', _('Memory')), rtile('wan', _('WAN')) ]),
			view.rtWarn ]);

		// ---- The steps: line speed, devices, shaper, rules, this router,
		// review. A step done folds to its header and a summary; a click on
		// the header opens it again (or folds it).
		view.nexted = [];
		view.unfold = {};
		function step(n, title, kids) {
			var num = E('span', { 'class': 'qx-as-n' }, String(n));
			var sum = E('span', { 'class': 'qx-as-sum qos-ex-muted' });
			var hd = E('h3', { 'class': 'qos-ex-card-title qx-as-hd', 'click': function() {
				if (!card.classList.contains('done')) return;
				view.unfold[n - 1] = !view.unfold[n - 1];
				view.paintSteps();
			} }, [ num, E('span', { 'class': 'qx-as-title' }, title), sum, E('span', { 'class': 'qx-as-chev' }) ]);
			var card = E('div', { 'class': 'cbi-section qos-ex-card qx-as-step' }, [ hd, E('div', { 'class': 'qx-as-body' }, kids) ]);
			card.qxNum = num;
			card.qxSum = sum;
			return card;
		}
		// Next under a step: it is done, the next one opens.
		function next(i, text) {
			return E('div', { 'class': 'qx-as-next' }, [
				E('button', { 'class': 'btn cbi-button cbi-button-action', 'click': function() {
					view.nexted[i] = true;
					view.unfold = {};
					view.paintSteps(true);
				} }, _('Next')),
				text ? E('span', { 'class': 'qx-sub' }, text) : '' ]);
		}
		// Download / Upload: the Overview's arc gauges, against the WAN port's
		// speed. Bufferbloat: the idle and the loaded ping, graded.
		function gtile(label) {
			var g = h.qxGauge();
			var t = { g: g, big: E('div', { 'class': 'qx-big' }, '—'), sub: E('div', { 'class': 'qx-sub' }) };
			t.el = E('div', { 'class': 'qx-tile qx-gtile' }, [ E('div', { 'class': 'qx-label' }, label),
				E('div', { 'class': 'qx-gauge-wrap' }, [ g.svg, t.big ]), t.sub ]);
			return t;
		}
		view.gd = gtile(_('Download'));
		view.gu = gtile(_('Upload'));
		view.bl = { grade: E('div', { 'class': 'qx-grade' }, '—'), big: E('div', { 'class': 'qx-as-bloat-t' }),
			sub: E('div', { 'class': 'qx-sub' }) };
		var bloatTile = E('div', { 'class': 'qx-tile qx-wide' }, [
			E('div', { 'class': 'qx-label' }, _('Bufferbloat, unshaped')),
			E('div', { 'class': 'qx-as-bloat' }, [ view.bl.grade, E('div', {}, [ view.bl.big, view.bl.sub ]) ]) ]);
		view.prog = { txt: E('span'), pct: E('strong'), bar: E('i') };
		view.progBox = E('div', { 'class': 'qx-as-prog', 'style': 'display:none' }, [
			E('div', { 'class': 'qx-as-prog-t' }, [ view.prog.txt, view.prog.pct ]),
			E('div', { 'class': 'qx-meter' }, view.prog.bar) ]);
		view.lineErr = E('div');
		view.fitBox = E('div', { 'class': 'qx-sub qx-as-lead' });
		function num(label) {
			return E('input', { 'type': 'number', 'min': '0', 'step': '0.1', 'class': 'cbi-input-text',
				'placeholder': _('Mbit'), 'aria-label': label });
		}
		view.inDn = num(_('Download, Mbit'));
		view.inUp = num(_('Upload, Mbit'));
		// A plain handler: LuCI's createHandlerFn turns its button back on when
		// the handler settles, which is when the test starts, not when it ends.
		view.btnTest = E('button', { 'class': 'btn cbi-button cbi-button-action',
			'click': function() { view.runTest(false); } }, _('Run speed test'));
		// Confirm: step 1 is done only on this press, after a test too, so
		// both measured speeds can be changed first.
		view.btnUse = E('button', { 'class': 'btn cbi-button cbi-button-action',
			'click': ui.createHandlerFn(view, function() { return view.useTyped(); }) }, _('Confirm speeds'));
		view.srcNote = E('div', { 'class': 'qx-sub qx-as-lead' });
		// The line type: new suggestions once there are some.
		view.lineType = view.lineType || 'auto';
		view.selLine = E('select', { 'class': 'cbi-input-select', 'aria-label': _('Line type'),
			'change': function(ev) {
				view.lineType = ev.target.value;
				// Suggestions shown or on their way: ask again for this type.
				if (view.sg || view.sgSeq) view.refresh();
				view.paintSteps();
			} }, LINE_TYPES.map(function(t) {
				return E('option', { 'value': t[0], 'selected': t[0] === view.lineType ? '' : null }, t[1]);
			}));
		[ view.inDn, view.inUp ].forEach(function(b) { b.addEventListener('input', function() { view.paintSrc(); }); });
		view.s1 = step(1, _('Line speed'), [
			E('div', { 'class': 'qx-tiles qx-as-tiles' }, [ view.gd.el, view.gu.el, bloatTile ]),
			view.fitBox, view.progBox, view.lineErr,
			E('div', { 'class': 'qx-as-line' }, [ view.btnTest, E('span', { 'class': 'qos-ex-muted' }, _('or your own:')),
				E('span', {}, [ '↓ ', view.inDn ]), E('span', {}, [ '↑ ', view.inUp ]), view.btnUse ]), view.srcNote,
			E('div', { 'class': 'qx-as-line' }, [ E('span', { 'class': 'qos-ex-muted' }, _('Line type:')), view.selLine,
				E('span', { 'class': 'qx-sub' }, _('Sets overhead and Headroom; Auto when unsure.')) ]) ]);
		view.devBox = E('div', {}, E('p', { 'class': 'qos-ex-muted' }, _('Finding devices…')));
		view.nextBar = next(1, _('Set your consoles and gaming PCs to Gaming, then Next.'));
		view.s2 = step(2, _('Devices'), [
			E('div', { 'class': 'qx-sub qx-as-lead' }, _('Gaming gets the fastest queue; Low priority gives way to the rest.')),
			view.devBox, view.nextBar ]);
		// Steps 3-5: the settings, each opening on what Auto Setup suggests
		// for this router, any of them can be changed; 6: what changes.
		function wait() { return E('p', { 'class': 'qos-ex-muted' }, _('Working out the settings…')); }
		view.box = [ null, null, E('div', {}, wait()), E('div', {}, wait()), E('div', {}, wait()) ];
		view.s3 = step(3, _('Shaper'), [ E('div', { 'class': 'qx-sub qx-as-lead' },
			_('Auto Setup\'s pick for this router and line is marked; change any you like.')), view.box[2],
			next(2) ]);
		view.s4 = step(4, _('Rules'), [ E('div', { 'class': 'qx-sub qx-as-lead' },
			_('How traffic is sorted into classes. Gaming devices go first in every rule set.')), view.box[3], next(3) ]);
		view.s5Next = next(4);
		view.s5 = step(5, _('This router'), [ view.box[4], view.s5Next ]);
		view.sgBox = E('div', {}, wait());
		view.s6 = step(6, _('Review and apply'), [ view.sgBox ]);
		view.cards = [ view.s1, view.s2, view.s3, view.s4, view.s5, view.s6 ];
		function link(label, fn) {
			return E('a', { 'href': '#', 'click': function(ev) { ev.preventDefault(); fn(); } }, label);
		}
		view.steps = E('div', { 'style': 'display:none' }, [ view.s1, view.s2, view.s3, view.s4, view.s5, view.s6,
			E('div', { 'class': 'qx-as-alt qos-ex-muted' }, [ _('Not now?') + ' ', link(mTitle, view.manual), ' · ',
				link(_('Restore a settings file…'), function() { h.cfgRestore(); }) ]) ]);

		// One backend run brings the router check and the suggestions; the
		// devices come from LuCI's host list, without the router itself or
		// the WAN side (the WAN device from the speed test, else the shaper's).
		h.lanHints(view.res.wan || h.parseState((loaded[1] && loaded[1].output) || '').state.wan || '')
			.then(function(hints) { view.paintDevices(hints); });
		// A test running (the page was reloaded): follow it, and leave the
		// suggestions to its end (follow() refreshes then). A fresh result:
		// the steps open on it.
		var ph = view.res.phase;
		if (!(ph && ph !== 'done' && ph !== 'error')) view.refresh();
		if (ph && ph !== 'done' && ph !== 'error') { view.open(); view.follow(); }
		else if (fresh(view.res)) view.open();
		view.paintLine();
		view.steps.classList.add('pro-steps');
		return E([], [ head, glance([ [ _('Shaper'), onoff(uci.get('qos-ex', 'settings', 'enabled')) ],
			[ _('Queue'), String(uci.get('qos-ex', 'settings', 'qdisc') || 'cake').toUpperCase() ],
			[ _('Rule set'), String(uci.get('qos-ex', 'settings', 'nft_mode') || 'adaptive') ] ]), view.intro, router, view.steps ]);
	},

	open: function() {
		this.intro.style.display = 'none';
		this.steps.style.display = '';
		this.paintSteps();
	},

	// The Ping Filter only (both rates 0): no speed test and no devices, the
	// settings step at once (suggest 0 0: the rates, the Ping Filter's sizing
	// for this router), then the Ping Filter's own setup card (devices, mode,
	// home). Auto Setup itself never turns the Ping Filter on.
	pfOnly: function() {
		this.pfm = true;
		this.typed = { d: 0, u: 0 };
		this.nexted = []; this.unfold = {};
		dom.content(this.lineErr, []);
		dom.content(this.sgBox, E('p', { 'class': 'qos-ex-muted' }, _('Working out the settings…')));
		this.open();
		return this.refresh();
	},
	// Back from the Ping Filter only: to the steps of a fresh speed test (as
	// the page opens on one), else to the choices.
	pfBack: function() {
		this.pfm = false;
		this.typed = null;
		this.reached = 0;
		this.nexted = []; this.unfold = {};
		dom.content(this.sgBox, E('p', { 'class': 'qos-ex-muted' }, _('Working out the settings…')));
		this.paintLine();
		if (fresh(this.res)) {
			this.open();
			return this.refresh();
		}
		this.steps.style.display = 'none';
		this.intro.style.display = '';
	},

	// One step at a time: the devices show once the line speed is known (a
	// fresh test, or speeds typed in), each step after once Next is pressed
	// under the one before. A step once shown stays; one done folds to its
	// header and a summary (a click on the header opens it), and the step
	// to do now opens and scrolls into view. The numbers: done green (✓),
	// the one to do now in the accent. The Ping Filter only: This router
	// and Review alone, numbered 1 and 2.
	paintSteps: function(scroll) {
		var view = this, was = view.reached || 0, cards = view.cards;
		var list = view.pfm ? [ 4, 5 ] : [ 0, 1, 2, 3, 4, 5 ];
		var done = [ !!view.nexted[0], !!view.nexted[1], !!view.nexted[2], !!view.nexted[3], !!view.nexted[4], false ];
		var cur = 5;
		list.some(function(i) { if (!done[i]) { cur = i; return true; } return false; });
		// The settings steps wait for the line speed and the devices.
		if (!view.pfm && !done[0]) cur = 0;
		view.reached = Math.max(was, cur);
		cards.forEach(function(c, i) {
			var at = list.indexOf(i), shownNow = at >= 0 && (view.pfm || i <= view.reached);
			c.style.display = shownNow ? '' : 'none';
			if (!shownNow) return;
			var d = done[i] && i !== cur;
			c.classList.toggle('cur', i === cur);
			c.classList.toggle('done', d);
			c.classList.toggle('fold', d && !view.unfold[i]);
			c.qxNum.className = 'qx-as-n' + (d ? ' done' : i === cur ? ' cur' : '');
			h.setText(c.qxNum, d ? '✓' : String(at + 1));
			h.setText(c.qxSum, d ? view.summary(i) : '');
		});
		view.nextBar.style.display = view.nexted[1] ? 'none' : '';
		if (scroll && view.reached > was && cards[view.reached].scrollIntoView)
			cards[view.reached].scrollIntoView({ behavior: 'smooth', block: 'start' });
	},

	// The line a folded step shows beside its title.
	summary: function(i) {
		var view = this, f = view.fields || {}, r = view.res;
		function v(k) { return f[k] ? f[k].val : uci.get('qos-ex', k.split('.')[0], k.split('.')[1]); }
		switch (i) {
		case 0:
			var lt = '';
			LINE_TYPES.forEach(function(t) { if (t[0] === view.lineType && t[0] !== 'auto') lt = ' · ' + t[1]; });
			if (view.typed) {
				var o = view.own();
				return '↓ ' + mbit(view.typed.d) + ' ↑ ' + mbit(view.typed.u) + ' · ' + _('manual') + ' (' +
					(o.d && o.u ? _('typed in') : o.d ? _('download typed in') : _('upload typed in')) + ')' + lt;
			}
			var b = bloat(r);
			return '↓ ' + mbit(r.down_kbps) + ' ↑ ' + mbit(r.up_kbps) + ' · ' + _('auto (speed test)') +
				(b ? ' · ' + _('bufferbloat %s').format(b.grade) : '') + lt;
		case 1:
			var n = { gaming: 0, lowprio: 0 };
			Object.keys(view.pick || {}).forEach(function(m) { if (n[view.pick[m]] != null) n[view.pick[m]]++; });
			return _('%d gaming · %d low priority').format(n.gaming, n.lowprio);
		case 2:
			var hr = +v('settings.bw_headroom') || 90, t = [];
			if (+v('settings.download_kbps')) t.push('↓ ' + mbit(+v('settings.download_kbps') * hr / 100));
			if (+v('settings.upload_kbps')) t.push('↑ ' + mbit(+v('settings.upload_kbps') * hr / 100));
			return shown('settings.qdisc', v('settings.qdisc')) + (t.length ? ' · ' + _('shaped at %s').format(t.join(' ')) : '');
		case 3:
			return shown('settings.nft_mode', v('settings.nft_mode'));
		case 4:
			var c = view.changes(4).length;
			return c ? _('%d to change').format(c) : _('nothing to change');
		}
		return '';
	},

	paintRouter: function() {
		var pr = this.pr, rt = this.rt;
		if (!pr.cores) return;
		h.setText(rt.dev.big, pr.model || pr.board || '?');
		rt.dev.big.title = pr.model || pr.board || '';
		h.setText(rt.dev.sub, [ pr.release ? 'OpenWrt ' + pr.release : '', pr.arch ].filter(Boolean).join(' · '));
		dom.content(rt.dev.lab, [ _('Router'), TIER[pr.tier]
			? E('span', { 'class': 'label pf-pill qx-as-tier qx-right' }, [ TIER[pr.tier] ]) : '' ]);
		h.setText(rt.cpu.big, pr.cores === '1' ? _('1 core') : _('%s cores').format(pr.cores));
		h.setText(rt.cpu.sub, [ coreNames(pr), +pr.mhz ? pr.mhz + ' MHz' : '', pr.biglittle === 'yes' ? 'big.LITTLE' : '' ]
			.filter(Boolean).join(' · '));
		h.setText(rt.mem.big, +pr.mem_mb ? size(pr.mem_mb) : '?');
		h.setText(rt.mem.sub, +pr.flash_mb ? _('flash: %s free of %s').format(size(pr.flash_free_mb), size(pr.flash_mb)) : '');
		// The port is named only when it is not the WAN device itself.
		var sp = +pr.wan_speed;
		h.setText(rt.wan.big, pr.wan || '?');
		dom.content(rt.wan.sub, [ [ pr.wan_proto, pr.wan_vlan === 'yes' ? 'VLAN' : '',
			pr.wan_port && pr.wan_port !== pr.wan ? _('on %s').format(pr.wan_port) : '', pr.wan_driver,
			sp ? (sp >= 1000 ? +(sp / 1000).toFixed(1) + ' Gbit' : sp + ' Mbit') : '',
			+pr.wan_rxq ? _('%s rx / %s tx queues').format(pr.wan_rxq, pr.wan_txq) : '' ].filter(Boolean).join(' · '),
			pr.dsl ? E('div', {}, [ (pr.dsl === 'atm' ? 'ADSL (ATM)' : 'VDSL (PTM)') + ' · ' +
				_('synced at ↓ %s ↑ %s').format(mbit(pr.dsl_down_kbps), mbit(pr.dsl_up_kbps)) ]) : '' ]);
		var other = (pr.foreign_shaper && pr.foreign_shaper !== 'no') ? pr.foreign_shaper : '';
		dom.content(this.rtWarn, [
			pr.kmods_missing ? E('div', { 'class': 'qos-ex-err' }, [ _('Kernel modules missing') + ': ' + pr.kmods_missing ]) : '',
			pr.pkgs_missing ? E('div', { 'class': 'qos-ex-err' }, [ _('Packages missing') + ': ' + pr.pkgs_missing ]) : '',
			other ? E('div', { 'class': 'qos-ex-err' }, [ _('Another shaper is on %s: %s').format(pr.wan, other) ]) : '' ]);
	},

	// The gauges and the bufferbloat tile: s = a running test's state;
	// else the speeds typed in, else the last result.
	paintLine: function(s) {
		var view = this, r = s || view.res, port = (+view.pr.wan_speed || 0) * 1000;
		var dn = 0, up = 0, tdn, tup;
		if (s) {
			if (r.phase === 'down') { dn = +r.now_kbps || 0; tdn = _('testing…'); tup = _('next'); }
			else if (r.phase === 'fit') {
				// The download again, through the queue being checked.
				dn = +r.now_kbps || 0; tup = _('next');
				tdn = QN[r.fit_now] ? _('through %s').format(QN[r.fit_now]) : _('checking…');
			} else if (r.phase === 'up') {
				dn = +r.down_kbps || 0; up = +r.now_kbps || 0;
				tdn = _('limit: %s').format(AS_LIMIT[r.limit_down] || '?'); tup = _('testing…');
			} else if (r.phase === 'fitu') {
				// The upload again, through the queue being checked.
				dn = +r.down_kbps || 0; up = +r.now_kbps || 0;
				tdn = _('limit: %s').format(AS_LIMIT[r.limit_down] || '?');
				tup = QN[r.fit_now] ? _('through %s').format(QN[r.fit_now]) : _('checking…');
			} else tdn = tup = _('starting…');
		} else if (view.typed) {
			var o = view.own();
			dn = view.typed.d; up = view.typed.u;
			tdn = o.d ? _('typed in') : _('limit: %s').format(AS_LIMIT[r.limit_down] || '?');
			tup = o.u ? _('typed in') : _('limit: %s').format(AS_LIMIT[r.limit_up] || '?');
		} else if (r.phase === 'done') {
			dn = +r.down_kbps || 0; up = +r.up_kbps || 0;
			tdn = _('limit: %s').format(AS_LIMIT[r.limit_down] || '?');
			tup = _('limit: %s').format(AS_LIMIT[r.limit_up] || '?');
		} else tdn = tup = _('not tested yet');
		// Against the port's speed; without one, against the highest rate
		// seen, so the arcs still compare the two directions. Empty until the
		// router check says which (no jump when it lands).
		if (!s && !view.typed && fresh(r)) view.fillOwn();
		view.paintSrc();
		view.peak = Math.max(view.peak, dn, up);
		var scale = port || Math.max(view.peak * 1.1, 1000);
		[ [ view.gd, dn, tdn ], [ view.gu, up, tup ] ].forEach(function(x) {
			h.setText(x[0].big, x[1] ? mbit(x[1]) : '—');
			h.setText(x[0].sub, x[2]);
			x[0].g.set(view.pr.cores ? x[1] / scale : 0);
		});
		var res = view.res, b = !s && res.phase === 'done' ? bloat(res) : null;
		h.setText(view.fitBox, !s && res.phase === 'done' ? fitText(res) : '');
		view.bl.grade.className = 'qx-grade' + (b ? ' ' + b.band : '');
		h.setText(view.bl.grade, b ? b.grade : '—');
		h.setText(view.bl.big, s ? _('Measuring…') : b ? _('%s ms idle').format(b.idle) : _('Measured by the speed test'));
		var a = age(res);
		h.setText(view.bl.sub, b ? [ _('%s ms downloading').format(b.down || '?'), _('%s ms uploading').format(b.up || '?'), b.src === 'web' ? _('web requests') : '',
			a >= 0 ? (a < 60 ? _('just now') : a < 3600 ? _('%d min ago').format(Math.round(a / 60)) : _('over an hour ago')) : '' ].filter(Boolean).join(' · ')
			: s ? '' : _('QoS-Ex keeps the ping low under load.'));
	},

	// One bar for the whole test: start (shaping stopped, idle ping) to
	// 6%, download to 22%, its queue check (three queues, a third each) to
	// 53%, upload to 69%, its queue check to 100%.
	paintProg: function(s) {
		var ph = s.phase, p = +s.progress || 0, pct, txt, P = this.prog;
		var qi = { cake: 0, hfsc: 1, htb: 2 }[s.fit_now];
		if (ph === 'down')    { pct = 6 + p * 0.16; txt = _('Testing download'); }
		else if (ph === 'fit' || ph === 'fitu') {
			var u = ph === 'fitu';
			pct = (u ? 69 : 22) + ((qi || 0) * 100 + p) / 3 * 0.31;
			txt = qi != null ? (u ? _('Checking whether %s keeps up with the upload at %s') : _('Checking whether %s keeps up with the download at %s'))
				.format(QN[s.fit_now], mbit(u ? s.fitu_rate : s.fit_rate)) : _('Checking which queue keeps up');
		}
		else if (ph === 'up') { pct = 53 + p * 0.16; txt = _('Testing upload'); }
		else                  { pct = 3; txt = _('Starting: pausing shaping and the Ping Filter, measuring the idle ping…'); }
		pct = Math.min(100, Math.round(pct));
		h.setText(P.txt, txt);
		h.setText(P.pct, pct + '%');
		P.bar.style.width = pct + '%';
		this.paintLine(s);
	},

	// While a test runs nothing is applied: an apply would start shaping
	// under it (the router refuses one as well).
	busy: function(on) {
		this.btnTest.disabled = this.btnUse.disabled = !!on;
		// A new line type asks for suggestions: not beside a speed test.
		if (this.selLine) this.selLine.disabled = !!on;
		[ this.btnApply, this.btnSteer ].forEach(function(b) { if (b) b.disabled = !!on; });
		this.progBox.style.display = on ? '' : 'none';
		if (on) { dom.content(this.lineErr, []); this.paintProg({}); }
	},

	// Follow the state file until the test ends. A test that never writes
	// one did not start (System -> Logs says why). One poll at a time, and
	// the end is handled once: a slow reply landing after the next poll
	// went out showed the error banner several times.
	follow: function() {
		var view = this, none = 0, wait = false;
		if (view.following) return;
		view.following = true;
		view.busy(true);
		var t = window.setInterval(function() {
			if (!document.body.contains(view.progBox)) { window.clearInterval(t); view.following = false; return; }
			if (wait || !view.following) return;
			wait = true;
			h.callAutosetup('result').then(function(r) {
				wait = false;
				if (!view.following) return;
				var s = asKv(r && r.output);
				if (!s.phase && ++none > 15) s = { phase: 'error', msg: _('the speed test did not start - see System → Logs') };
				if (s.phase !== 'done' && s.phase !== 'error') { if (s.phase) view.paintProg(s); return; }
				window.clearInterval(t);
				view.following = false;
				if (s.phase === 'done') {
					// The bar ends at 100% for 2 s before the results.
					h.setText(view.prog.txt, _('Complete'));
					h.setText(view.prog.pct, '100%');
					view.prog.bar.style.width = '100%';
					window.setTimeout(function() {
						view.busy(false);
						view.res = s;
						view.typed = null;
						view.nexted[0] = false;
						view.inDn.value = view.inUp.value = '';
						view.paintLine();
						view.paintSteps(true);
						view.refresh();
					}, 2000);
					return;
				}
				// The reason stays in the card, beside the boxes to type the
				// speeds in.
				view.busy(false);
				view.res = s;
				view.paintLine();
				dom.content(view.lineErr, E('div', { 'class': 'qos-ex-err qx-as-err' },
					[ _('Speed test') + ': ' + (s.msg || _('failed')) ]));
				view.inDn.focus();
			}).catch(function() { wait = false; });
		}, 1000);
	},

	// noAsk: started from the Auto Setup choice, which says what it does.
	runTest: function(noAsk) {
		var view = this;
		var secs = +uci.get('qos-ex', 'autosetup', 'test_secs') || 10;
		var mb = +uci.get('qos-ex', 'autosetup', 'test_mb') || 1500;
		// The queue check: three more downloads and three more uploads of half
		// the time each.
		var fit = uci.get('qos-ex', 'autosetup', 'fit_check') !== '0' ? 6 * (Math.max(5, Math.floor((secs + 1) / 2)) + 2) : 0;
		if (!noAsk && !confirm(_('Run a speed test now?') + '\n\n' +
			_('Up to about %d s, up to %d MB each way. Shaping and the Ping Filter pause while it runs.').format(2 * secs + 10 + fit, mb))) return;
		// Off from the click: follow() keeps it off until the test ends.
		view.btnTest.disabled = true;
		return h.callAutosetupRun('speedtest', '').then(function(r) {
			if (!(r && r.ok)) throw new Error((r && r.error) || '?');
			view.follow();
		}).catch(function(e) {
			view.btnTest.disabled = false;
			h.notifyErr(_('Speed test') + ': ' + ((e && e.message) || e));
		});
	},

	// The speed test's figures in the boxes, as a start for your own
	// (an empty box only: never over what is being typed).
	fillOwn: function() {
		var r = this.res;
		[ [ this.inDn, r.down_kbps ], [ this.inUp, r.up_kbps ] ].forEach(function(x) {
			if (x[0].value === '' && +x[1] > 0) x[0].value = String(+(+x[1] / 1000).toFixed(1));
		});
	},

	// Under the boxes: Auto while they hold the fresh test's figures,
	// Manual once either differs (or with no test), nothing while empty.
	paintSrc: function() {
		var r = fresh(this.res) ? this.res : {}, d = parseFloat(this.inDn.value), u = parseFloat(this.inUp.value), t;
		function same(a, b) { return +b > 0 && Math.abs(Math.round(a * 1000) - +b) < 100; }
		if (this.inDn.value === '' && this.inUp.value === '') t = '';
		else if ((this.inDn.value === '' || same(d, r.down_kbps)) && (this.inUp.value === '' || same(u, r.up_kbps)))
			t = _('Auto: the speed test\'s figures. Change either to use your own, then Confirm speeds.');
		else t = _('Manual: your own speeds. Confirm speeds to use them.');
		h.setText(this.srcNote, t);
	},

	// Which typed speed differs from the fresh test's (a direction left as
	// measured is not "typed in").
	own: function() {
		var t = this.typed || {}, r = fresh(this.res) ? this.res : {};
		function diff(a, b) { return !(+b > 0) || Math.abs(a - +b) >= 100; }
		return { d: diff(t.d, r.down_kbps), u: diff(t.u, r.up_kbps) };
	},

	// Your own speeds win over the test's: an empty box takes the fresh
	// test's figure for that direction. The queue check still counts.
	useTyped: function() {
		var r = fresh(this.res) ? this.res : {};
		if (this.inDn.value === '' && +r.down_kbps > 0) this.inDn.value = String(+(+r.down_kbps / 1000).toFixed(1));
		if (this.inUp.value === '' && +r.up_kbps > 0) this.inUp.value = String(+(+r.up_kbps / 1000).toFixed(1));
		var d = parseFloat(this.inDn.value), u = parseFloat(this.inUp.value);
		if (!(d >= 0) || !(u >= 0)) {
			h.notifyErr(_('Type the download and upload speed in Mbit (0 = not shaped)'));
			return;
		}
		// Both 0, as on Setup: the Ping Filter only.
		if (d === 0 && u === 0) return this.pfOnly();
		this.typed = { d: Math.round(d * 1000), u: Math.round(u * 1000) };
		// Both as measured: Auto, the test's own result is sent, not speeds.
		var o = this.own();
		if (!o.d && !o.u) this.typed = null;
		this.nexted[0] = true;
		dom.content(this.lineErr, []);
		this.paintLine();
		this.paintSteps(true);
		return this.refresh();
	},

	// New suggestions, with the router check: from the speed test or the DSL
	// line, or from the speeds typed in (kbps). An older shaper answers
	// without the check: then it is asked for on its own.
	refresh: function() {
		var view = this, t = view.typed, seq = view.sgSeq = (view.sgSeq || 0) + 1;
		return h.rpcSafe(h.callAutosetupRun('suggest', '', t ? String(t.d) : '', t ? String(t.u) : '', view.lineType || 'auto')).then(function(r) {
			// An answer to an older request (the line type changed meanwhile):
			// the newer one paints.
			if (seq !== view.sgSeq) return;
			if (r._err) {
				dom.content(view.sgBox, E('p', { 'class': 'qos-ex-muted' }, [ _('No suggestions') + ': ' + r._err ]));
				return;
			}
			var kv = asKv(r.output);
			view.sg = asSuggestions(r.output);
			// Handed back on apply: the router applies only the suggestions shown.
			view.sgAt = kv.sugg_at || '';
			return (kv.cores ? Promise.resolve(kv) : h.rpcSafe(h.callAutosetup('probe')).then(function(p) {
				return asKv(p.output);
			})).then(function(pr) {
				view.pr = pr;
				view.setFields();
				view.paintSteer();
				view.paintRouter();
				view.paintLine();
				view.paintFields();
				view.paintSteps();
			});
		});
	},

	// Gaming and low-priority devices for apply: dev= / low= words, an empty
	// one for an empty list. None until the device list is up.
	extra: function() {
		var p = this.pick;
		// The Ping Filter only shows no devices step: nothing is sent.
		if (!p || this.pfm) return '';
		var g = [], l = [];
		Object.keys(p).forEach(function(m) {
			if (p[m] === 'gaming') g.push('dev=' + m);
			else if (p[m] === 'lowprio') l.push('low=' + m);
		});
		return (g.length ? g : [ 'dev=' ]).concat(l.length ? l : [ 'low=' ]).join(' ');
	},

	// Apply (or Finish) completes the setup: the shaper is then turned on and
	// the bar waits until it runs; 100% Complete, then after(). Packet
	// steering alone is not the setup.
	act: function(keys, what, after) {
		var view = this, setup = keys !== 'steering';
		if (view.applyErr) h.setText(view.applyErr, '');
		return h.progressRun(what, [
			[ _('Saving the settings'), setup ? 50 : 90, function() {
				return h.callAutosetupRun('apply', keys + (view.sgAt ? ' at=' + view.sgAt : '')).then(function(r) {
					if (!(r && r.ok)) throw new Error((r && r.error) || 'rc=' + ((r && r.rc) || '?'));
				});
			} ] ].concat(setup ? [ [ view.pfm ? _('Starting QoS-Ex') : _('Starting the shaper'), 95, function() {
				var on = uci.get('qos-ex', 'settings', 'enabled') === '1';
				return (on ? Promise.resolve({ ok: true }) : h.callAction('enable')).then(function(e) {
					if (!(e && e.ok)) throw new Error(_('could not start — check the WAN and speeds on Setup'));
					return h.waitShaper();
				});
			} ] ] : []),
			after
		).catch(function(e) {
			var msg = what + ': ' + _('failed') + ' (' + ((e && e.message) || e) + ')';
			h.notifyErr(msg);
			// Beside the button as well: the page's notice is out of sight here.
			if (view.applyErr) h.setText(view.applyErr, msg);
		});
	},

	// The fields of steps 3-5, from the suggestions: each opens on Auto
	// Setup's value (set, alt) or the one in force (keep). Packet steering is
	// not one: a network setting, turned on by its own button.
	setFields: function() {
		var view = this, sg = view.sg, f = {};
		[ [ sg.set, 'set' ], [ sg.alt, 'alt' ], [ sg.keep, 'keep' ] ].forEach(function(x) {
			x[0].forEach(function(s) {
				if (s.key === AS_STEER || f[s.key]) return;
				f[s.key] = { key: s.key, cur: s.cur, sug: s.val, val: s.val, why: s.why, type: x[1] };
			});
		});
		view.fields = f;
	},
	// A field shown now: the HFSC / HTB queues only with HFSC or HTB picked,
	// the LAN device only with the download shaped on it.
	shownField: function(k) {
		var f = this.fields || {};
		if (!f[k]) return false;
		function v(x, d) { return f[x] ? f[x].val : (uci.get('qos-ex', x.split('.')[0], x.split('.')[1]) || d); }
		if ((k === 'hfsc.default_qdisc' || k === 'hfsc.game_qdisc') && v('settings.qdisc', 'cake') === 'cake') return false;
		if (k === 'settings.lan' && v('settings.download_on', 'wan') !== 'lan') return false;
		return true;
	},
	// The step (2-4) a key is shown in: any key not named, This router; the
	// Ping Filter only: everything there.
	stepOf: function(k) {
		if (this.pfm) return 4;
		for (var i = 2; i <= 3; i++) if (STEP_KEYS[i].indexOf(k) >= 0) return i;
		return 4;
	},
	// The fields shown that change a setting (step i, or all with none).
	changes: function(i) {
		var view = this, f = view.fields || {};
		return Object.keys(f).filter(function(k) {
			return view.shownField(k) && (i == null || view.stepOf(k) === i) && f[k].val !== f[k].cur;
		}).map(function(k) { return f[k]; });
	},

	// One field: its name, why, and what it is now when that changes; a list
	// or a number to change it, Auto Setup's pick marked.
	fieldRow: function(fd) {
		var view = this, k = fd.key, ctl, ch = CHOICES[k], inp = INPUT[k];
		// The Ping Filter only: both rates stay 0, shown only.
		if (view.pfm && inp === 'mbit') inp = null;
		var mark = !NOSUG[k] && fd.type !== 'keep' || k === 'settings.qdisc' || k === 'settings.nft_mode';
		function label(v) {
			var t = k === 'settings.qdisc' ? qdiscLabel(view.sg.fitq, v) : shown(k, v);
			return t + (mark && v === fd.sug ? ' · ' + _('suggested') : '');
		}
		function changed() { view.paintFields(); view.paintSteps(); }
		if (ch) {
			var vals = ch.slice();
			[ fd.val, fd.cur ].forEach(function(v) { if (v != null && v !== '' && vals.indexOf(v) < 0) vals.push(v); });
			ctl = E('select', { 'class': 'cbi-input-select', 'aria-label': AS_NAMES[k] || k },
				vals.map(function(v) { return E('option', { 'value': v }, [ label(v) ]); }));
			ctl.value = fd.val;
			ctl.addEventListener('change', function() { fd.val = ctl.value; changed(); });
		} else if (inp) {
			var mb = inp === 'mbit';
			ctl = E('input', { 'type': 'number', 'class': 'cbi-input-text', 'min': mb ? '0' : String(inp[0]),
				'max': mb ? '' : String(inp[1]), 'step': mb ? '0.1' : '1', 'aria-label': AS_NAMES[k] || k });
			ctl.value = mb ? String(+(+fd.val / 1000).toFixed(1)) : fd.val;
			ctl.addEventListener('change', function() {
				var n = parseFloat(ctl.value);
				if (!(n >= 0) || (!mb && (n < inp[0] || n > inp[1]))) {
					ctl.value = mb ? String(+(+fd.val / 1000).toFixed(1)) : fd.val;
					return;
				}
				fd.val = String(mb ? Math.round(n * 1000) : Math.round(n));
				changed();
			});
			if (mb) ctl = E('span', { 'class': 'qx-as-unit' }, [ ctl, ' Mbit' ]);
		} else {
			ctl = E('strong', {}, [ shown(k, fd.val) ]);
		}
		var sub = [ E('span', { 'class': 'qx-sub' }, [ k === 'settings.nft_mode' && RULES_WHY[fd.val] ? RULES_WHY[fd.val] : fd.why ]) ];
		if (fd.val !== fd.cur)
			sub.push(E('span', { 'class': 'qx-sub qx-as-now' }, [ _('Now: %s').format(shown(k, fd.cur)) ]));
		if (mark && fd.val !== fd.sug)
			sub.push(E('span', { 'class': 'qx-sub qx-as-now' }, [ _('Suggested: %s').format(shown(k, fd.sug)) ]));
		return E('div', { 'class': 'qx-as-fld' + (fd.val !== fd.cur ? ' chg' : '') }, [
			E('span', { 'class': 'qx-as-what' }, [ E('b', {}, [ AS_NAMES[k] || k ]) ].concat(sub)),
			E('span', { 'class': 'qx-as-ctl' }, [ ctl ]) ]);
	},

	// Steps 3-5 and the review: drawn again whenever a field changes.
	paintFields: function() {
		var view = this, f = view.fields;
		if (!f) return;
		[ 2, 3, 4 ].forEach(function(i) {
			var keys = (view.pfm ? Object.keys(f) : (STEP_KEYS[i] || []).concat(i === 4 ? Object.keys(f).filter(function(k) {
				return STEP_KEYS[2].indexOf(k) < 0 && STEP_KEYS[3].indexOf(k) < 0 && STEP_KEYS[4].indexOf(k) < 0;
			}) : [])).filter(function(k) { return view.stepOf(k) === i && view.shownField(k); });
			var kids = keys.length ? [ E('div', { 'class': 'qx-as-sets' }, keys.map(function(k) { return view.fieldRow(f[k]); })) ]
				: [ E('p', { 'class': 'qos-ex-muted' }, _('Nothing to set here.')) ];
			// The queue check's own figures under the queue.
			if (i === 2 && view.res && fresh(view.res))
				kids.unshift(E('div', { 'class': 'qx-sub qx-as-lead' }, [ fitText(view.res) ]));
			if (i === 4 && view.steer) kids.push(view.steer);
			dom.content(view.box[i], kids);
		});
		view.paintReview();
	},

	// Step 6: what changes, the notes, Apply.
	paintReview: function() {
		var view = this, sg = view.sg, kids = [], ch = view.changes();
		if (ch.length)
			kids.push(E('div', { 'class': 'qx-as-sets' }, ch.map(function(fd) {
				return E('div', { 'class': 'qx-as-fld' }, [ E('span', { 'class': 'qx-as-what' }, [ E('b', {}, [ AS_NAMES[fd.key] || fd.key ]) ]),
					E('span', { 'class': 'qx-as-val' }, [ E('span', { 'class': 'qos-ex-muted' }, [ shown(fd.key, fd.cur) ]), ' → ',
						E('strong', {}, [ shown(fd.key, fd.val) ]) ]) ]);
			})));
		else kids.push(E('p', { 'class': 'qos-ex-muted' }, _('No setting changes.')));
		if (!view.pfm && view.pick)
			kids.push(E('p', { 'class': 'qx-sub' }, [ _('Devices') + ': ' + view.summary(1) ]));
		if (sg.note.length)
			kids.push(E('ul', { 'class': 'qos-ex-muted qx-as-notes' }, sg.note.map(function(n) { return E('li', {}, [ n ]); })));
		// The speed test found the Ping Filter only may be all this line needs.
		if (sg.pfonly && !view.pfm)
			kids.push(E('div', { 'class': 'qx-as-steer' }, [ E('span', {}, [ sg.pfonly ]),
				E('button', { 'class': 'btn cbi-button', 'click': ui.createHandlerFn(view, function() { return view.pfOnly(); }) },
					_('Use Ping Filter only')) ]));
		// Nothing to change still completes the setup (and turns the shaper on).
		var label = ch.length ? (view.running ? _('Apply') : _('Apply and start'))
			: (view.running ? _('Finish') : _('Finish and start'));
		view.applyErr = E('div', { 'class': 'qos-ex-err qx-as-err' });
		view.btnApply = E('button', { 'class': 'btn cbi-button cbi-button-apply', 'click': ui.createHandlerFn(view, function() {
			var x = view.extra(), pf = view.pfm, keys = view.applyKeys();
			// The Ping Filter only goes on to the Ping Filter's own setup card.
			return view.act((keys.length ? keys.join(' ') : 'none') + (x ? ' ' + x : ''), _('Auto Setup'),
				function() { h.menuGo(pf ? [ 'pingfilter', 'dashboard' ] : [ 'overview' ]); });
		}) }, label);
		kids.push(E('div', { 'class': 'qx-as-apply' }, [ view.btnApply,
			E('span', { 'class': 'qx-sub' }, _('Undo it any time: System → Maintenance.')),
			view.pfm ? E('a', { 'href': '#', 'click': function(ev) { ev.preventDefault(); view.pfBack(); } }, _('Back')) : '' ]),
			view.applyErr);
		// Drawn while a test runs (the page was reloaded): not until it ends.
		[ view.btnApply, view.btnSteer ].forEach(function(b) { if (b) b.disabled = !!view.following; });
		dom.content(view.sgBox, kids);
	},

	// What apply writes: a suggestion kept as it is, by its key (the router
	// writes its own value); a value picked here, as key=value (checked by
	// the router). Fields not shown are left out.
	applyKeys: function() {
		var view = this, f = view.fields || {}, out = [];
		Object.keys(f).forEach(function(k) {
			var fd = f[k];
			if (!view.shownField(k)) return;
			if (fd.type === 'set' && fd.val === fd.sug) out.push(k);
			else if (fd.val !== fd.cur) out.push(k + '=' + fd.val);
		});
		return out;
	},

	// Packet steering is a network setting: applied on its own (This router).
	paintSteer: function() {
		var view = this, steer = view.sg.set.filter(function(s) { return s.key === AS_STEER; })[0];
		view.btnSteer = steer ? E('button', { 'class': 'btn cbi-button cbi-button-action', 'click': ui.createHandlerFn(view, function() {
			if (!confirm(_('Turn packet steering on? No network restart is needed.'))) return;
			return view.act('steering', _('Packet steering'), function() { ui.hideModal(); view.refresh(); });
		}) }, _('Turn on')) : null;
		view.steer = steer ? E('div', { 'class': 'qx-as-steer' }, [
			E('span', {}, [ _('Packet steering') + ': ' + shown(AS_STEER, steer.cur) + ' → ' + shown(AS_STEER, steer.val) + ' (' + steer.why + ')' ]),
			view.btnSteer ]) : null;
	},

	// The devices LuCI knows (DHCP leases, neighbours) and the ones already
	// set, one row each: Normal, Gaming or Low priority (Setup's table).
	// With no gaming device set yet, consoles are set to Gaming by name.
	paintDevices: function(hints) {
		var view = this, devs = {}, pick = {}, guess = [];
		function saved(opt) {
			return L.toArray(uci.get('qos-ex', 'ips', opt)).map(function(v) { return String(v || '').trim().toLowerCase(); })
				.filter(function(v) { return MAC.test(v); });
		}
		Object.keys(hints || {}).forEach(function(k) {
			var x = hints[k] || {}, m = String(k).toLowerCase();
			var a = [].concat(x.ipaddrs || x.ipv4 || [], x.ip6addrs || x.ipv6 || []);
			if (MAC.test(m) && (x.name || a[0])) devs[m] = { name: x.name || '', ip: a[0] || '' };
		});
		saved('gaming_mac').forEach(function(m) { pick[m] = 'gaming'; });
		saved('lowprio_mac').forEach(function(m) { if (!pick[m]) pick[m] = 'lowprio'; });
		Object.keys(pick).forEach(function(m) { if (!devs[m]) devs[m] = { name: '', ip: '', off: true }; });
		var anyGaming = [ 'gaming_mac', 'gaming_ipv4', 'gaming_ipv6' ].some(function(o) {
			return L.toArray(uci.get('qos-ex', 'ips', o)).some(function(v) { return String(v || '').trim(); });
		});
		if (!anyGaming) Object.keys(devs).forEach(function(m) {
			if (!pick[m] && CONSOLE.test(devs[m].name)) { pick[m] = 'gaming'; guess.push(devs[m].name); }
		});
		view.pick = pick;
		var keys = Object.keys(devs);
		if (!keys.length) {
			dom.content(view.devBox, E('p', { 'class': 'qos-ex-muted' }, _('No devices found: set them later on Setup → Devices & Ports.')));
			view.paintSteps();
			return;
		}
		var CH = [ [ '', _('Normal') ], [ 'gaming', _('Gaming') ], [ 'lowprio', _('Low priority') ] ];
		var rows = E('div', { 'class': 'qos-ex-dev-rows' }), rowOf = {};
		var sum = E('span', { 'class': 'qos-ex-muted' });
		var q = E('input', { 'type': 'search', 'class': 'cbi-input-text qos-ex-dev-q',
			'placeholder': _('Filter by name, IP or MAC'), 'aria-label': _('Filter devices') });
		function count() {
			var n = { gaming: 0, lowprio: 0 };
			keys.forEach(function(m) { if (pick[m]) n[pick[m]]++; });
			h.setText(sum, _('%d gaming · %d low priority').format(n.gaming, n.lowprio));
		}
		function paint(seg, cls) {
			seg.querySelectorAll('button').forEach(function(b) {
				var on = b.getAttribute('data-v') === cls;
				b.classList.toggle('sel', on);
				b.setAttribute('aria-pressed', on ? 'true' : 'false');
			});
		}
		function row(m) {
			var d = devs[m], name = d.name || d.ip || m;
			var sub = [ d.off ? _('not on the network now') : (d.name ? d.ip : ''), name === m ? '' : m ].filter(Boolean).join(' · ');
			var seg = E('span', { 'class': 'qos-ex-seg', 'role': 'group', 'aria-label': name }, CH.map(function(c) {
				return E('button', { 'type': 'button', 'class': 'btn cbi-button', 'data-v': c[0], 'click': function() {
					pick[m] = c[0]; paint(seg, c[0]); count(); view.paintSteps();
				} }, c[1]);
			}));
			paint(seg, pick[m] || '');
			return rowOf[m] = E('div', { 'class': 'qos-ex-dev-row', 'data-q': [ d.name, d.ip, m ].join(' ').toLowerCase() }, [
				E('div', { 'class': 'qos-ex-dev-id' }, [
					E('div', { 'class': 'qos-ex-dev-name' }, [ name ]),
					E('div', { 'class': 'qos-ex-dev-sub qos-ex-muted' }, [ sub || ' ' ]) ]),
				seg ]);
		}
		// Gaming first, then Low priority, then by name and address.
		var rank = { gaming: 0, lowprio: 1 };
		keys.sort(function(a, b) {
			var x = rank[pick[a]] != null ? rank[pick[a]] : 2, y = rank[pick[b]] != null ? rank[pick[b]] : 2;
			return (x - y) || (devs[a].name || '￿').localeCompare(devs[b].name || '￿') ||
				(devs[a].ip || '').localeCompare(devs[b].ip || '', undefined, { numeric: true }) ||
				a.localeCompare(b, undefined, { numeric: true });
		}).forEach(function(m) { rows.appendChild(row(m)); });
		q.addEventListener('input', function() {
			var t = q.value.trim().toLowerCase();
			keys.forEach(function(m) { rowOf[m].hidden = !!t && rowOf[m].getAttribute('data-q').indexOf(t) < 0; });
		});
		count();
		dom.content(view.devBox, [
			E('div', { 'class': 'qos-ex-dev' }, [ E('div', { 'class': 'qos-ex-dev-bar' }, [ q, sum ]), rows ]),
			guess.length ? E('div', { 'class': 'qx-as-guess' }, [ _('Set to Gaming from their names: %s. Check them before you apply.').format(guess.join(', ')) ]) : '',
			E('div', { 'class': 'qx-sub qx-as-lead' }, _('Not listed? Add it on Setup → Devices & Ports after.')) ]);
		view.paintSteps();
	},

	handleSave:      null,
	handleSaveApply: null,
	handleReset:     null
});
