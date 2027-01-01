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

The `feeds` workflow builds and publishes the feeds on every push to `main`
or `dev`, so each branch has its own, laid out as
`<branch>/apk/packages.adb` and `<branch>/opkg` (the `Packages` index), with
the keys under `keys/`. `main` is the release feed and what the lines here
use; `dev` is the branch work lands on first. The apk package is built with
the OpenWrt 25.12 SDK and the opkg one with the 24.10 SDK, each pinned in the
workflow by its sha256; the package is architecture-independent, so one build
serves every router. The package version is the release number on the first
line of `SHA256SUMS`, and its `-r` number is the branch's commit count
doubled (plus one on `dev`), so every build is newer than the one before.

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

**Building it yourself**, as the workflow does (25.12 SDK for an `.apk`,
24.10 SDK for an `.ipk`):

```sh
sh packaging/getsdk.sh 25.12.5 ~/sdk-dl ~/sdk      # fetch and check the SDK
sh packaging/build.sh ~/sdk out [build number]     # the package, in out/
```

`getsdk.sh` checks the SDK against the release's `sha256sums` (a fourth
argument pins the sum). `build.sh` writes the package and `modules.txt` (the
three modules' versions) to `out/`; it downloads Leaflet 1.9.4 unless
`QX_LEAFLET` points at a folder holding `leaflet.js` and `leaflet.css`. The
feed is indexed and signed afterwards with `packaging/index.sh`, which
needs the feed's secret keys: build for your own image without it.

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

## The manifest and the LuCI tarball

`SHA256SUMS` is the release manifest the installer and Update now read: a
`#v` line with the release and the three modules' versions, then a checksum
for `QoS-Ex.sh`, `lib/install.sh`, `QoS-Ex-PF.sh`, `QoS-Ex-luci-app.sh`,
`QoS-Ex-install.sh`, `qos-ex-check.sh` and `qos-ex-luci.tar.gz`. It and the
tarball are generated; never edit them by hand.

- After a change under `luci/usr` or `luci/www`, run `sh tools/mkluci.sh`: it
  repacks `qos-ex-luci.tar.gz` and stamps its sum into `QoS-Ex-luci-app.sh`.
- After a change to any listed file, run `sh tools/mkmanifest.sh`, last. It
  writes nothing for a script with CR bytes or a syntax error, a missing
  version, or a tarball that does not match `luci/`. `sh tools/mkmanifest.sh
  X.Y.Z` sets the release number, and refuses one lower than the manifest has
  (routers never go back to a lower version).
- The `lint` workflow (every push to `main` or `dev`, every pull request into
  either) fails when the tarball or `SHA256SUMS` is stale.

## Signing the update manifest

`SHA256SUMS` says which files an update may install, but it comes from the
same GitHub branch as the files. A signature (`SHA256SUMS.sig`, made with the
feed's usign key) lets a router tell the real manifest from a swapped one.

- Signing is automatic: the `sign` workflow runs on every push to dev, and if
  `SHA256SUMS.sig` does not verify the manifest it signs it with the secret
  `USIGN_KEY` (the feed's usign key, stored as a secret of the `github-pages`
  environment, which the `feeds` workflow reads there too) and commits the
  signature to dev as `github-actions[bot]`. Do not sign by hand; to do it locally anyway,
  `sh tools/signmanifest.sh sign <secret key file>`. The secret key never goes
  in the repo.
- main is protected, so the signature reaches it with the dev -> main merge;
  lint checks the signature on a pull request into main (and on pushes to
  main) and refuses it until `SHA256SUMS.sig` verifies, so wait for
  the `sign` run after the last merge to dev. A change made only on main needs
  signing by hand.
- Router: it checks only when `/etc/qos-ex/usign.pub` exists and `usign` is
  installed. Update now and the installer both then need a signature that
  verifies, or nothing is installed. After a merge to dev the signature lands
  a few minutes later; an update in that gap stops and works on a retry.
- The installer puts the key on a router only when the manifest of its branch
  verifies with the feed key it carries, and `usign` is installed (opkg
  routers have it; apk routers may not). A branch that is not signed never
  gets the key onto a router, so nothing can lock one out. A router on a
  signed branch that is switched to an unsigned one stops updating until
  `/etc/qos-ex/usign.pub` is deleted.
- This protects against a changed manifest or script on the way from GitHub
  and against files swapped without the key. It does not protect against
  anyone who can push to dev, or who can read the `USIGN_KEY` secret: the
  `sign` workflow signs whatever dev holds. Only a key kept off GitHub, with
  signing done by hand, would, and it is also the feed's key.
- Changing the key means a new installer on every router first: routers that
  hold the old key refuse a manifest signed with another.

## Tested with

The Image Builders of OpenWrt **24.10.8** and **25.12.5** (x86/64), with
QoS-Ex's feed as it was before 2.0.0 was released: both images built, with QoS-Ex and
its needs in them; QoS-Ex's first-boot step run in each image's root
filesystem wrote its service, enabled it and left QoS-Ex switched off.

Not tested: flashing such an image onto a router.
