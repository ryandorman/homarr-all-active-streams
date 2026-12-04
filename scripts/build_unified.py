"""Assemble active-streams-unified.json (Plex via Tautulli + Dispatcharr) from src/unified-template.jsx."""
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parent.parent
template = (root / "src" / "unified-template.jsx").read_text().rstrip("\n")

# Each stream card lives once in src/fragments/ and is inserted twice: as a full
# card, and inside the compact view's expandable panel. Rendering the full card
# without extra wrappers keeps it under Homarr's JSX nesting limit (depth 64).
FULL_FRAME = 'withBorder radius="md" p="xs"'
PANEL_FRAME = 'radius="md" p={0}'
# Streams each source contributes to the single list (empty while hidden, loading or failing).
PLEX_LIST = ('(options.showPlex && !status.activity?.loading && status.activity?.ok !== false && '
    'data.activity?.response?.result !== "error" ? data.activity?.response?.data?.sessions ?? [] : [])')
LIVE_LIST = '(options.showDispatcharr && !status.live?.loading && status.live?.ok !== false ? data.live?.channels ?? [] : [])'
# More streams than the threshold (Plex + Dispatcharr combined) switches to compact rows.
COMPACT = f"Number(options.compactThreshold) > 0 && {PLEX_LIST}.length + {LIVE_LIST}.length > Number(options.compactThreshold)"
PLEX_LOGO = "https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons@master/svg/plex.svg"
DISPATCHARR_LOGO = "https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons@master/svg/dispatcharr.svg"
fragments = root / "src" / "fragments"
plex_card = (fragments / "plex-card.jsx").read_text().strip()
live_card = (fragments / "live-card.jsx").read_text().strip()
for placeholder, value in (
    ("__PLEX_CARD_PANEL__", plex_card.replace("__CARD_FRAME__", PANEL_FRAME)),
    ("__LIVE_CARD_PANEL__", live_card.replace("__CARD_FRAME__", PANEL_FRAME)),
    ("__PLEX_CARD__", plex_card.replace("__CARD_FRAME__", FULL_FRAME)),
    ("__LIVE_CARD__", live_card.replace("__CARD_FRAME__", FULL_FRAME)),
    ("__COMPACT__", COMPACT),
    ("__PLEX_LIST__", PLEX_LIST),
    ("__LIVE_LIST__", LIVE_LIST),
    ("__PLEX_LOGO__", PLEX_LOGO),
    ("__DISPATCHARR_LOGO__", DISPATCHARR_LOGO),
):
    assert placeholder in template, placeholder
    template = template.replace(placeholder, value)
assert "__" not in template.replace("__proto__", ""), "unexpanded placeholder"
# Drop line indentation. JSX ignores whitespace that contains a line break, so the
# rendered output is unchanged, and it keeps the template under Homarr's 50,000-character limit.
template = re.sub(r"\n[ \t]+", "\n", template)
assert len(template) <= 50_000, f"template is {len(template)} characters (limit 50,000)"


def tautulli_image_hash(width, height, extra):
    # pms_image_proxy with return_hash=true caches the image in Tautulli and returns
    # {"response": {"data": {"img_hash": "..."}}}. The browser then loads the public
    # <tautulli>/image/<hash> route, so the API key never reaches the page.
    return {
        "source": "default",
        "kind": "query",
        "method": "GET",
        "path": "/api/v2",
        "trigger": "manual",
        "query": {
            "cmd": "pms_image_proxy",
            "img": {"$param": "img"},
            "width": width,
            "height": height,
            "return_hash": "true",
            **extra,
        },
        "permission": "view",
        "cacheSeconds": 3600,
    }


