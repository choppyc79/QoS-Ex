'use strict';
// QoS-Ex Pro Logs: the Logs page; each log
// card also counts its error and warning lines in the title.
'require view';
'require uci';
'require ui';
'require dom';
'require view.qos-ex._helpers as h';

// Logs (Network > QoS-Ex > System > Logs): the last nft load error of each
// ruleset, then the QoS-Ex log (/var/log/qos-ex.log: shaper and updates),
// the Ping Filter log (/var/log/qos-ex-pf-daemon.log) and the last update's
// output (/var/log/qos-ex-update.log; Maintenance shows only its progress).
// Kept live on the poll; Clear logs empties them all and removes the nft
// error files.

// Line counts on offer. The tail happens in the shim (logdump caps at 2000),
// so a bigger pick only costs what it shows.
var SIZES = [ 50, 200, 1000 ];
// Up to this many lines a log, the three logs come in one call.
var BULK = 200;

function noErr(t) { return !t || /^\((no recent|no output|log empty)/.test(t) || /^\s*$/.test(t) || /not installed/i.test(t); }

return view.extend({
	// The config is for h.pageHead's check of the menu this browser tab
	// kept; the page opens without it.
	load: function() {
		this.n = { shaper: SIZES[0], pf: SIZES[0], update: SIZES[0] };
		return Promise.all([
			this.fetch(),
			uci.load('qos-ex').catch(function() { return null; })
		]);
	},

	// The three logs and both nft errors: { shaper, pf, update, nft, pfnft },
	// each a reply or nothing. One call brings them (a poll made five); a
	// log shown at more than BULK lines comes by its own call, so that one
	// reply stays far under what a ubus message may hold.
	fetch: function() {
		var n = this.n;
		function few(s) { return n[s] > BULK ? 0 : n[s]; }
		function own(s) { return n[s] > BULK ? h.rpcSafe(h.callLogdump(n[s], s)) : null; }
		return Promise.all([
			h.rpcSafe(h.callLogs(few('shaper'), few('pf'), few('update')), {}),
			own('shaper'), own('pf'), own('update')
		]).then(function(r) {
			var a = r[0] || {};
			return { shaper: r[1] || a.shaper, pf: r[2] || a.pf, update: r[3] || a.update, nft: a.nft, pfnft: a.pfnft };
		});
	},

	render: function(loaded) {
		var view = this, first = loaded[0] || {};
		// Detached-at-first-paint refs; later writes re-resolve by id (an SPA
		// re-render detaches the first tree).
		view.el = {};

		// One log card: title with a line-count picker, the text, and the
		// scroll position kept across refreshes unless it sat at the bottom.
		function logCard(src, title, sub) {
			var pre = E('pre', { 'class': 'qos-ex-pre pro-logpre', 'tabindex': '0', 'id': 'qos-ex-log-' + src,
				'style': 'overflow:auto;margin:0' }, '');
			view.el['qos-ex-log-' + src] = pre;
			var sel = E('select', { 'class': 'cbi-input-select', 'style': 'width:auto', 'aria-label': _('Lines shown: %s').format(title),
				'change': function(ev) {
					view.n[src] = parseInt(ev.target.value, 10) || SIZES[0];
					return view.pull(src);
				} }, SIZES.map(function(n) {
					return E('option', { 'value': String(n) }, _('Last %d lines').format(n));
				}));
			return E('div', { 'class': 'cbi-section qos-ex-card' }, [
				E('h3', { 'class': 'qos-ex-card-title' }, [ title,
					E('span', { 'class': 'qos-ex-muted', 'style': 'font-size:12px' }, sub),
					(view.el['qos-ex-logcount-' + src] = E('span', { 'class': 'pro-logcount', 'id': 'qos-ex-logcount-' + src })),
					E('span', { 'class': 'qos-ex-tools' }, sel) ]),
				pre
			]);
		}

		var errBox = view.el['qos-ex-log-errs'] = E('div', { 'id': 'qos-ex-log-errs' });
		// Refresh and Clear logs at the right of System's tab row.
		var head = h.pageHead(_('Logs'), null, { tabctl: [ 'system', 'logs', E('span', { 'class': 'qx-pfctl' }, [
				E('button', { 'class': 'cbi-button cbi-button-action qx-mini',
					'click': ui.createHandlerFn(view, function() { return view.poll(); }) }, _('Refresh')),
				E('button', { 'disabled': h.ro() || null, 'class': 'cbi-button cbi-button-remove qx-mini',
					'click': ui.createHandlerFn(view, function() {
						if (!confirm(_('Empty all QoS-Ex logs and the nft error files?'))) return;
						return h.callAction('clear_log').then(function(r) {
							(r && r.ok) ? h.notifyOk(_('Logs cleared')) : h.notifyErr(_('Clear logs failed'));
							return view.poll();
						}).catch(function(e) { h.notifyErr(_('Clear logs failed') + ' (' + ((e && e.message) || e) + ')'); });
					}) }, _('Clear logs')) ]) ] });

		// Level filter, for all three logs: everything, only errors, or errors
		// and warnings. The counts in each title stay those of the whole log.
		view.lvl = view.lvl || 'all';
		var chips = E('div', { 'class': 'qos-ex-chips pro-lvl' }, [ [ 'all', _('All lines') ], [ 'warn', _('Warnings and errors') ], [ 'err', _('Errors only') ] ].map(function(c) {
			return E('span', { 'role': 'button', 'tabindex': '0', 'aria-pressed': view.lvl === c[0] ? 'true' : 'false',
				'class': 'qos-ex-chip qos-ex-chip-btn qx-key' + (view.lvl === c[0] ? ' on' : ' dim'), 'data-lv': c[0],
				'click': function() {
					view.lvl = c[0];
					Array.prototype.forEach.call(chips.children, function(x) {
						var on = x.getAttribute('data-lv') === view.lvl;
						x.className = 'qos-ex-chip qos-ex-chip-btn qx-key' + (on ? ' on' : ' dim');
						x.setAttribute('aria-pressed', on ? 'true' : 'false');
					});
					[ 'shaper', 'pf', 'update' ].forEach(function(k) {
						var pre = view.el['qos-ex-log-' + k]; if (pre) pre.__qxTxt = null;
						if (view.last && view.last[k]) view.put(k, view.last[k]);
					});
				} }, c[1]);
		}));
		var page = E('div', { 'class': 'qos-ex-scope pro-console' }, [ head, chips, errBox,
			logCard('shaper', _('QoS-Ex log'), '/var/log/qos-ex.log · ' + _('shaper')),
			logCard('pf', _('Ping Filter log'), '/var/log/qos-ex-pf-daemon.log · ' + _('daemon + actions')),
			logCard('update', _('Update log'), '/var/log/qos-ex-update.log · ' + _('the last update'))
		]);
		view.put('shaper', first.shaper);
		view.put('pf', first.pf);
		view.put('update', first.update);
		view.errs(first.nft, first.pfnft);
		h.pollWhile(head, function() { return view.poll(); });
		return page;
	},

	// Write one log, following the tail only when the reader is already at
	// the bottom (or has not scrolled), so reading back up is not yanked.
	put: function(src, r) {
		var pre = document.getElementById('qos-ex-log-' + src) || this.el['qos-ex-log-' + src];
		if (!pre || !r || r._err) return;
		var atEnd = !pre._qxSeen || pre.scrollTop + pre.clientHeight >= pre.scrollHeight - 8;
		pre._qxSeen = true;
		(this.last = this.last || {})[src] = r;
		var t = r.output || _('(log empty)');
		var lv = this.lvl || 'all', isE = function(l) { return /\[ERR|\bERROR\b|\bFAILED\b/.test(l); }, isW = function(l) { return /\[WARN|\bwarn(ing)?\b/i.test(l); };
		var whole = t;
		if (lv !== 'all') t = t.split('\n').filter(function(l) { return isE(l) || (lv === 'warn' && isW(l)); }).join('\n') || _('(no matching lines)');
		// The counts are of the whole log, whatever the filter shows: they
		// are updated before the early return on an unchanged view.
		var cn = document.getElementById('qos-ex-logcount-' + src) || this.el['qos-ex-logcount-' + src];
		var ne = 0, nw = 0;
		if (cn) whole.split('\n').forEach(function(l) { if (/\[ERR|\bERROR\b|\bFAILED\b/.test(l)) ne++; else if (/\[WARN|\bwarn(ing)?\b/i.test(l)) nw++; });
		if (cn && cn.__qxK !== ne + '/' + nw) {
			cn.__qxK = ne + '/' + nw;
			dom.content(cn, [ E('span', { 'class': 'label pf-pill ' + (ne ? 'off' : 'on') }, ne + ' ' + _('errors')),
				' ', E('span', { 'class': 'label pf-pill' + (nw ? ' off' : '') }, nw + ' ' + _('warnings')) ]);
		}
		if (pre.__qxTxt === t) return;
		pre.__qxTxt = t;
		// [ERR ] lines in red, [WARN] in amber; the rest as they are.
		dom.content(pre, t.split('\n').map(function(l, i, a) {
			var c = /\[ERR|\bERROR\b|\bFAILED\b/.test(l) ? 'qx-log-err' : /\[WARN|\bwarn(ing)?\b/i.test(l) ? 'qx-log-warn' : null;
			l += (i < a.length - 1) ? '\n' : '';
			return c ? E('span', { 'class': c }, [ l ]) : l;
		}));
		if (atEnd) pre.scrollTop = pre.scrollHeight;
	},

	// nft load errors: a red card per ruleset that has one, else one quiet
	// line saying there are none.
	errs: function(q, p) {
		var box = document.getElementById('qos-ex-log-errs') || this.el['qos-ex-log-errs'];
		if (!box || (!q && !p)) return;
		var qt = (q && !q._err) ? String(q.output || '') : '';
		var pt = (p && !p._err && !p.error) ? String(p.output || '') : '';
		var list = [];
		if (!noErr(qt)) list.push([ _('Shaper — last nft load error'), '/var/run/qos-ex-nft.err', qt ]);
		if (!noErr(pt)) list.push([ _('Ping Filter — last nft error'), '/var/run/qos-ex-pingfilter-nft.err', pt ]);
		var sig = JSON.stringify(list);
		if (box.__qosExSig === sig) return;
		box.__qosExSig = sig;
		dom.content(box, list.length ? list.map(function(e) {
			return E('div', { 'class': 'cbi-section qos-ex-card qos-ex-card-err' }, [
				E('h3', { 'class': 'qos-ex-card-title' }, [ e[0],
					E('span', { 'class': 'qos-ex-muted', 'style': 'font-size:12px' }, e[1]) ]),
				E('pre', { 'class': 'qos-ex-pre qos-ex-pre-err', 'tabindex': '0', 'style': 'max-height:30vh;overflow:auto;margin:0' }, [ e[2] ])
			]);
		}) : E('div', { 'class': 'cbi-section qos-ex-card' }, [
			E('h3', { 'class': 'qos-ex-card-title' }, _('nft load errors')),
			E('div', { 'class': 'qos-ex-ok' }, '✔ ' + _('none — both rulesets loaded cleanly'))
		]));
	},

	pull: function(src) {
		var view = this;
		return h.rpcSafe(h.callLogdump(view.n[src], src)).then(function(r) { view.put(src, r); });
	},

	poll: function() {
		var view = this;
		return view.fetch().then(function(d) {
			view.put('shaper', d.shaper);
			view.put('pf', d.pf);
			view.put('update', d.update);
			view.errs(d.nft, d.pfnft);
		});
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
