'use strict';
'require view';
'require view.qos-ex._helpers as h';

// Router for lagmonitor: opens the page of the saved theme (h.routeView).
// One page for every theme; qos-ex.css restyles it.
return view.extend({
	__init__: function() { return h.routeView('lagmonitor'); }
});
