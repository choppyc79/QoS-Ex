# SPDX-License-Identifier: GPL-3.0-or-later
#
# qos-ex: the whole of QoS-Ex in one name. No files of its own: it pulls in
# the three parts, each with its own version. Its version is the QoS-Ex
# release (line 1 of SHA256SUMS: release=X.Y.Z).

include $(TOPDIR)/rules.mk

QX:=$(realpath $(CURDIR)/../..)
PKG_NAME:=qos-ex
PKG_VERSION:=$(shell sed -n '1s/.* release=\([0-9.]*\).*/\1/p' $(QX)/SHA256SUMS)
PKG_RELEASE:=$(or $(QX_RELEASE),1)

PKG_LICENSE:=GPL-3.0-or-later
PKG_MAINTAINER:=Ash Clarke <clarkeaj@hotmail.co.uk>

include $(INCLUDE_DIR)/package.mk

define Package/qos-ex
  SECTION:=net
  CATEGORY:=Network
  TITLE:=QoS-Ex: gaming QoS for OpenWrt (shaper, Ping Filter, LuCI app)
  URL:=https://github.com/choppyc79/QoS-Ex
  DEPENDS:=+qos-ex-shaper +qos-ex-pf +luci-app-qos-ex
  PKGARCH:=all
endef

define Package/qos-ex/description
  Installs the QoS-Ex shaper, Ping Filter and LuCI app.
endef

define Build/Compile
endef

define Package/qos-ex/install
	$(INSTALL_DIR) $(1)/usr/share/qos-ex
	echo "$(PKG_VERSION)" > $(1)/usr/share/qos-ex/release
endef

$(eval $(call BuildPackage,qos-ex))
