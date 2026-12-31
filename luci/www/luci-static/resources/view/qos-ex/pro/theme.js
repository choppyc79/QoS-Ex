'use strict';
'require view';
'require uci';
'require ui';
'require dom';
'require view.qos-ex._helpers as h';

// QoS-Ex Pro Theme: the picker under a glance strip of the theme in use.

// A glance strip above the page: the values most often looked for, from UCI
// (as text: E() with a string is innerHTML).
function glance(items) {
	return E('div', { 'class': 'pro-glance' }, items.map(function(x) {
		return E('div', { 'class': 'pro-stat' }, [ E('div', { 'class': 'qx-label' }, [ x[0] ]), E('div', { 'class': 'pro-glance-v' }, [ x[1] ]) ]);
	}));
}

// Theme (Network > QoS-Ex > System > Theme): one look, in two themes. Here the
// theme and the Overview modules are picked; each pick is saved at once
// (no Save & Apply, the shaper is not touched) and the page restyles without a
// reload. The stylesheet reads the colour from data-qx-colour on <html>.

// The Overview cards (Pro): each can be switched off; h.MOD_MIN to h.MOD_BUDGET (by weight) stay on.
var MODS = {
	now:     [ _('Ping'), _('Your ping now, the game and server in play.') ],
	ctl:     [ _('Shaper'), _('The shaper and Ping Filter switches, restart and reload.') ],
	bloat:   [ _('Bufferbloat'), _('How much your ping rises when the line is busy.') ],
	traffic: [ _('Traffic stats'), _('Download, upload and gaming traffic, live.') ],
	radar:   [ _('Radar'), _('The game servers around your home, with a sweep.') ],
	flows:   [ _('Gaming flow'), _('The game streams running now.') ],
	servers: [ _('Best servers'), _('The lowest-ping servers the Ping Filter has seen.') ],
	queue:   [ _('Gaming queue'), _('How the line is shared between Gaming, Voice, Normal and Bulk.') ],
	lag:     [ _('Lag Monitor'), _('Game and browsing ping over the last minutes, and the latest lag spike.') ],
	devices: [ _('Top devices'), _('The busiest devices on the line right now.') ],
	speed:   [ _('Last speed test'), _('The measured line, how old the test is, and the shaped rates.') ],
	health:  [ _('Health'), _('A tick or the first thing wrong with the install.') ],
	pfact:   [ _('Ping Filter'), _('The mode, the servers allowed and held, and the devices watched.') ],
	pfpk:    [ _('Ping Filter packets'), _('Game packets accepted and dropped, all servers together.') ],
	updates: [ _('Updates'), _('Whether a newer QoS-Ex is out.') ]
};

// The themes: name, what it looks like, and the swatch (page, panel, accent).
// Same layout and styling in each; only the colours differ. The third is a
// place-holder for a theme still to come.
var COLOURS = {
	original: [ _('QoS-Ex'), _('Dark greys with the teal accent.'), '#1b1b1b', '#262626', '#2ee6c5' ],
	luci:     [ _('LuCI'), _('The same look in the LuCI theme\'s own colours, light or dark as LuCI is.'), '#f5f5f5', '#ffffff', '#1976d2' ]
};

