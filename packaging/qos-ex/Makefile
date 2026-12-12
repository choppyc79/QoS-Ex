# SPDX-License-Identifier: GPL-3.0-or-later
#
# qos-ex: the whole of QoS-Ex in one package: the shaper (module 3), the
# Ping Filter (module 2) and the LuCI app (module 1), each written by its
# own script's `stage` verb (the code that installs them by script, so the
# two cannot drift). The modules keep their versions in their scripts; the
# package's version is the QoS-Ex release (line 1 of SHA256SUMS).
#
# The service file (/etc/init.d/qos-ex) is NOT one of its files: OpenWrt's
# postinst would restart the service after every upgrade. The package's
# setup step writes it and restarts only the part that changed
# (pkg_setup in lib/install.sh).

include $(TOPDIR)/rules.mk

QX:=$(realpath $(CURDIR)/../..)
PKG_NAME:=qos-ex
PKG_VERSION:=$(shell sed -n '1s/.* release=\([0-9.]*\).*/\1/p' $(QX)/SHA256SUMS)
PKG_RELEASE:=$(or $(QX_RELEASE),1)
# The shaper's and the Ping Filter's needs, from QoS-Ex.sh; tcpdump-mini is
# left out (full tcpdump stands in for it and the two clash).
QX_DEPS:=$(filter-out tcpdump-mini,$(shell sed -n 's/^PKG_DEPS_BACKEND="\(.*\)"$$/\1/p' $(QX)/QoS-Ex.sh))
# Outside packages go in EXTRA_DEPENDS (inside the Package define: the
# SDK's defaults empty it before): written into the package as they are,
# with no build order, so the SDK does not build them (a kmod in DEPENDS
# makes it build every kernel module).
QX_EXTRA:=$(shell echo firewall4 luci-base rpcd $(QX_DEPS) | sed 's/ / (>=0), /g; s/$$/ (>=0)/')

PKG_LICENSE:=GPL-3.0-or-later BSD-2-Clause
PKG_MAINTAINER:=Ash Clarke <clarkeaj@hotmail.co.uk>

include $(INCLUDE_DIR)/package.mk

define Package/qos-ex
  SECTION:=net
  CATEGORY:=Network
  TITLE:=QoS-Ex: gaming QoS for OpenWrt (shaper, Ping Filter, LuCI app)
  URL:=https://github.com/choppyc79/QoS-Ex
  EXTRA_DEPENDS:=$(QX_EXTRA)
  PKGARCH:=all
endef

define Package/qos-ex/description
  Gaming QoS: CAKE / HFSC / HTB shaping with a low-latency gaming class,
  the Ping Filter (grades game servers by ping and distance, can block the
  far ones) and the LuCI app (Network > QoS-Ex).
endef

define Build/Compile
endef

define Package/qos-ex/install
	sh $(QX)/QoS-Ex.sh stage $(1)
	rm -f $(1)/etc/init.d/qos-ex
	rmdir $(1)/etc/init.d
	sh $(QX)/QoS-Ex-PF.sh stage $(1)
	sh $(QX)/QoS-Ex-luci-app.sh stage $(1) $(QX_LEAFLET)
	$(INSTALL_DIR) $(1)/usr/share/qos-ex
	echo "$(PKG_VERSION)" > $(1)/usr/share/qos-ex/release
	$(INSTALL_DIR) $(1)/etc/uci-defaults
	$(INSTALL_BIN) ./files/90-qos-ex $(1)/etc/uci-defaults/90-qos-ex
	# Back after a sysupgrade: the hook, and what the flash keeps for it.
	$(INSTALL_BIN) ./files/99-qos-ex-reinstall $(1)/etc/uci-defaults/99-qos-ex-reinstall
	$(INSTALL_DIR) $(1)/lib/upgrade/keep.d
	$(INSTALL_DATA) ./files/keep $(1)/lib/upgrade/keep.d/qos-ex
endef

# On removal (not an upgrade): the service stopped and taken out, QoS-Ex
# out of owut's list. No exit here: the SDK joins this to its own prerm.
# Never fails: opkg keeps a package whose prerm fails, and Uninstall QoS-Ex
# (qos-ex.sh uninstall) removes the script before it removes the package.
define Package/qos-ex/prerm
#!/bin/sh
if [ -z "$${IPKG_INSTROOT}" ] && [ "$${PKG_UPGRADE}" != 1 ] && [ -x /usr/sbin/qos-ex.sh ]; then
	/usr/sbin/qos-ex.sh pkg_remove >/dev/null 2>&1 || :
fi
endef

$(eval $(call BuildPackage,qos-ex))
