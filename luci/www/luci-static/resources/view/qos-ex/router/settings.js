'use strict';
'require view';
'require view.qos-ex._helpers as h';

// Router for settings: opens the page of the saved theme (h.routeView).
// QoS-Ex (default) is pingfilter.settings, unchanged. The QoS-Ex Pro page goes
// in here, as its name under view/qos-ex/pro/, when it is built.
return view.extend({
	__init__: function() { return h.routeView('pingfilter.settings', 'settings'); }
});
