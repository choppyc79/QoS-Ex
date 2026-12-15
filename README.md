# QoS-Ex — gaming QoS for OpenWrt

Gaming QoS for OpenWrt **24.10 and newer**: traffic shaping that cuts
bufferbloat and lag (CAKE, HFSC or HTB), plus a Ping Filter that blocks
slow or distant game servers.

Built for online games on a console (PlayStation, Xbox, Switch) or PC:
low ping and steady latency while the rest of the house downloads and
streams. An SQM-style shaper with gaming classes, nftables DSCP marking,
a server filter by ping, distance or country, and a LuCI web app with
Auto Setup.

## What it does

- **Shaper** — CAKE, HFSC or HTB keeps game traffic in its own low-latency
  queue while downloads, streams and calls stay out of its way.
- **Rule sets** — Adaptive (default), Advanced or Simple (SGS) mark each
  connection with one of nine DSCP classes.
- **Ping Filter** — finds the game servers your console or PC uses,
  measures their ping, maps them, and can block slow or distant ones by
  ping, distance or country.
- **Auto Setup** — checks the router, runs a speed test and suggests every
  setting; one Apply, one Undo.
- **Web app** — a LuCI app under **Network → QoS-Ex**, or everything over
  SSH.

## Screenshots

**Overview** — the server you're playing, the game's own traffic and its
queue, at a glance.

![QoS-Ex Overview](docs/images/overview.png)

**Ping Filter → Dashboard** — the server in play with its ping graph,
how many servers are allowed and blocked, and the mode.

![Ping Filter Dashboard](docs/images/ping-filter-dashboard-1.png)

<details>
<summary>More screenshots</summary>

**Ping Filter → Map** — every game server found, allowed (green) or
blocked (red), around your home.

![Ping Filter Map](docs/images/ping-filter-map.png)

**Ping Filter → Servers** — each server with its location, distance and
ping; pin it allowed or blocked.

![Ping Filter Servers](docs/images/ping-filter-servers.png)

**Live → Stats** — throughput and queue delay per class, live.

![Live Stats](docs/images/live-stats.png)

**Live → Flows** — every connection by device, with its class.

![Live Flows](docs/images/live-flows-1.png)

**System → Status** — health checks, the queue and the rules in use.

![System Status](docs/images/system-status-1.png)

</details>

## Requirements

- OpenWrt 24.10 or newer (fw4 / nftables): 24.10 with `opkg`, 25.12 with
  `apk`. Only OpenWrt itself is supported, not vendor firmware built on it
  (GL.iNet's, for example) or forks such as ImmortalWrt.
- A router fast enough to shape your line in software.
- LuCI, for the web app.

QoS-Ex is one package, `qos-ex`, from its own signed feed. The installer
adds the feed to the router's package manager and installs the package with
what it needs: `tc-full kmod-sched kmod-sched-cake kmod-sched-ctinfo
kmod-ifb ip-full conntrack coreutils-timeout`, and `tcpdump-mini` when the
router has no tcpdump.

## Quick install

Paste into an SSH session on the router:

```sh
wget -O- https://raw.githubusercontent.com/choppyc79/QoS-Ex/main/QoS-Ex-install.sh | sh
```

Then log in to LuCI again, open **Network → QoS-Ex** and press **Auto
Setup**.

## Guides

| Guide | What is in it |
|---|---|
| [SETUP.md](docs/SETUP.md) | Install, first setup, common tasks, troubleshooting, updates, SSH commands; every shaper setting |
| [PINGFILTER.md](docs/PINGFILTER.md) | Ping Filter: set up, modes, common tasks, troubleshooting, SSH commands; every Ping Filter setting |
| [LUCI-GUIDE.md](docs/LUCI-GUIDE.md) | The web app, page by page |
| [BUILD.md](docs/BUILD.md) | Building QoS-Ex into your own firmware |
| [CHANGELOG.md](docs/CHANGELOG.md) | What changed in each version |

Problems: [report form](https://github.com/choppyc79/QoS-Ex/issues/new/choose)
with the debug report from **System → Maintenance → Generate debug report**
(or `qos-ex.sh debug`).

## Licence

GPL-3.0-or-later.

The HFSC class layout and the Simple rule set derive from
**SimpleHFSCgamerscript by dlakelan** (GPL-3.0). The ctinfo DSCP restore and
parts of the Simple classifier are adapted from
**[qosmate](https://github.com/hudra0/qosmate) by @hudra0**
(GPL-3.0-or-later). Thanks to @hudra0 for qosmate.

Maintainer: Ash Clarke &lt;clarkeaj@hotmail.co.uk&gt;
