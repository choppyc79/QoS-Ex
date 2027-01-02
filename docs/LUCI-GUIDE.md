# QoS-Ex — Web App Guide

This guide goes through the QoS-Ex web app (**Network → QoS-Ex** in LuCI)
page by page, in menu order: what each page tells you, and what each setting
changes. It is written for LuCI app **1.5.5.65**. For installing and first
setup see [SETUP.md](SETUP.md); for how the Ping Filter judges servers see
[PINGFILTER.md](PINGFILTER.md).

---

## Finding your way around

| Tab | Pages | Use it to |
|---|---|---|
| [Auto Setup](#auto-setup) | | Set QoS-Ex up. Shown only until it is set up |
| [Overview](#overview) | | See whether shaping and the Ping Filter are working, and turn them on or off |
| [Ping Filter](#ping-filter) | Dashboard · Map · Servers · Settings | Watch and filter the game servers your devices connect to |
| [Live](#live) | Stats · Flows · Lag Monitor | See what the shaper is doing right now |
| [Setup](#setup) | Line · Devices & Ports · Queue · Rules | Change how your line is shaped |
| [System](#system) | Status · Logs · Maintenance · Theme | Check health, read logs, update, back up and reset, change the theme and the Overview cards |

Changes take effect in one of two ways:

- **Setup** and **Ping Filter → Settings** are normal LuCI forms: make your
  changes, then press **Save & Apply**.
- The on / off switches, the action buttons, and the Ping Filter's mode
  cards and Map sliders act straight away, with no Save & Apply.

The Overview and the Live pages keep themselves up to date. The other live
pages follow LuCI's refresh, which the **REFRESHING** switch at the top of
LuCI pauses; the two Live pages have their own refresh selector.

The banner above the tabs shows the QoS-Ex release installed beside the
name (for example **QoS-Ex v1.1.0**), whether the shaper and the Ping Filter
are on (one **Ping Filter only** pill with both rates at 0), whether a game
is being played, the main figures for the tab you are
on, and at the right the branch installed, `main` or `dev`. On `dev` the
number is the last release: dev holds the changes made since. The version
of each part is on **System → Maintenance → Versions & updates**.

Colours mean the same on every page: green is on or healthy, red is off or a
fault, yellow is a warning, and blue is a match being played.

When a newer QoS-Ex is out, a yellow **QoS-Ex update available · Update now**
line shows at the top of every QoS-Ex page (Maintenance has its own). The
router checks once an hour while QoS-Ex is open (**System → Maintenance**
turns this off).

LuCI's own **Status → Overview** page also gets a small QoS-Ex box with the
release beside its title, the same state and headline figures, and a link to
Maintenance when an update is available. Its Ping Filter figures refresh
every 30 seconds.

---

## How QoS-Ex sorts traffic

Most pages talk about classes and DSCP marks, so it helps to know them
first. The QoS-Ex firewall rules (the *rule set*) give each connection or
packet one of nine DSCP marks. The queue (CAKE, HFSC or HTB) then serves
each mark in its class.

| Class (HFSC / HTB) | Marks | Typical traffic | CAKE tin (diffserv4) |
|---|---|---|---|
| **Gaming** (1:10) | EF | The game itself: UDP from your gaming devices | Voice |
| **Voice** (1:11) | CS5, CS4 | Small, steady UDP such as voice chat; video calls | Voice |
| **Video** (1:12) | AF41, AF42 | Light, interactive TCP and mid-size web traffic | Video |
| **Default** (1:13) | CS0 | Everything not singled out, including most browsing and streaming | Best Effort |
| **Low** (1:14) | AF11, CS1 | Busy UDP and traffic moved down for a while (AF11); low-priority devices (CS1) | Best Effort (AF11), Bulk (CS1) |
| **Bulk** (1:15) | LE | Heavy downloads, torrents and the bulk ports | Bulk |

Exactly what lands where depends on the rule set (see [Rules](#rules)).

Under **HFSC** and **HTB**, Gaming has its own rate inside the shaped rate
and is always served first. It never borrows from the other classes, but
they may use what it leaves. The other five classes share the rest (Voice
5%, Video 20%, Default 55%, Low 10%, Bulk 10%), and each may take more while
the others are idle.

**CAKE** has four tins instead of six classes. EF still goes to its top tin,
Voice. Video calls are marked AF41 under CAKE and go to Video: in Voice a
busy call would make the game wait. CAKE also shares the line fairly between
your devices, so one busy device cannot crowd out another.

---

## Auto Setup

Auto Setup checks your router, measures your line, and suggests a full set
of shaper settings for both. Nothing changes until you apply, and **System →
Maintenance → Undo last Auto Setup** puts back the settings it changed
(anything changed since stays), shaping on or off as it was. It sets up the shaper only: the Ping Filter is optional and
has its own setup.

The tab is there after a fresh install, after **Reset to defaults**, and
after **Run Auto Setup** or **Undo last Auto Setup** on Maintenance. Once setup
is done it goes away.

### Getting started

The **Set up QoS-Ex** card offers four choices:

- **Auto Setup** — runs the router check and the speed test, then takes you
  through the steps below.
- **Ping Filter only** — no shaping, for a line that keeps its ping under
  load or a router too slow to shape it. No speed test and no devices: one
  step lists the settings (both rates 0, the Ping Filter sized for the
  router) in **This router**, then **Review and apply**: **Apply and start**
  turns QoS-Ex on and opens the Ping Filter **Dashboard**, whose setup card
  does the rest. **Back** returns to the choices. Typing 0 for both speeds in step ① does the same.
- **Manual setup** — keeps the defaults (CAKE, Adaptive rules) and opens
  **Setup → Line**. If QoS-Ex was set up before, this reads **Keep current
  settings** and changes nothing.
- **Restore a settings file** — loads a `QoS-Ex Settings.cfg` saved earlier
  from Maintenance, and restarts QoS-Ex with it.

### Your router

What the router check found:

- the model, and how it rates the router (below);
- CPU cores and speed, memory and free flash;
- the WAN device (the one set in Setup while a default route uses it,
  else the line in use), and the port under it (driver, link speed,
  queues);
- DSL sync rates, on a router with a DSL modem.

Anything QoS-Ex needs that is missing (a kernel module or a package), and
any other shaper already on the WAN, is shown in red.

The rating decides most of what Auto Setup suggests:

| Rating | Which routers | Suggested |
|---|---|---|
| Low-spec | One CPU core, a MIPS CPU, or 128 MB of RAM or less | HTB with sfq queues and the Simple rule set; the download shaped on the LAN device when there is only one; Live pages refreshed every 2 s; Ping Filter Lite (and a smaller server list at 128 MB of RAM or less) |
| Mid-range | Everything between the two | HFSC with fq_codel queues and the Adaptive rule set |
| High-end | Any x86 router, or 4 or more cores at 1500 MHz or more with 1024 MB of RAM or more | CAKE with the Adaptive rule set (HFSC on a router that is not x86 when the line is faster than 500 Mbit) |

The router's own figures count: a router sold with 1 GB of RAM reports a
little under 1024 MB, and some CPUs report no speed, so both are rated
mid-range. The limits, and the queue and rule set for each rating, can be
changed in the `autosetup` section
([SETUP.md](SETUP.md#autosetup--auto-setup)). The queue in this table is
the fallback: after a speed test, the queue check below picks it.
**Your router** also names the CPU's cores where the CPU says (Cortex-A53,
Cortex-A55 + Cortex-A76, …), else its model.

### ① Line speed

The speed test downloads and uploads from Cloudflare's speed servers for
about 30 seconds (up to 1500 MB each way); when Cloudflare refuses, cannot be
reached or sends almost nothing, that part runs again from the nearest LibreSpeed server,
named in step ③. When the `speedtest-go` and `jsonfilter` packages
are installed (on by default; see [SETUP.md](SETUP.md#autosetup--auto-setup)),
the main download and upload readings come from speedtest-go instead, and
the built-in test runs when it gives no usable reading. Shaping and the Ping Filter are paused while it runs. With two internet lines it goes out through the WAN
set in **Setup** (the line QoS-Ex shapes), even when the router's own
traffic normally takes the other line. It then shows each speed against
the WAN port's, and what held it back:

- **the line**: the result is your line speed;
- **the WAN port**: the result is the port's top speed, and the line may be
  faster;
- **the router's CPU**: the router could not go faster, so the result may
  be under your line's speed. Step ③ says so on the speed rows: type the
  line's speeds if you know them.

After a test the boxes beside **Run speed test** hold the measured speeds.
Not happy with one (a low upload, say)? Change it and press **Use these
speeds**: your speed is used for that direction, the other stays as
measured, and the queue check still counts.

After the download and again after the upload, the **queue check** runs
that direction again through each queue QoS-Ex can build (CAKE, HFSC and
HTB, a few seconds each), set to the rate it would shape at (the line
speed less **Headroom**) with your settings. A queue keeps up when it
carries 97% or more of that rate (`fit_min_pct`), no CPU core reaches 80%
packet work (softirq, `fit_sirq_pct`) and the kernel drops nothing before
it. If under half the rate arrives with no core busy, nothing was
measured: the check stops there and step ③ says so. A line under the
gauges says what each queue carried of its rate, each way.

From that, step ③ suggests the queue that holds the most of your line,
whatever the router's rating, and CAKE when it holds within 10% of the best
(`fit_cake_margin`): CAKE also shares the line fairly between devices. The
speeds are cut to what the suggested queue holds when it holds less than
the line. Speeds typed in later are judged from the same figures. With no
check (speeds typed with no speed test in the last hour, or a check that
could not run or measure), the queue follows the rating below, one step
lighter after a test the CPU held back (CAKE → HFSC, HFSC → HTB).

**Line type** (under the speeds): Auto, Fibre / Ethernet, Cable (DOCSIS),
VDSL, ADSL, Mobile (4G / 5G) or Satellite. It sets the overhead, the MPU
and, for Mobile or Satellite, a lower Headroom in step ③. Auto finds ADSL
and VDSL on a router with its own DSL modem and a mobile WAN; a cable or
satellite line has to be picked.

**Bufferbloat, unshaped** grades how far your ping rose under load with
shaping off, alongside the idle and loaded pings. This delay under load is
what QoS-Ex is there to remove. The test also times small web requests to
the test server, as line tests such as Waveform do, because some lines let
ping through a queue that holds everything else; the larger rise is graded,
and the tile says "web requests" when that is the one shown.

| Grade | Ping rise under load |
|---|---|
| A+ | under 5 ms |
| A | under 30 ms |
| B | under 60 ms |
| C | under 200 ms |
| D | under 400 ms |
| F | 400 ms or more |

Cloudflare limits how many tests one address can run in a short time
(HTTP 429). When it refuses, cannot be reached (its fetches keep failing,
even while other traffic crosses the line), or a part of the test gets
almost nothing from it (a download under a fiftieth of the upload too),
that part runs again from the nearest LibreSpeed server, and the speed rows
in ③ name it. If that fails too, the reason is shown here: type your line's
speeds in Mbit and press **Confirm speeds**, or try again later.

After a test the boxes hold the measured speeds and step ① stays open: change
either or both, then press **Confirm speeds** to go on to ②. The line under
the boxes reads **Auto** (the test's figures are used) or **Manual** (your
own speeds are used for the directions you changed).

### ② Devices

Every device on your network that the router knows (not the router itself,
nor anything on the WAN side), each set to **Normal**, **Gaming** or **Low
priority**. It is the same list as **Setup → Devices & Ports**. A gaming
device's game traffic goes to the Gaming class, and low-priority devices give
way to everything else.

If no gaming device is set yet, consoles are set to Gaming from the names
they give the network (PlayStation, Xbox, Nintendo, Steam Deck). Check the
list, then press **Next**. Devices are saved by MAC address. A device added
by its address on Setup is left as it is.

Each step opens once the one before is done (**Next**). A step that is done
folds to its title and a summary (the speeds, the devices, the queue …);
click its title to open it again and change something, and again to fold
it. Steps ③ to ⑤ open on what Auto Setup suggests for your router, each
field with its reason; change any of them, and the suggested choice stays
marked. Nothing is saved until step ⑥.

### ③ Shaper

- **Queue** — CAKE, HFSC or HTB, each with what the queue check found it
  holds here, each way. The pick is described above.
- **Download** and **Upload** — the line speeds; the reason says the rate
  QoS-Ex will shape at once **Headroom** is taken off.
- **Headroom** — the share of the line shaped. After a speed test it
  follows how much the line's speed moved from second to second: 95% when
  it held steady (`steady_pct`), 85% when it moved a lot (`jumpy_pct`),
  otherwise as it is (90% unless you set another). 80% on a mobile or
  satellite line. Not after typed speeds, a direction the router's CPU held
  back, or one measured from LibreSpeed below the WAN port's speed.
- **Leaf queue** and **Gaming class queue** — with HFSC or HTB only: the
  queue inside the classes (sfq on a low-spec router, fq_codel otherwise)
  and the Gaming class's own (sfq).
- **Download shaped on** — the IFB off the WAN, or the LAN device on a
  low-spec router with one LAN device.
- **Link layer**, **Overhead** and **MPU** — from the line type (Ethernet, PPPoE,
  VLAN, DSL), when they need to change.
- **TCP MSS clamp** — only on an upload shaped at 3 Mbit or less
  (`mss_max_kbps`), where it helps.

With two lines, a note under ⑥ names them and the one QoS-Ex shapes. The
WAN device is shown under ⑤ when the one in Setup has no default route.

### ④ Rules

The rule set for your router's rating: Adaptive, or Simple on a low-spec
router. Each choice says in a line how it sorts traffic.

### ⑤ This router

How often the Live pages refresh, and sizing for the Ping Filter: Lite on a
low-spec router, how many servers are kept, and how often the list is
saved (these do nothing while the Ping Filter is off).

### ⑥ Review and apply

What changes (now → new), the devices, and any notes. Press **Apply and
start** to save it and turn the shaper on. The button reads **Finish and
start** when nothing needs to change, and just **Apply** or **Finish**
while the shaper is already running. The Overview opens when it is done.

When the speed test found that no queue keeps up with your line on this
router, or that the line kept its ping under full load without shaping (the
ping and the web requests both rose less than 5 ms each way, `bloat_ok_ms`,
at the line's own speed), a row
says so with a **Use Ping Filter only** button.

**Packet steering** spreads the work of receiving packets over the CPU
cores. If it is off on a router with more than one core, Auto Setup offers a
separate **Turn on** button. Packet steering is an OpenWrt network setting,
not part of QoS-Ex, so it is never applied with the other rows.

---

## Overview

The page to keep open: whether everything is working, what you are playing,
and a switch each for the shaper and the Ping Filter. It is a set of cards
that you choose and arrange yourself (see **Choosing and moving the cards**
below).

Some cards show only when they are needed:

- **Set up QoS-Ex** — QoS-Ex is not set up yet. Links to the Auto Setup tab.
- **Get started** — the shaper is not on, or no gaming device is set yet.
  Lists the steps that are left, with a link to each.
- **Needs attention** — something is wrong, for example:
  - a health check failing;
  - a WAN interface that is not your internet line;
  - flow offloading turned on;
  - settings made by Auto Setup on other hardware (a backup restored onto a
    new router).

  Each item links to where it is fixed (**System → Status** or
  **Maintenance**).

The other cards are the **modules** below. Which ones show, and where, is
yours to set. Cards marked small take 1 point of room, mid 2, large 3.

| Card | Size | Shows |
|---|---|---|
| **Ping** (Now playing) | mid | The game server you are on: where it is, its ping (by ping or handshake, or an estimate), its grade, whether the Ping Filter allows it, and its packet jitter and packet rate. With no game on it reads **Waiting for a match** or **Matchmaking**, with the last match (average ping, server, when, how long, score, packet jitter and gaps) and how many servers are seen, allowed and blocked. Before a first match the ping is the idle one of the last speed test. It also says when the Ping Filter is off. The graphs are on the Ping Filter Dashboard. |
| **Shaper** | mid | The shaper and Ping Filter switches (below), the queue type and rule set, how long the shaper has run, and the rates it shapes at. |
| **Bufferbloat** | small | How much your ping or web requests slow down when the line is busy (the worse of the two, as Auto Setup), as a word grade with the idle ping. |
| **Traffic stats** | mid | Download, upload (rate now against the rate QoS-Ex shapes at, with the 5 minute peak) and gaming traffic. |
| **Radar** | large | A compact map of the game servers around your home, with the radius ring, a line to the server in play with its ping, and a sweep. The full map is on **Ping Filter → Map**. |
| **Gaming flow** | mid | Each game connection now, with the Ping Filter's verdict on its server and a chart of the last 5 minutes of game traffic. Opens **Flows**. |
| **Best servers** | large | The lowest-ping servers the Ping Filter has seen. |
| **Gaming queue** (titled **Traffic by class**) | mid | Each way's total against its shaped rate, then a graph a class, download and upload, over the last 5 minutes. Each graph has its own scale, up to its peak, so a quiet class shows beside a busy one; the rate now, the share of the traffic, the peak and the wait are next to it. Under them, the Gaming queue's wait and the drops or ECN marks of the last 5 minutes. Opens **Stats**. |
| **Lag Monitor** | small | The game queue now, its average and peak over 5 minutes, browsing ping, gateway, lost pings and the latest spike with its cause. |
| **Top devices** | small | Each busy device's download, upload and share, and how many are active. |
| **Last speed test** | small | Download and upload with the share shaped, idle ping, bufferbloat and when it ran. |
| **Health** | small | Every install check with its state, uptime, line and queue type. |
| **Ping Filter** | small | The mode, the game, the server in play, servers allowed, blocked and held, and the lowest ping. |
| **Ping Filter packets** | small | Game packets accepted and dropped, all servers together, and the share stopped ("would be stopped" while a mode is tried). |
| **Updates** | small | Installed and latest version of each part. |

**The shaper switch.**

- **On** starts shaping now and at every boot. It also turns flow
  offloading off, because offloaded traffic would skip the shaper.
- **Off** stops shaping, turns the Ping Filter off too, and puts flow
  offloading back as it was.

**Restart** stops and starts the shaper. **Reload rules** reloads the rules,
and restarts the shaper only if a queue setting has changed. **Settings**
opens Setup. With both rates at 0 it reads **Ping Filter only · both rates
0** and **nothing shaped**, and **Shape the line…** opens Auto Setup again.

**The Ping Filter switch** shows the mode in words (`Ping ≤ 40 ms`,
`Distance ≤ 1000 km · Ping Catch ≤ 40 ms`, `Watch only`; `Trying: Ping ≤
60 ms` while a mode is tried) and what it is doing:

- **In match**: you are playing.
- **Matchmaking**: a gaming device is looking for a game (UDP to game
  ports, never a download or a web page).
- **Watching**: on, with no game traffic.
- **Armed**: on, waiting for the shaper to run.

It can be turned on once a gaming device is watched and your home is set.
Until then it says what is missing.

**The gaming queue.** The card lists each class (each tin under CAKE) with
its download and upload rate, and a line under them with the Gaming wait
each way and the drops or marks in the last 5 minutes. The wait is the Voice
tin's delay under CAKE, and an estimate from class 1:10's backlog under
HFSC / HTB. Low wait and no drops mean your game is not waiting behind other
traffic. The gaming traffic figure is the rate of the game itself: the
EF-marked UDP from your gaming devices, for every queue type. With **Wash
DSCP Down** off, UDP that a device marks EF itself is counted too.

### Choosing and moving the cards

- **Which cards.** **System → Theme → Overview modules** has a switch for
  each. At least 3 stay on, at most 8, and the points add up to at most 12,
  so the page stays about one screen tall; switch one off to add another. A
  router with no saved choice shows Ping and Shaper on top, Radar beside
  Gaming flow over the Ping Filter card, then Traffic by class.
- **Where they sit.** On a wide screen, click a card to select it. A grip at
  its top then moves it, and a handle in its corner makes it wider, narrower
  or taller. The page is a 12-column grid (a card is 3 to 12 wide). Letting
  go saves the layout at once. Links and buttons in a card still work; click
  elsewhere or press Esc to let go. On a phone the cards stack.
- **Reset card layout** (on the Theme page) puts them back.

---

## Ping Filter

The Ping Filter finds the game servers your watched devices connect to,
measures their ping, and can block the ones that are too slow or too far
away, so matchmaking puts you on a better one. A block stops game (UDP)
traffic only: logins, the store and web pages on the same address still
work. How servers are judged is in [PINGFILTER.md](PINGFILTER.md).

It is off until you switch it on. While it is off, each Ping Filter page
shows the **Set up the Ping Filter** card with two steps:

1. **Gaming devices to watch** — tick them under **Settings → Devices**.
   Only Gaming devices are offered, and none are ticked for you. With no
   gaming device yet, the link goes to **Setup → Devices & Ports** first.
2. **Your home on the map** — right-click your home on the Map, or zoom in
   until it is under the cross and press **Pin home here**.

Then turn the switch on. It starts in **Watch only** (a mode picked before
is kept), which lists and grades servers but blocks nothing.

### Dashboard

The Ping Filter's main page, laid out like the Overview.

On every Ping Filter page the row of its tabs (Dashboard, Map, Servers,
Settings) holds the Ping Filter's controls, at the right:

- the **switch**;
- **Restart**, which restarts the Ping Filter;
- **New game**, which clears the server list for a new game and keeps
  locations;
- **Clear cache**, a fresh start that removes everything except the Always
  allow and Always block lists.

At the top, **Now playing** (below) sits beside the **Ping Filter** card: what
is running and whether a match is on, the watched devices, and how many
servers are on the Always allow and Always block lists.

Under them, three tiles:

- **Ping now** — the ping of the server you are playing on, against your
  limit (or the Ping Catch in Distance mode);
- **Allowed** — the servers let in, out of all allowed or blocked, with how
  many are blocked (or would be, while a mode is tried), and how many
  packets have been stopped (or would be);
- **Servers seen** — the size of the server list over the last 10 minutes.

**Last match** (**This match so far** while you play) sums up your last
stretch of play on one server: where it was, when and for how long, the
average, lowest and highest ping, packet jitter and packet gaps, and the lag spikes
[Lag Monitor](#lag-monitor) logged during it, with their causes (the newest
five are listed). It appears once a server has been played on long enough to
be graded. Spikes need Lag Monitor on; the card says so when it is off. A
match that moves to another server starts a new card.

**Packet jitter** and **packet gaps** are timed on the game's own packets as
they reach the router, not on the ping:

- **packet jitter** is how unevenly the packets arrive. The server sending
  them unevenly counts too, so it can be higher than the ping's range;
- **packet gaps** counts the times no packet came for over 120 ms. It can be
  lag, or the server going quiet, as in a lobby. Lag Monitor can show no
  spikes in the same match.

**Mode cards.** Click one to switch mode. Each mode keeps its own number. The
Ping Filter card says what is running; the card in use shows only its
controls, the others what a click gives you.

- **Ping** — block servers whose ping is over a limit: **Casual** (your
  base ping + 80 ms), **Competitive** (+ 40 ms), or your own **Ping limit**
  (1 to 5000 ms). The router measures the base ping (its ping to 1.1.1.1)
  each time you pick Casual or Competitive; the Ping Filter card shows the
  sum.
  Competitive shows a warning: a game with few servers that close may find
  no match. Clicking **Ping** with no limit set picks Casual.
- **Distance** — block servers further from home than your **Radius** (50 to
  20,000 km). **Ping Catch** (0 to 250 ms, 0 = off) also lets in servers
  outside the radius whose ping is at or under it.
- **Watch only** — find and grade servers. Only the Always block list and a
  country list block anything.

**Try first** is how a pick of Ping or Distance (or Casual, Competitive)
starts: servers are graded as that mode but nothing is blocked (only the
Always block list still blocks). The card then
reads **Trying: nothing is blocked**, with how many servers the mode would
block and the ones your devices are talking to now (**In use now**); the
Ping Filter card starts **Trying**. **Block now** turns the mode on,
**Stop trying** goes back to what ran before. While trying, Casual,
Competitive and the numbers are tried too; clicking Watch only ends the try.

Mode changes apply at once, even to the server you are playing on. While a
match is on, the Dashboard warns: **A game is on: this may block the server
you're playing**. Which mode to choose: [Pick a
mode](PINGFILTER.md#pick-a-mode).

**Now playing** — the server you are on, with:

- the company name, when it is on a game company's own network;
- its grade, ping, packet jitter and packet rate;
- a graph of the pings taken while you play;
- its row from the Servers page, with **Allow**, **Block** and **×**.

With no game on, it shows the last server you played on, with its ping and
grade.

A ping is shown as **measured** (by ping, or by timing the game's first
exchange with the server, the handshake) or as an **estimate**, for a
server measured neither way yet.

The big ping is the last reading taken while you play. The server's row keeps
its lowest, shown under the graph, and that is what decides allow or block.

**Graded servers** — every server you have played on, with its grade, play
time and when you last played on it. Click one for the detail:

- how its score is made up, its verdict, and where its ping came from;
- its distance from home, packet jitter, packet gaps, packet rate and time played;
- its last five matches.

**×** takes a server off this card and drops the packet jitter and gaps it was
graded on. Its ping, verdict and past matches stay: play on it again and it
is graded on fresh packet jitter and gaps, with its old matches back in its
detail.

| Grade | Score |
|---|---|
| S | 90 and over |
| A | 80 to 89 |
| B | 70 to 79 |
| C | 60 to 69 |
| D | under 60 |

These warnings can appear:

- A watched device has a public IPv6 address. The Ping Filter checks IPv4
  servers only, so a game that connects over IPv6 is not filtered.
- **Matchmaking looks stuck**: servers keep being blocked and no game
  starts. Its button loosens the filter one step: the ping limit 10 ms
  higher, Ping Catch 10 ms higher (up to 250), or, without Ping Catch, the
  radius a quarter wider.
- **Handshake timing gets no conntrack events**: the router's kernel no
  longer reports new connections to the Ping Filter, so a server that
  ignores ping is not measured and keeps its estimate (~). Its link opens
  the Ping Filter log, which says how to bring the events back.
- **Conntrack on this router prints no usable times**: a fault of 32-bit
  builds of the router's conntrack tool (OpenWrt 24.10 and 25.12). The
  Ping Filter then does not time the game's first exchange: servers are
  graded on their ping from the router, and one that ignores ping keeps
  its estimate (~).

### Map

The servers your devices have used recently, plus the Always allow and
Always block entries, around your home and its radius. These are the same
servers as on the Servers page. A server with no location yet is counted
under the map, and listed on Servers only.

| Pin | Meaning |
|---|---|
| Green | Allowed |
| Red | Blocked |
| Grey | Known from earlier, no verdict in force now |
| Amber | Held: out of the game until its own ping is graded (Ping Catch) |
| White ring | Always allowed |
| Black ring | Always blocked |
| Large, pulsing | The server you are playing on now |

The radius ring is in the accent colour in distance mode. In ping mode it
is dashed grey, for reference only. Click a pin for the server's grade,
details and actions. The popup shows each server as a card: its address,
state and ping, then chips for its grade, packet jitter, live packets per second,
packets stopped, distance and sessions, and **Always allow** / **Always
block** buttons (press the lit one again to unpin: that forgets the
server, so it is judged again from scratch). It shows two servers at a time;
a location with more scrolls.

While the Ping Filter is on, the controls above the map are **New game**,
**Re-check cache**, the **Mode**, and sliders for whichever of the **Ping
limit**, **Radius** and **Ping Catch** the mode uses. Like the mode cards,
they apply at once. **Map size** (S, M, L) sets how big the map is. The
legend under the map shows or hides each kind of pin.

To set your home, right-click the map; right-click the home pin to remove
it. While the Ping Filter is off you can also zoom in until your home is
under the cross and press **Pin home here**, which works on a phone too.

Map tiles are loaded by your browser, so the device you are browsing from
needs internet access. The rest of the app works without it.

### Servers

Every server the Ping Filter knows, in one table, plus every Always allow
and Always block entry, including one not seen yet. With `max_servers` set
above 800, the table shows the first 800 and the servers in use.

- The chips show only allowed, blocked, always allowed, always blocked or
  cached (known from earlier) servers, and while a mode is tried the ones it
  would block.
- The list starts nearest first: by distance from your home location,
  then by ping, with servers not located yet last. **Sort** changes that,
  and the search box finds an address, country, city or owner.
- A server on a game company's own network shows the company after its
  address (Riot Games, Valve, Blizzard, …).

On each row:

- Its state. **held**: with Ping Catch, a server outside your radius with no
  ping of its own yet, kept out of the game until its own ping is graded.
  **catch**: one Ping Catch let in on its own ping. **would block**: one
  the mode being tried would block (nothing is blocked while trying).
- **Allow** or **Block** pins the server either way. Press the lit one again
  to unpin it. That forgets the server (its ping and play history too), so
  it is judged by ping or distance again from scratch.
- **×** forgets the server: everything except its location.
- A click opens its detail, as on the Dashboard.

**Add a server** takes an address or a range such as `1.2.3.0/24`, as
**Always allow** or **Always block**. **Clear always allowed** and **Clear
always blocked** empty a list.

### Settings

Two tabs. **Settings** holds the options, saved with **Save & Apply**.
Unlike the Dashboard and Map controls, a change saved here does not cut the
server you are playing on: a block waits until that game is over.

- **Devices** — **Watched devices**: which gaming devices the Ping Filter
  follows. Only you tick them. A device that stops being Gaming on Setup is
  dropped. If none is ticked, the Ping Filter watches nothing.
- **Mode** — **Block by** ping or distance, then the **Ping limit** (0 =
  Watch only) or the **Radius** and **Ping Catch**. **Only these countries**
  blocks servers in every other country.
- **Home** — latitude and longitude, or **Set on the Map**.
- **Advanced options** — tuning you rarely need:
  - **Grading**:
    - **Ping tolerance**: a margin over the limit (5% lets an 80 ms limit
      pass 84 ms).
    - **Auto-list /24 after**: how many Always allow (or Always block)
      servers in one /24 network it takes before new ones there join the
      same list. With Ping Catch, it is also how many measured servers
      nearby decide a new one.
    - **Area lower by**: how much to lower the estimate for a server that
      does not answer ping.
    - The **in-game rate**: lower it for games that send few packets.
    - **Grade from gameplay**: judge servers by the ping during real games.
    - **Lite (small routers)**.
  - **Network**:
    - **Ignore UDP ports**: ports that are never game servers and that a
      block never stops. The default, `3478-3481`, is mainly Xbox and PS5
      party chat. Add your voice chat's too, for example Discord
      `50000-65535`.
    - **Look up locations**.
  - **Memory** — how many servers are kept, for how long, and how often the
    list is saved to flash.

**Tools** — actions and checks, with their output in the Result box:

- **Run scan now**.
- **Re-check cache**: judge every known server against the current settings
  again.
- **New game** and **Clear cache**, as on the Dashboard.
- **Show status**, **Live capture (10s)**, **Verify rules** (the filter's
  firewall rules are in place) and **Rule errors**.

---

## Live

What the shaper is doing right now. Each page has a **refresh** selector
(1, 2, 5 or 10 seconds, or paused). It starts at the router's setting, and
the one you pick is remembered in that browser.

### Stats

Throughput and queue health. **Download** and **Upload** switch between the
two directions; they sit with the refresh choice at the right of Live's tab
row, beside Stats and Flows. While
the shaper is not running, the page says so and offers the switch or
**Restart**.

- **Class cards** — one per class, or per tin under CAKE: the rate now,
  the drops of the last 5 minutes and the bytes waiting. Drops in Bulk or
  Default are normal: that is how a big download is slowed to fit. Only a
  drop in the game's class (Gaming, or Voice under CAKE) is shown in red.
- **Throughput** — the total, with the shaped rate as a line: nothing can go
  past it. Under it, a row for each class: its graph, drawn up to its own
  peak so a small game stream shows as well as a big download, then the rate
  now, its share of the traffic and the peak. The graphs open a minute wide
  and widen to the last 5 minutes.
- **Queue delay** — how long packets wait in each class. This is the chart
  that shows shaping working: start a big download, and Bulk or Default
  rises while Gaming stays flat. Under HFSC / HTB the delay is estimated
  from the backlog. Grey marks along the top are drops or ECN marks.
- **Per-class counters** — rate, peak, share, drops, backlog and totals,
  with the delay (CAKE) or ECN marks (HFSC / HTB).
- **CAKE tins** or **Queue details** — the full table from the queue for
  that direction. The raw output is `qos-ex.sh stats` over SSH.

Every chart in QoS-Ex ends at the right in the value now, with its name
beside it (on a phone, in a key under the chart). Point at a chart, or touch
it, to read that moment on all of them: here each class's rate, share and
delay. Point at a name, a class card or a table row (on a phone, tap a name in
the key) to pick that class out.

The charts start again when the page is reloaded.

### Flows

Every active connection, one row each, with its DSCP mark and class. This is
the quickest way to check that your game is in Gaming. Its search, options
and refresh choice sit at the right of Live's tab row, beside Stats and Flows;
the flows shown, the total rates and the refresh time at the right of the
class row (Gaming … Bulk).

- Connections are grouped by device. Untick **By device** for one flat
  list. A gaming device is marked **GAME**, and its group opens with the
  page.
- Click a device to open it, and a connection for its detail.
- The strip under the banner shows the connections and rate in each class.
  Click a class to show only that one.
- **Trend** is each connection's rate over the last readings: download filled,
  upload the thin line. Its detail has a larger one.
- The search box filters by address, port, protocol, DSCP, class or device
  name.
- Idle connections (no traffic now, or two packets or fewer) are hidden, and
  the count says how many.
- **Max rows** keeps the busiest connections (50 to 1000; 200 to start).
  **Reset** puts the search, filter, grouping and sort back as they were.

A connection to a server the Ping Filter knows also shows its verdict, ping
and country.

### Lag Monitor

When your ping rose, by how much, why, and who was using the line. The
router reads how long game packets wait in the Gaming queue (it sends
nothing of its own into that class), pings its gateway, and pings the
internet in the default class (what browsing and streaming feel) and in the
Bulk class (what a big download feels). With HFSC or HTB it also pings in
the Voice and Low classes, so every class but Gaming has a ping. The Gaming queue is read from the
router, so it has no round-trip time: it shows waiting inside your router,
not delay out on the internet.

- **Tiles**: Shaping grade (below), **Game queue** (with the game packets a
  second, down and up, and any dropped in the last 5 minutes), Browsing
  ping, Downloads ping and Gateway. With HFSC or HTB there are **Voice
  ping** and **Low ping** too. The router's CPU and the game server's ping
  are on the chart, not on a tile. Under the pings
  are the typical one of the last 5 minutes (the median) and the figure that
  95 in 100 stayed within. The busiest device of a spike can be on any
  LAN-side network (a guest network too).
- **Shaping grade** — is QoS-Ex helping? While the line is busy (a direction
  over 60% of its shaped rate), it adds the wait in the Gaming queue to the
  rise of the gateway ping over its lowest, and grades the sum as line tests
  grade bufferbloat: A+ under 5 ms, A under 30, B under 60, C under 200, D
  under 400, else F. Downloads are shown beside it: they should be the ones
  that wait. It uses the readings of about the last 25 minutes (at the
  default 5 s interval), starts again when the shaper restarts, and needs
  about 30 seconds of busy line: start a big download to get one. At 60 ms
  or more it links to Setup → Line to try lower rates. If the gateway does
  not answer ping, the browsing ping is used, which can only read worse.
- **Last 5 minutes** or **24 hours** (the buttons beside the title): the
  pings and the Gaming queue, with the line the Gaming queue has to cross for
  a spike, and below them **Router CPU** in a strip of its own, 0 to 100%.
  In a match the **Game server** line is the ping to the server you play on,
  taken by the Ping Filter every few seconds. Its pings go in the default
  class, so while your line is busy the game itself may do better. There is
  no line when the Ping Filter is off or the server does not answer pings.
  A red mark at the top is a lag spike or a lost connection. Point at either
  one to read both.
  Between them, **Game packets** a second, down and up, shows only when a
  game ran in that time; its lines stay at the bottom while there are no
  packets, and a red bar there is a reading with game packets
  dropped. They are counted in the Gaming class. With CAKE that is the Voice
  tin, so calls count too; its `besteffort`, `precedence` and `diffserv8`
  priorities have no tin for games, so there is no count.
  The 24 hours have a point every 5 minutes, the highest minute in each, and
  a break where nothing was measured. They are saved once an hour,
  so a reboot keeps them; a power cut can lose the last hour.
- **Lag spikes**: when the wait in the Gaming queue, or the browsing ping,
  is 30 ms over its lowest of the last hour in 3 of the last 5 readings, or the
  internet stops answering. The browsing and downloads pings go to two
  addresses: trouble at only one of them is not logged. A browsing ping that rises only because your own traffic fills
  the line is not logged: games do not wait there. Each one shows its cause
  and a fix:
  - **Router CPU**: the router could not keep up. The Cause column adds the
    busiest core's softirq share, for example **Router CPU (88% softirq)**
    (spikes logged before the figure was recorded show the cause alone).
    **Run Auto Setup** picks a lighter queue.
  - **QoS-Ex queue**: the rates are set higher than the line gives.
    **Lower the rates** on Setup → Line.
  - **Line full**: a download filled the line. **Make … Low priority** moves
    the busiest device down (it asks first; QoS-Ex reloads its rules).
  - **Game packets dropped**: the Gaming queue threw away 2 or more packets,
    and at least 1% of them, in one reading. **Raise the gaming rate** on
    Setup → Queue (HFSC, HTB). Logged at once, without the wait of the other
    causes.
  - **ISP network** (the gateway rose too) or **Past the ISP**: outside your home;
    nothing to change here.
  - **Connection lost** (the gateway stopped answering too) or **Internet
    lost** (the gateway still answered): no reply from the internet. Very
    short drops are missed: it takes about 20 seconds at a 5 s interval,
    5 seconds at 1 s.
- **Prime Time**: the average browsing ping by hour of the day over 7 or 30
  days, with the best and the worst hour to play. Each bar is one hour
  (lower is better); point at a bar, or tap it, for its average and how many
  days it comes from.

Off: one **Turn on** button. It runs only while QoS-Ex shapes the line (not in Ping Filter only); Auto Setup
turns it on, except on a low-spec router.

---

## Setup

Everything about how the line is shaped and which traffic goes in which
class, on four tabs (**Line · Devices & Ports · Queue · Rules**) with one
**Save & Apply** for all of them.

**Save & Apply** restarts the shaper when a change affects the queues it
builds: the WAN, the rates, the overhead, the queue type or one of its
values. Under Adaptive with HFSC / HTB, the UDP fast-flow rate also counts,
because it sets the Gaming class's floor. Any other change only reloads the
rules.

### Line

- **WAN interface** — the device your internet line is on. The note under
  it names the one in use now (for example `pppoe-wan`; with two lines, the
  one with the lower metric). A device that does
  not exist, or a switch's CPU port, stops QoS-Ex from starting and says
  so. One that exists but is not your line is flagged as a WAN mismatch.
- **Download rate (Mbps)** and **Upload rate (Mbps)** — your line speed as a
  speed test measures it. `0` leaves that direction unshaped; both `0` runs
  the Ping Filter only, with nothing shaped.
- **Headroom** — how far under the line speed to shape: a slider from 50% to
  100% (100% is off), with a line under it showing the rate the shaper will
  use against the line rate. Shaping a little under the line keeps the
  queue on the router, where QoS-Ex controls it, rather than in the modem or
  at your ISP. With HFSC or HTB keep it at 90% or lower: they undercount
  bursts of merged packets (GRO) by 3–5%.
- **Link layer** — **Ethernet** for VDSL, cable, fibre and Ethernet lines;
  **ATM** for ADSL, which pads every packet into 53-byte cells.
- **Overhead (bytes)** — the bytes each packet adds on the line, so QoS-Ex
  charges what the line really carries. The value for each kind of line is
  in [SETUP.md](SETUP.md#set-your-line-speeds).
- **MPU (bytes)** — the smallest size any packet is charged at; 84 on
  Ethernet.

### Devices & Ports

- **Devices** — every device on your network that the router knows (name,
  address and MAC; not the router itself, nor anything on the WAN side), in
  three lanes:
  - **Gaming**: the device's game traffic goes to the Gaming class;
  - **Normal**;
  - **Low priority**: the device's traffic goes to Low.

  Drag a device from one lane to another, or use the menu on the device
  (for the keyboard and touch screens). The filter box finds a device by
  name, address or MAC. Devices are saved by MAC, so one choice
  covers every IPv4 and IPv6 address the device uses, through new DHCP
  leases too. A saved device that is offline shows as *not on the network
  now*.

  A device the router cannot see the MAC of (one behind another router) can
  be added under the table by its address. It shows as *by address*.

  The Ping Filter watches gaming devices only once you tick them on **Ping
  Filter → Settings → Devices**. A device that stops being Gaming is dropped
  from that list.
- **Port lists** — **Web**, **Bulk TCP**, **Bulk UDP** and **Video-call**
  ports. Under the Simple and Adaptive rules, traffic on the bulk ports goes
  to Bulk and calls go to Voice (Video under CAKE). An empty list turns that
  rule off.

### Queue

- **Root qdisc** — the queue that does the shaping. Each choice keeps its
  own settings, so you can switch back and forth. Which to choose: [Pick the
  queue type and rule set](SETUP.md#pick-the-queue-type-and-rule-set).
  - **CAKE** (default): one queue that also shares the line fairly between
    devices; the least to tune.
  - **HFSC** and **HTB**: the six classes above, with Gaming served first.
- **Download shaped on** — where the download is shaped:
  - **IFB off the WAN** (default): incoming traffic is passed through a
    virtual device and shaped there, before it is routed. This covers every
    device on every LAN network.
  - **LAN device**: the download is shaped as it leaves your LAN device
    (usually `br-lan`). This skips the redirect, which saves CPU on a small
    router. But only what leaves through that one device is shaped: a guest
    network on another device, and internet traffic to the router itself,
    are not. Traffic from the router to your devices (LuCI, a file share on
    the router) and traffic routed in from another network are shaped too,
    at the download rate.

  **LAN device** names the device; the note under it shows the one found.
  Empty = found at each start.
- **CAKE**:
  - **Diffserv mode**: how CAKE groups the marks into tins. **diffserv4**
    (default) has Bulk, Best Effort, Video and Voice. **besteffort** has a
    single tin.
  - **Host isolation**: shares the line fairly between LAN devices first,
    then between each device's connections. Off uses CAKE's triple-isolate.
  - **Ingress mode**: on the download side, counts the packets CAKE drops
    against the rate too, since they have already crossed the line.
  - **RTT**: how quickly CAKE reacts to a queue building. 100ms suits most
    internet traffic.
  - Under **Advanced**:
    - **NAT lookup**, per direction: lets CAKE see each device behind NAT,
      for fair sharing. The download one applies only with the IFB.
    - Extra CAKE arguments per direction (for example `docsis` or `ptm`).
- **Gaming class — 1:10** (HFSC / HTB):
  - **Gaming rate (%)** of each direction (15%) plus the **Gaming rate
    floor** (400 kbit), never more than 85% of the line.
  - **Gaming rate ceiling (Mbit)** (50; 0 = no ceiling): the Gaming rate
    never exceeds it. On a fast line this matters: only shaped rates above
    about 330 Mbit are cut. Under HTB it is a hard limit, so cloud gaming or
    a big video call marked as gaming is what to watch.
  - **RT burst** (HFSC): how far the class may burst briefly over its rate.
  - Under **Advanced**: the **Gaming leaf qdisc** (sfq by default: each flow
    gets its turn, so a second stream from a gaming device, such as a screen
    share, cannot crowd out the game), **Max delay** (pfifo / bfifo), the
    **Packet size** the queue is sized for, and each leaf queue's own values.
- **Classes 1:11 to 1:15** (HFSC / HTB):
  - **Voice RT curve** (HFSC): gives Voice a small guaranteed rate too.
  - The leaf queue: fq_codel (default) or sfq.
  - **Leaf tuning**: **Auto** sizes the queues from your line speed;
    **Manual** opens every value.
- **Tweaks**:
  - **ACK filter**: thins out TCP acknowledgements on the upload. **Auto**
    turns it on when the download is more than 14 times the upload, where
    ACKs alone can fill a slow upload.
  - **Download ratio cap** (HFSC / HTB): caps the download at the upload ×
    a ratio, so the upload always has room for the download's ACKs.
  - **TCP MSS clamp**: on a slow direction, makes TCP packets smaller, so a
    game packet waits less behind a full-size one. The **MSS gate** sets
    what counts as slow, and shows only while the clamp is in use.

The rates and queue values in force are on **System → Status**; the
counters are on **Live → Stats**.

### Rules

- **nft ruleset** — how traffic is given its mark:
  - **Adaptive** (default) decides each connection once, at its first
    packet. Traffic you have listed (gaming and low-priority devices, the
    bulk, video-call and VPN ports, DNS, ping) keeps its class for the life
    of the connection, except that a gaming flow as busy as a stream (over
    the UDP fast-flow rate, or about 2 Mbit) drops to Low while it stays
    that busy. Everything else moves as its behaviour changes:
    - a slow TCP connection goes up to Video;
    - steady small UDP goes up to Voice;
    - a busy UDP flow drops to Low;
    - a connection that takes a large share of the line for 10 seconds goes
      to Bulk. So do a device's connections that do so together, as with a
      download split over many connections.
  - **Advanced** marks every packet by its port, its size and its
    connection's packet rate.
  - **Simple (SGS)** is the SimpleHFSCgamerscript rules QoS-Ex grew from. It
    gives each connection one class, held for 30 s (TCP) or 5 s (UDP), and
    runs the fewest rules per packet.
- **Wash DSCP Down** — clears DSCP marks on download traffic, and ignores
  marks your devices set themselves, so only QoS-Ex's marks count. The
  download is classed by QoS-Ex's own mark, so a mark set by a remote
  server or your ISP cannot lift traffic into the Gaming class or CAKE's
  Voice tin: traffic QoS-Ex has not classed, such as the router's own, goes
  in the default class (HFSC / HTB) or the Best Effort tin (CAKE). Under
  CAKE the first packet of a connection opened from outside is the
  exception. With it off, a mark a device sets itself is kept, except that
  a Gaming device's game traffic and a Low priority device's traffic are
  still classed by those lists. Only QoS-Ex's own nine marks (see the
  classes above) carry over to the download; any other mark a device sets
  is kept on its upload under Simple and Advanced, and its download goes in
  the default class (HFSC / HTB) or by the mark it arrives with (CAKE).
  Adaptive classes such traffic like any other unlisted traffic.
- **Wash DSCP Up** — clears DSCP marks on traffic leaving to the internet,
  after QoS-Ex has used them.
- **DSCP rules** — one switch per rule, named for the mark it sets, and the
  thresholds those rules use. Under Adaptive also: the Bulk share and time,
  the P2P connection rate and the VPN ports.
- **Active ruleset** — the rules as loaded, folded away until you open it.

---

## System

### Status

The page to open when something is wrong. It shows:

- five tiles: **Uptime** (with the version), **Service** (running, Ping
  Filter only or stopped), **Shaper** (the queue type), **Shaped** (the rates
  in force) and **Path** (the WAN device, and the download device under it);
- **Health**, one check for each part of the setup, in the order a fault
  spreads: root queue → download queue → mirror device → DSCP restore →
  ruleset → service → interface hook. A fault in one part breaks the parts
  after it, so **the first red check is the cause**.
- warnings for a WAN interface that is not your line, flow offloading left
  on, conntrack accounting off, and mwan3 with an `mmx_mask` that overlaps
  the connection-mark bits QoS-Ex uses;
- the rates in force, the installed files, each class's queue (the CAKE
  settings under CAKE), the class rates (HFSC / HTB), and the gaming and
  low-priority devices by name.

Rows that do not apply to your queue type or rule set are left out. Missing
packages are listed with the command that installs them. The same report as
text is `qos-ex.sh status` over SSH.

### Logs

The shaper log, the Ping Filter log and the last update's log, sized to
share one screen (each scrolls inside its card), each with a
**Last 50 / 200 / 1000 lines** choice, plus any rule set load error. Errors
are red and warnings amber. **Refresh**, at the right of System's tab row,
reads them again. **Clear logs**, beside it, empties them and removes the
rule set error files; the update log is left alone while an update runs.

### Maintenance

**Versions & updates** — the installed versions against the latest in
QoS-Ex's package feed for the branch: LuCI app, Ping Filter, shaper. Each
version carries the package's build number (`-r430`): two test builds of a
branch can differ only there. A part whose new version is on GitHub but not
yet in the feed reads "not in the feed yet": the feed is built a few
minutes after each change.

- **Check now** looks again (a login that may change settings only).
  **Check automatically** (on by default) looks at most once an hour, when
  QoS-Ex is opened.
- **Update now** updates the `qos-ex` package from the feed and keeps
  your settings. Only what changed restarts:
  - an update of the shaper pauses shaping for a few seconds;
  - an update of the Ping Filter restarts only the Ping Filter;
  - an update of the web app logs you out, and you log in again to load the
    new app.

  When the router has the public key `/etc/qos-ex/usign.pub`, Update now
  also checks the manifest's signature (`SHA256SUMS.sig`, with `usign`)
  before trusting the installer: a missing or wrong signature stops the
  update, with the reason in the update log. A router without that file
  behaves as before.

  A router still on the QoS-Ex 1.x script install is moved to the package
  by its next update, with its settings.

  The update's output is on **System → Logs** (Update log). A failed check
  or update is written there with its reason, and the card links to it. Only
  one update runs at a time: a page opened during an update, from LuCI or
  over SSH, shows it running. While one runs, **Check now**, the branch
  list and **Uninstall QoS-Ex** are greyed.
- **Changelog →** opens the changelog on GitHub, for the branch updates
  come from.
- **Advanced → Update branch** — `main` (releases, the default) or `dev`
  (testing builds). When the branch picked is not the one installed, **Update
  now** becomes **Switch to main** or **Switch to dev**, and installs the
  package of that branch's feed, older or newer. A router whose branch was never picked
  stays on the branch it was installed from.

**Diagnostics** — **Generate debug report**, then **Copy report**, **Copy
for forum** or **Save .txt**.

- The report leaves out your home location, the router's name (unless it is
  the stock OpenWrt), its public addresses and IPv6 prefixes, your LAN and
  private addresses, your gaming and low-priority devices' addresses, and
  every MAC address. The addresses of the servers your devices talk to stay
  in.
- To report a problem on a forum, press **Copy for forum**, paste it into a
  new post and fill in the three lines at the top. For GitHub, copy the
  report, follow **Report an issue** and paste it into the form's Debug
  report box.

**Disable flow offloading** is here too, for when Status says it is on.

**Auto Setup** — **Run Auto Setup** brings the Auto Setup tab back. Your
settings stay as they are until you apply new ones. **Undo last Auto Setup**
puts back the settings the last Apply changed, as they were before it
(anything changed since stays), shaping on or off as it was then (off again
after a first setup), and opens the Auto Setup tab again. An Apply that
changed nothing leaves the earlier one to undo.

**Settings backup**:

- **Download settings** saves every QoS-Ex setting in one file, `QoS-Ex
  Settings.cfg`.
- **Restore from file…** checks the file first. One that was edited, cut
  short or is not a QoS-Ex settings file is refused; older `.qosex` and
  `.txt` backups are still accepted. It then puts the settings back and turns
  QoS-Ex on or off as the file says. If the file was saved before setup was
  finished, QoS-Ex opens on Auto Setup.

The settings from before a restore are kept as `/etc/qos-ex/config.bak`.
Server history is not in the file.

**Danger zone**

- **Reset to defaults** — erases the settings and turns QoS-Ex off: shaping
  stops, the Ping Filter is turned off, QoS-Ex no longer starts at boot, and
  flow offloading goes back to how it was. The old settings are kept as
  `/etc/qos-ex/config.bak`. QoS-Ex then opens on **Auto Setup**. The
  settings Auto Setup picks are left empty for it to fill; **Manual setup**
  fills them with the defaults instead.
- **Uninstall QoS-Ex** — removes the `qos-ex` package (the shaper, the
  Ping Filter, this app), the settings, the saved server history, the
  installer in `/root` and QoS-Ex's package feed. The packages QoS-Ex
  needed stay, and flow offloading goes back to how it was before QoS-Ex.
  LuCI then logs you out; when you log back in, QoS-Ex is gone from the
  menu.

### Theme

The look of the QoS-Ex pages and the Overview cards. Each pick is saved at
once: no **Save & Apply**, and the shaper is not touched. The pages change
without a reload, and the pick applies to every browser on the router.

- **Theme** — **LuCI** (the default: the QoS-Ex look in the LuCI theme's own
  colours, light or dark as LuCI is) or **QoS-Ex** (dark greys with a teal
  accent). Same layout and styling in both; only the colours differ. A third
  place is held as "Coming soon". A router that had Navy, Ember or Violet
  saved falls back to QoS-Ex.
- **Overview modules** — which cards the Overview shows, at least 3 and at
  most 8, by room: small cards are 1 point, mid 2, large 3, up to 12 in
  all. See [Choosing and moving the cards](#choosing-and-moving-the-cards).
- **Reset card layout** — puts the Overview cards back where they start.

The look changes only the QoS-Ex pages. LuCI's menu, header and other pages
keep the theme chosen in **System → System → Language and Style**.
