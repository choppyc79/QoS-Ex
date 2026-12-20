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

// Theme (Network > QoS-Ex > System > Theme): the look of the QoS-Ex pages.
// A pick is saved at once (ui_theme: qos-ex.settings.theme, no Save & Apply,
// the shaper is not touched) and the page restyles without a reload. The
// stylesheet reads it from data-qx-theme on <html> (h.qxLook).
//   default  QoS-Ex     the look the app has always had; follows LuCI's theme
//   pro      QoS-Ex Pro a dark gaming look (qos-ex.css, THEMES)
//   luci     LuCI Theme the plain LuCI look: stock cards, tables and bars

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
		view.grid = E('div', { 'class': 'qx-th-grid', 'role': 'radiogroup', 'aria-label': _('Theme') });
		var head = h.pageHead(_('Theme'), null, {});
		var page = E('div', { 'class': 'qos-ex-scope' }, [ head,
			glance([ [ _('In use'), ({ 'default': 'QoS-Ex', pro: 'QoS-Ex Pro', luci: 'LuCI' })[h.themeName()] || h.themeName() ] ]),
			E('div', { 'class': 'cbi-section qos-ex-card' }, [
				E('h3', { 'class': 'qos-ex-card-title' }, [ _('Theme'),
					E('span', { 'class': 'qos-ex-muted', 'style': 'font-size:12px' },
						_('Applies to every QoS-Ex page, for every browser.')) ]),
				view.grid ]) ]);
		view.paint();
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

	pick: function(id) {
		var view = this;
		if (view.busy) return;
		view.busy = true; view.paint();
		return h.callUiTheme(id).then(function(r) {
			if (!(r && r.ok)) throw new Error('refused');
			h.qxLook(id);
			return h.uciReload();
		}).then(function() {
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
