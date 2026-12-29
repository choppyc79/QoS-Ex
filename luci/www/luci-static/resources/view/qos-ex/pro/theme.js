'use strict';
'require view';
'require uci';
'require ui';
'require dom';
'require view.qos-ex._helpers as h';

// QoS-Ex Pro Theme (System > Theme > QoS-Ex Pro): the default picker under a glance strip of the theme in use.

// A glance strip above the page: the values most often looked for, from UCI
// (as text: E() with a string is innerHTML).
function glance(items) {
	return E('div', { 'class': 'pro-glance' }, items.map(function(x) {
		return E('div', { 'class': 'pro-stat' }, [ E('div', { 'class': 'qx-label' }, [ x[0] ]), E('div', { 'class': 'pro-glance-v' }, [ x[1] ]) ]);
	}));
}
function onoff(v) { return /^(1|yes|on|true|enabled)$/i.test(String(v || '')) ? _('on') : _('off'); }

// Theme (Network > QoS-Ex > System > Theme): QoS-Ex has one look, Pro. Here the
// colour set and the Overview modules are picked; each pick is saved at once
// (no Save & Apply, the shaper is not touched) and the page restyles without a
// reload. The stylesheet reads the colour from data-qx-colour on <html>.

// The Overview modules (Pro): Now playing and the controls always show; these
// are the cards the user can leave out. h.MOD_MIN to h.MOD_MAX stay on.
var MODS = {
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
	updates: [ _('Updates'), _('Whether a newer QoS-Ex is out.') ]
};

// The Pro colour sets: name, what it looks like, and the swatch (page, panel, accent).
var COLOURS = {
	original: [ _('Original'), _('The QoS-Ex greys with the teal accent.'), '#1b1b1b', '#262626', '#2ee6c5' ],
	navy:     [ _('Navy'), _('Deep blue panels with the teal accent.'), '#090c11', '#0f151d', '#19d3c5' ],
	ember:    [ _('Ember'), _('Charcoal and black with an orange accent.'), '#09090a', '#151517', '#ff6a1a' ],
	violet:   [ _('Violet'), _('Dark purple panels with a violet accent.'), '#0b0914', '#14111f', '#a78bfa' ]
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
		view.cols = E('div', { 'class': 'qx-th-grid', 'style': 'grid-template-columns:repeat(auto-fit,minmax(210px,1fr))', 'role': 'radiogroup', 'aria-label': _('Colour') });
		var head = h.pageHead(_('Theme'), null, {});
		var page = E('div', { 'class': 'qos-ex-scope' }, [ head,
			glance([ [ _('In use'), 'QoS-Ex Pro' ] ]),
			E('div', { 'class': 'cbi-section qos-ex-card' }, [
				E('h3', { 'class': 'qos-ex-card-title' }, [ _('Colour'),
					E('span', { 'class': 'qos-ex-muted', 'style': 'font-size:12px' },
						_('The colours of the Pro look. Saved for every browser.')) ]),
				view.cols ]),
			E('div', { 'class': 'cbi-section qos-ex-card' }, [
				E('h3', { 'class': 'qos-ex-card-title' }, [ _('Overview modules'),
					E('span', { 'class': 'qos-ex-muted', 'style': 'font-size:12px' }, _('Pick what the Overview shows.')) ]),
				view.mods, view.modNote ]) ]);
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
					'click': function() { view.pickCol(id); } }, _('Use this colour'));
			var sw = E('div', { 'class': 'qx-th-sk', 'aria-hidden': 'true',
				'style': 'background:' + c[2] + ';border:1px solid ' + c[4] + '55;border-radius:2px' }, [
				E('i', { 'style': 'display:block;height:14px;margin-bottom:8px;background:' + c[3] }),
				E('i', { 'style': 'display:block;height:6px;width:60%;background:' + c[4] }) ]);
			return E('div', { 'class': 'qx-th' + (on ? ' on' : ''), 'role': 'radio', 'aria-checked': on ? 'true' : 'false' }, [
				sw, E('div', { 'class': 'qx-th-name' }, c[0]), E('div', { 'class': 'qx-sub' }, c[1]), btn ]);
		}));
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
			h.notifyOk(_('Colour saved'));
		}, function() {
			h.notifyErr(_('Could not save the colour'));
		}).then(function() {
			view.busy = false; view.paintCols();
		});
	},

	paintMods: function() {
		var view = this, on = h.proModules(), n = on.length;
		dom.content(view.mods, h.MODULES.map(function(m) {
			var is = on.indexOf(m) >= 0;
			// At the minimum a module cannot be switched off; at the maximum none can be added.
			var lock = view.busy || (is ? n <= h.MOD_MIN : h.modWeight(on) + (m === 'radar' ? 3 : 1) > h.MOD_BUDGET);
			return E('label', { 'class': 'pro-mod' + (is ? ' on' : '') + (lock && !view.busy ? ' lock' : '') }, [
				E('input', { 'type': 'checkbox', 'checked': is ? '' : null, 'disabled': lock ? '' : null,
					'change': function(ev) { view.pickMods(m, ev.target.checked); } }),
				E('span', { 'class': 'pro-mod-n' }, MODS[m][0]),
				E('span', { 'class': 'qx-sub' }, MODS[m][1]) ]);
		}));
		dom.content(view.modNote, _('%d of %d on. Keep at least %d. The Radar counts as three, so the page stays about one screen; switch one off to add another.').format(n, h.MODULES.length, h.MOD_MIN));
	},

	pickMods: function(m, want) {
		var view = this;
		if (view.busy) return;
		var cur = h.proModules(), next = h.MODULES.filter(function(x) { return x === m ? want : cur.indexOf(x) >= 0; });
		if (next.length < h.MOD_MIN || h.modWeight(next) > h.MOD_BUDGET) return view.paintMods();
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
