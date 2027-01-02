# RustDesk Fork — `hide_cm` & `hide-tray`

This is a minimal, generic fork of [rustdesk/rustdesk](https://github.com/rustdesk/rustdesk) (AGPL-3.0) maintained to keep two host-side UI options available in standard free builds:

1. **Hide connection management window (`allow-hide-cm`)** — restores the upstream **Hide connection management window** checkbox under **Settings → Security → Password** and removes the Pro/custom-client gate on the `hide_cm` IPC config query (reverting the restriction introduced in PR #5544). Requires **Approve mode: Accept sessions via password** (`approve-mode = 'password'`) and **Use permanent password** (`verification-method = 'use-permanent-password'`).
2. **Hide tray icon (`hide-tray`)** — honors the existing `hide-tray = 'Y'` option from service/IPC config (not only Pro built-in settings), avoids spawning `--tray` on incoming connections when enabled, and exposes a **Hide tray icon** checkbox under **Settings → Security**.

Both options are **opt-in** and default to off so out-of-the-box behavior matches upstream RustDesk.

## Configuration (`RustDesk2.toml`)

To enable both options headlessly in the host's `RustDesk2.toml` under `[options]`:

```toml
[options]
verification-method = 'use-permanent-password'
approve-mode = 'password'
allow-hide-cm = 'Y'
hide-tray = 'Y'
direct-server = 'Y' # optional, see "Simplest permanent setup" below
```

## Permanent fix for "log in before connecting" — self-host the server

The *Connection not allowed / Please log in first* dialog is **not** caused by the `hide_cm`/`hide-tray` options. This fork only changed that UI; both sides still register with the **public** RustDesk server (`rs-ny.rustdesk.com`, the built-in default in `hbb_common`, with `https://admin.rustdesk.com` as the default API server). The public server has started refusing unauthenticated use (anti-scam/anti-botnet), and that refusal is enforced **server-side** — no client-side patch can bypass it, and logging in on an unattended/headless device is not a durable fix.

Short-term easiest workaround: log in with Google/GitHub at the **controller only** (e.g. your own phone — nothing becomes visible on the controlled device). Today that is sufficient (the wiki states only controllers are required to log in, while warning controlled devices may also be required under the same account if abuse continues, and an announced start date was later withdrawn pending a better controlled-side method). It is *not* a complete permanent fix, for two reasons: the saved token's lifetime is server-controlled, so the controller may need a fresh login from time to time (cheap — one minute on your own phone); and if the server ever requires the controlled side to log in too, phone-only login stops working and the unattended device would need a login regardless of any client patch. Treat controller login as a convenient backup path, not the permanent plan — the setups below do not depend on any account.

### Simplest permanent setup for an unattended Windows host: Direct IP on the same PC

For a Windows host behind a normal home/office router, the simplest permanent fix needs **no server, no account login, no card, and no extra program on the host**: the RustDesk service itself can also listen for direct connections (`direct-server`, TCP port **21118** by default). One-time setup (a physical visit is fine):

1. On the host, set the options above **plus** `direct-server = 'Y'` in `RustDesk2.toml` (or tick Settings → Security → *Enable direct IP access*), set the permanent password in the app, and disable sleep/hibernate so the PC stays reachable. New builds can bake this in — tick **Bake direct IP access** in the *Build Windows x64 (hide_cm)* workflow, set repo variable `BAKE_DIRECT_SERVER=Y`, or set `RUSTDESK_BAKE_DIRECT_SERVER=Y` for local builds; it is applied by `apply_baked_custom_server()` in `src/common.rs` on every start. For a true one-file install, tick **Bake unattended host** instead (repo variable `BAKE_UNATTENDED_HOST=Y`, or `RUSTDESK_BAKE_UNATTENDED_HOST=Y` locally): the single `rustdesk-*-x86_64.exe` then already has password-only approval, hidden connection window, hidden tray, and Direct IP locked in — the only setup left on the PC is typing the permanent password once. Download the portable `.exe` (one self-contained file to copy over) rather than the `.msi` for this.
2. On the host's router: give the PC a fixed LAN IP and forward **TCP 21118 → that PC:21118**. Give the connection a stable address — an ISP static IP, or the router's built-in DDNS (e.g. DuckDNS) so no updater app ever runs on the PC.
3. On the controller, enter `<address>:21118` in the *Remote ID* box instead of an ID and connect with the permanent password.

Why this fits unattended hosts: nothing new is visible on the host (same service as before, no tray icon, no connection window, no app window with a close button to click), the service auto-starts on every boot/login, there is no account token that can expire, and the public-server login policy can never apply because no rendezvous server is involved. It keeps working untouched for months as long as the router forward and address stay the same and the PC does not sleep.

A wired (Ethernet) Windows PC is the best case for this method: its LAN address never roams, a forward to it is stable for months, and connections are direct TCP with no punching/relay lottery — if the port forward works, every connection works, at full speed. The whole first-time setup is about 30 minutes: prepare tonight (build/download the exe with **Bake unattended host** ticked, create a free DuckDNS domain, note the router admin login), then on site — run the exe and set the permanent password (5 min), disable sleep (2 min), router: reserve the PC's LAN IP + forward TCP 21118 + DDNS (10 min), test from the phone on mobile data with Wi-Fi off, then reboot the PC once and reconnect (5 min), done.

**"Stop service" is session-only in the unattended build, and auto-restarts after about a minute.** Ticking Stop service blocks connections (ID registration and the Direct IP listener both refuse while stopped) but no longer uninstalls the Windows service. The unattended build bakes in `session-stop-resume-delay = '60'`: roughly 60 seconds after Stop is clicked, the server process clears the stopped state itself and restarts its mediator in the background — so a stop/start cycle needed to apply settings can be done during a remote session and tested by simply reconnecting a minute later, with nobody pressing Start. As a backstop, the stopped state is also cleared automatically when the server process next starts (reboot/power cut) and at next logon via the tray/UI launch, so the host always recovers on its own. The delay is configurable in seconds via the advanced setting `session-stop-resume-delay` (baked 60 in the unattended build; remove it or set 0 for "blocked until next reboot/logon" only). Note the trade-off: during that minute nobody can connect — including you — and in the unattended build a Stop click by the person at the PC now only buys about a minute of quiet (protect that with a standard Windows account whose password they don't know, as described in the setup notes); the auto-restart reapplies connection/server settings via a mediator restart, while settings that need a full process restart still take effect at the next reboot, which is itself an auto-resume point. This is baked in with `RUSTDESK_BAKE_UNATTENDED_HOST` (`session-stop-service = 'Y'`, `session-stop-resume-delay = '60'`) and can also be set manually in the advanced settings; builds without them keep the stock persistent behavior.

Limits to check once, during setup: the router's WAN address must be a real public IP (compare it with what a "what is my IP" site shows from outside — if it is `10.x`/`172.16–31.x`/`192.168.x`, the ISP is CGNAT and inbound forwards are impossible), and test a connection from the controller with Wi-Fi off. If CGNAT blocks this, the host can only be reached inbound on its own LAN, so use the self-hosted-server setup below (server on a machine *you* control) instead. Android hosts on mobile data are in the same situation: Direct IP works on a LAN, but from the internet they need a rendezvous server — again, the self-hosted bake below. Running `hbbs`/`hbbr` on the controlled PC itself is possible but not recommended: it adds extra service processes and five forwards where Direct IP needs one, with no benefit on a forwardable network.

The other permanent fix is to stop using the public server entirely and run your own free OSS rendezvous/relay server (`hbbs`/`hbbr`), which never asks for a login:

1. **Run the server** (a machine *you* control — a small VPS or an always-on PC at your home/office; the person at the controlled device never sees it, connects outbound to it exactly like the public server, and nothing extra appears on their device): `docker compose up -d` using [`server/docker-compose.yml`](server/docker-compose.yml) in this repo. Open TCP 21115–21119 and UDP 21116. After the first start, the server public key is in `./data/id_ed25519.pub` — that string is your `key`. (Keep the sibling `id_ed25519` private on the server; regenerating it later forces a key change on every device.)
2. **Bake it into the clients at build time** via the `RUSTDESK_CUSTOM_*` environment variables read by `apply_baked_custom_server()` in `src/common.rs`:
   - `RUSTDESK_CUSTOM_RENDEZVOUS_SERVER` — e.g. `hbbs.example.com:21116`
   - `RUSTDESK_CUSTOM_API_SERVER` — e.g. `http://hbbs.example.com:21114`
   - `RUSTDESK_CUSTOM_KEY` — contents of `id_ed25519.pub` (a *public* key, safe to store as a repo variable)

   For Windows x64 just set repo **Variables** (`CUSTOM_RENDEZVOUS_SERVER`, `CUSTOM_API_SERVER`, `CUSTOM_KEY` under Settings → Secrets and variables → Actions → Variables) and trigger **Build Windows x64 (hide_cm)** / push a `*-hide-cm` tag — or pass the `custom_*` inputs on a manual run. Set the same three variables before any other build (e.g. an Android APK build); they are applied in the desktop, service, Flutter, and Android-service entry points. With all three unset, builds keep the upstream public-server defaults.
3. **Point both ends at the same server.** The controlling device (e.g. your Android phone — the one in your hand) must use the same rendezvous server, or it will look the peer's ID up on the wrong server. On an already-built controller you can set it without rebuilding: Settings → ID/Relay server → fill in the three values above. Controlled devices can do the same in Settings → Network, or via `RustDesk2.toml` (`custom-rendezvous-server`, `api-server`, `key` under `[options]`).

### No budget for a VPS? Three free options

The server above is free software — you never have to *buy* a server. Pick whichever fits:

1. **Run it on a computer you already own (free).** Any always-on machine at home/office (old laptop, spare PC, NAS, Raspberry Pi) can run `hbbs`/`hbbr` via [`server/docker-compose.yml`](server/docker-compose.yml) — it uses almost no CPU/RAM. Forward TCP 21115–21119 + UDP 21116 on that router to the machine and give it a free DuckDNS hostname; then bake that hostname into the builds as above. (If your ISP uses CGNAT and forwarding is impossible, use option 2 instead.)
2. **No server at all — free mesh VPN + Direct IP (free).** Install the free personal plan of [Tailscale](https://tailscale.com) on the controlled device *and* on your controlling phone/PC. On the controlled device, enable **Direct IP Access** (Settings → Security on desktop, Settings → Direct IP Access on Android; default port `21118`). On the controller, type `<tailscale-ip-or-name>:21118` in the *Remote ID* box instead of an ID. No rendezvous server is involved, so the public-server login wall cannot apply, and it works behind NAT/CGNAT. Note the trade-off: the Tailscale app/tray is visible on the host and can be quit by the person at that PC, so it does **not** fit hosts that must stay undisturbed — prefer Direct IP on the same PC (above) or the self-hosted server for those.
3. **Free-tier cloud VM (free).** Oracle Cloud's *Always Free* tier (ARM VM) can host `hbbs`/`hbbr` indefinitely at $0 — signup asks for a card only to verify identity (any charge would show first), and free capacity sometimes needs a retry in another region. AWS/GCP free tiers are time-limited trials, so they are not a permanent answer.

> Warning: avoid random "free public RustDesk servers" advertised online. Whoever runs such a server holds its signing key and sits on the path of every session — for unattended machines, only use a server you run yourself (options above).

### Devices already deployed and unreachable by ID

A new build cannot fix a machine that is running the old build — the fix has to replace its config somehow. In order of preference:

- **Any still-working remote path** (direct-IP session if that device had `direct-server = 'Y'`, same LAN/VPN, or another remote tool already on the box): run [`scripts/point-to-self-hosted-server.ps1`](scripts/point-to-self-hosted-server.ps1) once on the Windows PC (add `-HideUi` to also re-apply `allow-hide-cm`/`hide-tray`, and `-EnableDirectIp` for the no-server Direct IP path above). It edits `RustDesk2.toml`, keeps a timestamped backup, and restarts the service. Android controlled devices: update/reinstall the baked APK via your normal push channel (MDM, …).
- If a device was **only** reachable through its public-server ID, is behind NAT, and that login wall now blocks it, there is no channel left to push the fix through — that one needs a local touch (or a pre-installed second remote tool). Baked-in self-hosted builds from day one are what prevent this situation.

## Branch Layout & Syncing with Upstream

- `master` mirrors `rustdesk/rustdesk:master` cleanly so GitHub's **Sync fork** fast-forwards without conflicts.
- `hide-cm` holds the minimal patch stack rebased on top of the latest upstream release tag.

To update to a newer upstream release (for example `1.5.6`):

```bash
git fetch upstream --tags
git checkout hide-cm
git rebase --onto 1.5.6 <previous-upstream-tag> hide-cm
git push --force-with-lease origin hide-cm
git tag 1.5.6-hide-cm
git push origin 1.5.6-hide-cm
```

Pushing a `*-hide-cm` tag (or manually running **Build Windows x64 (hide_cm)** via `workflow_dispatch`) builds signed-off `x86_64` `.msi` and `.exe` installers plus `SHA256SUMS.txt` via GitHub Actions and publishes a GitHub Release automatically.