return view.extend({
	load: function() {
		return uci.load('qos-ex').catch(function() { return null; });
	},

	render: function() {
		var view = this;
		view.busy = false;
		view.mods = E('div', { 'class': 'pro-mods' });
		view.modNote = E('div', { 'class': 'qx-sub' });
		view.cols = E('div', { 'class': 'qx-th-grid', 'style': 'grid-template-columns:repeat(auto-fit,minmax(210px,1fr))', 'role': 'radiogroup', 'aria-label': _('Theme') });
		var head = h.pageHead(_('Theme'), null, {});
		var page = E('div', { 'class': 'qos-ex-scope' }, [ head,
			glance([ [ _('In use'), COLOURS[h.colourName()][0] ] ]),
			E('div', { 'class': 'cbi-section qos-ex-card' }, [
				E('h3', { 'class': 'qos-ex-card-title' }, [ _('Theme'),
					E('span', { 'class': 'qos-ex-muted', 'style': 'font-size:12px' },
						_('Same layout and styling, different colours. Saved for every browser.')) ]),
				view.cols ]),
			E('div', { 'class': 'cbi-section qos-ex-card' }, [
				E('h3', { 'class': 'qos-ex-card-title' }, [ _('Overview modules'),
					E('span', { 'class': 'qos-ex-muted', 'style': 'font-size:12px' }, _('Pick what the Overview shows.')) ]),
				view.mods, view.modNote,
				E('div', { 'style': 'margin-top:10px' }, [
					E('button', { 'class': 'cbi-button', 'type': 'button', 'click': function() { view.resetLayout(); } }, _('Reset card layout')),
					E('span', { 'class': 'qx-sub', 'style': 'margin-left:10px' }, _('On the Overview, drag a card by the grip at its top and size it from its corner; this puts them back.')) ]) ]) ]);
		view.paintCols();
		view.paintMods();
		return page;
	},

	paintCols: function() {
		var view = this, cur = h.colourName();
		dom.content(view.cols, h.COLOURS.map(function(id) {
			var c = COLOURS[id], on = id === cur, btn;
			if (on)
				btn = E('button', { 'class': 'cbi-button cbi-button-positive qx-th-btn', 'disabled': '', 'type': 'button' }, '✓ ' + _('In use'));
			else
				btn = E('button', { 'class': 'cbi-button cbi-button-action qx-th-btn', 'type': 'button',
					'disabled': view.busy ? '' : null,
					'click': function() { view.pickCol(id); } }, _('Use this theme'));
			var sw = E('div', { 'class': 'qx-th-sk', 'aria-hidden': 'true',
				'style': 'background:' + c[2] + ';border:1px solid ' + c[4] + '55;border-radius:6px' }, [
				E('i', { 'style': 'display:block;height:14px;margin-bottom:8px;background:' + c[3] }),
				E('i', { 'style': 'display:block;height:6px;width:60%;background:' + c[4] }) ]);
			return E('div', { 'class': 'qx-th' + (on ? ' on' : ''), 'role': 'radio', 'aria-checked': on ? 'true' : 'false' }, [
				sw, E('div', { 'class': 'qx-th-name' }, c[0]), E('div', { 'class': 'qx-sub' }, c[1]), btn ]);
		}).concat([ E('div', { 'class': 'qx-th soon', 'aria-disabled': 'true' }, [
			E('div', { 'class': 'qx-th-sk', 'aria-hidden': 'true', 'style': 'border:1px dashed var(--qx-line);border-radius:6px' }),
			E('div', { 'class': 'qx-th-name' }, _('More to come')), E('div', { 'class': 'qx-sub' }, _('Another theme is on its way.')),
			E('button', { 'class': 'cbi-button qx-th-btn', 'disabled': '', 'type': 'button' }, _('Coming soon')) ]) ]));
	},

	pickCol: function(id) {
		var view = this;
		if (view.busy) return;
		view.busy = true; view.paintCols();
		return h.callUiColour(id).then(function(r) {
			if (!(r && r.ok)) throw new Error('refused');
			h.qxColour(id);
			return h.uciReload();
		}).then(function() {
			h.notifyOk(_('Theme saved'));
		}, function() {
			h.notifyErr(_('Could not save the theme'));
		}).then(function() {
			view.busy = false; view.paintCols();
		});
	},

	paintMods: function() {
		var view = this, on = h.proModules(), n = on.length;
		dom.content(view.mods, h.MODULES.map(function(m) {
			var is = on.indexOf(m) >= 0;
			// At the minimum a module cannot be switched off; at the maximum none can be added.
			var lock = view.busy || (is ? n <= h.MOD_MIN : !h.canAdd(on, m));
			return E('label', { 'class': 'pro-mod' + (is ? ' on' : '') + (lock && !view.busy ? ' lock' : '') }, [
				E('input', { 'type': 'checkbox', 'checked': is ? '' : null, 'disabled': lock ? '' : null,
					'change': function(ev) { view.pickMods(m, ev.target.checked); } }),
				E('span', { 'class': 'pro-mod-n' }, MODS[m][0] + ' \u00b7 ' + [ '', _('small'), _('mid'), _('large') ][h.modPoints(m)]),
				E('span', { 'class': 'qx-sub' }, MODS[m][1]) ]);
		}));
		dom.content(view.modNote, _('%d on (most %d), %d of %d points. Keep at least %d. Small cards are 1 point, mid 2, large 3, so the page stays about the size you chose; switch one off to add another.').format(n, h.MOD_MAX, h.modWeight(on), h.MOD_BUDGET, h.MOD_MIN));
	},

	resetLayout: function() {
		return h.callUiLayout('').then(function(r) {
			if (!(r && r.ok)) throw new Error('refused');
			return h.uciReload();
		}).then(function() {
			h.notifyOk(_('Card layout reset'));
		}, function() {
			h.notifyErr(_('Could not reset the layout'));
		});
	},

	pickMods: function(m, want) {
		var view = this;
		if (view.busy) return;
		var cur = h.proModules(), next = h.MODULES.filter(function(x) { return x === m ? want : cur.indexOf(x) >= 0; });
		if (next.length < h.MOD_MIN || (want && !h.canAdd(next.filter(function(x) { return x !== m; }), m))) return view.paintMods();
		view.busy = true; view.paintMods();
		return h.callUiModules(next.join(' ')).then(function(r) {
			if (!(r && r.ok)) throw new Error('refused');
			return h.uciReload();
		}).then(function() {
			h.notifyOk(_('Overview modules saved'));
		}, function() {
			h.notifyErr(_('Could not save the modules'));
		}).then(function() {
			view.busy = false; view.paintMods();
		});
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
