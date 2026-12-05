# Homarr All Active Streams

Homarr All Active Streams is a Homarr **Custom Widget** (format `homarr-custom-widget-v2`) that shows everything currently streaming from Plex (through Tautulli) and [Dispatcharr](https://github.com/Dispatcharr/Dispatcharr) in one list. [`active-streams-unified.json`](active-streams-unified.json) combines a Tautulli/Plex session monitor with the Dispatcharr-only widget described below. Its JSX source is [`src/unified-template.jsx`](src/unified-template.jsx), with each stream card in [`src/fragments/`](src/fragments/) (the build inserts each card twice: as a full card and inside the compact view's expandable row). Rebuild it with `python3 scripts/build_unified.py`. Homarr's renderer has a nesting limit of 64, and the deepest card currently reaches 51 (44 when shown as a full card), so keep new expressions shallow: prefer `[a, b].join("")` to long `+` chains. Templates are also limited to 50,000 characters. The build strips line indentation (which JSX ignores) and stops with an error if the result is still too long. The output is currently about 47,500 characters, leaving roughly 2,500 to spare, and the Plex card counts twice, so additions to it cost double.

**One list for both sources.** Plex and Dispatcharr streams share a single list, Plex first. Each card has a **Plex** (orange) or **Dispatcharr** (teal) badge with the service logo, and each compact line starts with that logo. The header shows the counts for each source, Plex's total bandwidth (Tautulli's `total_bandwidth`), and the Direct Play / Direct Stream / Transcode split with each group's stream count and bandwidth, for example `1 Transcode · 20.1 Mbps`. Bandwidth figures cover Plex only, because Dispatcharr reports each channel's incoming bitrate (shown on its cards), not what it sends to viewers. If one source fails, its error appears above the list and the other source's streams still show.

**Plex cards:** poster (show poster for episodes, album cover for music), playback state, user avatar, progress and time left, Direct Play / Direct Stream / Transcode, resolution, bandwidth, LAN/WAN, the player's IP address, Live TV flag, and a Stop button. For remote (WAN) streams the IP is followed by the city, region and country, from Tautulli's `get_geoip_lookup` (Tautulli asks plex.tv). Turn both off with **Show Plex IP address and location**. Transcoding streams also get a details block: video codec, resolution and HDR from source to output (for example `HEVC 4k HDR10 → H264 1080p SDR`), audio codec and channel layout, container, burned-in subtitles, each part's own Direct Play / Direct Stream / Transcode decision, hardware or software decode and encode (hover for the hardware name), and transcode speed (red below 1x, meaning the server can't keep up) with a Throttled flag. Click the title to open the show, artist or movie in Plex Web in a new tab. Click the episode or track line to open that item. Click the poster to open that item's Tautulli page (the show for episodes, the album for music). Click the username to open that user's Tautulli profile. Both use the **Tautulli URL for artwork** address and need you signed in to Tautulli in that browser.

**Dispatcharr cards:** everything from the Dispatcharr-only widget, including channel logos and the current EPG program.

**Compact view:** when more streams are showing than **Compact view above** (default 3, counting both sources), each stream collapses to one line. Plex lines show the title, episode, a **T** for transcodes, the user, and time left or state. Dispatcharr lines show the channel, viewer count and state. Click a line to expand its full card. Collapsed lines skip the poster, logo and EPG lookups until expanded, which keeps request load down when many streams are playing. Set it to 0 to always show full cards.

**Badge colors.** Every badge uses the same tinted style, and a color means the same thing everywhere:

| Color | Meaning |
| --- | --- |
| Orange / teal | Source: Plex / Dispatcharr |
| Green | Good: playing or active, Direct Play, hardware transcoding, speed keeping up |
| Blue | Direct Stream |
| Yellow | Caution: buffering or waiting, software transcoding, remote (WAN) stream |
| Red | Problem or heavy load: Transcode, burned-in subtitles, speed below 1x, unhealthy, error |
| Gray | Idle: paused, stopped, throttled |
| Violet / indigo / pink / cyan | Resolution and FPS / video codec / audio codec / bitrate |
| Lime | Local (LAN) stream |
| Grape | Plex Live TV |

## How the artwork works (no API key in the browser)

- **Plex art:** Homarr's server calls Tautulli's `pms_image_proxy` with `return_hash=true`. Tautulli caches the image and returns a hash, and the browser loads `<Tautulli URL>/image/<hash>`, a public route Tautulli provides for newsletters and notifications. You don't need a reverse-proxy art route, and the Tautulli API key never appears on the page. Missing art falls back to Tautulli's own placeholder images.
- **Dispatcharr logos:** looked up by channel UUID, then loaded from Dispatcharr's public logo cache, as described above.

## Setup

1. Import `active-streams-unified.json` under **Manage → Custom widgets**. It has two sources, each with its own credential:
   - **Tautulli** (`default`): the URL the Homarr server uses to reach Tautulli, plus the Tautulli API key (sent as the `apikey` query parameter).
   - **Dispatcharr**: the URL the Homarr server uses to reach Dispatcharr, plus an **admin** user's API key (sent as `X-API-Key`).