widget = {
    "$schema": "homarr-custom-widget-v2",
    "name": "All Active Streams",
    "description": "Plex sessions (via Tautulli) and Dispatcharr live TV channels in one widget, with posters, channel logos and stop controls.",
    "iconUrl": "https://cdn.jsdelivr.net/gh/selfhst/icons/svg/streamystats.svg",
    "sources": {
        "default": {
            "name": "Tautulli",
            "baseUrl": "http://tautulli.local:8181",
            "auth": {"type": "apiKeyQuery", "name": "apikey"},
        },
        "dispatcharr": {
            "name": "Dispatcharr",
            "baseUrl": "http://dispatcharr.local:9191",
            "auth": {"type": "apiKeyHeader", "name": "X-API-Key"},
        },
    },
    "requests": {
        "activity": {
            "source": "default",
            "path": "/api/v2",
            "trigger": "load",
            "query": {"cmd": "get_activity"},
            "permission": "view",
            "cacheSeconds": 10,
        },
        # Plex server machine identifier, used to build Plex Web deep links.
        "serverIdentity": {
            "source": "default",
            "path": "/api/v2",
            "trigger": "load",
            "query": {"cmd": "get_server_identity"},
            "permission": "view",
            "cacheSeconds": 3600,
        },
        "posterHash": tautulli_image_hash(300, 450, {"fallback": "poster"}),
        # City, region and country for a remote stream's IP (Tautulli asks plex.tv).
        "geoip": {
            "source": "default",
            "kind": "query",
            "method": "GET",
            "path": "/api/v2",
            "trigger": "manual",
            "query": {"cmd": "get_geoip_lookup", "ip_address": {"$param": "ip"}},
            "permission": "view",
            "cacheSeconds": 3600,
        },
        "stop_session": {
            "source": "default",
            "kind": "action",
            "method": "POST",
            "path": "/api/v2",
            "trigger": "manual",
            "query": {
                "cmd": "terminate_session",
                "session_key": {"$param": "session_key"},
                "message": {"$param": "reason"},
            },
            "permission": "modify",
            "confirmation": "Stop this stream?",
            "invalidates": ["activity"],
        },
        "live": {
            "source": "dispatcharr",
            "path": "/proxy/ts/status",
            "trigger": "load",
            "permission": "view",
            "cacheSeconds": 5,
        },
        # Live channel status has no logo_id; look each playing channel up by UUID
        # (the same call Dispatcharr's Stats page makes). Read-only despite POST.
        "channelInfo": {
            "source": "dispatcharr",
            "kind": "query",
            "method": "POST",
            "path": "/api/channels/channels/by-uuids/",
            "trigger": "manual",
            "body": {"uuids": [{"$param": "uuid"}]},
            "permission": "view",
            "cacheSeconds": 300,
        },
        # Current EPG programme for one channel (same call Dispatcharr's Stats page makes).
        # Read-only despite POST; the template re-polls it every 60 seconds.
        "currentProgram": {
            "source": "dispatcharr",
            "kind": "query",
            "method": "POST",
            "path": "/api/epg/current-programs/",
            "trigger": "manual",
            "body": {"channel_uuids": [{"$param": "uuid"}]},
            "permission": "view",
            "cacheSeconds": 60,
        },
        "stopChannel": {
            "source": "dispatcharr",
            "kind": "action",
            "method": "POST",
            "path": "/proxy/ts/stop/{param:channel_id}",
            "trigger": "manual",
            "permission": "modify",
            "confirmation": {
                "title": "Stop channel?",
                "message": "This disconnects every viewer currently watching this channel.",
                "confirmLabel": "Stop channel",
                "destructive": True,
            },
            "invalidates": ["live"],
        },
    },
    "options": {
        "title": {"label": "Header label", "control": "text", "default": "All Active Streams"},
        "tautulliPublicUrl": {
            "label": "Tautulli URL for artwork",
            "description": "Browser-reachable Tautulli address, including any base path (e.g. https://tautulli.example.com or https://example.com/tautulli). Posters load from its public /image/<hash> route, so no API key is exposed. Leave empty for icon placeholders.",
            "control": "url",
            "default": "",
        },
        "plexWebUrl": {
            "label": "Plex Web URL for links",
            "description": "Clicking a Plex title opens the item here in a new tab. Use https://app.plex.tv/desktop, or your server's own Plex Web (e.g. http://plex.example.com:32400/web/index.html). Leave empty to turn links off.",
            "control": "url",
            "default": "https://app.plex.tv/desktop",
        },
        "dispatcharrUrl": {
            "label": "Dispatcharr URL for logos",
            "description": "Browser-reachable Dispatcharr address (e.g. https://dispatcharr.example.com). Channel logos load from its public logo cache. Leave empty for a TV icon.",
            "control": "url",
            "default": "",
        },
        "compactThreshold": {
            "label": "Compact view above",
            "description": "When more than this many streams are showing (Plex and Live TV combined), each stream collapses to one line. Click a line to expand its full card. 0 never collapses.",
            "control": "number",
            "default": 3,
            "min": 0,
            "max": 50,
            "step": 1,
        },
        "showPlex": {"label": "Show Plex sessions", "control": "switch", "default": True},
        "showDispatcharr": {"label": "Show Dispatcharr live TV", "control": "switch", "default": True},
        "showProgram": {
            "label": "Show current EPG program",
            "description": "Program title, episode, progress and time left from Dispatcharr's guide data. Adds one lookup per channel per minute.",
            "control": "switch",
            "default": True,
        },
        "showClients": {
            "label": "Show Dispatcharr clients",
            "description": "List each viewer's IP address and user agent under the channel.",
            "control": "switch",
            "default": True,
        },
        "showPlexIp": {
            "label": "Show Plex IP address and location",
            "description": "Each Plex player's IP address, plus city, region and country for remote streams (looked up through Tautulli and cached for an hour).",
            "control": "switch",
            "default": True,
        },
        "showPlexStop": {
            "label": "Show Plex stop button",
            "control": "switch",
            "default": True,
            "advanced": True,
        },
        "showDispatcharrStop": {
            "label": "Show Dispatcharr stop button",
            "description": "Stopping a channel disconnects every viewer on it.",
            "control": "switch",
            "default": False,
            "advanced": True,
        },
    },
    "template": template,
}

out = root / "active-streams-unified.json"
out.write_text(json.dumps(widget, indent=2, ensure_ascii=False) + "\n")
print(f"wrote {out} ({len(template)} template chars)")
