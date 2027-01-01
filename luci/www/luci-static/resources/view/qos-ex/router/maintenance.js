'use strict';
'require view';
'require view.qos-ex._helpers as h';

// Menu entry for maintenance: opens the Pro page (h.routeView).
return view.extend({
	__init__: function() { return h.routeView('pro.maintenance'); }
});
