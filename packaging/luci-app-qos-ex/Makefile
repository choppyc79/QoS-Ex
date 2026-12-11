# SPDX-License-Identifier: GPL-3.0-or-later
#
# luci-app-qos-ex: the LuCI app (module 1), written by its installer's own
# `stage` verb: the same token-named views, menu, ACL, rpcd shim, CSS, Status
# tile and the pinned Leaflet map library (downloaded at build when
# QX_LEAFLET does not name a folder that holds it).

include $(TOPDIR)/rules.mk

QX:=$(realpath $(CURDIR)/../..)
PKG_NAME:=luci-app-qos-ex
PKG_VERSION:=$(shell sed -n 's/^VERSION="\([0-9.]*\)".*/\1/p' $(QX)/QoS-Ex-luci-app.sh | head -n 1)
PKG_RELEASE:=$(or $(QX_RELEASE),1)

PKG_LICENSE:=GPL-3.0-or-later BSD-2-Clause
PKG_MAINTAINER:=Ash Clarke <clarkeaj@hotmail.co.uk>

include $(INCLUDE_DIR)/package.mk

# Outside packages go in EXTRA_DEPENDS (inside the Package define: the
# SDK's defaults empty it before): written into the package as they are,
# with no build order, so the SDK does not build them.
define Package/luci-app-qos-ex
  SECTION:=luci
  CATEGORY:=LuCI
  SUBMENU:=3. Applications
  TITLE:=LuCI app for QoS-Ex
  URL:=https://github.com/choppyc79/QoS-Ex
  DEPENDS:=+qos-ex-shaper
  EXTRA_DEPENDS:=luci-base (>=0), rpcd (>=0)
  PKGARCH:=all
endef

define Package/luci-app-qos-ex/description
  Network > QoS-Ex: Auto Setup, live stats, the Ping Filter's dashboard and
  map, setup and maintenance. Part of QoS-Ex.
endef

define Build/Compile
endef

define Package/luci-app-qos-ex/install
	sh $(QX)/QoS-Ex-luci-app.sh stage $(1) $(QX_LEAFLET)
endef

# The app's menu and rpcd methods are new to LuCI: drop its caches and
# reload rpcd (a reload, not a restart, keeps in-flight requests).
define Package/luci-app-qos-ex/postinst
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] && exit 0
rm -rf /tmp/luci-indexcache* /tmp/luci-modulecache* 2>/dev/null
[ -x /etc/init.d/rpcd ] && /etc/init.d/rpcd reload >/dev/null 2>&1
exit 0
endef

$(eval $(call BuildPackage,luci-app-qos-ex))
