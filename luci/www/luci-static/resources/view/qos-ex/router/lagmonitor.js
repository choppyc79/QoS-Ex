'use strict';
'require view';
'require view.qos-ex._helpers as h';

// Menu entry for lagmonitor: opens the shared page (h.routeView); it has no Pro page.
return view.extend({
	__init__: function() { return h.routeView('lagmonitor'); }
});