2. On the board item, set:
   - **Tautulli URL for artwork**: the address the *browser* uses for Tautulli, including any base path (for example `https://example.com/tautulli`).
   - **Plex Web URL for links**: where title links open. The default, `https://app.plex.tv/desktop`, works anywhere you're signed in to Plex. You can also use your server's own Plex Web, such as `http://plex.example.com:32400/web/index.html`. Leave it empty to turn links off. The widget reads the server ID with Tautulli's `get_server_identity`.
   - **Dispatcharr URL for logos**: the address the *browser* uses for Dispatcharr.
   - The item's **Refresh interval**: around 10 seconds.
   - Switches for each section, the Dispatcharr client list, and both Stop buttons (the stop buttons are advanced options).

## Limits

- Each Plex session makes one artwork lookup (plus one location lookup for remote streams, cached for an hour) and each Dispatcharr channel makes one logo lookup plus one EPG lookup a minute. All are cached on the Homarr server (Tautulli art for 1 hour, Dispatcharr logos for 5 minutes). Homarr allows each viewer 4 requests at once, and these lookups don't wait for a free slot. SubFetch retries them, so a lookup only fails if the slots stay full through every retry.
- The Plex and Dispatcharr logos on the badges load from the jsDelivr CDN (homarr-labs dashboard-icons).
- If Homarr is served over HTTPS, both artwork URLs must be HTTPS too, or the browser blocks the images.

---

## Dispatcharr-only widget

The repository also includes a standalone Homarr **Custom Widget** (format `homarr-custom-widget-v2`) that shows the live channels currently streaming through a [Dispatcharr](https://github.com/Dispatcharr/Dispatcharr) instance.

For each active channel it shows:

- Channel logo, channel name and the upstream stream name
- The current EPG program: title, season/episode and episode title, Live/New flags, a progress bar and time left (from `POST /api/epg/current-programs/`, refreshed every 60 seconds)
- State (active, buffering, waiting for clients, error, and so on) and an "Unhealthy" flag when Dispatcharr reports one
- Resolution, FPS, video and audio codecs, average bitrate, and ffmpeg speed (shown orange when it drops below 0.98x)
- Viewer count, uptime, and total data transferred
- Optional: each connected client's IP address and user agent
- Optional: a **Stop** button with a confirmation prompt (off by default)

The header shows the total channel and viewer counts.

### Files

| File | Purpose |
| --- | --- |
| `dispatcharr-now-playing.json` | The definition you import into Homarr |
| `src/template.jsx` | The widget's JSX source, kept separate so it's easier to edit |
| `scripts/build.py` | Rebuilds the JSON from `src/template.jsx` (`python3 scripts/build.py`) |

### Setup

#### 1. Get a Dispatcharr API key (admin user)

Dispatcharr's stream-status endpoint (`GET /proxy/ts/status`) is **admin-only**. In Dispatcharr, open **Users**, edit an admin user, and generate an API key. You can also call `POST /api/accounts/api-keys/generate/`. The widget sends the key in the `X-API-Key` header.

#### 2. Import the widget into Homarr

1. Go to **Manage → Custom widgets** and import `dispatcharr-now-playing.json`.
2. When Homarr asks for the source, set the **Dispatcharr base URL** to the address the *Homarr server* uses to reach Dispatcharr, for example `http://dispatcharr:9191`. Use the root URL, without `/api`.
3. Paste the API key into Homarr's credential field for `X-API-Key`. Homarr stores it encrypted, and it never appears in the definition.

#### 3. Add it to a board

Add a **Custom widget** item, pick the Dispatcharr widget you imported, and set:

- **Refresh interval** (this is the board item's own setting): around **10 seconds** works well for live stats. The request cache is 5 seconds.
- **Dispatcharr URL for logos**: an address the *browser* can reach, such as `https://dispatcharr.example.com`. Logos load from `/api/channels/logos/<id>/cache`, which doesn't need authentication. Leave it empty to show a TV icon instead. Dispatcharr's live status doesn't include a channel's logo, so when this is set the widget looks up each playing channel by UUID (`POST /api/channels/channels/by-uuids/`, the same call Dispatcharr's Stats page makes). The server caches each lookup for 5 minutes.
- **Show current EPG program** (on by default): adds one cached lookup per channel per minute. Channels without guide data simply show no program line.
- **Show connected clients** (on by default) and **Show stop button** (advanced setting, off by default).

### Notes and limits

- Dispatcharr returns at most 10 clients per channel. When a channel has more viewers, the widget says how many weren't listed.
- The Stop button calls `POST /proxy/ts/stop/<channel_id>`. That also needs an admin key, and Homarr only shows the button to users with modify permission on the board.
- Each status request also makes Dispatcharr push a stats update to any open Dispatcharr UI over its WebSocket. Dispatcharr's own UI behaves the same way, so this is harmless.
- Built against Dispatcharr 0.34.x and Homarr's Custom JSX v2 runtime.
