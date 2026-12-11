# SPDX-License-Identifier: GPL-3.0-or-later
#
# qos-ex-shaper: the shaper (module 3). Its files are written by the shaper's
# own `stage` verb, the code that installs them by script, so the two cannot
# drift. Version and dependencies come from QoS-Ex.sh.

include $(TOPDIR)/rules.mk

QX:=$(realpath $(CURDIR)/../..)
PKG_NAME:=qos-ex-shaper
PKG_VERSION:=$(shell sed -n 's/^VERSION="\([0-9.]*\)".*/\1/p' $(QX)/QoS-Ex.sh | head -n 1)
PKG_RELEASE:=$(or $(QX_RELEASE),1)
# The Ping Filter's own needs go with qos-ex-pf; tcpdump-mini is left out
# (full tcpdump stands in for it and the two clash).
QX_DEPS:=$(filter-out conntrack tcpdump-mini,$(shell sed -n 's/^PKG_DEPS_BACKEND="\(.*\)"$$/\1/p' $(QX)/QoS-Ex.sh))
# Outside packages go in EXTRA_DEPENDS (inside the Package define: the
# SDK's defaults empty it before): written into the package as they are,
# with no build order, so the SDK does not build them (a kmod in DEPENDS
# makes it build every kernel module).
QX_EXTRA:=$(shell echo firewall4 $(QX_DEPS) | sed 's/ / (>=0), /g; s/$$/ (>=0)/')

PKG_LICENSE:=GPL-3.0-or-later
PKG_MAINTAINER:=Ash Clarke <clarkeaj@hotmail.co.uk>

include $(INCLUDE_DIR)/package.mk

define Package/qos-ex-shaper
  SECTION:=net
  CATEGORY:=Network
  TITLE:=QoS-Ex gaming shaper (CAKE / HFSC / HTB)
  URL:=https://github.com/choppyc79/QoS-Ex
  EXTRA_DEPENDS:=$(QX_EXTRA)
  PKGARCH:=all
endef

define Package/qos-ex-shaper/description
  HFSC / HTB / CAKE shaping with a low-latency gaming class and the nft rule
  sets Simple, Advanced and Adaptive. Part of QoS-Ex.
endef

define Build/Compile
endef

define Package/qos-ex-shaper/install
	sh $(QX)/QoS-Ex.sh stage $(1)
	$(INSTALL_DIR) $(1)/etc/uci-defaults
	$(INSTALL_BIN) ./files/90-qos-ex $(1)/etc/uci-defaults/90-qos-ex
	# Back after a sysupgrade: the hook, and what the flash keeps for it.
	$(INSTALL_BIN) ./files/99-qos-ex-reinstall $(1)/etc/uci-defaults/99-qos-ex-reinstall
	$(INSTALL_DIR) $(1)/lib/upgrade/keep.d
	$(INSTALL_DATA) ./files/keep $(1)/lib/upgrade/keep.d/qos-ex
endef

# On removal (not an upgrade): QoS-Ex's names out of owut's build-list
# removals. No exit here: the SDK joins this to its own prerm steps.
define Package/qos-ex-shaper/prerm
#!/bin/sh
if [ -z "$${IPKG_INSTROOT}" ] && [ "$${PKG_UPGRADE}" != 1 ]; then
	/usr/sbin/qos-ex.sh pkg_remove >/dev/null 2>&1
fi
endef

$(eval $(call BuildPackage,qos-ex-shaper))
