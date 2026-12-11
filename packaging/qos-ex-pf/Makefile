# SPDX-License-Identifier: GPL-3.0-or-later
#
# qos-ex-pf: the Ping Filter (module 2), written by its own `stage` verb.
# It runs as an instance of the shaper's service.

include $(TOPDIR)/rules.mk

QX:=$(realpath $(CURDIR)/../..)
PKG_NAME:=qos-ex-pf
PKG_VERSION:=$(shell sed -n 's/^VERSION="\([0-9.]*\)".*/\1/p' $(QX)/QoS-Ex-PF.sh | head -n 1)
PKG_RELEASE:=$(or $(QX_RELEASE),1)

PKG_LICENSE:=GPL-3.0-or-later
PKG_MAINTAINER:=Ash Clarke <clarkeaj@hotmail.co.uk>

include $(INCLUDE_DIR)/package.mk

# Outside packages go in EXTRA_DEPENDS (inside the Package define: the
# SDK's defaults empty it before): written into the package as they are,
# with no build order, so the SDK does not build them.
define Package/qos-ex-pf
  SECTION:=net
  CATEGORY:=Network
  TITLE:=QoS-Ex Ping Filter (game server grading and blocking)
  URL:=https://github.com/choppyc79/QoS-Ex
  DEPENDS:=+qos-ex-shaper
  EXTRA_DEPENDS:=conntrack (>=0)
  PKGARCH:=all
endef

define Package/qos-ex-pf/description
  Finds the game servers your devices play on, grades them by ping and
  distance, and can block the ones that are too far. Part of QoS-Ex.
endef

define Build/Compile
endef

define Package/qos-ex-pf/install
	sh $(QX)/QoS-Ex-PF.sh stage $(1)
endef

$(eval $(call BuildPackage,qos-ex-pf))
