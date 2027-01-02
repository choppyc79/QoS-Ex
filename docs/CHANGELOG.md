# Changelog

The three QoS-Ex scripts are versioned independently. The first digit names
the script — `1.x` LuCI app (`QoS-Ex-luci-app.sh`), `2.x` Ping Filter
(`QoS-Ex-PF.sh`), `3.x` shaper (`QoS-Ex.sh`) — and only a script that changed
is bumped.

Current: **LuCI app 1.5.5.65 · Ping Filter 2.2.0.12 · shaper 3.3.2.22**

## Installer

- Fixed: an update that could not read QoS-Ex's package list (a wrong signature, no answer from the feed) could end with "already up to date". It now stops and says why, and so does one whose new version needs a package no feed has.
- Fixed: a switch of branch that failed half way on apk could leave QoS-Ex held at one version, and every later update said "already up to date". The next update now frees it.
- Changed: an update or a branch switch reads only QoS-Ex's own package list, no longer every feed's. OpenWrt's lists were most of an update's time when their server was slow. Every list is still read on a first install, when a new package is needed, and when our list does not load.
- Fixed: when `speedtest-go` does not install, the installer now says why. A package missing from the router's feeds is told apart from a failed install, which shows apk's or opkg's own error, and a failed download is tried again.
- Fixed: a package download cut off part-way (apk: "Connection aborted", wget error 4) is tried up to three times.

## LuCI app 1.5.5.65

- Changed: the class graphs on Live → Stats sit in tight rows, as on the Overview's **Traffic by class**: the class at the left, and the rate now, its share and its peak at the right. The empty space between them is gone.

## LuCI app 1.5.5.64

- Fixed: with the Footstrap theme the column titles of the Servers list and the Dashboard's Quality ladder scrolled away with the rows. They stay at the top of the box now.
- Changed: the Quality ladder no longer looks like a box inside a box: its table sits straight on the card.
- Fixed: a table scrolled sideways jumped back to the left at each refresh: Gaming flow on the Overview, Lag spikes, and the Dashboard's Now playing row.
- Fixed: Gaming flow on the Overview cut off ordinary IPv4 addresses, and its Total column ran off the card under Bootstrap. Its columns fit their contents now, in slightly smaller text when the card is narrow.
- Fixed: on a phone an IPv4 address in the Servers list broke over two lines, and under Footstrap the Allow, Block and × buttons ran past the end of the table.
- Changed: every scroll box can be reached and scrolled with the keyboard, warnings in the logs are readable on a light page, and a device name cut short in Setup and Auto Setup shows in full when pointed at.

## LuCI app 1.5.5.63

- Changed: with no game on, the Overview's **Ping** card shows your last match (average ping, server, when, how long, score, packet jitter and gaps) and how many servers are seen, allowed and blocked. It used to be a large dash and one line.
- Fixed: the card's title cut the tails off letters such as g under LuCI's Bootstrap theme.

## LuCI app 1.5.5.62

- Security: a device on the LAN could give itself a name holding HTML, and the Overview's **Top devices** card ran it as script in the browser of whoever was logged in. Names are shown as plain text now, and so are the Ping Filter card, the Dashboard's last match line and the update messages, which were built the same way.
- Fixed: when the router refuses or times out a call, every page says so. Before, the page read as off or empty.
- Fixed: a login with read access only can look at every page but no longer finds buttons, switches and sliders that do nothing. They are greyed out and a line at the top says why.
- Fixed: **Shape the line…** showed on the Overview all the time under LuCI's Bootstrap theme. It shows only when the Ping Filter runs without shaping.
- Fixed: the Health card took the device names out of the WAN mismatch warning in **Needs attention**.
- Fixed: the Map's **always allowed** and **always blocked** keys could not be read on a light and a dark page, and Maintenance was wider than a phone's screen.
- Fixed: under a theme that swaps pages in place (Footstrap), each visit to the Overview left its click, key and resize handlers behind.
- Changed: rows that open and the filter chips work from the keyboard, the Map's sliders and the log pickers have names for screen readers, and the On / Off switches are a darker shade so that their text can be read.

## LuCI app 1.5.5.61

- Changed: the Ping Filter's **Jitter** is now **Packet jitter**, and **Stutters** is now **Packet gaps**. Both are timed on the game's own packets, not on the ping, so packet jitter can be higher than the ping's range. Hover either for what it means; the **Last match** card says so in a line. The figures and grades have not changed.

## Ping Filter 2.2.0.12

- Changed: the live flow report says packet jitter, as the LuCI app does. Nothing is measured differently.

## LuCI app 1.5.5.60

- Changed: the tiles on Live → Lag Monitor fit on one line. **Server played** and **Router CPU** are gone, as the chart below shows both, and **Game packets** is now part of **Game queue**.

## LuCI app 1.5.5.59

- Added: with HFSC or HTB, Live → Lag Monitor shows a ping for the Voice and Low classes, as tiles and as lines over 5 minutes or 24 hours. Needs shaper 3.3.2.22.
- Added: a **Game server** line on the same chart: the Ping Filter's ping to the server you play on, during a match.

## LuCI app 1.5.5.58

- Changed: **Throughput** on Live → Stats shows the total against the shaped rate, then a graph for each class on its own scale. The classes used to be stacked on one scale, where a big download hid the rest.
- Changed: the charts on Live → Stats, and the 5-minute ones on Live → Lag Monitor, open a minute wide and widen to five as readings come in.
- Added: the browsing, downloads and gateway tiles on Live → Lag Monitor show the typical ping of the last 5 minutes and the figure 95% of pings stayed within.
- Changed: the big figures use the page's own font with fixed-width digits, and rates on Live → Stats and the Overview have fewer decimals. The counters table keeps them.
- Changed: drops on Live → Stats count the last 5 minutes, and only dropped game packets are red. Drops in other classes are how a download is slowed. The counters table still has the total since start.

## LuCI app 1.5.5.57

- Fixed: the big ping under **Now playing** (Overview and Ping Filter Dashboard) was the lowest ever kept for that server. It is now the last reading taken while you play, with the lowest beside it. The Dashboard's **Ping now** tile, the Radar's label, and the Overview's **Ping Filter** and **Gaming flow** cards follow it.
- Fixed: **Bufferbloat** and **Last speed test** on the Overview graded the ping only, so they could show a better grade than Auto Setup for the same test. They now also take the worse of the ping and the web requests.
- Fixed: with CAKE, a class that sent nothing kept showing its last wait on Live → Stats and **Traffic by class**. It now reads 0.
- Fixed: the Overview's **Lag Monitor** card spilled out of its frame in the Footstrap theme, and its graph drew a 1 ms wait at full height. The graph's scale now goes to at least 10 ms.
- Fixed: with CAKE, Gaming and Voice had the same colour on Live → Flows.

## LuCI app 1.5.5.56

- Changed: **Traffic by class** on the Overview has a graph for each class, download and upload, over the last 5 minutes. Each is drawn to its own peak, so a quiet class shows as clearly as a busy one. Beside it are the rate now, its share of the traffic and the peak. Each way's total against the shaped rate is at the top.
- Fixed: a small share on that card read 0%; it now reads <1%.

## LuCI app 1.5.5.55

- Fixed: the 5-minute charts on Live → Lag Monitor drew a line across a time with no readings.
- Fixed: the Overview's **Lag Monitor** card gave the average and peak of about 25 minutes, not the last 5.

## LuCI app 1.5.5.54

- Changed: when the manifest's signature does not verify, **Update now** says that a merge is probably being signed and to try again in a few minutes.

## LuCI app 1.5.5.53

- Fixed: the **Game packets** chart on Live → Lag Monitor broke into pieces wherever a reading had no game packets. Both lines now run along the bottom there. On the 24-hour chart a break is left only where Lag Monitor was not running.

## LuCI app 1.5.5.52

- Fixed: Live → Lag Monitor scrolled back up at every refresh.

## LuCI app 1.5.5.51

- Added: Live → Lag Monitor shows **Game packets** a second, down and up, as a tile and a chart of its own over 5 minutes or 24 hours. The chart is there only when a game has run in that time. A red bar is a reading with dropped game packets. Needs shaper 3.3.2.18.
- Added: the cause **Game packets dropped** in the lag spike log, the Overview module and the Last match card, with a link to the Gaming rate (HFSC, HTB). Other spikes say how many game packets were dropped during them.
- Changed: the 24-hour chart is saved to flash once an hour, so a reboot no longer clears it.

## LuCI app 1.5.5.50

- Changed: a new chart design on every page, in place of the ribbons and the gauge of 1.5.5.48. Each chart ends at the right in the value now, with the class or line named beside it (on a phone, in a key under the chart). The line moves on smoothly between readings, and stands still between them with the browser set to reduce motion. Point at a chart to read that moment on every chart of the group; point at a name, or tap it on a phone, to pick one out. Drops, ECN marks and lag spikes are a red bar along the top, as long as they lasted. A lone spike in the queue delay no longer squashes the chart: it runs off the top, with its peak beside the title.
- Changed: **Throughput** on Live → Stats is the five-minute stacked chart again, with the line at the shaped rate and the hover reading. Under it, the game class has a chart on its own scale, so a small game stream shows beside a big download.
- Changed: Ping Filter → Dashboard gives jitter and packets a second a chart each, no longer one scale for all three. The ping is red only where it passes the limit.
- Added: Live → Lag Monitor marks the lag spikes and lost connections on the ping chart, over 5 minutes and 24 hours, and its hover reading has the router CPU too. **Prime Time** names the best and the worst hour's figures, and reads out the hour pointed at.
- Changed: **Traffic by class** on the Overview shows each direction filling toward its shaped rate, then each class's download, upload and wait.
- Changed: **Gaming flow** on the Overview charts five minutes of game traffic, up from one.
- Added: Live → Flows has a **Trend** column, a small chart of each connection's download and upload rate.
- Changed: the Overview radar has a scale at the rim, a line to the server in play and its name and ping beside it. Not router-tested.

## LuCI app 1.5.5.49

- Added: Live → Lag Monitor's chart has a **24 h** button. It shows the last 24 hours the router already keeps, one point every 5 minutes (the highest minute in each). A reboot clears it.
- Fixed: **Prime Time** was empty. It drew the Gaming queue's wait, which is 0 ms in nearly every hour; it now draws the browsing ping of each hour, from the history already saved.
- Added: the lag spike log, the Overview module and the Last match card name the new causes **Connection lost** and **Internet lost**, and show the browsing ping when that is what rose (shaper 3.3.2.17).

## Shaper 3.3.2.22

- Added: with HFSC or HTB, Lag Monitor pings in the Voice (1:11) and Low (1:14) classes too. They are for the page only and never start a lag spike. Nothing is sent in the Gaming class (1:10). CAKE gets no new ping: its Voice tin is the game's.
- Added: the 24-hour history keeps those two pings and the game server's.

## Shaper 3.3.2.21

Lag Monitor:

- Changed: a lag spike or a lost connection is logged when 3 of the last 5 readings are bad, no longer 3 in a row. Lag that comes and goes was never logged.
- Changed: the Downloads ping goes to a second address (8.8.8.8), the browsing ping stays on 1.1.1.1. Trouble at only one of them is no longer logged as your line's. New setting: `lagmon.target2`.

## Shaper 3.3.2.20

- Fixed: Lag Monitor's game packets dropped to about half for one reading every 30 or so with 1-second readings, and the line speed with them: time was counted in whole seconds.

## Shaper 3.3.2.19

Lag Monitor:

- Fixed: the 24-hour chart showed figures under the wrong names (the gateway with the downloads ping, a ping with the line's speed) for every minute in which game packets never waited, and Prime Time left those minutes out. The last 24 hours are put right at the update where the router still holds them; Prime Time fills in from now on.
- Fixed: a lost connection was closed in the log after about 25 minutes (5 with 1-second readings) while it was still down.
- Fixed: after a change of WAN or ping target, a higher normal ping was logged as one long lag spike.
- Fixed: with CAKE, the last wait of a game could stay on show after the game ended, and be logged as a spike.
- Fixed: a long lag spike with a few lost pings in it was logged as a lost connection.
- Fixed: with readings a minute apart, some had no game packet or drop count.
- Fixed: a full flash could replace the saved 24 hours with a cut file.
- Fixed: two lines in the system log at each reading while the WAN was gone.

## Shaper 3.3.2.18

- Added: Lag Monitor counts the packets and the drops of the Gaming class (CAKE: the Voice tin, so calls too) from the queue output it already reads. It sends nothing in that class. CAKE's `besteffort`, `precedence` and `diffserv8` have no tin of the game's own, so nothing is counted there.
- Added: two or more game packets dropped in one reading, and at least 1% of them, log a lag spike at once with the cause **Game packets dropped** (`drop`). A game that stops sending is not logged.
- Added: the last 24 hours are saved to `/etc/qos-ex/lagmon/minutes` once an hour and on a stop (one line per 5 minutes, about 15 KB), and read back after a reboot. Not router-tested.

## Shaper 3.3.2.17

- Added: Lag Monitor logs lag outside the router. A spike also opens when the browsing ping stays `thr_ms` over its lowest of the last hour and either the gateway's ping rose with it or the line is under `full_pct` of its shaped rate (on a full line the browsing ping can wait behind your own traffic, which a game does not). Before, only a wait in the Gaming queue opened one, so lag at the ISP or past it was never logged.
- Added: Lag Monitor logs a lost connection: both internet pings unanswered for `bad_n` readings after they had answered. **Connection lost** = the gateway did not answer either; **Internet lost** = it did.
- Fixed: a spike in which the Gaming queue itself waited could be put down to the ISP; it now reads **QoS-Ex queue**.
- No new pings, and nothing goes in the Gaming class. Not router-tested.

## LuCI app 1.5.5.48

- Changed: traffic is drawn as ribbons, one per class, flowing over the last minute: **Throughput** on Live → Stats (each grid line is ten times the one below, so a game's small stream shows beside a big download) and a new chart in the Overview's **Gaming flow** card. The five-minute stacked chart, its hover reading and its dashed line at the shaped rate are gone; the rate, the share in use and the five-minute peak stay above it. With the browser set to reduce motion the ribbons only move when a reading comes in.
- Added: **Traffic by class** on the Overview has a gauge of how much of the shaped rate is in use, download outside and upload inside.
- Changed: the ping and delay charts stay flat and glow. On Ping Filter → Dashboard the ping line turns from green to amber to red as it nears the limit.
- Changed: Lag Monitor draws **Router CPU** in its own strip under the pings, no longer over the ms scale.
- Changed: new class colours that stay apart for colour-blind readers; Voice and Video were close to the same colour.
- Fixed: the class bars in **Traffic by class** had no room on a phone. Not router-tested.

## LuCI app 1.5.5.47

- Fixed: an open list was cut off at the bottom edge of its card, which hid some of the choices: **Watched devices** and **Only these countries** on Ping Filter → Settings and, under the Footstrap theme, **Download shaped on**, **Diffserv mode** and **ACK filter** on Setup.

## LuCI app 1.5.5.46

- Added: Ping Filter → Dashboard has a **Last match** card (**This match so far** while you play): the server, when and how long, average, lowest and highest ping, jitter, stutters, and the lag spikes Lag Monitor logged during it with their causes. The ping range needs Ping Filter 2.2.0.11; older matches show the server's ping only.
- Added: Live → Lag Monitor has a **Shaping grade** (A+ to F): how much longer game packets take while the line is busy, which is the Gaming queue's wait plus the rise of the gateway ping. It uses the readings held (about 25 minutes) since the shaper last started, and needs about 30 seconds of busy line. The shim's `lagmon` reply carries the shaped rates and the shaper's start time for it. Not router-tested.

## Ping Filter 2.2.0.11

- Added: each line of the play history also keeps the in-play ping readings (how many, their sum, the lowest and the highest) and when the match began; `pingfilter sessions` prints them as `avg`, `low`, `high` and `start`. Older lines stay as they are. What is allowed or blocked does not change. Not router-tested.

## Shaper 3.3.2.16

- Added: Lag Monitor records the busiest core's softirq share (%) with every reading, one more column in the readings, the per-minute and hourly lines (the highest there), and the same figure for the length of a spike on the spike's line. Nothing in the queues or the classifier changed. One small `/proc/stat` copy and an awk a reading (every 5 s by default).

## LuCI app 1.5.5.45

- Added: Live → Lag Monitor has a **Router CPU** tile (the busiest core's softirq share), a dotted line on the 5-minute chart (its own 0 to 100% scale), and a spike caused by the router's CPU shows the figure in the Cause column, for example "Router CPU (88% softirq)". Needs shaper 3.3.2.16; older spikes show the cause without a figure.
- Fixed (audit 17 minor findings): a device added with the Add box stays in the list after Save; the Dashboard and Settings → Tools no longer show the setup card, or "Ping Filter off", when the first Ping Filter call fails; a failed config reload leaves the page waiting for the next reload instead of drawing the defaults; Stats says the router did not answer instead of "shaper not running" when one call fails; blocked servers sort first, as intended, in a shared Map dot; the Map popup marks an estimated ping with "~" and names a handshake reading correctly; the MSS gate value stays saved while the clamp is Off; an out-of-range Headroom left in the config shows as 90 (what the shaper uses) and no longer blocks Save; Uninstall is refused, and greyed, while an update runs; opening Auto Setup during a speed test no longer starts a second set of suggestions beside it.
- Fixed (audit 17 nits): the Map home pin no longer jumps back during a save; Settings no longer breaks on a `#` in the address that is not a section name; the Live → Flows box is sized on a Footstrap revisit; a log scrolled to the top is no longer pulled to the bottom; "Check automatically" works after a failed first check; the Status page and LuCI's Status → Overview tile read the config again on each refresh; the "In use now" line on a mode being tried shows as text.
- Fixed (shim and installer): Import settings checks the file on its own, not merged with changes staged on the router; a settings backup is made even when a folder was left at `/tmp/qos-ex.bak`; the update download reports a failed SHA256SUMS fetch as that, not as "being published"; the live counters read the start stamp with fewer processes a poll; a left-over result file of an earlier run is not read by a reused process id; the SSH installer waits for LuCI's session service before ending sessions; the help lists Auto Setup; the app installer no longer tries `QoS-Ex-install.sh -n` to fetch files (it only reports what it would do).
- Fixed: the rpcd shim's `update_check` no longer outlasts rpcd's 30 s when GitHub does not answer: each fetch is bounded to 8 s, and a "did not finish" result is stored first, so the next page loads do not start another check for 5 minutes.
- Fixed: a `pf_status` call can carry `peek`, as `pf_servers` can, and Maintenance and Settings use it. Those pages no longer tell the Ping Filter daemon that a page is watching it.
- Changed: the Unpin button's tip says what it does: it forgets the server, so it is judged again from scratch (docs/LUCI-GUIDE.md said only "judged again").

## Shaper 3.3.2.15

- Fixed: HFSC/HTB ACK thinning passed fewer ACKs than documented. A packet that survived the xfast or fast drop chain fell on to the next tier, so the drop chances multiplied (a flow over the fast rate passed about 1.25% of ACKs, not 5%; over xfast about 0.006%, not 0.5%). The two upper tiers now use `goto`, so a flow over a tier gets that tier's pass rate (0.5%, 5%, 25%). Not router-tested.

## LuCI app 1.5.5.44

- Added: Setup > Gaming class has a "Gaming rate ceiling (Mbit)" field (`game_max`).

## Shaper 3.3.2.14

- Added: `game_max` (default 50 Mbit, 0 = off) caps the HFSC/HTB Gaming class rate. Shaped rates under about 330 Mbit are unchanged; on 1800 Mbit the class drops from about 243 Mbit to 50 Mbit and its burst from near the full line to 500 Mbit. On HTB it is a hard limit, so cloud gaming or big video calls marked as gaming are the traffic to watch.

## LuCI app 1.5.5.43

- Changed: Status (Pro) now opens with the five tiles, then Health. The tiles are larger, Service has a status dot, and Path no longer wraps (WAN on top, download device beneath). Health checks are softer chips, warnings sit in an amber note, and the label/value cards have muted labels and roomier rows. With CAKE (no class rates) the Traffic Shaping and Packet Classification cards sit side by side. Nothing was removed.

## LuCI app 1.5.5.42

- Changed: on the Logs page the three logs are shorter, sized to share one screen (each still scrolls inside its card).

## LuCI app 1.5.5.41

- Changed: the QoS-Ex tile on LuCI's Status > Overview now looks like the app's Overview modules (soft rounded boxes, readable labels on dark LuCI themes) and no longer has the "Overview →" link.

## Update signing

- Added: `SHA256SUMS.sig` is made on dev by the `sign` workflow after each merge. The installer checks it when the router has `/etc/qos-ex/usign.pub`, and installs that key only from a branch whose manifest verifies (needs `usign` on the router). Lint holds a pull request into main until the signature verifies.

## Shaper 3.3.2.13

- Changed: a brand-new install starts like Reset to defaults: WAN, speeds, queue, nft mode, link layer, overhead and Ping Filter lite are blank until Auto Setup applies (or Manual setup takes the defaults). Existing configs are untouched.

## Ping Filter 2.2.0.10

- Added: the servers report's `drops` also carries `udp`, the game UDP packets counted since the filter started (accepted plus dropped).

## LuCI app 1.5.5.41

- Added: Update now can check the manifest's signature. When the router has the public key at `/etc/qos-ex/usign.pub`, the update needs `SHA256SUMS.sig` (made by `tools/signmanifest.sh`) to verify with `usign` before the installer is trusted; a missing or wrong signature stops it with the reason in the update log. A router without that file behaves as before. Nothing installs the key yet.

## LuCI app 1.5.5.39

- Fixed: the saved GitHub token is no longer put on a `wget` command line (visible in `ps`). The token is sent with curl only; with no curl the update check says "the saved token is not sent: curl is not installed" and tries anonymously, which works for the public repo.
- Fixed: a script install or update restarts rpcd when a reload does not bring the `qos-ex` object back, as the package install already did, instead of only asking for a restart.
- Changed: the installer's view section heading names what it installs (it said "11 pages").

## LuCI app 1.5.5.38

- Changed: LuCI is the default theme, and the default Overview is Ping and Shaper on top, Radar beside Gaming flow over Ping Filter, then Traffic by class (12 points; Ping Filter packets is off). Only routers with no saved choice change: a saved theme (`settings.colour`), module list (`pro_mods`) or layout (`pro_layout`) is kept. A router that never saved a theme moves from QoS-Ex to LuCI colours; pick QoS-Ex under System > Theme to keep the old look.

## LuCI app 1.5.5.37

- Removed: the Overview headline ("Your game is N ms away", "Ready for your next match" and the others above Ping).
- Added: Overview module "Ping Filter packets" (System > Theme, 1 point): game packets accepted and dropped, all servers together, and the share stopped. While a mode is tried it shows "would be stopped".

## LuCI app 1.5.5.36

- Changed: the Map popup shows 2 servers at a time (was 4); a location with more scrolls. Cards are a little tighter so the two fit a smaller box.

## LuCI app 1.5.5.35

- Changed: the Map popup shows each server as a card: IP, state and ping on top, then detail chips that wrap instead of being cut off (grade, jitter, live packets/s, packets blocked, distance, sessions, expiry in minutes, hours or days), then labelled Always allow / Always block buttons (the old A and B). Long lists scroll in a capped box with a thin bar, cards that snap into place and a fade at the foot. The popup is wider on desktop and narrower on phones, and on a phone the map slides to bring a popup fully into view.
- Changed: the Servers list, the Ping Filter lists and the device box scroll with a thin bar in the theme's colours instead of the browser's wide arrowed one; the Servers list gets a rounded frame.

## LuCI app 1.5.5.34

- Added: a server's popup on the Map shows its live packet rate (packets/s) while your device is talking to it, and, once a server has had packets stopped, how many (or how many would be, while a mode is tried). Needs Ping Filter 2.2.0.9 for the counts.

## Ping Filter 2.2.0.9 · LuCI app 1.5.5.33

- Added: the Ping Filter counts the packets it stops. Every block (a verdict, the Always block list, a country, a Ping Catch /24) feeds one counter, and each blocked server keeps its own packet count in a small counting set, so the count survives the once-a-minute re-put of the block. The hold has a counter of its own. While a mode is tried (Try first), the packets of the servers it would block pass and are counted as "would be stopped". The Dashboard's Allowed tile adds "N packets stopped" (or "would be stopped"), and a Servers row shows the packets beside its state. Counts start when the filter's table is built (start, restart or a full rebuild). New JSON fields: `drops` (`blocked`, `held`, `would`) and per-server `drop_pk`. Idea from Lobbyfence's per-zone counters. Not router-tested, nor the upgrade over a running table.

## LuCI app 1.5.5.32

- Changed: on the Overview, click a card to select it; a grip at its top then moves it and a handle in its corner resizes it. This replaces the hover handles, which vanished from cards whose content is rebuilt as it updates (the Ping card, Gaming flow). Links and buttons in a card still work; click elsewhere or press Esc to let go.
- Added: System > Theme lists every Overview card, including **Ping** (Now playing) and **Shaper**, each with its own switch, tagged small, mid or large by the room it takes (1, 2 or 3 points). At least 3 stay on, at most 8, and the points add up to at most 12, so the page stays compact; switch one off to add another. The default set is Ping, Bufferbloat, Shaper, Traffic stats, Radar and Gaming queue (12 points); Gaming flow and Best servers are switched on from there. The choice is saved as `settings.pro_mods`; a router that had `pro_modules` keeps its picks (and Ping and Shaper are on), even over the new limit, but cannot add until it is under.

## LuCI app 1.5.5.31

- Added: every Overview card (Now playing, Bufferbloat, Shaper, the traffic tiles and the picked modules) can be moved and resized. On a wide screen, hover a card: drag the grip at its top to move it, drag its corner to make it wider, narrower or taller. Letting go saves the layout at once (`settings.pro_layout`); there is no button. The cards sit on a 12-column grid (3 to 12 wide) and stack on a phone. System > Theme has **Reset card layout**. Which modules are on is still set there and still limited by the same budget; only their place and size are yours. New rpcd method `ui_layout`.
- Changed: the small modules' figures spread across the whole card when it is wide, instead of stopping at a set width.

## LuCI app 1.5.5.30

- Changed: calmer look. Cards, the banner, pills, tabs, bars and switches are soft and rounded, titles and tabs are plain sentence case, and the glow, cut corners, background grid and LED-segment meters are gone. Layout, pages, modules and every function are unchanged.
- Changed: System > Theme now offers two themes, **QoS-Ex** (the dark greys with the teal accent, as before) and **LuCI** (the same look in the LuCI theme's own colours, light or dark as LuCI is), plus a "Coming soon" place-holder for a third. The Navy, Ember and Violet colour sets are removed; a router that had one saved falls back to QoS-Ex.

## LuCI app 1.5.5.28

- Changed: the **Try first** button is gone from the Ping Filter **Ping** and **Distance** cards. Picking Ping, Distance, Casual or Competitive now tries the mode first: servers are graded but nothing is blocked until you press **Block now** (or **Stop trying** to go back). Watch only still applies at once.

## LuCI app 1.5.5.29

- Changed: the small Overview modules (Lag Monitor, Top devices, Last speed test, Health, Ping Filter, Updates) use their width. A card wider than about 520 px lays its figures out in columns, and Health's checks run across in a row, instead of every label and value being pushed to the two far edges. Narrow cards are unchanged. Pro look only.

## LuCI app 1.5.5.27

- Changed: Setup > Devices & Ports shows three lanes, Gaming, Normal and Low priority. Drag a device from one lane to another, or use the menu on the device (for the keyboard and touch screens). Same filter, Add by MAC or IP, and same saved settings as before; nothing else on the page changed.

## LuCI app 1.5.5.26

- Changed: the Overview opens with a one-line answer above the cards, such as "Your game is 34 ms away" with the server's location, or "Ready for your next match". It uses the figures the page already reads. The compact Radar and every module stay as they were; the full map stays on Ping Filter > Map.

## LuCI app 1.5.5.25

- Changed: Setup > Headroom is a slider from 50% to 100% instead of a list, with a live line showing the rate the shaper will use against the line rate (100% is off). The stored value is the same `bw_headroom`, so existing settings carry over, including values that were not in the old list.

## LuCI app 1.5.5.24

- Changed: the Overview modules show real figures. Lag Monitor: the game queue now, average and peak over 5 minutes, browsing ping, gateway, lost pings and the latest spike with its cause and how long ago. Top devices: each device's download, upload and share, and how many are active. Last speed test: download and upload with the share shaped, idle ping, bufferbloat and when it ran. Health: every install check with its state, uptime, line and qdisc. Ping Filter: the game, the server in play, servers allowed, blocked and held, the lowest ping. Updates: installed and latest version of each part. Bufferbloat has a word grade and the idle ping; Download and Upload show their 5 minute peak; Traffic by class shows the gaming queue wait and drops or marks. Nothing new is polled: it all comes from what the page already reads. Fixed: Download and Upload threw a script error on the first paint, before the second reading came in, and their figure is cut off no more: it shrinks to fit the tile at any width or font.

## LuCI app 1.5.5.23

- Changed: the secondary (dim) text is lighter in all four colour sets, so help text and captions read more easily. Green is now only for good status (a clear green, #46d36a) and the colour set's accent is only for links, selection and highlights; before, the two were nearly the same teal. The glow around the active card and the in-match banner is softer.
- Changed: the Pro look uses its own accent everywhere. Links, help icons and the primary buttons (Save & Apply) were LuCI blue and now follow the chosen colour. The Setup and Ping Filter section headings match the Overview card headings (small, upper-case, letter-spaced, neutral background, accent bar), and their corners are 4 px like the other cards. No layout or option changes.

## LuCI app 1.5.5.22

- Removed: unused code left over from the old themes and from Auto Distance and the game list. The shared page of every view that has a Pro page (Auto Setup, Flows, Logs, Maintenance, Overview, Setup, Stats, Status and the four Ping Filter pages, about 8,400 lines) is no longer installed: only Lag Monitor, which has no Pro page, is still a shared page. The installer no longer makes the `pingfilter` and `stock` view folders. Gone from `_helpers.js`: `THEMES`, `themeName`, the unused `scoreColor`, `clampN`, `svcControls` and `callNfterr` (the `nfterr` call stays on the router, for `qos-ex-check.sh`). About 80 style rules in `qos-ex.css` that no page uses are gone.
- Changed: each menu entry opens its page by name (`pro.<page>`) instead of choosing a theme first; nothing on screen changes. The Maintenance glance strip shows the Colour in use in place of the word Pro. The Theme section of the LuCI guide, and comments that still described the old themes, are corrected.

## Ping Filter 2.2.0.8

- Removed: Auto Distance, the port recorder and the game list (Ping Filter 2.2.0.3 to 2.2.0.7), as they were before 2.2.0.3. Gone with them: the `auto_distance*` and `auto_game` settings (a setting left in `/etc/config/qos-ex` is ignored), the `ports`, `games`, `games_refresh`, `games_list` and `ports_report` verbs, `/etc/qos-ex/games.tsv` and `pf-cache/ports.tsv` (an unused file left on flash is harmless), `games.tsv`, the game-ports issue form and the list tests. The entries below stay as history. Versions go up, not back, so routers take this as an update.

## Shaper 3.3.2.12

- Removed: the debug report's "game ports seen" section (3.3.2.10).

## LuCI app 1.5.5.21

- Removed: the Auto Distance settings (Games I play, Extra ports, wait, Radius and Ping Catch under Auto Distance), the Update game list and Report these ports buttons, and the "auto distance" Mode summary, in both themes.

## LuCI app 1.5.5.20

- Changed: QoS-Ex has one look, Pro, with the colour sets from 1.5.5.19. The QoS-Ex and LuCI themes are removed, with their theme picker, their pages under `view/qos-ex/stock/`, their CSS and the `ui_theme` call. A router whose config still says `theme 'default'` or `'luci'` simply shows Pro (the old key is ignored, nothing to migrate), in the Original colours unless another was picked. The shared pages that Pro reuses (Lag Monitor and others without a Pro page) are unchanged. Reverting this release restores the old themes.

## LuCI app 1.5.5.19

- Added: **System → Theme → Colour** (Pro theme): Original (the QoS-Ex greys with teal, the default), Navy (the old Pro colours), Ember (charcoal and orange) and Violet. A pick is saved at once for every browser (`settings.colour`, through the new `ui_colour` call) and the page recolours without a reload. Every Pro colour in `qos-ex.css` is now a `--px-*` variable, so a colour set is one block of variables. Layout and options are the same in every set; green for good and the other state colours do not change.

## LuCI app 1.5.5.18

- Changed: the Pro theme's colours are now the original QoS-Ex greys with the teal accent, in place of the dark navy. The layout, gaming look and every Pro option are unchanged; only the colours moved (panels, lines, text, the radar and the theme picker's Pro preview). The QoS-Ex and LuCI themes are untouched.

## LuCI app 1.5.5.17

- Fixed: Pro theme layout tidy. Overview → Best servers: every row is the same height, with the place on top and the address (and "in play") under it, so the ping bars start in one column (they stepped left and right before); on a phone the bar drops under the name instead of the name being cut off. Ping Filter → Settings → Tools: the buttons, notes and result box no longer touch the card edge. Setup → Devices on a phone: the device name and address sit above the Normal / Gaming / Low priority buttons instead of being squeezed to a few letters. Ping Filter Dashboard → Now playing: the server table fits the card, so Allow and Block are no longer cut off (Last seen is left out there). Maintenance → Download settings is styled like the buttons beside it (Pro and default).

## LuCI app 1.5.5.14

- Changed: Lag Monitor's Game ping and Game, UDP tiles are now one **Game queue** tile (and chart line, Overview module and Prime Time): the wait of game packets in the Gaming queue, in ms (shaper 3.3.2.11). Older spikes keep their figures.

## Shaper 3.3.2.11

- Changed: Lag Monitor no longer sends anything into the Gaming class (1:10 / CAKE's Voice tin), so that class carries game packets only. The game ping and the small UDP query are gone. It now reads the Gaming queue's own wait: HFSC / HTB, 1:10's backlog over the line rate (at least what a packet waits); CAKE, the Voice tin's peak delay. A spike opens when that wait stays `thr_ms` over its lowest of the last hour. The gateway ping now goes in the Video class (AF41, 1:12). `lagmon.udp_host` is no longer used.
- Lost: no round-trip time for the game class, so lag out on the internet that does not queue in your router is not seen as a Gaming spike. The Ping Filter's server ping goes in the default class, so Lag Monitor does not use it to open spikes.

## LuCI app 1.5.5.13

- Added: six more Overview modules in the Pro theme (System → Theme): Lag Monitor (game and browsing ping, the latest lag spike), Top devices (the busiest devices now), Last speed test, Health, Ping Filter and Updates. A new install, or one that never picked modules, still shows the original six; the new ones are off until switched on. The modules picked have a weight budget (the Radar counts as three, the others one, at most eight in all: what the original six come to), so the Overview never grows taller than it was. Pro theme only.

## LuCI app 1.5.5.11

- Fixed: Pro theme layout tidy. The Overview's radar / gaming flow / best servers row sat flush against Traffic by class (now the usual gap). On Maintenance the button rows wrap with a gap and keep clear of the text under them, and the Danger zone's labels, buttons and rules line up. On System → Theme the module cards centre their text and the tick box uses the accent colour. Pro theme only; no change to the other themes.

## LuCI app 1.5.5.12

- Fixed: Maintenance → Diagnostics keeps its size when a debug report is generated, and the report scrolls inside the box. Before, the box grew with the report (the Pro theme stretched the Auto Setup box beside it too). All themes.

## Ping Filter 2.2.0.5

- Added: a port recorder, observe only. For each play (a server and its port, quiet for 30 s ends it; at least 20 s and 200 packets to count) it keeps the server port, the console's port, seconds, packets, packets a second and whether a port of `auto_distance_ports` was one of them. No address is kept. Nothing it holds changes a block or a mode. `/usr/sbin/qos-ex-pf.sh ports` shows the last 200 plays and what is being played now; it is copied to flash with the other lists. It is to see which ports real games use before any learning or game list is built.

## Shaper 3.3.2.10

- Added: the debug report has a "game ports seen" section (the recorder's plays).

## Ping Filter 2.2.0.4

- Fixed: Auto Distance let the first server through when a game started. A server that reached game rate in the 2-3 s before the switch counted as being played, and the session guard kept it (to be blocked after the match). At the switch to distance, a server whose flow was first seen in the last 15 s is now graded at once, so it is cut if it is outside the radius. A flow older than that, or of unknown age (one first seen within 15 s of the daemon starting, so after a restart), keeps the session guard: a match running over a switch back to watch and again to distance is not cut. The way back to watch is unchanged.

## LuCI app 1.5.5.10

- Fixed: the Pro theme's Settings → Mode had no Auto Distance switch, ports or wait (only the standard page had them). The Mode tab's summary reads "auto distance" when it is on.
- Fixed: the Radius and Ping Catch settings Auto Distance uses were hidden while Block by is Ping; they now show when Auto Distance is on (both themes).

## Shaper 3.3.2.9

- Fixed: Auto Setup picked CAKE and cut the rates (1431 down, 1248 up on a line that carried 2290 and 2004) after a speed test whose queue checks never filled the upload rate. The queue check's own upload load (8 streams) carried only about 1.1 Gbit whatever queue it ran through, with the busiest core at 21-32% and nothing dropped, so CAKE, HFSC and HTB all looked equally short and CAKE won on `fit_cake_margin`. Two changes: the queue check runs its load unshaped first and doubles its streams (to 32) until it fills the rate; and a direction where every queue measured falls short with a core to spare and nothing dropped is taken as the load's fault, not a queue's: it neither picks the queue nor cuts the rate, and the page says so.
- Added: `tools/test-fitq.sh` replays that run's queue-check results (and an earlier good one) through the queue choice; CI runs it.

## Shaper 3.3.2.8

- Changed: speedtest-go is on by default: Auto Setup uses it for the main download and upload readings whenever it is installed, with no setting to turn on (`autosetup.speedtest_go 0` turns it off). A router without it, or a run it cannot read, uses the built-in test as before. An update from an older shaper moves a saved `speedtest_go 0` to `1` once. speedtest.net's terms for unofficial clients are not confirmed.
- Changed: the download queue checks (CAKE, HFSC, HTB) load the line from LibreSpeed from the first, not Cloudflare, which answered the repeats with HTTP 429. The upload queue checks stay on the test server (a LibreSpeed server can refuse a large upload: HTTP 413). A check that gets nothing from LibreSpeed runs from the test server once instead.

## Ping Filter 2.2.0.3

- Added: **Auto Distance** (`pingfilter.auto_distance`, off by default). From watch only (Block by Ping, limit 0), traffic of 3 or more packets a second on the listed UDP ports (`auto_distance_ports`, default 3074, on either end of the console's flow) switches the filter to distance, and it goes back to watch after `auto_distance_wait` s without it (default 60), even if another game is running. The switch is in memory only (UCI keeps your mode) and the re-grade keeps the server being played. A mode picked by hand wins until the next idle.

## LuCI app 1.5.5.9

- Added: Settings → Mode: the Auto Distance switch, its ports and its wait.

## Installer

- Changed: the installer also tries to add `speedtest-go` and `jsonfilter` (Auto Setup's speed test engine, on by default) when 16 MB of the writable flash is free. They are not dependencies of `qos-ex`: speedtest-go is built only for some targets, and a router whose feed lacks it must still install. A miss is only noted, and Auto Setup uses its built-in test.

## Shaper 3.3.2.7

- Added: an optional speed test engine (with its own loaded ping, so the bufferbloat grade stays). With `autosetup.speedtest_go` set to `1` and the `speedtest-go` and `jsonfilter` packages installed, Auto Setup's main download and upload readings come from speedtest-go, and the queue checks load the line from LibreSpeed instead of Cloudflare (whose HTTP 429 cut a queue check short). Off by default; only the two speed fields of its result are read and the rest (IP, place) is deleted unread. A run with no usable reading falls back to the built-in test.

## Shaper 3.3.2.6

- Fixed: Auto Setup's speed test could read a direction far below the line and call it "line" limit: 8 streams of short Cloudflare uploads read 993 Mbit up on a router that carried 1780. A reading held by neither the WAN port nor the router's CPU is now measured again with twice the streams (twice at most, up to 32), and a reading that rose by 15% or more is kept. The stream count that read highest is used for the queue checks. Cost: one or two extra 10 s runs in a direction that was not at the port or CPU limit.

## Shaper 3.3.2.5

- Fixed: Lag Monitor logged a lag spike that was open when shaping stopped (a restart, Ping Filter only) as one spike lasting the whole stop. Such a spike is now dropped.
- Fixed: after QoS-Ex's service was stopped (or during an upgrade), Live → Lag Monitor kept old readings and said it was starting. It now says it is waiting.
- Fixed: a lag spike only the UDP reading saw is put down to the router's CPU, not the ISP, when the router's busiest core was busy (the UDP reading is a small program run each time, which a busy CPU holds back).
- Fixed: the busiest device of a spike is found on every LAN-side network of the router (guest networks, any subnet size), not only the LAN's /24.
- Fixed: out-of-range `lagmon` values (`interval`, `thr_ms`, `full_pct`, `bad_n`, `good_n`) are taken as the nearest allowed; `bad_n 0` opened a spike on the first high reading, `full_pct 0` called every spike "line full".

## LuCI app 1.5.5.8

- Changed: the Overview's Download and Upload gauges name their share of the shaped rate in one unit ("<1% of 855 Mbit/s") instead of mixing kbit/s with Mbps.
- Changed: Overview: the Now playing figures sit centred in their card, and the Gaming traffic tile keeps a baseline for its sparkline while it has no samples.
- Changed: Overview's Gaming flow table keeps ports apart from the next address and shows them in the muted colour.
- Changed: the banner's settings (qdisc, mode, rate) are plain text so the state pills read first; the branch name shows what it is on hover.
- Changed: the Gaming devices, Ping Filter, Health and Updates rows share the same label and link columns.
- Changed: Live → Flows: Max rows has a label beside the refresh selector.
- Fixed: under the QoS-Ex Pro theme the Download / Upload figures were drawn over the gauge arc; they now sit inside it (and smaller on a phone). The same gauge caption, Gaming flow port spacing and Flows "rows" label apply to the Pro and LuCI-look pages.
- Fixed: muted text on a theme that does not define its own now meets WCAG AA contrast (it was 3.9:1 on white); the Pro theme's dimmest text is lighter.

## LuCI app 1.5.5.7

- Fixed: the Ping Filter's controls (sliders, mode cards, ×, Always allow / block, Try first, on / off) answered a second late every time; they answer as soon as the router is done again.
- Fixed: an × or Always allow / block that is still running after 15 s (the Ping Filter was busy with a scan) no longer shows ✓; the page says it is still working, and the server's row changes when it is done.
- Fixed: the QoS-Ex Pro Auto Setup page has the **Line type** list too, shows MPU by name, and marks a suggested Headroom.
- Fixed: Auto Setup's **Line type** list is greyed while a speed test runs.

## LuCI app 1.5.5.6

- Lag Monitor says it is waiting when nothing is shaped (Ping Filter only, or the shaper stopped).

## Shaper 3.3.2.4

- Lag Monitor runs only while QoS-Ex shapes the line: with both rates 0 (Ping Filter only), or the shaper stopped, it waits and starts again with the shaper.

## LuCI app 1.5.5.5

- New: Lag Monitor shows a **Game, UDP** tile and a dashed line on its chart: a small UDP query in the Gaming class, beside the game ping. A lag spike the UDP reading caught shows its figures in the Ping column, marked UDP.

## Shaper 3.3.2.3

- New: Lag Monitor also times a small UDP query (a DNS lookup to 1.1.1.1, one an interval) in the Gaming class. Some lines let ping through a queue that holds everything else, so the pings alone could read flat while a game lagged. A spike now opens when the game ping or the UDP reading stays over its lowest of the last hour; a spike only the UDP reading saw is put down to the ISP's network.
- New setting: `lagmon.udp_host` (default `1.1.1.1`, `off` = none).

## LuCI app 1.5.5.4

- Fixed: Auto Setup's **Bufferbloat, unshaped** grade could read A+ on a line with heavy bufferbloat, where the line lets ping through its queue. It now grades the larger rise of the ping and of small web requests, and says "web requests" when that is the one shown.

## Shaper 3.3.2.2

- Fixed: the speed test also times small web requests to the test server, idle and under load (`lat_idle`, `lat_down`, `lat_up` in the result, half a request's time so it reads like a ping). Some lines let ping through while everything else waits, so the ping alone could show no bufferbloat.
- Fixed: Auto Setup no longer says a line keeps its ping under full load (and offers **Ping Filter only**) when its web requests rose under load.

## Shaper 3.3.2.1

- Changed: Auto Setup's Headroom from the speed test also counts a direction measured from the LibreSpeed backup when it filled the WAN port. Cloudflare often limits repeat tests, so the download then comes from LibreSpeed and no Headroom was suggested.

## LuCI app 1.5.5.3

- New: Auto Setup's first step has a **Line type** list (Auto, Fibre / Ethernet, Cable, VDSL, ADSL, Mobile, Satellite). The overhead, MPU and Headroom suggested follow it.
- Changed: Headroom is marked "suggested" in step ③ when Auto Setup suggests it.

## Shaper 3.3.2.0

- New: Auto Setup suggests the overhead and MPU for the line type picked (cable: 18 bytes, MPU 64). Auto finds a mobile WAN too.
- New: Auto Setup suggests Headroom from the speed test: 95% when the line's speed held steady, 85% when it moved a lot, 80% on a mobile or satellite line. The speed test result keeps how much each direction moved (`var_down`, `var_up`), and the debug report shows it.
- New settings: `autosetup.steady_pct`, `jumpy_pct`, `headroom_steady`, `headroom_jumpy`, `headroom_mobile`.

## LuCI app 1.5.5.2

- Fixed: a slow action no longer reads as failed. The page stops waiting for the router after 20 s; QoS-Ex waited up to 25 s, so a start, Auto Setup's Apply or Undo, Reset to defaults or a settings import could report a failure while it was still finishing. It now answers within 15 s and says it is still working.
- Fixed: Ping Filter actions (×, Always allow / block, Clear cache, New game, Re-check) and the Tools tab's location check answer within 15 s. The location check shows what it found so far and goes on in the background.
- Fixed: Update now answers at once and downloads the update in the background. A slow GitHub made the page say the update did not start while it often did.
- Changed: Check now needs a login that may change settings. A read-only login could make the router fetch from GitHub every minute.
- Fixed: after the app is removed, bookmarks to Lag Monitor and Theme lead to Status → Overview like the others, and the uninstall keeps its own log.
- Fixed: Maintenance asks for the update's progress one call at a time, so the end of an update is shown once.
- Fixed: Setup fetches the live nft rule set only when its fold is opened.
- Fixed (Footstrap): the QoS-Ex Pro or LuCI Theme colours no longer stay on LuCI's own pages after you leave QoS-Ex.
- Fixed: picking a theme updates the light or dark colours at once.
- Fixed (QoS-Ex Pro): Logs' error and warning counts keep counting while a filter is on; Setup and Ping Filter Settings mark a section with an invalid field and show the saved values after Save; Ping Filter Settings counts the devices it really watches; the Map frees its old map when Footstrap shows it again.
- Fixed: two places showed text from the router as page code (the Overview's Gaming queue panel, the Pro Stats headline).
- Removed: unused work on the Pro Overview and the LuCI Theme Overview and Dashboard, and the unused `stats` call.

## LuCI app 1.5.5.1

- Fixed: Live → Lag Monitor's Server played tile no longer shows the last server's ping for a few minutes after a match ends.
- Fixed (QoS-Ex Pro): Maintenance shows the branch updates really follow. With no branch picked it said main, even on a router installed from dev.
- Fixed (QoS-Ex Pro): the ping bar on Ping Filter → Servers is coloured by the server's state (allowed, blocked, or not graded yet). Allowed servers inside the radius, or just inside the margin, were drawn red.
- Fixed (QoS-Ex Pro): the Overview radar draws the home radius only in Distance mode, where it is used.
- Fixed (QoS-Ex Pro): Setup's Devices count includes devices listed by an IPv6 address.

## LuCI app 1.5.5.0

- Fixed: Live → Lag Monitor shows a device's name as plain text in the Lag spikes table and on its Make … Low priority button. A name with HTML in it was read as page code.

## LuCI app 1.5.4.9

- New: Live → Lag Monitor has a Browsing ping beside the Downloads ping: a tile and a grey line in the chart, the ping in the default class (1:13 / Best Effort), where browsing and streaming go. The Downloads line is now red (Bulk).

## Shaper 3.3.1.9

- New: Lag Monitor also pings the internet in the default class (1:13 with HFSC / HTB, the Best Effort tin with CAKE), both ways, so it shows what browsing and streaming feel beside a big download (Bulk) and the game. One more ping process. Its average is kept in the minute and hour lines, and its peak in each lag spike. Older lines read as no figure.

## LuCI app 1.5.4.8

- Changed: Live → Lag Monitor's Downloads ping tile now says Bulk class: the ping it shows travels in the Bulk class (shaper 3.3.1.8).

## Shaper 3.3.1.8

- Changed: Lag Monitor's downloads ping now travels in the Bulk class (LE: 1:15 with HFSC / HTB, the Bulk tin with CAKE), both ways, where QoS-Ex puts big downloads. It was in the default class (1:13 / Best Effort), so it missed the queue a big download builds.

## LuCI app 1.5.4.7

- Fixed: with the download rate at 0 (upload shaped only), Live → Stats could show another shaper's download queue as QoS-Ex's, and the Status → Overview box ran the full shaper script on every refresh. Only the upload is read now.
- Fixed: with shaping stopped, the QoS-Ex box and Live → Stats no longer read another shaper's queues, and the box no longer runs the shaper script every 5 seconds.

## LuCI app 1.5.4.6

- Fixed: the Pro radar sweep turned about the wrong point and swung outside the radar. It now turns about the centre, where your home is.

## LuCI app 1.5.4.5

- Fixed: the Pro radar sweep still stood still on some browsers. It is now turned by the radar's own SVG animation instead of the stylesheet, so a cached stylesheet or a reduced-motion setting cannot stop it. It is still only drawn while a gaming device plays.

## LuCI app 1.5.4.4

- Fixed: the Pro radar sweep stood still during a match. The radar is redrawn each time a ping changes, and every redraw started the turn again at the top. The sweep now keeps its own clock, so it keeps turning, whether the server is inside the home radius or outside it.

## LuCI app 1.5.4.3

- Changed: no orange left in the Pro theme. Card title bars, the banner edge, hover glows and the module picker use the teal accent again. Server pings stay green, yellow and red.

## LuCI app 1.5.4.2

- Changed: Pro buttons look as they did before 1.5.3.9 (no orange main button).

## LuCI app 1.5.4.1

- Changed: the active tab in the Pro theme is teal again, as before 1.5.3.9.

## LuCI app 1.5.4.0

- Changed: the Pro radar sweeps only while a gaming device is playing on a game server, and is hidden the rest of the time. It also turns when your system asks for reduced motion, because it is a status light.

## LuCI app 1.5.3.9

- Added: in the Pro theme, System → Theme has an Overview modules list. Tick which cards the Overview shows: Bufferbloat, Traffic stats, Radar, Gaming flow, Best servers and Gaming queue. Keep between 3 and 6 on. The choice is saved on the router, so it holds for every browser. Now playing and the Shaper / Ping Filter controls always show.
- Changed: the Pro look is more of a gaming console. Darker panels with a lit top edge, an orange accent on tabs, card titles and main buttons (teal and green stay for live data), bigger figures, angular buttons and a faint grid behind the page.

## LuCI app 1.5.3.8

- Added: in the Pro theme, the Overview radar has a sweep: a line turns round your home once every 6 seconds with a fading trail behind it. It stays still if your system asks for reduced motion.

## LuCI app 1.5.3.7

- Changed: Lag Monitor's Prime Time says what its bars are (the average game ping for each hour of the day), with a ms scale, a key for the best, worst and other hours, and each hour's figure on hover. The chart is drawn at the card's width, so its labels are no longer stretched.

## LuCI app 1.5.3.6

- Changed: in the Pro theme, System → Maintenance puts Diagnostics on the left and Auto Setup, Settings backup and Danger zone in a column on its right. Diagnostics is as tall as that column, so the boxes line up. On a narrow screen they stack.

## LuCI app 1.5.3.5

- Fixed: with Lag Monitor on and QoS-Ex off, Live → Lag Monitor said "Starting…" for good. It now says Lag Monitor runs only while QoS-Ex is on.
- Fixed: when the router did not answer the page's first request, Lag Monitor showed as off with a Turn on button. It now says there is no answer yet and keeps asking.
- Fixed: "Make … Low priority" was offered for a Gaming device added by its address rather than its MAC.
- Changed: the page fetches the 30 days behind Prime Time every 5 minutes, not every second.

## Shaper 3.3.1.7

- Fixed: Lag Monitor logged lag spikes during Auto Setup's speed test as "line full". It no longer looks for spikes while the test runs.
- Fixed: a lag spike open when the line dropped stayed open until the line came back, with a long, wrong duration. It now ends at its last reading.
- Changed: during a lag spike, Lag Monitor reads the router's connection list at most once every 10 s.

## LuCI app 1.5.3.4

- New: **Live → Lag Monitor**: game ping, downloads ping and gateway live, each lag spike with its cause (router CPU, QoS-Ex queue, line full, ISP network, past the ISP) and a fix, and **Prime Time**, the best and worst hours to play.

## Shaper 3.3.1.6

- New: Lag Monitor. The router pings its gateway and the internet in the Gaming class, and the internet in the default class, and logs each lag spike with its cause, the busiest device and whether a match was on. Its history (spikes, one line an hour, 30 days) is saved once an hour. Settings in the new `lagmon` section; Auto Setup turns it on (every second on a high-end router, every 5 s on a mid-range one), not on a low-spec router.

## LuCI app 1.5.3.3

- Fixed: the QoS-Ex Pro pages showed settings at the top (update branch, queue, rule set, theme) as page markup, so a crafted value in the config could run script in the LuCI session. They are shown as plain text now.

## Shaper 3.3.1.5

- Fixed: routing rules left by a speed test that was stopped hard on shaper 3.3.1.3 or older made every later speed test skip routing through the WAN. They are now removed at the next test.
- Fixed: removing QoS-Ex during a speed test (System -> Software, or `qos-ex.sh uninstall`) was refused and could leave files behind. It now goes ahead, and the test ends without starting shaping.
- Fixed: a LibreSpeed server from the public list is checked again before each part of the speed test, so a name that now answers with a local address gets no requests. Two more special-use address ranges (198.18.0.0/15, 192.0.0.0/24) are refused.

## Shaper 3.3.1.4

- Fixed: saving settings or restarting QoS-Ex during Auto Setup's speed test started the Ping Filter in the middle of the test. It now starts with shaping when the test ends.
- Fixed: after the Ping Filter was started that way, enabling or disabling QoS-Ex, or an update, could wait up to half a minute.
- Fixed: a start that was already waiting when a speed test began could still run during the test.
- Fixed: with only the upload shaped, another shaper's download device (`ifb-<wan>`) was shown on the Stats page as QoS-Ex's.
- Fixed: uninstalling during a speed test let the test start shaping again after the uninstall. Uninstall now waits until the test has ended.
- Fixed: a test server that answers at once with almost nothing (a captive portal, a wrong `test_url`) made the speed test restart its downloads with no pause, loading the router for the whole test.
- Fixed: the speed test could remove another tool's routing rule that used the same number (900). It now removes only the rules it added.
- Changed: a failed HFSC or HTB start names a missing kernel module (`sch_hfsc`, `sch_htb`, `cls_fw`, `ifb`), as it already did for CAKE.
- Fixed: a script install whose library could not be written (a full overlay) left the new main script beside the old library. Both are now written, or neither.

## Shaper 3.3.1.3

- Fixed: saving settings, switching shaping on, or a start or stop during Auto Setup's speed test started or stopped the shaper in the middle of the test. The test then measured the shaped speed and showed it as the line's. If shaping was off before the test, it could end with its rules loaded but nothing shaped. Now the test runs to its end first, then shaping follows your settings; a stop asked for during the test keeps shaping off.
- Fixed: `qos-ex.sh install` on a router with the qos-ex package replaced the package's own files, so nothing was put back after the next sysupgrade. It now says to update with `sh /root/QoS-Ex-install.sh`.
- Fixed: `udp_fast_pps`, `udp_fast_burst` and `slow_flow_pps` set over 100000 from the command line could make the rule set fail to load. Values over 100000 now fall back to the default, as the other rates do.
- Fixed: the status page's advice named `sh QoS-Ex.sh` and `sh QoS-Ex-PF.sh`, which a package install does not have. It names `qos-ex.sh` and `sh /root/QoS-Ex-install.sh`.

## Shaper 3.3.1.2

- Fixed: a line that dropped and came back just as QoS-Ex finished restarting could stay unshaped until the next reconnect. That reconnect is now always served.
- Fixed: a reconnect during Auto Setup's speed test started the shaper in the middle of the test. It now waits for the test to end.
- Fixed: a reconnect during the speed test could read as a speed of several gigabits. That part of the test now counts as not measured.
- Fixed: a speed test that was killed left its downloads running and blocked the next test.
- Fixed: the speed test takes a backup server from the LibreSpeed list only when its address is on the internet. A server set in `autosetup.fallback_url` can still be on your LAN.
- Fixed: with a VPN that takes all traffic, the WAN could be found as the VPN instead of the line under it.
- Fixed: with QoS-Ex built into a firmware image, Manual setup kept `eth0` as the WAN. It now takes the line in use.
- Fixed: with shaping stopped, the counters could show another shaper's queue, so the Status page read "Shaping".
- Fixed: `qos-ex.sh start` reported success when a start failed if shaping was switched on with `yes`, `on` or `true` instead of `1`.
- Fixed: an update put `max_servers` 200, `persist_interval` 900, `tcp_new_cap_mbit` 250, `rules_low` adaptive and `rules_mid` simple back to the new defaults every time, even when you had chosen them. Old defaults now move once. A move from a 1.x install also takes the defaults that changed since.
- Fixed: the debug report could show a LAN device's IPv6 address on lines whose prefix is written with `::`.
- Changed: the status the pages ask for every few seconds takes less CPU.

## LuCI app 1.5.3.2

- Changed: **QoS-Ex Pro** Ping Filter Settings has the same layout as Setup. A row of four stops (Devices, Mode, Home, Tools) shows the value of each now and jumps to its section; the sections are panels with one option to a row. The options, saving and applying are the default page's.

## LuCI app 1.5.3.1

- Changed: **QoS-Ex Pro** Setup is rebuilt for easier navigation. A row of four stops across the top (Line, Devices, Queue, Rules) shows the value of each now and is the tab bar. Each section is a panel with one row per option: the name on the left, the control and its help on the right. The gaming class section wears the gaming colour. The options, saving and applying are the default Setup's.

## Shaper 3.3.1.1

- Fixed: after a package upgrade that changed the LuCI app, rpcd could be left without the `qos-ex` object, so every QoS-Ex page showed "Object not found" until rpcd was restarted. The upgrade now checks the object is there after the reload and restarts rpcd if it is not.

## LuCI app 1.5.3.0

- Fixed: a QoS-Ex tab clicked after another tab did not draw its page again under a theme that swaps pages in place (Footstrap). The page was made once and kept, so a second visit showed nothing new. The page is now drawn on every visit.
- Fixed: under **QoS-Ex Pro**, Setup showed every option, including the ones LuCI hides (the fq_codel and sfq values with Leaf tuning on Auto, the other queue type's options). Hidden options stay hidden.
- Changed: under **QoS-Ex Pro**, the Devices list on Setup takes the whole row. Each device is its name over its address and MAC, in two columns on a wide screen, so nothing is cut short.

## LuCI app 1.5.2.9

- Changed: **QoS-Ex Pro** Setup and Ping Filter Settings lay each section out as tiles, one option to a tile with its label above it. The options, saving and applying are the default pages'.
- Changed: **QoS-Ex Pro** Maintenance. The versions card is full width, and the checks and updates, backup and reset cards sit two to a row.
- Changed: **QoS-Ex Pro** Auto Setup. The steps are numbered panels: a finished step has a green edge, the current one is lit.

## LuCI app 1.5.2.8

- Changed: **QoS-Ex Pro** Stats. Each direction opens with a row of big figures: the rate in use against the shaped rate, the peak, the gaming class delay and the drops.
- Changed: **QoS-Ex Pro** Flows. A row of big figures above the table: flows shown, download, upload, and the gaming flows with their rate, packets a second and share of traffic.

## LuCI app 1.5.2.7

- Changed: **QoS-Ex Pro** Overview. A Best servers card (the lowest-ping servers the Ping Filter lets in, with a ping bar, the one in play marked) sits under Gaming flow, so the column beside the radar is filled.
- Changed: **QoS-Ex Pro** Status. Health comes first, with the checks as a grid of LEDs under a larger verdict.
- Changed: **QoS-Ex Pro** Logs. A filter above the logs shows all lines, warnings and errors, or errors only, in a console look. The counts in each title stay those of the whole log.

## LuCI app 1.5.2.6

- Fixed: under **QoS-Ex Pro**, Auto Setup, Maintenance and Theme showed "view.extend is not a function" (1.5.2.4 and 1.5.2.5). Their glance strip sat above the page's `require` lines, so LuCI never loaded the view class. The three pages open again.

## LuCI app 1.5.2.5

- Changed: the **QoS-Ex Pro** radar moved from the Ping Filter Map to the Overview, beside the Gaming flow. The Overview no longer has the Gaming queue, At a glance and Health & updates cards (Stats, Setup and Status show the same); the update notice stays in the banner. The Map is the map only.

## LuCI app 1.5.2.4

- Added: **QoS-Ex Pro** Auto Setup, Maintenance and Theme pages, their own. Each opens with a glance strip: Auto Setup shows the shaper, queue and rule set; Maintenance the update branch, shaper, Ping Filter and theme; Theme the one in use. The steps, updates and picker are the default pages'.

## LuCI app 1.5.2.3

- Added: the **LuCI Theme** on System → Theme, the plain LuCI look. Flat boxes with a thin border, no glow, gauges or accent colours, state colours from LuCI's own theme. The Overview and the Ping Filter Dashboard are laid out as stock cards, tables and progress bars; the other pages are the shared pages in the plain look. The pick is saved at once, as for the other themes.

## Shaper 3.3.1.0

- Fixed (Adaptive, Simple): a connection from source port 51413 to a web port is no longer Bulk. 51413 is also an ordinary client port; a source port now counts as torrent traffic only when the destination is not 80 / 443 (the web ports list).
- Fixed (Simple): the video-call rule is UDP only. A heavy transfer on a call port (TeamViewer, an SSL VPN) stayed Video for its whole life; a short TCP connection there is still lifted by the slow-TCP rule.
- Added (Simple): a gaming device's UDP keeps EF while the connection stays under `udp_fast_pps` packets and `udp_fast_pps` x `packet_size` bytes a second, and is AF11 while over it (5 s hold), as in Adaptive. A stream on a gaming device (Remote Play, screen share) no longer fills the gaming class. Upload only: Simple lets WAN ingress through before its rules. With Wash DSCP Down off, a LAN device's own EF is judged by the fast-UDP rule too.
- Added (Adaptive, Wash DSCP Down off): a device's own EF that Adaptive keeps runs the same guard as a gaming device and drops to AF11 over the rate; it no longer fills the gaming class unguarded.
- Changed (Adaptive): a pure ACK of a Bulk connection (a heavy download's) leaves Default, not Bulk: only that packet is lifted, the connection stays Bulk. Under a busy uplink the download's ACK clock no longer queues behind the bulk upload.
- Changed (Simple, Adaptive, HFSC / HTB): ACK thinning checks the slow rate first and the faster rates only for what is over it, so an ACK under the slow rate costs one set operation, not three. The fast and extra-fast rates now count only the ACKs over the slow rate, so between the slow and the extra-fast rate a connection keeps somewhat more ACKs (6-40% more in a test on a 2 Mbit line, one run); well above the extra-fast rate there is no difference.
- Not changed: Advanced, the Adaptive call rule (`udp_call_avgpkt`) and everything it sets, and the HTB Voice ceiling.

## Shaper 3.3.0.11

- Changed: under HTB the Voice class (1:11) may borrow up to 25% of the shaped rate; the other classes still borrow up to all of it. HTB lends spare bandwidth by priority, so a flood of small UDP in Voice could take every spare bit ahead of the rest: in a test on a 20 Mbit line six 450 pps flows left bulk 4.8 of 17.3 Mbit. HFSC is unchanged (it shares by weight). The gaming class is not touched. A restart rebuilds the HTB classes.

## Shaper 3.3.0.10

- Changed: Adaptive marks DNS over TLS (TCP 853) AF41, not CS5. It was the one TCP port in the Voice class (1:11) and, under CAKE, in the Voice tin the game uses. TCP is now Video (1:12) everywhere; only UDP, and ICMP echo, reach the Voice class.

## Shaper 3.3.0.9

- Changed: the Adaptive call rule (`advanced.udp_call_avgpkt`, off by default) marks AF41 under every queue. Under HFSC / HTB 3.3.0.8 used CS4, which is class 1:11 with voice: a video call made a voice call about 2 ms slower in a test, for a gain of 0.4 ms for the video. AF41 is class 1:12 there, and voice keeps its delay. Under CAKE nothing changes.

## Shaper 3.3.0.8

- Added: Adaptive can lift video calls and screen share from a device that is not a gaming device. Set `advanced.udp_call_avgpkt` (try `1256`; 0 = off, the default) and steady UDP whose average packet is above `udp_small_avgpkt` and no bigger than that goes to the call class: Video under CAKE, Voice (CS4) under HFSC / HTB. It stays under `advanced.udp_call_kbps` (4000) each way and never more than a quarter of the shaped line; a flow that stays over it for a second or two is held in Default for 5 s. With the option off the rule set is unchanged.

## LuCI app 1.5.2.2

- Added: **QoS-Ex Pro** Status and Logs pages, their own. Logs: each log card counts its error and warning lines beside its title. Status: the Health verdict is larger. Auto Setup, Maintenance and Theme use the shared pages under Pro, in the Pro look.

## LuCI app 1.5.2.1

- Added: **QoS-Ex Pro** Setup and Ping Filter Settings pages, their own. Each opens with a glance strip: Setup shows the download and upload rates, the queue and the rule set; Settings shows the mode, its limit and Ping Catch. The forms, tabs, Save and Apply are the default pages'.

## LuCI app 1.5.2.0

- Added: **QoS-Ex Pro** Live pages, their own. Stats: each class card also has a segment meter of its rate against its own peak, in the class colour. Flows: every flow row is edged in its class colour. Data, filters and controls are the default pages'.

## LuCI app 1.5.1.9

- Added: **QoS-Ex Pro** Map and Servers pages, their own. The Map has a radar above the map: every located server at its distance and bearing from home, the home radius dashed, the server in play pulsing. A dot is allowed, a dashed ring held or would block, a cross blocked, so the state reads without colour. Servers is a server lobby: a state mark and a ping bar on every row. The map, filters, lists and actions are the default pages'.

## LuCI app 1.5.1.8

- Added: **QoS-Ex Pro** Ping Filter Dashboard, its own page. A big ping for the server in play with its grade, the Ping Filter's mode as the headline of its state card, LED-segment meters for Ping now and Allowed, and a quality ladder with a score bar under each grade. The switch, mode cards, controls and data are the default Dashboard's.

## LuCI app 1.5.1.7

- Added: **QoS-Ex Pro** Overview, its own page (not a restyle). A big ping (your game server's in a match, else the idle ping from the last speed test), a bufferbloat grade ring from that test, LED-segment Download and Upload meters, and a **Traffic by class** card in the same class colours as the default theme. The shaper and Ping Filter switches, the game stream, the gaming queue and the health card are as on the default Overview. The other Pro pages are still the default pages in the Pro styling until each is built.

## LuCI app 1.5.1.6

- Changed: every QoS-Ex page now opens through a small router that picks the page of the theme saved on **System → Theme**. **QoS-Ex** (default) opens the same pages as before, unchanged. This is the base for building a full page set for **QoS-Ex Pro**: until a Pro page exists, Pro shows the default page with the Pro styling.

## LuCI app 1.5.1.5

- Added: **System → Theme**, a new tab for the look of the QoS-Ex pages. Pick **QoS-Ex** (the look the app has always had, and still the default) or **QoS-Ex Pro**. A pick is saved at once, with no Save & Apply, and the pages change without a reload. It applies to every browser on the router. **LuCI Theme** (the plain LuCI look) is listed as coming soon and cannot be picked yet. Only the QoS-Ex pages change: LuCI's own menu, header and other pages keep the theme you chose in LuCI.
- Added: **QoS-Ex Pro**, a dark gaming look. Black base whatever LuCI's theme is, square corners, upper-case labels, fixed-width numbers, LED-segment meters, neon accents, status pills with an LED dot, and a banner that lights up while you are in a match. It uses system fonts only and fetches nothing.

## LuCI app 1.5.1.4

- Changed: after Auto Setup's speed test, step ① stays open with the measured speeds in the boxes. Change either or both, then press **Confirm speeds** (was **Use these speeds**) to go on to ② Devices. A line under the boxes says **Auto** while they hold the test's figures and **Manual** once you change one, and the folded step says which was used. Before, ② opened as soon as the test ended.

## LuCI app 1.5.1.3

- Fixed: after an update of the app, the Ping Filter's switch, **Restart**, **New game** and **Clear cache** no longer show twice in its tab row under the Footstrap theme. Before, the page kept from before the update put its own set back beside the new one until the page was reloaded.

## Ping Filter 2.2.0.2

- Fixed: with Ping Catch, a /24 whose slow servers are inside your radius is no longer blocked as a whole. Before, a new server of that /24 inside the radius lost its first packets and was never timed.
- Fixed: an address taken off **Always allow** or **Always block** while the lists were being refreshed is no longer put back.
- Fixed: turning **Telemetry** off, or Ping Filter Lite on, stops a jitter capture that was running.
- Fixed: the Ping Filter's run folder no longer gains two small files per played server, and its server-name list no longer grows without end (on flash too): names of servers it no longer knows go.
- Fixed: the game-timing listener no longer restarts when a gaming device's addresses are only listed in another order.
- Fixed: a slow reading on a server already confirmed over the limit no longer raises the estimates of its /24.
- Fixed: a start or restart no longer cuts the connections of every blocked server again, those on ignored ports included. Only a server newly blocked is cut.
- Fixed: after the Ping Filter's table is rebuilt during a match, every other server's verdict is put back at once, not only when each is seen again.
- Changed: **Always allow** and **Always block** entries stay in force until taken off the list. Before, one left unseen for 30 days dropped out until its server was seen again.
- Fixed: flow offloading switched on as `yes` or `on` (not only `1`) is now reported.

## LuCI app 1.5.1.2

- Changed: after Auto Setup's speed test, the boxes beside **Run speed test** hold the measured speeds, so you can change one (a low upload, say) and press **Use these speeds**. Your speed is used for that direction, the other stays as measured, and the queue check still counts. Before, the boxes were empty and a speed typed in replaced the whole test.

## LuCI app 1.5.1.1

- Fixed: the **QoS-Ex update available** line now shows on the Overview too, at the top of the page, with a link to **Update now**. Before, the Overview only said so in its last card, at the bottom.
- Fixed: a check made while a new release was still being built is made again 5 minutes later, not an hour later, so the update shows sooner.

## LuCI app 1.5.1.0 and shaper 3.3.0.7

- Fixed: Auto Setup's queue check judges a queue by what it carried. A queue keeps up only when it carries 97% of the rate it was set to (`autosetup.fit_min_pct`, new), as well as no core at the packet-work limit and nothing dropped. Before, a queue passed once half its rate arrived, so CAKE was suggested on a fast line where it carried only three quarters of the rate it was set to.
- Changed: the queue check runs CAKE, HFSC and HTB every time, on the upload as well as the download. Auto Setup suggests the queue that holds the most of the line, and CAKE when it is within 10% of that one (`autosetup.fit_cake_margin`, new); the rates are cut to what the suggested queue holds. The speed test takes about 40 s longer.
- Changed: Auto Setup is six steps: Line speed, Devices, Shaper, Rules, This router, Review and apply. A finished step folds to its title and a summary, and opens again with a click. Each setting opens on Auto Setup's suggestion and can be changed there (queue, with what each holds here; speeds; Headroom; leaf and Gaming class queues; where the download is shaped; link layer and overhead; TCP MSS clamp on a slow upload; rule set; Live refresh; Ping Filter sizing). Nothing is saved until **Apply**.
- Added: `qos-ex.sh autosetup apply` takes `key=value` for a value of your own; a value the shaper does not take there is logged and skipped.

## LuCI app 1.5.0.9

- Changed: **Live → Flows**: the banner shows the queue, rule set and shaped rates, as on Stats. The flows shown, the total rates and the refresh time moved to the right of the class row (Gaming … Bulk).

## LuCI app 1.5.0.8

- Changed: **Live → Flows**: the search, **By device**, row count, refresh choice and **Reset** sit at the right of Live's tab row, as on Stats.
- Fixed: with the Footstrap theme the tab row no longer shrinks on **System → Logs** (or any page with controls in its tab row). Footstrap read the row as two rows and switched it to its smaller tabs.
- Fixed: with the Bootstrap theme, controls in the tab row are no longer cut to a tab's width and height.

## LuCI app 1.5.0.7

- Changed: **System → Logs**: **Refresh** and **Clear logs** sit at the right of System's tab row (Status, Logs, Maintenance), not on a row of their own.
- Changed: **Live → Stats**: **Download**, **Upload** and the refresh choice sit at the right of Live's tab row (Stats, Flows): one bar instead of two.

## LuCI app 1.5.0.6, shaper 3.3.0.6 and the installer

- Fixed: **Update now** offers a part only when its own version moved. Before, every new package build showed all three parts as updated, warned that shaping restarts and logged LuCI out, even when nothing in them had changed.
- Fixed: the release beside **QoS-Ex** in the banner and on the Status page is the one the installed package carries, also right after an update from **System → Software** or `apk` / `opkg`.
- Fixed: on OpenWrt 24.10 (opkg), an update whose package list did not load (no network to the feed, or its signature refused) stops with that reason. Before, it reported QoS-Ex as already up to date.
- Fixed: on OpenWrt 25.12 (apk), a reinstall (`-a`) installs the feed's build. Before, once the feed had a newer build, it reinstalled nothing but said it had.
- Fixed: an update leaves a Ping Filter that runs on its own (shaping did not start) running, and restarts it when it changed.
- Fixed: closing the SSH session during an update no longer stops the package manager half way.
- Fixed: a download the feed had just replaced (a new build published mid-update) is tried once more.
- Changed: package builds are numbered differently (each branch's commit count doubled, plus one on dev), so the main and dev feeds never publish two different builds under one version. Numbers only go up: nothing to do on a router.
- Changed: the feed build pins the OpenWrt SDKs by checksum and GitHub's actions by commit, and a re-run of a failed publish works.

## Ping Filter 2.2.0.1

- Fixed: **Clear cache**, **New game** and clearing an **Always allow** / **Always block** list wait for a scan that is running, as **×** already did. Before, a scan running at that moment put the servers it had just seen back with their old pings and verdicts, so a bad figure could come back right after Clear cache. When the server list stays busy, nothing is cleared and the Ping Filter says so (before, it said cleared).

## Shaper 3.3.0.5

- Changed: the rule sets count packets only where they set a mark (the nine `set_` chains), not on every rule. The firewall's list of QoS-Ex rules is easier to read and each packet does a little less work; the `set_` counters still show how many packets got each mark.
- Fixed: `qos-ex.sh nftdump` shows Advanced's `dev_class`, `web_size` and `web_tcp` chains (left out since 3.3.0.2, when they were renamed or added). The mark counters are in `qos-ex.sh nftdump_full`.

## Shaper 3.3.0.4 and the installer

- Fixed: on OpenWrt 24.10 (opkg), **Switch to dev** / **Switch to main** and a reinstall (`-a`) download the new package and check it against the feed's signed list before the old one is removed. Before, a download that failed after the removal left the router with no QoS-Ex and no LuCI app; now nothing changes, and if the install itself fails QoS-Ex goes back on from the feed it came from.
- Fixed: on OpenWrt 24.10, a branch switch or a reinstall no longer turns flow offloading back on while QoS-Ex keeps shaping (offloading lets connections skip QoS-Ex's rules).
- Fixed: **Uninstall QoS-Ex** takes QoS-Ex off owut's list (`/etc/config/attendedsysupgrade`). Before, it stayed there and `owut upgrade` refused to run.
- Fixed: the package feeds are published only when every feed built. Before, one failed build took that feed off the site until the next push.

## Shaper 3.3.0.3

- Changed: **Simple** and **Advanced** leave traffic routed between two LAN networks (a guest network, VLANs) alone, as **Adaptive** already did. No QoS-Ex queue shapes it, so it no longer runs through the rules or picks up QoS-Ex's marks. Simple's rules for traffic *to* a gaming or low-priority address are gone with it: only that traffic ever matched them.
- Changed: every rule set stores only QoS-Ex's own nine marks in a connection for its download. The firewall's list of QoS-Ex rules is much shorter (Advanced under HFSC: 32 chains, was 89). With **Wash DSCP Down** off, a mark a device sets itself that is not one of the nine (AF21, CS6 …) no longer carries over to its download: that goes in the default class (HFSC / HTB) or by the mark it arrives with (CAKE). **Adaptive** classes such traffic like any other unlisted traffic.

## Shaper 3.3.0.2

- Faster: the rule sets do less work for each packet and put every packet in the same class as before. In **Advanced**, web and QUIC packets skip the rules for other traffic, each group of web rules sits behind one test, and download packets that are not on a web port skip the web meters. In **Simple**, a gaming device's game packets stop once they are marked EF. In every rule set, marking an IPv4 packet takes one rule instead of three.
- Fixed: with the **Adaptive** rule set, a heavy connection stays in Bulk even when the list of busy address pairs is full (4096 pairs). Before, it could land in another class then, and every heavy packet ran the Bulk step twice.
- Changed: **Simple** puts a new TCP connection in Default for its first half second of line rate, as the original SGS rules did; a slow one is lifted to Video as before. Before, it was in Low.
- Changed: **Simple** and **Advanced** put a Low priority device's TCP in Low (CS1), as its UDP already was. **Adaptive** already did.

## LuCI app 1.5.0.5

- Changed: the help on **Setup → Rules** for the new-TCP rule and for low-priority devices matches shaper 3.3.0.2.

## Shaper 3.3.0.1

- Fixed: when shaping fails to start (SQM or another shaper on the WAN, a missing kernel module, a rule set that does not load), the Ping Filter now starts on its own. Before, it stayed off with nothing in the log until shaping started.
- Fixed: removing the `qos-ex` package with `apk del` / `opkg remove` or **System → Software** puts flow offloading back the way QoS-Ex found it, as **Uninstall QoS-Ex** already did.
- Fixed: with the **Adaptive** rule set and **Wash DSCP Down** off, a Gaming device's game traffic and a Low priority device's traffic are classed by those lists even when the device marks its own packets. Before, a device's own mark won (a console marking its game AF41 was not put in the Gaming class). Simple and Advanced already worked this way.

## LuCI app 1.5.0.4

- Changed: the Overview's **Now playing** keeps its detail line (ping and how it was taken, jitter, packets a second, grade) as before 1.5.0.3; only the chart is gone. 1.5.0.3's row of figures and its Dashboard link are removed.

## LuCI app 1.5.0.3

- Changed: the Overview's **Now playing** shows figures only, no chart: how the ping was taken, jitter, packet rate, distance from home and score, with a link to the Ping Filter Dashboard, which keeps the graphs. The Overview no longer asks for the server's telemetry each second.

## LuCI app 1.5.0.2

- Changed: the Ping Filter's switch, **Restart**, **New game** and **Clear cache** move from the banner to the right of the Ping Filter's tab row (**Dashboard**, **Map**, **Servers**, **Settings**). The banner shows the Ping Filter ON / OFF label again, as on every other page.

## LuCI app 1.5.0.1

- Changed: on the Ping Filter pages the banner above the tabs holds the Ping Filter's switch, **Restart**, **New game** and **Clear cache**, at the right; the switch takes the place of the Ping Filter ON / OFF label there. The row of buttons under the tabs is gone.
- Changed: the Ping Filter **Dashboard** is laid out like the Overview: **Now playing** beside a **Ping Filter** card (what runs, the watched devices, the Always allow / block lists), then three tiles: **Ping now** against your limit, **Allowed** out of all judged, and **Servers seen** over the last 10 minutes. With no game on, Now playing shows the last server you played on.

## QoS-Ex 2.0.0: one package (LuCI app 1.5.0.0 · Ping Filter 2.2.0.0 · shaper 3.3.0.0)

- New: QoS-Ex is one package, `qos-ex`, from its own signed feed: `apk` on OpenWrt 25.12, `opkg` on 24.10. The installer adds the feed and its key, then installs the package with what it needs. The package manager refuses a package the key did not sign, and **System → Software** lists QoS-Ex.
- Changed: a router on the 1.x script install moves to the package by itself at its next **Update now** (or the install line). Settings, the Ping Filter's server list and Auto Setup's copy stay; QoS-Ex starts at boot, and runs now, as it did before. The script copies in `/root` go; the installer stays there.
- Changed: an update restarts only what changed. A new shaper restarts shaping, a new Ping Filter only the Ping Filter, a new web app nothing (LuCI logs you out once).
- Changed: **System → Maintenance** compares the installed versions with the branch's feed. Each carries the package's build number (`-r430`); a version on GitHub that the feed has not built yet reads "not in the feed yet". **Switch to dev** / **Switch to main** installs the package of that branch's feed.
- Changed: after a firmware upgrade QoS-Ex reinstalls itself from its feed on the first boot, with your settings. **Attended Sysupgrade** cannot build an image with QoS-Ex (OpenWrt's server does not have it): delete `qos-ex` from its package list under *Advanced*. QoS-Ex lists itself for **owut** to leave out.
- Changed: **Uninstall QoS-Ex** removes the package and QoS-Ex's feed too. The packages QoS-Ex needed stay.
- Changed: the installer adds `tcpdump-mini` when the router has no tcpdump (the Ping Filter's jitter readings need one). The package cannot ask for it itself: full `tcpdump` would clash with it.
- Changed: building QoS-Ex into your own firmware now means adding its feed to the Image Builder ([BUILD.md](BUILD.md)). The old firmware package that ran the script installer on first boot is gone.
- Not changed: settings, the web app's pages, shaping and the Ping Filter work as in 1.1.5.

## Ping Filter 2.1.1.2

- Fixed: with a ping limit, a server first seen within 5 seconds of a server you were playing on was let in for its whole match, however far over the limit. After a match on a 56 ms server in Tel Aviv, the next one went to a server in Mumbai at 176 ms with an 85 ms limit, and it was blocked only when that match ended. A server now counts as played only once its own game traffic flows at game rate, so a new one is judged on its own ping at once, as with Ping Catch since 2.1.0.0.
- Changed: a new server's first handshake over the limit, while it has no estimate yet, now waits for its location or a second connect in every case. Right after another game it used to count at once.
- Not changed: a server the game is let through to is still kept until the game on it ends. If a game moves a match to a new server over the limit, the match is cut, as with Ping Catch.

## LuCI app 1.4.1.8

- Fixed: after an update from **System → Maintenance** that reinstalled the app, logging in again within a few seconds of the login page appearing did not last: about 8 s after the update every LuCI session was ended, the new one too, and the next click said **Session expired**. Now only the sessions from before the update end, and a login made after it stays. The update that installs this version already works this way.

## Ping Filter 2.1.1.1

- Changed: every pass of its loop (each second during a game) the Ping Filter now reads only the lines of its watched devices from the router's connection table, not every connection, and finds the same ones. On a busy network that costs far less: measured off the router with OpenWrt's own BusyBox, one read took about 21 ms at 1,000 connections and 31-44 ms at 4,000, where it took 280 ms and 1.1 s. On the dev branch, `sh /root/qos-ex-check.sh` shows the time it takes on your router.

## LuCI app 1.4.1.7

- Changed: Auto Setup shows the queue as **CAKE**, **HFSC** or **HTB**, as Setup does (it showed `cake → hfsc`).

## Ping Filter 2.1.1.0

- Fixed: **×** on a server, and **Clear cache**, now also clear what the handshake timing remembers about it. Before, the next connect to that server brought back its old lowest reading and connect count.

## Shaper 3.2.3.1

- Fixed: each stop wrote "Stopped" to the log twice.
- Changed: Auto Setup's reasons call the router mid-range or high-end, as its page does (they said mid-spec or high-spec).

## LuCI app 1.4.1.6

- Changed: **System → Status** names the service `/etc/init.d/qos-ex` and its ifup hook `99-qos-ex` (shaper 3.2.3.0).

## Ping Filter 2.1.0.9

- Changed: its messages name the service `/etc/init.d/qos-ex`, and its uninstall takes its background service out of procd under that name (shaper 3.2.3.0).

## Shaper 3.2.3.0

- Changed: the service is now named `qos-ex`, in lowercase like OpenWrt's own: `/etc/init.d/qos-ex` (also on **System → Startup**, and `service qos-ex restart` over SSH), and its ifup hook `/etc/hotplug.d/iface/99-qos-ex`. An update stops the old `QoS-Ex` service, removes its init script, start-at-boot link and hook, and keeps start at boot on or off as it was. The system log tags stay `QoS-Ex` and `QoS-Ex-hotplug`, so `logread -e QoS-Ex` finds its lines as before.

## LuCI app 1.4.1.5

- Added: **Try first** on the Ping Filter **Dashboard**'s **Ping** and **Distance** cards. The mode grades servers as usual but blocks nothing, so you see what it would block before it does: the card counts those servers and names the ones your devices are talking to now, with **Block now** (turn the mode on) and **Stop trying** (back to what ran before). While trying, the banner, the **Overview** and the QoS-Ex box on LuCI's **Status → Overview** read **Trying**, and the **Servers** list and the **Map** mark those servers **would block**.

## Ping Filter 2.1.0.8

- Added: `pingfilter try <casual|competitive|ping|distance>` grades with that mode but blocks nothing: only the **Always block** list still blocks; the mode's blocks, a country list and the Ping Catch /24s stay out of the firewall, new servers are not held and no connection is cut. `pingfilter try now` blocks with the mode tried; `pingfilter try stop` puts back the mode, limit and base ping that ran before. Picking a mode (`profile`, `mode`) ends a try; a new limit, radius or Ping Catch keeps it. `pingfilter status` and the servers list say so (`trying=1`; servers it would block read `would`).

## LuCI app 1.4.1.4

- Added: **Ping Filter only** on Auto Setup's first card, for a line that needs no shaping or a router too slow to shape it. It skips the speed test and the devices, sets both rates to 0 and sizes the Ping Filter for the router (Lite, the server list, how often it is saved), then opens the Ping Filter **Dashboard**, whose setup card picks the gaming device, the mode and home. Typing 0 for both speeds does the same.
- Added: after a speed test, Auto Setup offers **Use Ping Filter only** when no queue keeps up with the line on the router, or when the line kept its ping under full load without shaping.
- Changed: with both rates at 0 the banner and the QoS-Ex box on LuCI's **Status → Overview** read **Ping Filter only**, and the Ping Filter shows as on while it runs (before, only while shaping). The **Overview** says nothing is shaped and has **Shape the line…** (Auto Setup again); **Live → Stats** and **System → Status** say so too, and Setup's rate help says both 0 = Ping Filter only.

## Shaper 3.2.2.9

- Added: both rates at 0 run the Ping Filter only: no queue, IFB or rule set, so nothing of another shaper's on the line is checked or touched. Flow offloading still goes off when QoS-Ex is switched on: the Ping Filter needs it off. Set a rate and the shaper starts; the Ping Filter stays up through the change, both ways.
- Fixed: with both rates at 0 the shaper refused to start ("nothing to shape"), and the Ping Filter kept running only until the next start: every start stops first, the stop parks the Ping Filter, and only a shaper start let it go again. A reboot, a PPPoE redial or the next Save & Apply left it off. The ifup hook restarted QoS-Ex on every ifup, and LuCI read the router as stopped.
- Added: Auto Setup's suggestions for 0 and 0 (`qos-ex.sh autosetup suggest 0 0`) give only the rows that matter with nothing shaped, and after a speed test it can offer the Ping Filter only (a `pfonly|` line): when no queue keeps up with the line, or when its ping rose less than `autosetup.bloat_ok_ms` (new, 5 ms) each way at the line's own limit.

## Ping Filter 2.1.0.7

- Fixed: 2.1.0.6's clean-up did not stick on the routers it was written for, where every graded server and played match had impossible stutter. The log said they were dropped, then the Ping Filter put them back from its copy on flash as it started, so the same grades stayed. The drop is now saved to flash at once, and the jitter those matches left on each server (the **Servers** list scores on it once the grade is gone) is cleared with it. When there was no graded history, the log line counted the dropped matches as graded servers; it no longer does.
- Fixed: when only the Ping Filter was updated, its background service, restarting at the same moment, could put the server list back as it was a moment before, undoing what the update had just changed in it (its re-grade and the clean-up above).
- Fixed: clearing the **Always allow** or **Always block** list right after **Clear cache** brought its servers back at the next restart or settings change.
- Fixed: **Ignore UDP ports** written with a leading zero (`03478-03481`) were left out without a word; they now count as written.

## Ping Filter 2.1.0.6

- Fixed: on a router whose tcpdump cannot decode the packets on its internet line (seen with a PPPoE line), the stutter and jitter of the servers you play were wrong, and the grades with them. tcpdump then prints each packet's time followed by its raw bytes, and the Ping Filter read those lines as times too, so every packet counted as about 19 gaps (thousands a minute). It now reads only each packet's time. Grades and played matches with more gaps than can fit (over 500 a minute) are dropped when the Ping Filter starts; the servers are graded again from your next matches.

## LuCI app 1.4.1.3

- Changed: the Ping Filter **Dashboard** says when the conntrack tool on the router prints no usable times (a fault of 32-bit builds): servers are then graded on their ping from the router, and one that ignores ping keeps its estimate (~).

## Ping Filter 2.1.0.5

- Fixed: on a router with a 32-bit CPU, every server timed from the game's first exchange read 1 ms. The router's conntrack tool (1.4.8, in OpenWrt 24.10 and 25.12) prints the time of each event with no usable fraction of a second on 32-bit builds, so every first exchange measured 0. Those readings let in servers they should not have (with **Ping Catch**, any server outside the radius) and went into the estimates of the servers near them. The Ping Filter now checks those times: when they are unusable it times no first exchange on that router, says so in its log and on the **Dashboard**, drops the figures it took from them, and grades those servers again on their ping from the router and on estimates. 64-bit routers time the first exchange as before.
- Changed: a first exchange that reads under 2 ms is no longer used (it is not a round trip: both of its events were read at once), and an estimate from nearby servers leaves out readings under 2 ms, as the other estimates already did. Handshake figures and estimates under 2 ms from before are dropped when the Ping Filter starts.

## LuCI app 1.4.1.2

- Changed: the QoS-Ex box on LuCI's **Status → Overview** shows the QoS-Ex release installed beside its title (for example **QoS-Ex v1.1.0**), as the banner does.

## LuCI app 1.4.1.1

- Changed: the banner shows the QoS-Ex release installed beside the name (for example **QoS-Ex v1.1.0**) and only the branch, `main` or `dev`, at the right. The version of each part (LuCI app, Ping Filter, shaper) is still on **System → Maintenance → Versions & updates**. On `dev` the number is the last release, as dev holds the changes made since. The release manifest now names the release, and `QoS-Ex-install.sh` keeps the one it installed (`/etc/qos-ex/installed-release`), so the number shows from the first update with this installer on.

## Ping Filter 2.1.0.4

- Fixed: a blocked server lost its UDP on every port, the **Ignore UDP ports** included, so a connection the Ping Filter never judges was cut whenever its server was blocked: for its traffic on another port, by an earlier block, by **Always block** or with its /24 under Ping Catch. It stayed cut while the block lasted. A block now drops every UDP port but the ignored ones (the server's port, both ways). A connection on an ignored port is still cut once when its server is first blocked; the device's next packet opens it again.
- Fixed: the timing of the game's first exchange kept the **Ignore UDP ports** it started with until the Ping Filter restarted, so after a change there a port taken off the list was still not timed, and one added still was. It now starts again with the new list.

## LuCI app 1.4.1.0

- Changed: on the Ping Filter **Dashboard** the mode card in use no longer repeats the line above the cards, which already says what is running; the other cards still say what a click gives you. The base ping sum of **Casual** and **Competitive** moved to that line (for example "Blocking servers over 85 ms (base ping 5 + 80)").

## LuCI app 1.4.0.9

- Changed: the Ping Filter **Dashboard**'s **Ping** card names its two presets, **Casual** (your base ping + 80 ms) and **Competitive** (+ 40 ms), shows the sum (for example "Block servers over 48 ms (base ping 8 + 40)"), and warns while Competitive is on that a game with few servers that close may find no match. Clicking **Ping** with no limit set now picks Casual (it was Competitive). Your own **Ping limit** works as before.

## Ping Filter 2.1.0.3

- Changed: the `competitive` and `casual` presets add 40 or 80 ms to your line's base ping, instead of being 40 or 80 ms flat. A flat limit left a line with a high base ping little room for its region's servers: on a 25 ms line, 40 ms was only 15 ms above the line itself. The router measures the base ping each time a preset is picked (its ping to `autosetup.ping_host`, 1.1.1.1, taken as a server's ping is), keeps it as `pingfilter.base_ms` and logs the sum (`profile 'competitive' applied: 48 ms (base ping 8 ms + 40)`). With no answer, the preset is 40 or 80 ms as before. A limit set before this update stays as it is until you pick again.

## LuCI app 1.4.0.8

- Changed: the Ping Filter **Servers** list now opens with the servers nearest your home first, and servers at the same distance by ping; servers not located yet come last. **Sort** calls it "Distance, then ping" (it was "Nearest"); "Country, then ping", the old start, is still there.

## Shaper 3.2.2.8

- Fixed: the speed test's LibreSpeed backup did not start when the test server could not be reached while other traffic crossed the line. The fetches failed, yet the other traffic (2.4 Mbit down and 0.2 Mbit up on the router it was seen on) was over the 0.1 Mbit the test takes as almost nothing, so the test gave it as the line's speed, and its queue check passed CAKE on it. A part of the test whose fetches keep failing (three failed fetches a stream) now counts as almost nothing whatever else crossed the line: it runs again from LibreSpeed, and LibreSpeed's reading counts even when it is lower. With the backup off, or no LibreSpeed server answering, the test gives no result and says why, and a queue check whose fetches keep failing has measured nothing.
- Added: the result keeps how many fetches failed each way (`fails_down`, `fails_up`); the log and **Copy for forum** carry them.

## Shaper 3.2.2.7

- Added: a LibreSpeed server as the speed test's backup. When Cloudflare refuses (an HTTP error such as 429) or sends almost nothing, that part of the test (the download, the upload or a queue check) runs again from the nearest LibreSpeed server, and that direction stays there for the rest of the test; a download under a fiftieth of the upload runs again with its queue check. The higher of the two readings counts. The server comes from LibreSpeed's public list (the nearest that sends 1 MB over plain HTTP) or from `autosetup.fallback_url`; `autosetup.fallback 0` turns it off. Step ③ names the server on the speeds it measured, and the log, the result (`src_down`, `src_up`, `ls_server`) and **Copy for forum** say which parts ran there.
- Added: `sh /root/qos-ex-check.sh speedfallback` (dev branch) runs the speed test with `test_url` at a closed port for that run only, so all of it comes from LibreSpeed.

## Shaper 3.2.2.6

- Fixed: Auto Setup's queue check counted a queue as keeping up at the line's speed when its download had carried almost nothing (0.2 Mbit while CAKE ran at 836 Mbit), so Auto Setup could suggest CAKE without having measured it. A check whose download carries under half the rate it runs at, with no CPU core busy, now measures nothing: the check stops there, the router's rating picks the queue, and step ③ says the check could not measure it. A queue whose download carried less than the speed needed is now judged by scaling up what it carried, as typed speeds already were, instead of being taken as keeping up.
- Fixed: a speed test whose download carried almost nothing (0.1 Mbit beside a 734 Mbit upload) gave that as the line's download speed. A download under a fiftieth of the upload is no result now: the test says to try again in a few minutes, or to type the line's speeds.
- Added: the speed test keeps the last error of its download and of its upload in its result (`fail_down`, `fail_up`), says in the log when one failed, and **Copy for forum** carries both.

## LuCI app 1.4.0.7

- Added: the Ping Filter **Dashboard** says when handshake timing gets no conntrack events (Ping Filter 2.1.0.2), with a link to the log.

## Ping Filter 2.1.0.2

- Added: a warning when the handshake listener gets no conntrack events. Another kernel module can take those events (full-cone NAT built without shared events does, after a firewall stop or restart). The Ping Filter then timed no game's first exchange, and servers that ignore ping stayed on estimates with nothing to say why. It now notices when new servers bring no events, logs it once with how to bring them back (`rmmod nf_conntrack_netlink && modprobe nf_conntrack_netlink` over SSH, or a reboot), and shows `hs_quiet=1` in its status until a new connection is heard again.

## LuCI app 1.4.0.6

- Fixed: **Apply** (or **Finish**) and packet steering's **Turn on** could be pressed while the speed test ran, which started shaping under the test. They are greyed out until it ends.
- Fixed: **Apply** took the router's latest suggestions, even ones worked out in another window, or over an hour old. It now applies only the ones the page shows, and says to reload the page otherwise.
- Changed: the Overview's "These settings were made on other hardware" now follows the router's own judgement (shaper 3.2.2.5), so an OpenWrt upgrade no longer raises it.
- Changed: **Undo last Auto Setup** asks with what it does now: the settings it changed go back, anything changed since stays. The speed test says the Ping Filter pauses too.

## Shaper 3.2.2.5

- Fixed: **Undo last Auto Setup** put back the whole config as it was before the last apply, however long ago, so every change made since went with it: devices, the Ping Filter's home and lists, Setup. It now puts back only the settings that apply changed, with shaping on or off as before. An undo copy from an older shaper does the same for every setting Auto Setup can change.
- Fixed: an apply (or **Finish**) that changed nothing replaced the undo copy, so the apply before it could no longer be undone. It now keeps the copy.
- Fixed: a speed test that filled the WAN port with a busy CPU was called held by the router's CPU, with "the line may be faster", and stepped the queue down when no queue check ran. A full port is now the port's limit.
- Fixed: the hardware Auto Setup recorded was compared to the MB of RAM, and a new kernel (an OpenWrt upgrade) changes that a little, so the Overview could say the settings were made on other hardware. RAM within 5% is now the same router.
- Fixed: `autosetup apply` took whatever suggestions were saved last, however old, and ran during a speed test. It now refuses suggestions over an hour old and waits for a test to end. `autosetup undo` waits as well.
- Changed: speeds typed above the WAN port's speed now say they were cut to it.

## LuCI app 1.4.0.5

- Fixed: during the **Auto Setup** speed test the progress bar stayed at "Starting" and the gauges stayed empty until the end. With shaper 3.2.2.4 the bar follows the download, the queue check and the upload, and the download gauge shows the rate as it runs.
- Added: a line under the speed test's results with its queue check: each queue it tried at the shaped download rate, whether it kept up, the busiest core's packet work and the ping under load through it.
- Added: **Your router** names the CPU's cores where the CPU says (Cortex-A53, Cortex-A55 + Cortex-A76, …), else its model.

## Shaper 3.2.2.4

- Added: **Auto Setup** checks which queue this router can run at your line's speed. After the speed test's download, with shaping still off, it builds the download path QoS-Ex uses (the IFB and the queue at the shaped rate, with your settings) and downloads again for a few seconds: CAKE first, then HFSC, then HTB, until one keeps up, meaning no CPU core reaches 80% packet work (softirq) and the kernel drops nothing before the queue. Step ③ suggests the first that keeps up, on any router: a small router on a slow line now gets CAKE when it keeps up, and a fast router keeps CAKE at a gigabit when it keeps up. When none keeps up, it suggests HTB with the speeds cut to what HTB shaped, and says so. Speeds typed in are judged by scaling the check's figures to them. It adds up to about 20 s to the speed test, and more requests to the test server.
- Added: `autosetup.fit_check` (`1`; `0` = no queue check) and `autosetup.fit_sirq_pct` (`80`).
- Changed: the queue by rating (`queue_low` / `queue_mid` / `queue_high`), `cake_max_mbit` and the step down after a test the CPU held back now apply only with no queue check: no speed test in the last hour, or a check that could not run. They never pick a queue the check found does not keep up.
- Fixed: the speed test never said which half it was running, so the page could not follow it.
- Changed: the speed test records, for each half, the core with the most packet work and the packets the kernel dropped; the router check records the CPU's core type (`cpu_part`, `cpu_model`). Both are in the debug report (**Copy for forum**).
- Not changed: the rule set, the leaf queues, where the download is shaped and Ping Filter Lite still follow the router's rating.

## Shaper 3.2.2.3

- Fixed: with two internet lines, the **Auto Setup** speed test could end with "almost no test traffic crossed" the WAN, or give a figure that was not the WAN's. It counts the WAN set in **Setup**, but the test is the router's own traffic, and that went out by the line the router uses itself: the other one with load balancing, a failover by metric, or pbr sending only the gaming devices to the WAN. For the test only, QoS-Ex now routes the router's own traffic to the test server and to the ping host out through the WAN, by routing rules for those addresses that come before mwan3's and pbr's, and takes them out when the test ends or is stopped. LAN traffic keeps its line. In a test network with two lines, the test measured the WAN while the router's own route was on the other line, also under an mwan3-style policy and with a multipath default route.
- Fixed: when the test server never answered (a line that is down), the test's transfers still connecting outlived the test until their connect timed out, and a test started meanwhile said "a speed test is already running". They now end with the test.
- Changed: with two lines, step ③ no longer says the speed test may have run over more than one line. It says the test may not have run over the WAN only when the test could not be sent through it.

## Ping Filter 2.1.0.1

- Fixed: a measured server seen only for a moment during play (a matchmaking probe) got its location only when it was next seen, or after 10 minutes without gaming, and until then its ping was not used for the servers near it. Locations the Ping Filter already knows now reach those servers during play too (two a pass, measured servers first), and a re-grade fills in every known location before it grades anything.
- Changed: a server with no ping of its own is estimated from measured servers first: the lowest in its /24, then the median of those within 150 km from one server up (it took three), with ICMP and the game's exchange counting alike (ICMP readings came first). Earlier readings in its /24 come after them, then the distance.

## LuCI app 1.4.0.4

- Added: **held** on the Servers page and the Dashboard (amber, as on the Map): a server Ping Catch keeps out of the game until its own ping is graded. It read **allowed** before.
- Changed: the **catch** tag marks only a server Ping Catch let in on its own ping, not one on an estimate.

## Ping Filter 2.1.0.0

- Fixed: with Ping Catch, a server outside the radius with no ping of its own was let in on an estimate under the catch. The estimate is scaled by how your other servers compare with their distance, so a far server could come out under the catch: a server in Mumbai, about 7,000 km away, was played for a whole match at 178 ms with a 100 ms catch. Such a server now waits out of the game until its own ping is graded: its first two packets pass, the game's first exchange is timed, and it is let in only at or under the catch. An estimate over the catch still keeps it out at once.
- Fixed: with Ping Catch, the game's first exchange over the catch on one connect no longer leaves the server playing on its estimate until a second connect. The server stays out of the game until a second connect confirms the reading (then it is blocked) or a lower one lets it in.
- Changed: with Ping Catch, a server reached while another server of the same device is in play is judged on its own ping like any new server, and a server is kept for the match only if the game was let through to it. Before, such a server was let in on trust for that match.
- Not changed: inside the radius every server is let in; a server's own ping at or under the catch lets it in; the /24 group; a server let in and played is still kept until the game on it ends; ping mode and the radius alone work as before. With a country list, a server with no ping of its own is still let in on its estimate: every new server is held there, so nothing could time it.

## Shaper 3.2.2.2

- Fixed: with two lines and mwan3 load balancing, connections hopped from one line to the other. QoS-Ex wrote the whole conntrack mark, where mwan3 keeps each connection's line, so mwan3 picked a line again and the server saw the connection come from the other address: TCP connections were reset and a game saw a new player. In failover, Adaptive shaping the backup line lost every UDP packet. QoS-Ex now writes only its own bits of the mark (the class, and Adaptive's top byte) and leaves the rest. In a test network with two lines, no connection hopped and none was reset, with each rule set.
- Changed: the warning "pbr enabled - QoS-Ex rewrites the whole conntrack mark" is gone: pbr does not use the conntrack mark. mwan3 is warned about only when its `mmx_mask` was changed so it overlaps the bits QoS-Ex uses (`0xFF0000BF`); its default, `0x3F00`, does not.
- Fixed: with a second line that keeps its own default route (failover by metric, or mwan3), QoS-Ex took the WAN from the line whose interface name sorts first, not the line in use: a backup named `4g`, `lte` or `usb` came before `wan`. A new install and the note under **WAN interface** in **Setup** now take the line with the lowest metric.
- Changed: **Auto Setup** keeps the WAN set in **Setup** while a default route uses it, instead of offering to move it to the other line, and its speed test counts that line. With two lines, a note names them and the one QoS-Ex shapes.
- Not changed: classes, queues and the download's DSCP restore. Adaptive's open connections are classified once more after the update, as after any shaper update.

## LuCI app 1.4.0.3

- Fixed: the note after **Copy for forum** said to fill in the top two lines of the post. There are three since 1.4.0.2, which added the line type.

## LuCI app 1.4.0.2

- Changed: when the router is too busy to answer a page's refresh in time, the page no longer asks again with the full status (or statistics) call. That retry was QoS-Ex's heaviest call, sent from every open tab at the moment the router was slowest.
- Changed: under HFSC or HTB, **Live → Stats** costs the router less each second: the queue type comes from what the shaper recorded at its start, not from a query of each device first.
- Added: **Changelog →** beside **Update now** on **System → Maintenance**: this changelog on GitHub, for the branch your updates come from.
- Changed: **Copy for forum** asks for your line type (fibre, cable, DSL, mobile or satellite).
- Fixed: the note under **Uninstall QoS-Ex** said flow offloading is "left as before". It goes back the way QoS-Ex found it.

## Ping Filter 2.0.9.9

- Fixed: a voice or video call on an ignored port (**Ignore UDP ports**, `3478-3481` by default) from a watched device counted as a game. At 20 packets a second or more the Ping Filter took it for a match: it scanned every second and the pages warned "A game is on". A quieter call read as matchmaking, which also scans every second. Traffic on the ignored ports no longer counts, as it already did not count when servers are found.
- Fixed: with a ping limit or Ping Catch and no country list, a connection that a server opened to a watched device (a port forward, UPnP, a peer-to-peer host) was held after the server's first two packets. The device's replies were dropped until the server was graded, and the first exchange of such a connection is never timed, so holding it gained nothing. Only connections the device opens are held now; a server that opens one is let through until it is graded, and blocked then if it is over the limit. With the radius alone or a country list, a new server is still held from its first packet.

## Shaper 3.2.2.1

- Changed: the debug report (**Copy report**, **Copy for forum**) has QoS-Ex's last 20 lines from the system log: what it did when the line came back up ("restarting QoS-Ex in 5s", "already shaping"), starts, stops and errors. A report of shaping stopping after a line drop now shows whether QoS-Ex saw the line come back.
- Changed: a rule set is loaded in one nft pass, without a test load first. The load replaces the old rules in one step, so a bad rule set still changes nothing. A failed load is logged as "failed" (a failed test load read "FAILED VALIDATION").

## Ping Filter 2.0.9.8

- Fixed: with Ping Catch on, a server outside the radius whose own ping was over the catch was let in while its location had not come yet. The far regions a game pings during matchmaking are seen only for a moment, and they stayed let in that way (seen on a router with a 105 ms catch: 30 servers at 114 to 274 ms let in, none of them located). They now stay out. One that turns out to be inside the radius is let in once it is located.
- Fixed: with Ping Catch on, a server whose own ping was over the catch was also let in when the measured servers in its /24 or its area (150 km) were under it. Those servers now decide only for a server with no ping of its own, as [PINGFILTER.md](PINGFILTER.md#6-how-a-server-is-judged) says.
- Changed: with Ping Catch on, the game's first exchange over the catch on one connect waits for a second connect while the server has no estimate yet and its location is still coming, as in ping mode since 2.0.9.5. Without it, one slow first reply could keep a good server out for good.
- Removed: the "slow session" count, which only served the old rule of the second fix. A server is still graded on its play: its in-play ping becomes its figure when the game ends.
- Not changed: inside the radius every server is let in; a server you are playing on is kept until 30 s after the game; **Ping tolerance** still applies to the catch (5% lets a 105 ms catch pass 110 ms); ping mode, Watch only and the radius alone work as before. Servers let in by the old rules are graded again when the update restarts the Ping Filter.

## Shaper 3.2.2.0

- Changed: Auto Setup takes the line speed into account when it picks the queue. On a high-end router that is not x86, a line faster than 500 Mbit (either way) gets HFSC instead of CAKE: CAKE shapes each direction on one CPU core, and on many ARM routers that core cannot keep up near a gigabit. The limit is the new `cake_max_mbit` option ([SETUP.md](SETUP.md#autosetup--auto-setup)); `0` turns it off. x86 routers keep CAKE.
- Changed: a speed test held back by the router's CPU now suggests a queue one step lighter than the rating's: CAKE → HFSC, HFSC → HTB (3.2.1.9 only warned). The test runs with shaping off, so a CPU already busy then has less left for shaping. The rule set still stays the rating's.
- The queue moves one step at most: a router that gets HFSC for its line speed does not drop to HTB as well. A router that is already set up keeps its queue unless **Run Auto Setup** is applied with the queue row ticked.

## Ping Filter 2.0.9.7

Fixes from an audit of the Ping Filter.

- Fixed: in distance mode, a server that no location service could place was cut off about once a minute. Each time its failed lookup was tried again, the Ping Filter went back to "its location may still come" for as long as the lookup took. With the radius alone the server was blocked and its connections cut for that time (measured off the router with no location service answering: 26 seconds of every 82); with Ping Catch a server over the catch was let in for that time. A server being played was kept, but the log said "over the limit while being played", and a second server of the same match could be blocked after it. A server's failed lookup now counts for 10 minutes, or until a retry works, and "no location service answered" for three minutes instead of one; the server is judged on its own ping meanwhile. With the radius alone, a server never looked up is still held until it is located, unless no location service has answered in the last three minutes (it was one minute).
- Fixed: a match that started while old servers' locations were being looked up could wait about 26 seconds for its first verdict when no location service answered. Those lookups now run in the background, as they do during play.
- Fixed: the saved server list could be overwritten by an empty one. It happened when a server was marked on the Servers page with the Ping Filter off since boot and QoS-Ex was then stopped, and when a page asked for the servers before the first start after a boot. The saved lists are now read back before anything else runs.
- Fixed: the running Ping Filter kept the old value of an option that had been deleted from the config until it was restarted.
- Fixed: with a long server list (`max_servers` raised, about 1,200 servers or more) the list sent to the pages grew past what the router's message bus carries: the request timed out and the QoS-Ex pages stopped getting data. The list sent to a page, and printed by `qos-ex.sh pingfilter servers`, now stops at 800 servers; servers in use beyond that are still sent (up to 100).
- Fixed: a server could count as "being played" when one of its connections timed out, and the next new server was then let in as a handoff.
- Fixed: a handshake over the limit for a server whose location lookup had failed a few minutes earlier was used at once when it arrived between two passes, and waited when it arrived during one. It waits in both cases (the 2.0.9.5 rule).
- Fixed: `qos-ex.sh pingfilter scan` and **Run scan now** with the Ping Filter stopped put its rules back, which held every new server until the next start. They now say it is not running.
- Fixed: marking a server Always allow or Always block a second time took it out of the kernel's list, so the pin did not apply until the lists were next rebuilt.
- Fixed: marking a prefix with a state a prefix cannot have (`mark 1.2.3.0/24 allowed`) was refused, but took the prefix off its list at the next save.
- Fixed: a time-limited helper (a probe or a lookup) could leave a stray process holding the scan lock until its time limit ran out, which delayed the next pass by a few seconds.

## Ping Filter 2.0.9.6

- Changed: the Ping Filter log no longer gets a handshake line every 20 seconds for the server you are playing on. A game keeps opening new connections to its server, and each was logged with the same ping and one more connect, which filled the log (it keeps 200 lines) in about half an hour of play. A handshake is now logged when its ping or its verdict changes, or when it reaches a second connect.

## Ping Filter 2.0.9.5

- Fixed: with a ping limit, a new server could be blocked for good on one slow first reply. The Ping Filter times the game's first exchange with a server (the handshake), and a server that takes a second to answer it reads around 1000 ms when its ping is far lower. One such reading over the limit is not used while the server's estimate is under the limit, but a server whose location had not arrived yet had no estimate, so the reading was used and the server blocked. A blocked server is never timed again, so the estimate from its area never counted (seen: two servers at 918 and 1120 ms in a city where four others read 95 to 99 ms). Now the reading waits for the location: the server is held until it is located, then graded on its estimate. A second connect still over the limit blocks it, as before. Nothing changes with location lookups off or down, for a server being played (it stays in), or in distance mode.
- Changed: the log says when a handshake is not used at first sight, and says "no estimate yet" when the server is not located.
- A server blocked this way before this update stays blocked: remove it with **×** on the Ping Filter's Servers page, and it is graded again the next time the game uses it.

## Shaper 3.2.1.9

- Changed: Auto Setup picks the queue for the router's rating: HTB on a low-spec router (as before), HFSC on a mid-range one, CAKE on a high-end one. It used to keep the queue already set (CAKE on a new install) unless the router was low-spec. Manual setup still starts from CAKE. The three picks are the new `queue_low`, `queue_mid` and `queue_high` options ([SETUP.md](SETUP.md#autosetup--auto-setup)); HTB is suggested instead when a queue's kernel module is missing. On a router that is already set up, **Run Auto Setup** offers its rating's queue as a row you can untick.
- Changed: Auto Setup suggests the Adaptive rule set on a high-end router too (it suggested Advanced). `rules_high` is `adaptive`; a config still holding the old default is moved once. A router that is already set up keeps its rule set.
- Changed: a speed test held back by the router's CPU no longer changes the queue or the rule set (it suggested HTB with sfq and the Simple rule set on any router). The test downloads to the router itself, which does not show whether the router can shape at that speed. Auto Setup now says the measured speed may be under the line's, and asks for the line's speeds.
- New: the debug report (**System → Maintenance → Copy for forum**) carries the router's rating and the last speed test.

## Shaper 3.2.1.8 and the installer

- New: a check script for the dev (testing) branch. On a router that follows `dev` the installer keeps `qos-ex-check.sh` in `/root`, fetched with the scripts it checks; a router on `main` does not get it, and switching to `main` removes it. Over SSH, `sh /root/qos-ex-check.sh` compares what is installed with the copies in `/root` and checks the queues, the rules, the DSCP restore and the Ping Filter, one PASS, FAIL, INFO or SKIP line each; it changes nothing. A test named after the command (`reload`, `restart`, `redial` and others, listed at the top of the script) changes something for a moment. The report is also saved to `/tmp/qos-ex-check.txt`. The script is kept over a firmware upgrade and removed by uninstall ([SETUP](SETUP.md#8-over-ssh)).
- Fixed: an uninstall without the LuCI app's installer in `/root` left the update start lock in `/var/run`.

## LuCI app 1.4.0.1

- Fixed: while the Overview or the Ping Filter Dashboard refreshed, a card could show its empty state for a moment (no gaming devices, the setup card, Watch only), and the mode in the banner could blink.
- Fixed: when the router stopped answering during an update, **System → Maintenance** showed 100% and "Update complete". It now says there is no answer, keeps asking, and carries on when the router answers again.
- Fixed: **Restore settings** with a file that has `enabled 'yes'` (or `on`, `true`) switched shaping off. The value is read as the shaper reads it.
- Fixed: after an uninstall, the old address `…/qos-ex/system/autosetup` gave "No page is registered". It opens Status → Overview, like the other QoS-Ex addresses.
- Changed: **System → Logs** asks the router once a refresh, not five times. A log shown at 1000 lines is one call more.
- Changed: the Now playing graph on the Overview and the Ping Filter Dashboard no longer runs the Ping Filter script on every refresh during a match: the web app reads its two small files itself.
- Changed: the QoS-Ex box on LuCI's **Status → Overview** refreshes its Ping Filter figures every 30 seconds, was every 5. It used to keep the Ping Filter building its server list every second for as long as that page stayed open.

## LuCI app 1.4.0.0

- Fixed: a second **Update now** in the first seconds of an update (another tab, another person) could start as well. It stopped at once, but it wrote its failure into the update log, so the page that had started the update showed "The update failed" while that update went on and finished. Only one update starts now, and the second page shows the first one running.
- Fixed: while the router did not answer, a QoS-Ex page added a red "QoS-Ex backend call failed" banner every minute and kept them all. There is one banner now, and a new one only after you dismiss it.
- Fixed: a LuCI login with no access to QoS-Ex got that red banner on LuCI's own **Status → Overview** page every minute, with a QoS-Ex box that read Off. Such a login no longer gets the box or the banner.
- Fixed: where the router's WAN port uses the MAC address of a device on your network (a cloned MAC), that device was missing from **Setup → Devices & Ports** and from Auto Setup's **② Devices** since 1.3.9.9. It is listed again.
- Fixed: **System → Maintenance** and **System → Logs** did not notice that Auto Setup had been finished or reopened in another browser tab, so the Auto Setup tab could still be missing, or still be there, on the page opened after them.
- Fixed: **Restore settings** with a file that has a quote or a backslash in a section line failed without the reason. It now says the file is not a QoS-Ex settings file.

## LuCI app 1.3.9.9

- Fixed: the device lists on **Setup → Devices & Ports** and in Auto Setup's **② Devices** showed the router itself (`OpenWrt.lan` and its WAN address) and, on an Ethernet WAN, hosts on the WAN side such as the ISP's gateway. They now list only the devices on your network.

## LuCI app 1.3.9.8 and the installer

- Fixed: an install or update without a GitHub token could stop with `HTTP error 403`. GitHub allows 60 anonymous API calls an hour per internet address, shared by every device behind it, and one install uses about ten. Without a token, the installer, the update check and **Update now** now download from raw.githubusercontent.com, which has no such limit; a token still goes through the API.
- Changed: the one-line install is shorter (README, SETUP). For up to 5 minutes after an update is published, raw.githubusercontent.com can still serve some old files; an install then stops with "an update is probably being published" and changes nothing.

## LuCI app 1.3.9.7

- Fixed: after **Undo last Auto Setup** (System → Maintenance) the Auto Setup tab showed only from the second page you opened after it. Undo now opens the Auto Setup tab, as **Run Auto Setup** does.

## Shaper 3.2.1.7

- Fixed: **Undo last Auto Setup** (System → Maintenance) after a first setup left the shaper running with the settings it had just undone, while the Overview showed shaping as off. Undo puts back the settings from before Apply, and shaping was switched on after Apply; the shaper now follows the settings put back, so after a first setup it stops. Undo after a later run of Auto Setup goes on shaping with your earlier settings, as before.
- Fixed: after that Undo the Auto Setup tab did not come back, and the Overview's **Auto Setup** button opened "No page is registered" until a reboot or **Run Auto Setup**: LuCI kept the menu it had built while setup was done. Undo now makes LuCI build its menu again, as Apply does.
- Fixed: after QoS-Ex started with the Ping Filter on, the next start, stop or reload of the service (a redial, Restart, Save & Apply) could wait up to 25 s, and a Save & Apply then held up the reload of other settings too. The Ping Filter's check of the location services, which goes on in the background after a start, kept the service locked until it finished.
- Fixed: uninstall also removes the speed test's files and the update and LuCI installer locks from /var/run.

## Shaper 3.2.1.6

- Changed: with HFSC or HTB and Leaf tuning on Auto (the default), the memory limit of the class queues (fq_codel) is rounded to the nearest whole MB, so `tc qdisc show` lists it as `memory_limit 21Mb`, as it does for OpenWrt's own queues, not as a byte count such as `21756150b`. The limit moves by half a MB at most.

## LuCI app 1.3.9.6

- Fixed: the device table on Setup → Devices & Ports spans its card in every theme. It was only as wide as its longest device, with the Normal / Gaming / Low priority buttons in the middle of the card.

## LuCI app 1.3.9.5

- Fixed: with the Footstrap theme (OpenWrt 25.12 and later), a QoS-Ex page opened from LuCI's Status → Overview had none of its own styling, and the QoS-Ex box on Status → Overview had none after a QoS-Ex page. Footstrap changes pages without loading a new one and switches an app's stylesheet off outside the app that loaded it; each QoS-Ex page and the Status box now carry their own copy.
- Fixed: with Footstrap, the QoS-Ex banner above the tabs went away after the first click to another QoS-Ex page, and the "update available" note showed on the first QoS-Ex page only.
- Fixed: with Footstrap, the column titles of Overview → Gaming flow sat one top-bar height too low and covered the game's row.
- Fixed: with Footstrap, Live → Flows went on asking the router for its connection list every second after you left the page.
- Changed: with Footstrap, the active tab on QoS-Ex pages takes the QoS-Ex accent as a tint, instead of teal text on Footstrap's blue tab.

## Shaper 3.2.1.5

- Changed: an update from an older shaper moves a saved pfifo gaming queue (HFSC and HTB) to the new default, sfq, once. If you want pfifo, pick it again under Setup → Queue → Gaming class → Advanced: later updates leave it.

## LuCI app 1.3.9.4, shaper 3.2.1.4

- Changed: the queue inside the Gaming class (HFSC and HTB) is sfq by default, was pfifo. In pfifo, one more stream from a gaming device over the gaming rate (a screen share, Remote Play, a VPN) filled the queue: on a 10 Mbit upload with a 4 Mbit stream the game lost four packets in five and waited 28 ms. With sfq each flow gets its turn: no game packets lost, and with the game alone it is as fast as pfifo. New installs and Reset to defaults get sfq; a saved choice stays (Setup → Queue → Gaming class → Advanced → Gaming leaf qdisc).
- Changed: the Adaptive rules keep a gaming flow in EF only while it also stays under `udp_fast_pps` × `packet_size` bytes a second each way (450 × 576 B ≈ 2 Mbit by default), as SETUP already said. A stream of big packets under 450 a second kept EF before and could fill the Gaming class (HFSC, HTB) or CAKE's Voice tin; it now drops to Low, as a fast one does.
- Changed: under CAKE, video-call UDP (the video-call ports, Simple and Adaptive rules) is marked AF41, CAKE's Video tin, not CS4. CS4 shares the Voice tin with the game, and a call over a quarter of the line there made the game wait for the tin's turn: about 5 ms more on a 3 Mbit upload. HFSC and HTB keep CS4 (the Voice class).

## Shaper 3.2.1.3

- Changed: with CAKE and Wash DSCP Down on (the default), download traffic QoS-Ex has not classed, such as the router's own, goes in the Best Effort tin. It used to land in whatever tin its sender's or your ISP's mark picked, Voice included. The download restore now sets every packet's DSCP from its connection's QoS-Ex mark (none = Best Effort); only the first packet of a connection opened from outside still arrives as it was sent. With Wash DSCP Down off nothing changes: an unclassed connection keeps the DSCP it came with.

## Shaper 3.2.1.2

- Fixed: with CAKE and the download shaped on the LAN device, download traffic that leaves by another LAN-side network (a guest network, another VLAN) kept the DSCP it arrived with, though Wash DSCP Down (`wash_down`) was on: CAKE's wash only covers the device it shapes. The firewall now clears it, as it already did with HFSC and HTB.

## Shaper 3.2.1.1

- Changed: simpler code for giving download packets their class back from the connection mark. The WAN's IFB and the LAN device share one setup, and the chains that set the DSCP and the Adaptive rule set's replay map are built from the one list of marks. Classes, washing and every rule set work as before.
- Removed: the fallbacks for a kernel without ctinfo's mark copy (`cpmark`) or the `fw` filter. Every OpenWrt 24.10 and 25.12 build has both. On a router without them QoS-Ex now stops with an error, where it used to class downloads by the DSCP they arrive with.

## LuCI app 1.3.9.3, shaper 3.2.1.0

- Removed: multi-queue CAKE (`cake.mq`, Setup → Queue → CAKE → Advanced → Multi-queue), tested on OpenWrt 25.12. A packet a LAN device marks itself goes in a tin picked from that mark, not from QoS-Ex's; the 25.12 kernel lacks a later fix for long delays under load in every mode with fewer than eight tins (`diffserv4` included); and the tins and host fairness only hold within each queue. CAKE runs with one queue again everywhere, the download's IFB included, and an update removes `cake.mq` from the settings. It may come back once an OpenWrt release has the kernel fix.
- Changed: Auto Setup no longer turns on multi-queue CAKE. When the speed test finds the CPU is the limit, it suggests HTB with sfq and the Simple rule set on every router, as before shaper 3.2.0.5.

## LuCI app 1.3.9.2, shaper 3.2.0.9 (and the installer)

- Changed: System → Maintenance follows the new installer lines on its update progress bar, and an older installer's too.
- Changed: installing or updating over SSH (`QoS-Ex-install.sh`, `qos-ex.sh install`) reads more plainly. One heading names the branch, every step is an `ok`, `..`, `!!` or `XX` line, and versions are listed by module (app, Ping Filter, shaper). An update shows each part as unchanged or with its old and new version. The result line is followed by what to do next: run Auto Setup in LuCI on a new install (with the router's address), turn shaping on when it is off, or log in to LuCI again after the app was reinstalled.
- Changed: the installer mentions flow offloading only when it is on; it said "flow offload off" even where it had never been on.

## LuCI app 1.3.9.1

- Changed: Overview → Now playing names how the ping was measured: icmp, handshake or est (it said icmp for a handshake too).

## Ping Filter 2.0.9.4

- Fixed: in Watch only and distance mode without Ping Catch, a server that ignores ping stayed on its estimate for the whole match: the game's first exchange, timed on one connect, was not used while it read higher than the estimate, and a match is one connect. An estimate is now the last resort: that reading replaces it unless it is more than twice the estimate plus 50 ms (a first reply that slow is the server's own delay; it still lands on a second connect). With a ping limit or Ping Catch nothing changes: one connect over the limit still does not replace an estimate under it.
- Changed: the log line for a handshake not used yet says why in every mode (it said "over the limit" in Watch only, which has no limit).

## LuCI app 1.3.9.0

- Changed: no Reload button either once an update has finished on System → Maintenance: the page reloads by itself. Only a failed update shows a button.

## LuCI app 1.3.8.9

- Changed: System → Maintenance no longer shows a Log in button once an update that reinstalled the LuCI app has finished: the page goes to the login page by itself. A failed update keeps its button.

## LuCI app 1.3.8.8

- Changed: the QoS-Ex tile on Status → Overview, refreshed every few seconds while that page is open, and the first load of Live → Stats read the counters the light way, as the Live pages' refreshes already do, instead of running the whole shaper script each time. While the shaper is stopped they read them as before.

## LuCI app 1.3.8.7

- Fixed: the QoS-Ex tile on Status → Overview read Stopped or Off, with no rates and Ping Filter off, on a router running multi-queue CAKE (`cake.mq`). It now reads Shaping, as Live → Stats does.

## Ping Filter 2.0.9.3

- Fixed: the `matchmaking` command (command line only) printed a server's byte total past 2 GiB as -2147483648; it now prints the real figure.

## Shaper 3.2.0.8

- Fixed: an ifup of the WAN device that came while QoS-Ex was restarting after an earlier one was dropped. When it was a second PPPoE redial, the new `pppoe-wan` could stay unshaped until the next redial or restart. The ifup hook now runs that ifup through its checks once the restart is done: a device that lost its queues is shaped again, one still shaping is left alone (wan6 coming up just after wan still restarts QoS-Ex only once).

## Ping Filter 2.0.9.2

- Fixed: two clean-ups kept the wrong rows on a router, as BusyBox sort on OpenWrt ignores the column it is told to sort on. Past 2000 remembered /24 blocks, the clean-up kept the first ones by name instead of the newest; past the server limit (plus 50), the play history kept the lowest addresses instead of the servers played last, so a server just played could lose its history. Both now keep the newest.

## LuCI app 1.3.8.6

- Changed: Overview → Gaming traffic counts only EF-marked UDP flows (the gaming devices' game traffic), for every queue type. Under CAKE it showed the whole Voice tin, which also holds other traffic; it now reads the game flows from the connection table. A flow opened from outside (a port forward) is counted the right way round, on the Gaming flow card too.

## Shaper 3.2.0.7

- Changed: the connection list the LuCI pages read puts EF-marked UDP flows (the game) first, so a match that has just begun is never cut off by the list's limit on a busy router.
- Fixed: a flow past about 2 billion packets sorted to the bottom of that list (BusyBox sort on OpenWrt reads the number as a 32-bit int).

## LuCI app 1.3.8.5

- Changed: System → Maintenance → Update now shows a spinner, as LuCI's own busy buttons do, from the click until the progress bar reaches 100%, also on a page opened while an update runs; it cannot be pressed meanwhile.

## LuCI app 1.3.8.4

- Changed: Setup → Queue → CAKE → Advanced → Multi-queue (cake_mq) shows only where the WAN device has more than one TX and RX queue; not on PPPoE (`pppoe-wan` has one of each).

## Shaper 3.2.0.6

- Changed: multi-queue CAKE (`cake.mq`) applies only when the WAN device has more than one TX and RX queue (a NIC with RSS). On PPPoE, a switch port or a one-queue NIC the shaper keeps plain CAKE, the download's IFB included, even with `cake.mq` set. Auto Setup suggests it only there, and no longer suggests packet steering on all CPUs for it.

## LuCI app 1.3.8.3 and the installer

- Fixed: a router installed from `dev` could have its updates stuck on `main`. The branch updates follow (`update_branch`) and the branch installed were kept apart: Reset to defaults or a settings file without the branch cleared the first, and an install from SSH with `-b dev` never set it, so System → Maintenance checked and offered `main` while the banner said `dev`. Unset now means the branch installed, and `QoS-Ex-install.sh -b main` or `-b dev` also sets the branch updates follow.
- Fixed: System → Maintenance turned Update now back on as soon as an update had started, so it could be pressed again. It, Check now and the update branch now stay greyed out until the update ends, also on a page opened meanwhile, after a reload or a new login, or while `QoS-Ex-install.sh` runs from SSH; that page follows the update to its end.

## LuCI app 1.3.8.2

- Changed: Setup → Queue → LAN device lists the devices by name only; the note under it shows the device your LAN is on, as WAN interface does since 1.3.8.1 (the list marked it *your LAN*). With no LAN device found, the note says what an empty field does.

## LuCI app 1.3.8.1

- Changed: Setup → Line → WAN interface lists the devices by name only; the note under it shows the device your internet line is on now (it was a fixed example, and the list marked the line).

## LuCI app 1.3.8.0

- New: Setup → Queue → CAKE → Advanced → Multi-queue (cake_mq), shown where the router has it (OpenWrt 25.12 and later). Live → Stats and the Overview add the per-queue CAKEs up, so the tins show the whole line; Auto Setup lists the multi-queue row.

## Shaper 3.2.0.5

- New: `cake.mq` (default `no`): multi-queue CAKE (cake_mq), one CAKE per TX queue sharing one config, the rate split between the queues that are busy, so the shaping spreads over the cores (OpenWrt 25.12 and later; elsewhere plain CAKE goes on and the log says so). The download's IFB gets a TX queue per CPU (at most 16), each fed by its own CPU; the WAN and the LAN device use their NIC's queues and stay plain CAKE with one (`pppoe-wan`). Device fairness and the tins then hold within each queue.
- Changed: Auto Setup keeps CAKE and suggests multi-queue CAKE when the speed test finds the CPU is the limit on a multi-core router that has cake_mq (HTB as before elsewhere), and packet steering on all CPUs when the download comes in on one queue (PPPoE, a one-queue port).

## LuCI app 1.3.7.9

- Changed: System → Status shows the name of a tool that shares the conntrack mark as plain text, like every other value the router reports.

## Ping Filter 2.0.9.1

- Fixed: for a few seconds after a Save, the Ping Filter pages could show the settings from before it. Between scans the daemon wrote its status report before reading the saved config, and that report looked newer than the save. It now writes none until it has read the config; the pages ask the Ping Filter directly meanwhile.

## Shaper 3.2.0.4

- Fixed: with the download shaped on the LAN device, a clsact that another tool had put on that device with filters only on its ingress side was taken for QoS-Ex's own, and start and stop deleted it. QoS-Ex filters only egress there, so an ingress filter now marks the clsact as another tool's: QoS-Ex refuses to start and says why, as it does for one with filters on egress.

## LuCI app 1.3.7.8

- Changed: Setup → Queue → CAKE → Advanced: the help for NAT lookup, ingress says it applies to the IFB only. Since shaper 3.2.0.1 the download on the LAN device never looks up NAT.

## Shaper 3.2.0.3

- Fixed: `qos-ex.sh status` showed `nat_ingress=yes` for CAKE with the download on the LAN device, which does not look up NAT; it now reads `no (LAN device)`.
- Fixed: when the ifb module was not loaded yet, loading it also made ifb0 and ifb1, which nothing used. OpenWrt's modprobe ignores module options, so the `numifbs` QoS-Ex passed never reached the module; it is now loaded as OpenWrt loads it (`insmod ifb numifbs=0`).
- Changed: SETUP and the LuCI guide advise Headroom 90% or lower with HFSC or HTB: they charge a burst of merged packets (GRO) as one, 3–5% under the wire for bulk TCP.

## Shaper 3.2.0.2

- Changed: the Advanced rule set no longer reports its connection-mark changes to conntrack's event listeners. Advanced classes each packet, so a busy connection's mark can change on most of its packets, and every change was sent to each listener, the Ping Filter's handshake timer among them. The timer still gets new connections, first replies and closes.

## Shaper 3.2.0.1

- Fixed: CAKE on the LAN device (Download shaped on: LAN device) no longer looks up NAT. There the lookup returned the router's WAN address for every download, so all LAN devices counted as one and CAKE shared the download per connection, not per device. The IFB keeps the lookup (`nat_ingress`).
- Changed: HFSC and HTB with `wash_down` on (the default): the WAN's download filter copies only the mark the classes go by. The DSCP it also restored was cleared by the firewall straight after, so that header rewrite on every download packet is gone; classes and washing are unchanged.

## LuCI app 1.3.7.7 and the installer

- Changed: version numbers are listed by module wherever they show: the LuCI app (1.x) first, then the Ping Filter (2.x), the shaper (3.x) last. The banner reads `main · app v1.3.7.7 · PF v2.0.9.0 · shaper v3.2.0.0`; System → Maintenance → Versions & updates, the Update confirm, the update log's closing line and the release manifest's first line follow the same order.
- Changed: Auto Setup shows one step at a time. Devices appears once the line speed is known (a speed test, or speeds typed in), and Settings to apply once you press Next under Devices. A step fades in and scrolls into view as it appears; done steps stay, ticked green, so you can go back and change them.

## Shaper 3.2.0.0

- Changed: the debug report lists the versions LuCI app, Ping Filter, shaper. (3.1.9.9 rolls over to 3.2.0.0.)

## LuCI app 1.3.7.6

- Changed: Auto Setup has its own tab, the first one, shown only until QoS-Ex is set up: after a fresh install, a Reset to defaults or System → Maintenance → Run Auto Setup. Network → QoS-Ex opens on it. Apply, Finish, Manual setup or a restored settings file hide it again, and Run Auto Setup brings it back. The Overview's setup card is now one line that links to the tab.
- Changed: the Auto Setup page has the app's look: router tiles (model and how it rates the router, CPU, memory, WAN port), the line speed on the Overview's gauges while the test runs and after, numbered step cards that show what is done and what is next, and the suggested settings grouped as Line, Queue and rules, This router and Ping Filter. A click anywhere on a row ticks or unticks it.
- New: Auto Setup grades the bufferbloat the speed test measured with shaping off (A+ to F, from how far the ping rose under load).
- New: Auto Setup's devices step is the Setup device table: each device Normal, Gaming or Low priority. Low-priority devices can now be set there too. When no gaming device is set yet, consoles (PlayStation, Xbox, Nintendo, Steam Deck) are set to Gaming from the names they give the network; you see them before you apply.
- Changed: when Auto Setup was set up before, Manual setup reads Keep current settings and leaves everything as it is.
- Changed: a speed test that is running, or one under an hour old, opens the steps on it, so a reload or Run Auto Setup does not need a new test.
- Changed: faster. The page runs the backend once to open, not twice (the router check comes with the suggestions), and nothing on it polls the router while the speed test runs, so a small router gives the test all of its CPU. The Auto Setup code left the shared module every page loads. The Overview asks for the hardware fingerprint once per login, not on every visit.
- Fixed: a failed Apply shows its reason beside the button as well as at the top of the page.
- Fixed: the banner named the page Overview when Network → QoS-Ex opened another tab first; it now names the page LuCI opened.

## Shaper 3.1.9.9

- Changed: `autosetup` keeps LuCI's menu in step: a change to `autosetup.done` (apply, skip, again, Reset to defaults, a fresh config) drops LuCI's saved menu, so the Auto Setup tab shows or goes at the next page load. Restoring a settings file does the same.
- New: `autosetup apply low=<MAC>` sets the low-priority devices, as `dev=<MAC>` sets the gaming ones; `dev=` or `low=` alone empties that list. A device is never in both: Gaming wins. A device list that did not change no longer restarts the shaper.
- New: `autosetup suggest [DOWN UP] -p` puts the router check's lines first, so LuCI gets both from one run.
- Changed: Apply and Manual setup run the full config top-up only when Reset to defaults left settings blank, not every time.
- Fixed: turning packet steering on from Auto Setup marked the setup done and hid the rest of it.

## LuCI app 1.3.7.5

- Changed: Setup → Queue → Gaming class: the leaf queue and Max delay moved to Advanced, with the leaf queue first. General keeps the gaming rate, its floor and RT burst.
- Changed: Live → Flows no longer opens a game stream's detail by itself; click a flow to see it.

## Shaper 3.1.9.8

- Fixed: with the download shaped on the LAN device under HFSC or HTB, Wash DSCP Down did not wash. The LAN device's filter put QoS-Ex's mark back into each packet after the firewall's wash, so your devices received EF and the other marks. With the wash on it now copies the mark for the classes only and leaves the packet washed. CAKE and the IFB were not affected.

## LuCI app 1.3.7.4

- Changed: Setup → Queue → LAN device starts with the device your `lan` interface is on and marks it *your LAN* in the list, as the WAN interface list marks the internet line.
- Fixed: Setup's WAN interface list never marked the live line *internet line*: Setup read the poll snapshot, which does not carry it. It now reads the full status report once when the page opens.

## Shaper 3.1.9.7

- Changed: the status report names the LAN device it finds (`lan_live`), for Setup's LAN device field. A code comment on the LAN device's download filter now says the router's own traffic to the LAN is shaped too.

## LuCI app 1.3.7.3

- Changed: the Download shaped on help says that with the LAN device, the router's own traffic to the LAN is shaped too.

## LuCI app 1.3.7.2

- Changed: every option's help is one short line (64 characters at most), and the notes, tooltips and confirm prompts on every page are cut to what you need to know.
- Changed: Setup's tabs are now Line · Devices & Ports · Queue · Rules. Line holds only the connection (WAN, speeds, headroom, link layer, overhead and MPU, which moved from Tweaks). Download shaped on, the LAN device and the Tweaks (ACK filter, ratio cap, MSS clamp) moved to Queue.
- Changed: the Live pages refresh option is gone from Setup. Auto Setup still sets 2 s on a small router, and Stats and Flows each keep their own selector.
- Fixed: the Overhead help named Ethernet 18; it now matches Auto Setup (Ethernet 38, plus 8 for PPPoE).

## Shaper 3.1.9.6

- Changed: a missing LAN device for `download_on lan` points to Setup → Queue, where the option now is.

## Shaper 3.1.9.5

- New: `download_on lan` shapes the download on the LAN device as the traffic leaves it, instead of on an IFB device off the WAN. There is no IFB, so a download packet skips the redirect and the IFB's second pass; it still meets one shaping queue. Only traffic leaving through that LAN device is shaped: a guest or IoT network on another device is not, nor internet traffic to the router itself, while the router's own traffic to the LAN and traffic routed in from another network are shaped at the download rate. Setup → Line → Download shaped on; the default stays the IFB. Auto Setup suggests it on a low-spec router that has one LAN device.
- Changed: Auto Setup's lowest spec is now HTB with sfq leaves and the Simple (SGS) rule set, also when the speed test found the router's CPU at its limit (it suggested HFSC and Adaptive). `rules_low` is `simple` and `rules_mid` `adaptive`; a config still holding the old defaults is moved.
- New: `live_refresh` (Setup → Line → Live pages refresh) is the Stats and Flows poll rate a browser starts with; Auto Setup puts 2 s on a low-spec router. A pick made on the page still wins in that browser.
- Changed: the Live pages' counters no longer run the shaper script every second. Install slices the counters code into `/usr/lib/qos-ex/live.sh`, and the web app's backend reads it with the values the start recorded.

## Ping Filter 2.0.9.0

- Changed: the two firewall chains start with a gate: a packet with no gaming device at either end, and in the verdict chain anything that is not UDP, leaves on the first rule instead of failing a set lookup in every rule. Every forwarded packet passes these chains; game traffic is judged exactly as before.
- Changed: while a Ping Filter page is open, the daemon writes the status report once a loop and the page reads that file; the script is no longer run for every poll.
- Changed: the scan writes the rows of a pass to the server list in one go instead of one rewrite per server.

## LuCI app 1.3.7.1

- New: Setup → Line gains Download shaped on (IFB off the WAN, or the LAN device), the LAN device, and the Live pages refresh default. Status and the Overview name the download hook for either placement.
- Changed: the Live pages start at the router's refresh default when this browser has not picked one.

## Ping Filter 2.0.8.9

- Fixed: Turning the Ping Filter on after a reboot it had been off for ran it on an empty server list, and the next save to flash overwrote the saved servers with that empty list. The saved list is now restored whenever the Ping Filter is turned on or reloaded, not only at service start.
- Fixed: When the firewall was restarted during a game, the Ping Filter rebuilt its rules with the server being played held until every server had been re-graded, which could freeze the game for several seconds. The server being played is let through again the moment the rules are back.
- Fixed: A backslash in a location service's country or city name is dropped with the other unsafe characters, so it can no longer alter a saved /24 memory row.

## Shaper 3.1.9.4

- Fixed: Stopping and starting the firewall (`/etc/init.d/firewall stop`, then `start`) deleted QoS-Ex's classification rules. The queues stayed, but games no longer went to the Gaming class until QoS-Ex was restarted. The firewall now loads the rules again each time it starts. Every firewall reload (a firewall change, or an interface coming up) also loads them again, which clears the per-connection speed checks; a busy download is back in its class within seconds.
- Fixed: When the WAN came up again, QoS-Ex could take the Ping Filter's firewall table for its own and skip the restart that puts its rules back.
- Changed: The speed test only takes an `http://` or `https://` address for `autosetup.test_url` and a host name or address for `autosetup.ping_host`; anything else uses the default.

## LuCI app 1.3.7.0

- Fixed: Maintenance → Disable flow offloading said it had worked when it failed.
- Fixed: Setup → Devices & Ports said a new Gaming device is watched by the Ping Filter. It is not: tick it on Ping Filter → Settings → Devices.
- Changed: System → Logs reads the Ping Filter nft error file directly instead of running the Ping Filter script every few seconds.
- Changed: The QoS-Ex box on Status → Overview asks the Ping Filter for its state every 30 s while it is off, not every 5 s.
- Changed: The update log is read from /var/log only; the old /tmp copy is no longer read.

## Ping Filter 2.0.8.8

- Changed: New servers are located much faster. Their addresses go to GeoJS together, up to 50 in one HTTPS request, instead of one lookup per server two seconds apart, so a burst of servers shows on the Map at once (ten servers: about 20 s before, under a second now). A server GeoJS can only place in its country is still looked up on its own, so no city is lost.
- Changed: The game company tag can now come from GeoJS's answer too.
- Fixed: A lookup service that answered "unknown" for one address was treated as down: it was skipped for a minute, and when it was the last one asked, every lookup paused for a minute. Only a service that does not answer is rested now.

## Shaper 3.1.9.3, Ping Filter 2.0.8.7, LuCI app 1.3.6.9

- Removed: Saved setups — the Dashboard row (Load, Save as, Delete) and the `pingfilter game save|load|delete|list` command. Existing saved setups in `/etc/qos-ex/games` are deleted, and the `pingfilter.game` setting is removed on upgrade. Your current Ping Filter settings are unchanged.

## Ping Filter 2.0.8.6, LuCI app 1.3.6.8

- Changed: A server's first ping more than 25% over its estimate (from its /24, its area or its distance) is no longer taken on its own: the next probe, seconds later, checks it, and the lower of the two is used. A ping taken on a busy line or a slowed echo used to stick, because a figure only comes down. With a ping limit set, a server whose first ping reads over the limit is now blocked after that second look rather than at once. The in-play ping, the game's first exchange and Re-check cache are not affected.
- Added: A ping figure older than three days is measured again while nothing is being played, two servers at a time, so a route that got slower shows instead of the old low figure. A block it causes waits until the game on that server is over, as other automatic re-grades do.
- Changed: The Servers list marks an estimated ping with "~" (hover for where it came from), so a guess never reads as a measurement.

## Ping Filter 2.0.8.5, LuCI app 1.3.6.7

- Fixed: In Watch only and pure distance mode, a server's first reply timed on one connect could become its ping — on a server that ignores echo that reading can be seconds of server think time, and it stuck as the figure, taught the /24 memory and dragged the grade down. With no ping limit to anchor on, such a reading is no longer taken while it is over the server's estimate; it still lands once a second connect confirms it, and a lower reading is always taken.
- Fixed: In Watch only, grading by play never corrected such a figure; the played median now replaces a one-connect handshake figure.
- Added: A Distance column on the Servers list and the Now playing card — km from your home location — and a "Nearest" sort on the Servers page.

## Shaper 3.1.9.2

- Fixed: `autosetup apply dev=<MAC>` now takes a MAC typed in capitals (LuCI always sent lower case).
- Changed: The `autosetup` command help names `dev=<mac>`.

## LuCI app 1.3.6.6

- Changed: The Auto Setup `suggest` call moved from the read to the write ACL group: it saves the file Apply reads, so a read-only LuCI user could change what an administrator's Apply then wrote.

## LuCI app 1.3.6.5

- Fixed: The gauge figure bled into the arc once the rate read in Gbit/s; it is smaller now and stays inside.

## LuCI app 1.3.6.4

- Fixed: The banner's Shaping and Ping Filter pills read "[object HTMLElement]" since 1.3.6.3.
- Fixed: The Overview gauges painted a stray dot at the arc's right end near 0%; an empty gauge no longer leaves a dot at its start either.
- Changed: The Now playing card's link goes to the Map; the controls card keeps the Dashboard link.

## LuCI app 1.3.6.3

- Changed: A visual polish across the app — glass card backgrounds, a glow on active elements on dark themes (light themes keep the clean flat look), fixed-width digits on every headline figure, and the banner drawn as a status hero. Colours, layout and every setting are unchanged, and the look still follows the LuCI theme's own light or dark.
- Changed: The Overview's Download and Upload tiles are gauges: the arc is the rate's share of the shaped rate.
- Added: Class cards on Live → Stats: rate now, drops and backlog per class (per tin under CAKE), in the class's chart colour; a dropping class gets a red edge, and hovering a card picks it out on the charts.
- Nothing new is polled: the gauges and cards draw from the calls the pages already make, and reduced-motion settings are respected.

## Shaper 3.1.9.1, Ping Filter 2.0.8.4, LuCI app 1.3.6.2

- Removed: Game names from DNS lookups: the built-in games, Your games, Name this game, self-named "New game" entries and the `game_name` / `game_known` commands. The DNS tap no longer runs.
- Changed: A server on a game company's own network still shows the company, on the Dashboard, Map, Servers page and in the play history.
- Fixed: That company name never showed on a router: its lower-casing did not work with OpenWrt's BusyBox.
- Changed: Matchmaking shows for game UDP only, not for a game's name looked up.
- Removed: The `game_names` and `game_dns` settings; an update removes them.
- Removed: The Add a game issue form.

## Ping Filter 2.0.8.3

- Fixed: Unnamed play could be named after a host name every game of one publisher looks up (EA's `tnt-ea`); those and labels with 4+ digits are now refused, as when you name a game.
- Fixed: Every Ping Filter stop or restart logged a "Terminated" error in the system log.

## Shaper 3.1.9.0, LuCI app 1.3.6.1

- Changed: Reset to defaults leaves the settings Auto Setup picks blank (WAN, speeds, queue, rule set, overhead, link layer, Ping Filter Lite); Manual setup fills in the defaults.
- Added: `qos-ex.sh autosetup blank`.
- Changed: Ping Filter setup card: two steps (tick gaming devices, pin home on the Map), then on in Watch only; the mode is picked on the Dashboard.
- Changed: Watched devices are no longer ticked for you by Setup or Auto Setup.
- Fixed: A failed speed test showed its error banner several times; the reason now shows once, in the card.
- Changed: Live → Stats and Flows refresh every 1 s to start; the refresh you pick is kept in this browser.

## Shaper 3.1.8.9, LuCI app 1.3.6.0

- Changed: Auto Setup sets up the shaper only, in three steps; the Ping Filter is set up on its own.
- Removed: The Ping Filter choice in Auto Setup (`autosetup apply pf=`).
- Changed: Auto Setup's Ping Filter sizing rows are marked "if you use it".
- Added: A link to the Ping Filter under the Auto Setup card.
- Added: On / Off written inside the on / off switches.

## LuCI app 1.3.5.9

- Changed: Auto Setup Apply and Restore show a progress bar that ends at 100% (Complete) once the shaper runs, then reload.
- Changed: Auto Setup picks gaming devices from a drop-down.
- Changed: Auto Setup card in four numbered steps; settings that stay are folded away.
- Changed: The settings backup is saved as `QoS-Ex Settings.cfg` (older `.qosex` and `.txt` backups still restore).

## Shaper 3.1.8.8, Ping Filter 2.0.8.2, LuCI app 1.3.5.8

- Added: Auto Setup asks for gaming devices and the Ping Filter, rates the router (low / mid / high) and picks the rule set from it.
- Added: Restore a settings file on the first-run card.
- Changed: Settings backups are `.qosex` files with a checksum; edited or foreign files are refused.
- Added: Ping Filter Lite (`pingfilter.lite`) for small routers.
- Fixed: Matchmaking shows only for game UDP or a game lookup, not downloads or the web.
- Added: Seven more built-in games, company names from the server's network, and self-named "New game" entries.

## LuCI app 1.3.5.7

- Fixed: Update now ends at 100% (Update complete) before the page reloads or logs out.
- Changed: The speed test bar ends at 100% before the results show.

## Shaper 3.1.8.7, Ping Filter 2.0.8.1, LuCI app 1.3.5.6

- Fixed: Adaptive: a download split over many connections goes to Bulk (share measured per device).
- Added: Overview: a green / red dot shows whether each gaming device is online.
- Changed: Restore from file opens the Overview when done.
- Fixed: Ping Filter: no more `can't open /proc/<pid>/cmdline` lines in the system log.

## LuCI app 1.3.5.5

- Changed: Ignore UDP ports help suggests adding voice chat ports.

## Ping Filter 2.0.8.0, LuCI app 1.3.5.3, shaper 3.1.8.6

- Changed: Ping Catch adds servers outside the radius; inside the radius is always allowed.
- Changed: New servers pass their first packets (`first_pkts`), then are held until graded.
- Changed: Ping Filter's own re-grades never cut the server being played.
- Changed: Dashboard and Map controls apply at once, with a warning during a match.
- Changed: A reading only lowers a server's figure.
- Added: Servers are graded on the ping measured during play.
- Changed: Ping Catch groups are counted from readings, by majority.
- Changed: Distance with lookups off judges an unlocated server by its ping against the radius.
- Changed: Switching modes keeps both the ping limit and Ping Catch.
- Changed: Mode cards (Ping, Distance, Watch only) replace the five presets and Custom.
- Added: Setup card on the Ping Filter pages while it is off.
- Changed: A device set to Gaming is watched by Ping Filter too.
- Added: Map: Pin home here, and a Ping Catch slider.
- Changed: Settings split into Devices, Mode, Home and Games sections.
- Changed: Matchmaking looks stuck raises Ping Catch when it is set.
- Changed: Renamed: Always allow / Always block, Watched devices, Saved setups, Ping limit.
- Added: Built-in game names for Call of Duty, Valorant and Rocket League.
- Added: Name this game on the Dashboard; learns a game after two named matches.
- Changed: Extra games is now Your games.
- Changed: Game names need Grade from gameplay.
- Added: `pingfilter game_name` and `game_known` commands.
- Removed: `game_suggest` and Suggested games.
- Changed: The Add a game issue form asks for the Your games line.
- Added: `tests/verdict.sh` checks Ping Filter verdicts.
- Removed: The New servers setting (`unknown_ping`, `unknown_distance`, `unknown_policy`).

## Shaper 3.1.8.5

- Changed: The message for an `ifb-<wan>` QoS-Ex did not create names "another shaper, such as qosify".

## Shaper 3.1.8.4, LuCI app 1.3.5.2

- Changed: CAKE Host isolation and Ingress mode are on by default (new installs).
- Changed: Setup → Devices & Ports list fills the card.
- Changed: Live → Flows opens a gaming device with only its game stream's detail.

## LuCI app 1.3.5.1

- Changed: Reset to defaults opens the Overview.
- Changed: Update now shows a progress bar instead of the installer's output.
- Changed: Uninstall ends at the OpenWrt login page.

## Shaper 3.1.8.3, LuCI app 1.3.5.0

- Changed: Auto Setup lives on the Overview only.
- Changed: The setup card offers Auto Setup or Manual setup.
- Changed: Queue and rule set are always shown in the suggestions, with the reason.
- Changed: Applying the settings turns the shaper on.
- Added: `qos-ex.sh autosetup again`.

## Shaper 3.1.8.2

- Fixed: The speed test's download failed after a few tests (HTTP 429).
- Changed: The speed test uses IPv4 only.

## Shaper 3.1.8.1

- Fixed: A failed speed test says why.

## Shaper 3.1.8.0, LuCI app 1.3.4.9

- Fixed: The speed test could measure the wrong device.
- Changed: First install runs Auto Setup in the Overview's Get started card.
- Added: Speed test progress bar.

## Shaper 3.1.7.9, LuCI app 1.3.4.8

- Added: Auto Setup in the web app.
- Added: A fresh install offers Auto setup or Set up by hand.
- Added: Needs attention warns when settings came from Auto Setup on other hardware.
- Fixed: Suggested line speeds are the line's own speed (Headroom applied once).
- Fixed: The busiest-core figure when the test ends in its first 2 s.
- Added: `qos-ex.sh autosetup hw` and `autosetup skip`.

## Shaper 3.1.7.8

- Added: Auto Setup over SSH: `qos-ex.sh autosetup probe | speedtest | suggest | apply | undo`.
- Added: `autosetup` settings section.

## Shaper 3.1.7.7, Ping Filter 2.0.7.9, LuCI app 1.3.4.7

- Changed: Location lookups use HTTPS services first.
- Fixed: `geoip_lookup` reads `1` / `on` / `true` as on.
- Fixed: Overhead and MPU accept 0–256.
- Changed: The debug report hides `geoip_api`.
- Fixed: Copy for forum, Save .txt and Export settings need write access.
- Fixed: Import settings and Reset to defaults drop staged `uci` changes.
- Changed: Uninstall also removes the web app's state cache and update files.

## Ping Filter 2.0.7.8, LuCI app 1.3.4.6

- Added: Suggested games, from the names looked up before each match.
- Added: `game_suggest` command.

## Ping Filter 2.0.7.7

- Fixed: No blocking without the daemon.
- Fixed: `qos-ex-pf.sh uninstall` takes the daemon out of procd first.
- Changed: Stopping is quicker.
- Fixed: The jitter tap no longer holds the probe pipe open.

## Ping Filter 2.0.7.6, LuCI app 1.3.4.5, shaper 3.1.7.6

- Added: Game names: Ping Filter names the game a server is played for.
- Added: Game names and Extra games settings.
- Changed: New game keeps names; Clear cache and forget remove them.
- Changed: `pingfilter status` shows each device's last game.
- Fixed: Changing game settings no longer re-grades every server.
- Added: Add a game issue form.

## Ping Filter 2.0.7.5, LuCI app 1.3.4.4

- Changed: Ping Catch goes by the area first.
- Changed: A handshake time does not block a server its area lets in.
- Changed: Blocks wait until the game on the server is over.
- Changed: The /24 sets count a /24 as over only from ping readings.

## Ping Filter 2.0.7.4, LuCI app 1.3.4.3, shaper 3.1.7.5

- Removed: Settings that did the same job (fewer Ping Filter options).
- Changed: Discovery is ping mode with no limit.
- Changed: One verdict path for every reading.
- Fixed: Command-line help no longer says pinned servers are pinged in a game.

## Ping Filter 2.0.7.3, LuCI app 1.3.4.2

- Added: Ping Catch learns blocks of servers (/24).
- Changed: Faster verdicts; a ping burst ends at 2 s.
- Changed: Location lookups run in the background.
- Changed: Servers not seen for 20 s cost nothing per scan.
- Changed: Unlocatable servers are judged when no lookup can come.
- Changed: The in-play ping backs off after 3 silent bursts.
- Removed: Pinging pinned servers every 30 s during a match.
- Changed: Fewer processes per server while playing.
- Changed: A ping burst is read as its median.

## LuCI app 1.3.4.1, shaper 3.1.7.4

- Added: The banner names the installed branch.

## LuCI app 1.3.4.0 and the installer

- Added: Switch between the main and dev branches.
- Changed: `QoS-Ex-install.sh` without `-b` follows the update branch.

## Ping Filter 2.0.7.2

- Fixed: Forget removes a server everywhere.
- Fixed: Estimates follow the readings around a server.
- Fixed: No block mid-match for a server let in before it had a ping.
- Changed: New servers are held until graded in ping mode too.
- Added: Five location services, and a warning when none answers.

## Shaper 3.1.7.3

- Added: `pingfilter.area_adjust_pct` (default 5).
- Added: Status reports `pf_geo_down` when no location service answers.

## LuCI app 1.3.3.9

- Changed: New servers (ping mode) defaults to Hold until graded.
- Added: Status and the Dashboard warn when no location service answers.
- Added: The Map falls back to CARTO tiles when OpenStreetMap fails.

## Shaper 3.1.7.2

- Fixed: The debug report removes a hostname with an underscore.

## LuCI app 1.3.3.8

- Fixed: Stats no longer polls from a hidden browser tab.
- Added: Setting home on the Map is logged.
- Fixed: An old `…/qos-ex/status` link opens System → Status.
- Fixed: The stylesheet no longer touches other LuCI pages.
- Removed: The unused `tc` RPC method.

## Shaper 3.1.7.1

- Fixed: QoS-Ex no longer breaks another shaper's download path.
- Fixed: Live charts no longer freeze after 2 GB.
- Fixed: A mistyped IPv6 device address no longer stops classification.
- Fixed: A remote sender can no longer fill the Gaming class.
- Fixed: Download classes on big-endian routers (ath79, lantiq).
- Fixed: ACK thinning thins pure ACKs only.
- Fixed: Simple keeps one class per connection.
- Fixed: Adaptive bulk ports match as the source port too.
- Changed: Advanced: busy non-web TCP goes to Default.
- Fixed: HFSC on slow uploads stays inside the shaped rate.
- Added: Link layer ATM (`settings.linklayer`) for ADSL.
- Fixed: Reload after a stop starts through the service.
- Changed: A switch's CPU port is refused as the WAN.
- Fixed: An opkg upgrade of the package no longer uninstalls QoS-Ex first.
- Fixed: Service, ifup and upgrade scripts are written whole or not at all.
- Fixed: Yes / no switches accept `1`, `true`, `on` in any case.

## Ping Filter 2.0.7.1

- Fixed: A mistyped IPv6 gaming address no longer fails the Ping Filter table.
- Fixed: Single-value device options set with `uci set` are read.
- Fixed: Byte counters past 2 GB no longer print negative.
- Changed: Messages name the current pages.

## LuCI app 1.3.3.7

- Changed: Device addresses are checked as the shaper checks them.
- Fixed: The WAN field can no longer be cleared.
- Fixed: Stats with only the download shaped, and a stopped shaper shown as running.
- Added: Link layer field on Setup → Line.
- Changed: Reset to defaults and Restore switch QoS-Ex on or off as the settings say.
- Fixed: The rate preview matches the shaper (ACK auto, headroom).
- Changed: Maintenance says what the debug report removes.
- Fixed: Flows explains a busy Adaptive UDP flow as Low.

## LuCI app 1.3.3.6

- Changed: Servers with no country yet go to the bottom of the list.

## LuCI app 1.3.3.5

- Changed: Ping Filter → Servers lists servers by country.

## Installer · LuCI app 1.3.3.4

- Fixed: A failed update no longer leaves QoS-Ex off.
- Fixed: Closing SSH mid-update no longer stops it.
- Changed: One update at a time.
- Fixed: A full flash no longer leaves a mixed set of files in `/root`.
- Changed: `sh /root/QoS-Ex-install.sh` runs the newest installer.
- Changed: The token is typed hidden.
- Fixed: A missing manifest is told apart from a failed download.

## Ping Filter 2.0.7.0

- Fixed: A server allowed on an estimate is no longer cut mid-match when it ignores ping.
- Fixed: No long freezes when location services cannot be reached.
- Fixed: Locks cannot be taken over.
- Fixed: `max_servers` is a real limit.
- Changed: A block drops game (UDP) traffic only.
- Added: Flow offloading is reported.
- Changed: A custom `geoip_api` is the only service asked.
- Changed: List and ignore-port changes apply without a reload.
- Changed: Run scan now and New game return at once.

## Shaper 3.1.7.0

- Fixed: A whitelist or blacklist change no longer re-grades every server on Save & Apply.

## LuCI app 1.3.3.3

- Fixed: The Status page box shows when an update is out.

## Shaper 3.1.6.9

- Changed: QoS-Ex will not start while SQM shapes the same WAN.
- Fixed: Advanced settings read leading zeros as decimal.
- Fixed: Advanced keeps other firewall marks.
- Fixed: No more stuck lock.
- Fixed: A reload during a start is no longer lost.
- Fixed: A bad CAKE extra option no longer leaves the line unshaped.
- Fixed: The IFB name stays the same when `cksum` is installed later.
- Changed: The debug report hides CGNAT addresses.
- Changed: Removing the `qos-ex` package removes QoS-Ex (settings kept).

## LuCI app 1.3.3.2

- Changed: Overview lists every gaming device.
- Changed: Ping Filter on / off reads the same everywhere.
- Fixed: Maintenance shows the installed versions as they are now.
- Fixed: A failed rpcd reload is reported as a failed install.
- Fixed: Rates shown before saving match the shaper.
- Fixed: A latitude or longitude of 0 is accepted.

## Shaper 3.1.6.8

- Fixed: Uninstall no longer leaves LuCI on a 404.

## Shaper 3.1.6.7 · LuCI app 1.3.3.1

- Changed: Adaptive is the default rule set for new installs.
- Changed: Advanced rewritten as a per-packet split, rates per connection and direction.
- Removed: Bulk and video-call port lists from Advanced.
- Added: `advanced` options `web_pps`, `tcp_pps`, `udp_pps`, `small_len`, `max_len`, `reset_pm`.
- Changed: The gaming-class floor from `udp_fast_pps` applies under Adaptive only.
- Changed: Setup → Rules shows the new Advanced options.

## LuCI app 1.3.3.0

- Changed: The Graded servers box fits its rows, then scrolls.

## LuCI app 1.3.2.9

- Changed: Dashboard figure tiles sit above the mode cards.

## LuCI app 1.3.2.8

- Changed: Graded servers is open by default.
- Removed: The Recently played card (its matches are in the ladder).

## LuCI app 1.3.2.7

- Changed: The Shaper section links to Setup.

## LuCI app 1.3.2.6

- Changed: Dashboard tiles link to their pages.
- Changed: Now playing shows the server as its Servers row.
- Added: Recently played card.

## Shaper 3.1.6.6

- Changed: The install code moved to `lib/install.sh`, checked against the release manifest.

## Shaper 3.1.6.5 · Ping Filter 2.0.6.9

- Removed: Converting upgrades from before 3.1.0.
- Removed: Importing the old ping cache.

## Shaper 3.1.6.4 · Ping Filter 2.0.6.8

- Changed: Code comments trimmed.

## Repo: test harness

- Added: `tests/run.sh` renders and checks generated rule sets, tc plans and configs.

## Shaper 3.1.6.3

- Added: mwan3 / pbr warning.
- Fixed: Leading zeros are read as decimal.
- Changed: Help lists `enable`, `disable` and the Adaptive rule set.

## LuCI app 1.3.2.5

- Fixed: Start, stop and restart no longer time out.
- Added: Status warns when mwan3 or pbr is enabled.
- Added: The Dashboard warns when a watched device has a public IPv6 address.

## Docs

- Fixed: ImmortalWrt is no longer named as supported.

## LuCI app 1.3.2.4

- Changed: Colours back to the old look.

## Ping Filter 2.0.6.7

- Changed: A server that ignores ping takes the average of measured servers in its area.
- Changed: Blocked after the match, not during it.
- Added: New servers setting per mode.
- Changed: Location retry 60 s for live servers.

## Shaper 3.1.6.2

- Added: Seeds `area_min`, `match_end_wait`, `geo_retry`, `unknown_ping`, `unknown_distance`.

## LuCI app 1.3.2.3

- Changed: Switches are green when on, red when off.
- Added: Overview: Now playing chart, Gaming traffic tile, Gaming flow and Gaming queue cards.
- Changed: Health & updates have their own card.
- Changed: Flows opens a gaming device with the page.
- Changed: New servers setting per mode.

## LuCI app 1.3.2.2

- Changed: The banner reads "QoS-Ex / Overview" from the menu.

## LuCI app 1.3.2.1

- Fixed: The Map could stop refreshing.
- Changed: Every page refreshes at LuCI's rate.
- Changed: Stats refresh selector moved into the tab bar.

## LuCI app 1.3.2.0

- Added: Status Health card.
- Changed: Logs show errors red and warnings amber.
- Changed: Save writes only what changed.
- Fixed: The ping limit field on Ping Filter → Settings.
- Changed: Maintenance points to System → Logs.

## LuCI app 1.3.1.9

- Changed: Shaper and Devices & Rules merged into one Setup page with four tabs.
- Added: Links open a Setup tab (`setup#line`, `#queue`, `#dev`, `#rules`).

## LuCI app 1.3.1.8

- Changed: One call per refresh on Stats and the Overview.
- Changed: Stats shows "The shaper is off" with the switch.

## LuCI app 1.3.1.7

- Changed: Ping Filter: one Servers page, Settings gains Advanced, one on / off switch.
- Added: Map popups show the grade.

## LuCI app 1.3.1.6

- Changed: Five tabs: Overview · Ping Filter · Live · Setup · System.
- Changed: New look with its own accent colour.
- Added: New Overview with Now playing.
- Changed: Faster polling on small routers.

## Shaper 3.1.6.1 · LuCI app 1.3.1.5

- Changed: Traffic Rules → Devices is one table.
- Added: The banner shows the Ping Filter version.

## Shaper 3.1.6.0 · Ping Filter 2.0.6.6 · LuCI app 1.3.1.4

- Changed: New-TCP window cap 250 → 80 Mbit (`advanced.tcp_new_cap_mbit`).
- Changed: Ping Filter saves to flash every hour (`persist_interval` 3600).
- Changed: A rate that is not a number leaves that direction unshaped.
- Changed: Defaults reviewed for `ping_var_pct`, `hs_rtt` and `auto_pin`.
- Changed: Connected rate accepts 1–1000 pps.

## Shaper 3.1.5.9 · LuCI app 1.3.1.3

- Changed: One set of nine DSCP marks for all three rule sets.
- Changed: Bulk → LE (was CS1); low-priority devices → CS1 (was AF11).
- Changed: HFSC / HTB: CS1 joins AF11 in Low (1:14), LE is Bulk (1:15).
- Changed: Adaptive slow TCP and QUIC → AF42 (was AF21).
- Changed: Adaptive re-decides live connections on update.

## Shaper 3.1.5.8 · Ping Filter 2.0.6.5 · LuCI app 1.3.1.2

- Removed: Ping Filter relative limit.

## Shaper 3.1.5.7 · LuCI app 1.3.1.1

- Fixed: Adaptive P2P detection works on OpenWrt.
- Changed: `adaptive.p2p_conns` replaced by `adaptive.p2p_rate`.

## Shaper 3.1.5.6 · LuCI app 1.3.1.0

- Added: Adaptive rule set: each connection decided once, kept in the conntrack mark.
- Added: `adaptive` section: `heavy_pct`, `heavy_secs`, `p2p_conns`, `vpn_ports`.
- Changed: Save & Apply re-decides live connections at once.

## Shaper 3.1.5.5 · LuCI app 1.3.0.9

- Changed: Advanced: slow TCP is AF42 again; fast new TCP is AF11, then Default.

## Shaper 3.1.5.4 · LuCI app 1.3.0.8

- Removed: The HTB ceil setting (one borrowing rule).

## Shaper 3.1.5.3 · LuCI app 1.3.0.7

- Fixed: A new config no longer seeds lists with an empty entry.
- Fixed: Filter for lists gaming devices the way Traffic Rules does.
- Changed: Country choices load before the form is drawn.

## Shaper 3.1.5.2 · LuCI app 1.3.0.6

- Changed: Status follows your settings and refreshes after Save & Apply.

## Shaper 3.1.5.1 · LuCI app 1.3.0.5

- Changed: sfq leaves (Auto): per-flow RED with ECN.
- Changed: Stats show sfq's RED marks as ECN marks.

## Shaper 3.1.5.0 · LuCI app 1.3.0.4

- Removed: References to other QoS tools from shaper comments.

## Shaper 3.1.4.9 · LuCI app 1.3.0.3

- Changed: HFSC / HTB: the Gaming class is inside the shaped rate again.

## Shaper 3.1.4.8 · LuCI app 1.3.0.2

- Changed: Auto fq_codel leaves tuned for 10 Mbit to 1 Gbit and above.

## Shaper 3.1.4.7 · LuCI app 1.3.0.1

- Changed: Auto fq_codel leaf memory sized as SimpleHFSCgamerscript.

## LuCI app 1.3.0.0

- Added: Traffic Rules → Thresholds shows the TCP windows.

## Shaper 3.1.4.6 · LuCI app 1.2.9.9

- Fixed: Advanced: new TCP starts in Low again.

## LuCI app 1.2.9.8

- Changed: Stats lists CAKE tins by priority.

## Shaper 3.1.4.5 · LuCI app 1.2.9.7

- Changed: The Gaming class is never smaller than the EF guard allows.

## LuCI app 1.2.9.6

- Changed: Ticked devices one per line.

## LuCI app 1.2.9.5

- Changed: Tidier Stats and Status.

## LuCI app 1.2.9.4

- Changed: One device list per class.
- Fixed: Ticking a device could untick it again.

## LuCI app 1.2.9.3

- Changed: Connections tab renamed Flows.

## Shaper 3.1.4.4 · LuCI app 1.2.9.2

- Removed: The SGS HFSC curves.

## Shaper 3.1.4.3 · LuCI app 1.2.9.1

- Changed: CAKE is the default queue type for new installs.

## Shaper 3.1.4.2 · LuCI app 1.2.9.0

- Added: Pick devices from a list.
- Added: Low-priority devices by MAC (`ips.lowprio_mac`).

## Shaper 3.1.4.1 · Ping Filter 2.0.6.4 · LuCI app 1.2.8.9

- Changed: Logs and runtime files moved out of `/tmp`.
- Fixed: A ping limit with a leading zero works.
- Fixed: Switching off without a reload no longer leaves servers held.
- Fixed: A played server is no longer dropped when the list refresh and scan overlap.
- Fixed: A re-check no longer drops a server the scan just let through.
- Changed: Less work while playing.
- Changed: List entries that are not an address are ignored.

## Shaper 3.1.4.0 · LuCI app 1.2.8.8

- Changed: The 3.1.3.9 Advanced change is reverted.

## Shaper 3.1.3.9 · LuCI app 1.2.8.7

- Changed: Advanced slow and heavy TCP are byte rates.

## Shaper 3.1.3.8

- Changed: Simple: ACK thinning for the WAN only.
- Fixed: Stop after a failed start.
- Changed: The ifup hook keeps its lock in `/var/lock`.

## Shaper 3.1.3.7 · LuCI app 1.2.8.6

- Changed: Gaming on top stops at 95% of the line.

## Shaper 3.1.3.6 · LuCI app 1.2.8.5

- Removed: The SGS rule set.
- Changed: HFSC SGS curves are an option of HFSC (`hfsc.curves`).

## Shaper 3.1.3.5

- Changed: The debug report shows only the settings that matter.

## LuCI app 1.2.8.4

- Fixed: Status page after an update.
- Fixed: The installer's closing line on an rpcd reload.
- Changed: The installer must be run by path, not piped.
- Changed: The map library is stored as a pair or not at all.

## Shaper 3.1.3.4

- Fixed: Uninstall removes the Status-page box under its new file name.

## Shaper 3.1.3.3

- Removed: Simple: sticky bulk sources.

## LuCI app 1.2.8.3

- Changed: Bulk sticky timeout shows under Advanced only.

## Shaper 3.1.3.2

- Changed: Sticky bulk sources are back.
- Changed: Fast UDP goes to AF11 unless gaming or already Low.
- Changed: Slow TCP is lifted to AF41.
- Changed: Gaming and low-priority IPs match as destination too.

## LuCI app 1.2.8.2

- Changed: The Simple switches describe their rules.

## Shaper 3.1.3.1

- Added: Rule set `sgs`: the SimpleHFSCgamerscript rules.

## LuCI app 1.2.8.1

- Added: SGS in the nft ruleset choice.
- Added: Copy for forum.

## Shaper 3.1.3.0

- Changed: Gaming (1:10) sits on top of the shaped rate under HFSC and HTB.
- Fixed: HTB: Gaming no longer borrows.
- Added: Queue type `hfsc_sgs`.

## LuCI app 1.2.8.0

- Added: HFSC SGS in the queue choice.

## LuCI app 1.2.7.9

- Fixed: The banner no longer drops out on a tab change.

## LuCI app 1.2.7.8

- Changed: One banner per page.

## LuCI app 1.2.7.7

- Changed: One layout on every page.
- Changed: Discovered Servers sorted by ping.
- Changed: Connections lists only connections with traffic.
- Added: Gaming devices added by MAC show wherever addresses do.
- Added: Report an issue link beside the debug report.

## Shaper 3.1.2.9

- Added: The debug report shows the LuCI app version.

## LuCI app 1.2.7.6

- Fixed: The Map and Discovered Servers show the same servers and counts.
- Fixed: Chip counts no longer change with the search box.
- Added: Servers not located yet are marked.
- Fixed: A change could take 30 s to show.

## Ping Filter 2.0.6.3

- Added: Every Ping Filter process has its own name in the process list.

## Documentation (no script change)

- Removed: `install.sh` from the repo.

## LuCI app 1.2.7.5

- Fixed: QoS-Ex stayed in the menu after an uninstall.
- Changed: Uninstall from Maintenance goes to LuCI's Status page.

## Shaper 3.1.2.8

- Changed: Uninstall logs LuCI out without the web app's installer.

## LuCI app 1.2.7.4

- Fixed: The Map went blank while the played server pulsed.
- Changed: The fetch-and-install script is now `QoS-Ex-install.sh`.

## Shaper 3.1.2.7

- Changed: `/root/QoS-Ex-install.sh` is kept over a firmware upgrade.

## LuCI app 1.2.7.3

- Changed: The web app is installed from plain files (`qos-ex-luci.tar.gz`).
- Fixed: A failed download can no longer leave the app half-installed.

## Shaper 3.1.2.6

- Changed: `qos-ex-luci.tar.gz` is kept over a firmware upgrade.

## LuCI app 1.2.7.2

- Fixed: Map dots and the home circle flashed while moving or zooming.

## LuCI app 1.2.7.1

- Fixed: The played server did not pulse with reduced motion on.
- Changed: Cleaner Map dots.

## LuCI app 1.2.7.0

- Changed: A device chosen by MAC shows its address, then the MAC.

## LuCI app 1.2.6.9

- Fixed: No pulse with reduced motion on.

## LuCI app 1.2.6.8

- Changed: The played server's dot pulses too.

## LuCI app 1.2.6.7

- Added: The server being played pulses on the Map.
- Removed: Dashboard Play history box (it repeated the ladder).

## Shaper 3.1.2.5

- Fixed: Install reported FAILED with full `tcpdump`.
- Fixed: An update no longer switches autostart back on.
- Fixed: A port with a leading zero was read as octal.
- Fixed: A very long number in a setting shaped at 1 kbit/s.
- Changed: The debug report hides MAC addresses.
- Fixed: Status no longer suggests the MSS clamp for an unshaped direction.

## LuCI app 1.2.6.6

- Fixed: LuCI's Status page showed a 404 for `_helpers.js`.

## LuCI app 1.2.6.5

- Changed: The Status page box matches the Overview.

## LuCI app 1.2.6.4 and install.sh

- Fixed: A failed update is logged and stays on show until the next one.
- Changed: Download order: saved token, then public.
- Added: The installer checks what it installed matches what it downloaded.
- Changed: A failed Ping Filter restart during an update is an error.

## Ping Filter 2.0.6.2

- Fixed: Leftover processes after a stop.

## Ping Filter 2.0.6.1

- Fixed: A device chosen by MAC could switch Ping Filter off.
- Changed: `pingfilter devices` lists MAC devices.

## LuCI app 1.2.6.3

- Fixed: The Map said "No gaming IPs configured" for a MAC device.
- Changed: Gaming devices by MAC listed first, with their address.

## LuCI app 1.2.6.2

- Fixed: Stats drops match tc.
- Removed: Stats "Delay (est.)" under HFSC / HTB.

## Shaper 3.1.2.4

- Added: `counters` reports each class's queue drops and ECN marks.

## Ping Filter 2.0.6.0

- Added: Limit above your best server (`limit_rel_ms`).
- Added: Country list (`allow_country`).
- Added: Ranges in the whitelist and blacklist.
- Added: Ignored ports (`ignore_ports`).
- Added: Game setups: `pingfilter game save|load|delete|list`.
- Added: Play history (`pingfilter sessions`).
- Added: Stuck matchmaking detection.
- Added: Monitored devices by MAC.
- Changed: Own firewall table `inet qos_ex_pf`; one daemon under procd.
- Changed: Lighter while playing.
- Changed: Locations looked up in batches, refreshed after 30 days.
- Changed: IPv6 servers are listed and can be listed always allow / block.
- Removed: 14 timing options and the `readd`, `fill_pings`, `geo_purge`, `cache_audit`, `fw_install`, `fw_uninstall` commands.

## LuCI app 1.2.6.1

- Changed: Share of link counts since the shaper started.

## LuCI app 1.2.6.0

- Added: Dashboard game setups, play history and a stuck-matchmaking notice.
- Added: Settings for the new Ping Filter options.
- Added: Gaming devices by MAC.
- Added: Download and restore the settings as a file.
- Added: Quick setup card and a Status page box.
- Added: The map library is stored on the router.
- Changed: Updates are checked against a release manifest.
- Changed: Reset keeps the old settings as `/etc/qos-ex/config.bak`.

## Shaper 3.1.2.3

- Fixed: Install printed "not found" errors.

## Shaper 3.1.2.2

- Changed: Config upgrade for the Ping Filter 2.0.6.0 options.

## Shaper 3.1.2.1

- Added: Gaming devices by MAC (`ips.gaming_mac`).
- Added: `qos-ex.sh tcplan`.
- Added: `qos-ex.sh uninstall keep`.
- Fixed: CAKE ignored a wash change until a restart.
- Fixed: Status showed MPU as N/A under HFSC and HTB.
- Changed: Flow offloading is turned off when shaping starts, not at install.
- Changed: Save & Apply leaves Ping Filter alone unless its settings changed.
- Changed: A new install takes the WAN from the default route.
- Changed: The debug report hides public IPv6 addresses.
- Added: pbr warning.
- Removed: The Advanced fallback rule set (`advanced.ruleset`).

## Shaper 3.1.2.0 · Ping Filter 2.0.5.2 · LuCI app 1.2.5.7

- Changed: Defaults: `set_timeout` 12 h, `max_servers` 250, `map_keep` 1 h.

## Shaper 3.1.1.9 · Ping Filter 2.0.5.1 · LuCI app 1.2.5.6

- Changed: Forget after defaults to 6 h.

## LuCI app 1.2.5.5

- Changed: Stats Share of link.

## LuCI app 1.2.5.4

- Fixed: Share bars were empty.

## LuCI app 1.2.5.3

- Changed: Stats Trend is a bar with a percentage.

## LuCI app 1.2.5.2

- Added: Connections refresh selector.

## Shaper 3.1.1.8 · LuCI app 1.2.5.1

- Added: A header with live state on every tab.

## LuCI app 1.2.5.0

- Removed: Stats Live Throughput box (on the Overview).

## LuCI app 1.2.4.9

- Changed: Shaper tabs hold settings only.

## Shaper 3.1.1.7 · LuCI app 1.2.4.8

- Changed: Status shows each class's leaf queue.

## Shaper 3.1.1.6

- Changed: Stats: one line per class and direction.

## Shaper 3.1.1.5 · LuCI app 1.2.4.7

- Changed: Auto fq_codel `limit` follows the shaped rate.
- Changed: Auto sfq: `flows` 1024, `headdrop` on.
- Fixed: Manual leaf values take numbers only.

## LuCI app 1.2.4.6

- Added: Click a server for its details.
- Changed: Manage Servers and Advanced split into tabs.

## Ping Filter 2.0.5.0

- Changed: Live capture names the ping source.

## Ping Filter 2.0.4.9

- Fixed: A server judged too far no longer gets a free connect.

## Packaging and docs (no script change)

- Added: OpenWrt package `Makefile` and `files/qos-ex.defaults`.

## LuCI app 1.2.4.5

- Changed: Overview: Live Throughput at the top, Health Checks at the bottom.

## LuCI app 1.2.4.4

- Added: Quality ladder detail on click.

## LuCI app 1.2.4.3

- Changed: Now Playing links to the Map only.

## Shaper 3.1.1.4 · LuCI app 1.2.4.2 · install.sh

- Changed: Updates install by file content, not version number.

## LuCI app 1.2.4.1

- Changed: Overview figures are no longer links.

## Ping Filter 2.0.4.8 · LuCI app 1.2.4.0

- Changed: Clear cache is a fresh start; New game keeps locations.

## Shaper 3.1.1.3

- Changed: Advanced: flat rule layout (replaces 3.1.1.2's).

## Shaper 3.1.1.1

- Changed: A rate of 0 leaves that direction unshaped.
- Changed: Advanced packet-rate thresholds count both directions.
- Fixed: Simple's fast-UDP rule matches SimpleHFSCgamerscript again.
- Fixed: An ICMP error no longer resets a connection's class.

## LuCI app 1.2.3.9

- Fixed: A rate of 0 is accepted and shown as "not shaped".
- Added: Meter download packets switch (Advanced).

## Shaper 3.1.1.0

- Changed: HFSC curves: 50 ms head-start, new first-phase shares, Voice burst.

## LuCI app 1.2.3.8

- Changed: Voice RT curve help follows the new curve.

## Shaper 3.1.0.9

- Changed: HTB holds the shaped rate more tightly under load.

## Shaper 3.1.0.8 · Ping Filter 2.0.4.7 · LuCI app 1.2.3.7

- Removed: Clean-up code for installs from before the rename.

## Shaper 3.1.0.7

- Changed: Source comments tidied.

## LuCI app 1.2.3.6

- Changed: Source comments tidied.

## Documentation

- Changed: README and guides rewritten against the current scripts.

## Shaper 3.1.0.6

- Fixed: `uninstall` leaves nothing behind.

## LuCI app 1.2.3.5

- Added: Uninstall QoS-Ex in Maintenance.

## Shaper 3.1.0.5

- Changed: HTB: Gaming sits outside the class split.
- Changed: `bw_headroom` defaults to 90.

## LuCI app 1.2.3.4

- Changed: Headroom options 100% (off) and 95 down to 70%.
- Changed: MSS gate shown only while the clamp is active.
