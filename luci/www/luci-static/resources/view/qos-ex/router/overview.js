'use strict';
'require view';
'require view.qos-ex._helpers as h';

// Router for overview: opens the page of the saved theme (h.routeView).
// QoS-Ex (default) is overview, unchanged. The QoS-Ex Pro page goes
// in here, as its name under view/qos-ex/pro/, when it is built.
return view.extend({
	__init__: function() { return h.routeView('overview', 'overview', 'overview'); }
});
