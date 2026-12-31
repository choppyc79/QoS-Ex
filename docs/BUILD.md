# QoS-Ex — Build It Into Your Own Firmware

For people who build their own OpenWrt images (24.10 or newer) and want
QoS-Ex already in them. If you just want it on a running router, use the
one-line installer in [SETUP.md](SETUP.md) instead.

QoS-Ex is one package, `qos-ex`, from its own signed feed:

| OpenWrt | Package manager | Feed |
|---|---|---|
| 25.12 | apk | `https://choppyc79.github.io/QoS-Ex/main/apk/packages.adb` |
| 24.10 | opkg | `https://choppyc79.github.io/QoS-Ex/main/opkg` |

The keys: `https://choppyc79.github.io/QoS-Ex/keys/qos-ex-apk.pem` (apk) and
`https://choppyc79.github.io/QoS-Ex/keys/qos-ex-usign.pub` (opkg). They are
also in this repo's `keys/` folder.

---

## Image Builder

Add the feed and its key to the Image Builder, then name the package.

**25.12 (apk)**

```sh
cd /path/to/imagebuilder
echo https://choppyc79.github.io/QoS-Ex/main/apk/packages.adb >> repositories
wget -O keys/qos-ex.pem https://choppyc79.github.io/QoS-Ex/keys/qos-ex-apk.pem
make image PROFILE=<your-device> PACKAGES="qos-ex tcpdump-mini"
```

**24.10 (opkg)**: the feed line goes above the `src imagebuilder` line, and
the key's file name is its key id:

```sh
cd /path/to/imagebuilder
sed -i '/^src imagebuilder/i src/gz qos_ex https://choppyc79.github.io/QoS-Ex/main/opkg' repositories.conf
wget -O keys/567b40a06460019d https://choppyc79.github.io/QoS-Ex/keys/qos-ex-usign.pub
make image PROFILE=<your-device> PACKAGES="qos-ex tcpdump-mini"
```

Everything QoS-Ex needs comes in with it, except a tcpdump: name
`tcpdump-mini` (or full `tcpdump`) yourself, as above. Without one the Ping
Filter grades servers without jitter readings. `make info` lists the
`PROFILE` names.

**Your own source tree or SDK**: `packaging/qos-ex` in this repo is the
package's Makefile. It reads the scripts and `SHA256SUMS` from the repo
around it, so it needs the whole repo: add the repo as a feed
(`src-git qos_ex https://github.com/choppyc79/QoS-Ex.git;main`) or link
`packaging/qos-ex` from a checkout into the tree's `package/` folder; a copy
of the folder alone does not build. `packaging/build.sh <sdk dir> <out dir>`
builds it with an unpacked SDK, as the feed itself is built.

---

## Shipping your own settings

To have the image come up already configured, add your own
`/etc/config/qos-ex` with the Image Builder's `FILES=` directory
(`files/etc/config/qos-ex`). QoS-Ex keeps an existing config, adds options
that are missing and brings one from an older QoS-Ex up to date. An empty
`option wan` in `settings` is set to the device the default route uses.

The quickest way to get that file is to set QoS-Ex up on one router and copy
its `/etc/config/qos-ex`. The options are listed in
[SETUP.md](SETUP.md#9-settings-reference).

Set `option enabled '1'` in the `settings` section only if the WAN interface
and line speeds in the file are right for the router the image is for.

---

## After it is installed

- QoS-Ex comes up **switched off**. Set it up as in
  [SETUP.md](SETUP.md#3-first-setup): Auto Setup, or by hand.
- **Updates**: an image has the package but not QoS-Ex's feed on the router.
  Run the one-line installer from [SETUP.md](SETUP.md) once: it adds the
  feed and from then on **System → Maintenance → Update now** works as on
  any other router.
- **Removing it**: **System → Maintenance → Uninstall QoS-Ex**. Built into
  the image, QoS-Ex comes back after a factory reset.

---

## Working on the web app

The LuCI app's source is one file per view under `luci/`; see
[luci/README.md](../luci/README.md) for how it is packed and released.

---

## Signing the update manifest

`SHA256SUMS` says which files an update may install, but it comes from the
same GitHub branch as the files. A signature (`SHA256SUMS.sig`, made with the
feed's usign key) lets a router tell the real manifest from a swapped one.

- Release: `sh tools/mkluci.sh && sh tools/mkmanifest.sh`, then
  `sh tools/signmanifest.sh sign <secret key file>`, and commit
  `SHA256SUMS.sig` with `SHA256SUMS`. Any later change to `SHA256SUMS` needs
  signing again, or routers that check will refuse the update.
- Router: it checks only when `/etc/qos-ex/usign.pub` exists (the contents of
  `keys/qos-ex-usign.pub`) and `usign` is installed. Without the key file
  nothing changes. With it, an update whose manifest has no signature, or a
  wrong one, stops before anything is installed.
- Nothing installs the key file yet. Put it on a router by hand only when
  every manifest on its branch is signed.

## Tested with

The Image Builders of OpenWrt **24.10.8** and **25.12.5** (x86/64), with
QoS-Ex's feed as it was before 2.0.0 was released: both images built, with QoS-Ex and
its needs in them; QoS-Ex's first-boot step run in each image's root
filesystem wrote its service, enabled it and left QoS-Ex switched off.

Not tested: flashing such an image onto a router.
