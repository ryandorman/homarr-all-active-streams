"""Assemble dispatcharr-now-playing.json from src/template.jsx."""
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
template = (root / "src" / "template.jsx").read_text().rstrip("\n")

widget = {
    "$schema": "homarr-custom-widget-v2",
    "name": "Dispatcharr Now Playing",
    "description": "Channels currently streaming through Dispatcharr: logo, stream, state, viewers, uptime, codecs and bitrate, with optional client list and stop button.",
    "iconUrl": "https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons@master/png/dispatcharr.png",
    "sources": {
        "default": {
            "name": "Dispatcharr",
            "baseUrl": "http://dispatcharr.local:9191",
            "auth": {"type": "apiKeyHeader", "name": "X-API-Key"},
        }
    },
    "requests": {
        "live": {"path": "/proxy/ts/status", "trigger": "load", "cacheSeconds": 5},
        # Live channel status has no logo_id, so look each playing channel up by UUID
        # (same endpoint Dispatcharr's Stats page uses). Read-only despite POST.
        "channelInfo": {
            "kind": "query",
            "trigger": "manual",
            "method": "POST",
            "path": "/api/channels/channels/by-uuids/",
            "body": {"uuids": [{"$param": "uuid"}]},
            "permission": "view",
            "cacheSeconds": 300,
        },
        # Current EPG programme for one channel (same call Dispatcharr's Stats page makes).
        # Read-only despite POST; the template re-polls it every 60 seconds.
        "currentProgram": {
            "kind": "query",
            "method": "POST",
            "path": "/api/epg/current-programs/",
            "trigger": "manual",
            "body": {"channel_uuids": [{"$param": "uuid"}]},
            "permission": "view",
            "cacheSeconds": 60,
        },
        "stopChannel": {
            "kind": "action",
            "trigger": "manual",
            "method": "POST",
            "path": "/proxy/ts/stop/{param:channel_id}",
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
        "title": {"label": "Header label", "control": "text", "default": "Dispatcharr"},
        "dispatcharrUrl": {
            "label": "Dispatcharr URL for logos",
            "description": "Browser-reachable Dispatcharr address (e.g. https://dispatcharr.example.com) used to load channel logos. Leave empty to show a TV icon instead.",
            "control": "url",
            "default": "",
        },
        "showProgram": {
            "label": "Show current EPG program",
            "description": "Program title, episode, progress and time left from Dispatcharr's guide data. Adds one lookup per channel per minute.",
            "control": "switch",
            "default": True,
        },
        "showClients": {
            "label": "Show connected clients",
            "description": "List each viewer's IP address and user agent under the channel.",
            "control": "switch",
            "default": True,
        },
        "showStopButton": {
            "label": "Show stop button",
            "description": "Lets board users with modify permission stop a channel (asks for confirmation).",
            "control": "switch",
            "default": False,
            "advanced": True,
        },
    },
    "template": template,
}

out = root / "dispatcharr-now-playing.json"
out.write_text(json.dumps(widget, indent=2, ensure_ascii=False) + "\n")
print(f"wrote {out} ({len(template)} template chars)")
