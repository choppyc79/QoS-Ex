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
function lookName(t) { return ({ 'default': 'QoS-Ex', pro: 'QoS-Ex Pro', luci: 'LuCI' })[t] || t; }

// Theme (Network > QoS-Ex > System > Theme): the look of the QoS-Ex pages.
// A pick is saved at once (ui_theme: qos-ex.settings.theme, no Save & Apply,
// the shaper is not touched) and the page restyles without a reload. The
// stylesheet reads it from data-qx-theme on <html> (h.qxLook).
//   default  QoS-Ex     the look the app has always had; follows LuCI's theme
//   pro      QoS-Ex Pro a dark gaming look (qos-ex.css, THEMES)
//   luci     LuCI Theme the plain LuCI look: stock cards, tables and bars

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

var THEMES = [
	{ id: 'default', name: _('QoS-Ex'), tag: _('Default'),
	  text: _('The look QoS-Ex has always had. Soft cards and a teal accent, light or dark with the LuCI theme.') },
	{ id: 'pro', name: _('QoS-Ex Pro'), tag: '',
	  text: _('A dark gaming look. Neon accents, square corners, a glowing ping and a lit banner in a match.') },
	{ id: 'luci', name: _('LuCI Theme'), tag: '',
	  text: _('The plain LuCI look, as a stock package would have it. Flat cards, plain tables and bars, no accent colours.') }
];

return view.extend({
	load: function() {
		return uci.load('qos-ex').catch(function() { return null; });
	},

	render: function() {
		var view = this;
		view.busy = false;
		view.mods = E('div', { 'class': 'pro-mods' });
		view.modNote = E('div', { 'class': 'qx-sub' });
		view.grid = E('div', { 'class': 'qx-th-grid', 'role': 'radiogroup', 'aria-label': _('Theme') });
		view.inUse = E('span', {}, [ lookName(h.themeName()) ]);
		var head = h.pageHead(_('Theme'), null, {});
		var page = E('div', { 'class': 'qos-ex-scope' }, [ head,
			glance([ [ _('In use'), view.inUse ] ]),
			E('div', { 'class': 'cbi-section qos-ex-card' }, [
				E('h3', { 'class': 'qos-ex-card-title' }, [ _('Theme'),
					E('span', { 'class': 'qos-ex-muted', 'style': 'font-size:12px' },
						_('Applies to every QoS-Ex page, for every browser.')) ]),
				view.grid ]),
			E('div', { 'class': 'cbi-section qos-ex-card' }, [
				E('h3', { 'class': 'qos-ex-card-title' }, [ _('Overview modules'),
					E('span', { 'class': 'qos-ex-muted', 'style': 'font-size:12px' }, _('Pick what the Overview shows.')) ]),
				view.mods, view.modNote ]) ]);
		view.paint();
		view.paintMods();
		return page;
	},

	// A small sketch of each look, drawn in CSS so it needs no image.
	sketch: function(id) {
		return E('div', { 'class': 'qx-th-sk qx-th-sk-' + id, 'aria-hidden': 'true' }, [
			E('i', { 'class': 'qx-th-l' }), E('b', { 'class': 'qx-th-n' }, '12'),
			E('u', { 'class': 'qx-th-m' }, [ E('s') ]),
			E('span', { 'class': 'qx-th-p' }, [ E('i'), E('i') ]) ]);
	},

	paint: function() {
		var view = this, cur = h.themeName();
		if (view.inUse) view.inUse.textContent = lookName(cur);
		dom.content(view.grid, THEMES.map(function(t) {
			var on = t.id === cur, btn;
			if (t.soon)
				btn = E('button', { 'class': 'cbi-button qx-th-btn', 'disabled': '', 'type': 'button' }, _('Coming soon'));
			else if (on)
				btn = E('button', { 'class': 'cbi-button cbi-button-positive qx-th-btn', 'disabled': '', 'type': 'button' }, '✓ ' + _('In use'));
			else
				btn = E('button', { 'class': 'cbi-button cbi-button-action qx-th-btn', 'type': 'button',
					'disabled': view.busy ? '' : null,
					'click': function() { view.pick(t.id); } }, _('Use this theme'));
			return E('div', { 'class': 'qx-th' + (on ? ' on' : '') + (t.soon ? ' soon' : ''), 'role': 'radio',
				'aria-checked': on ? 'true' : 'false', 'aria-disabled': t.soon ? 'true' : null }, [
				view.sketch(t.id),
				E('div', { 'class': 'qx-th-name' }, [ t.name,
					t.tag ? E('span', { 'class': 'qx-th-tag' }, t.tag) : '' ]),
				E('div', { 'class': 'qx-sub' }, t.text),
				btn ]);
		}));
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

	pick: function(id) {
		var view = this;
		if (view.busy) return;
		view.busy = true; view.paint();
		return h.callUiTheme(id).then(function(r) {
			if (!(r && r.ok)) throw new Error('refused');
			h.qxLook(id);
			return h.uciReload();
		}).then(function() {
			// Light or dark (data-qx-dark) is read from the page's colours:
			// read again under the new look, not left from the old one.
			h.qxTheme();
			h.notifyOk(_('Theme saved'));
		}, function() {
			h.notifyErr(_('Could not save the theme'));
		}).then(function() {
			view.busy = false; view.paint();
		});
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
