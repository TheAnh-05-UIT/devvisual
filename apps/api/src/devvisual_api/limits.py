"""Request limits: body size and requests per client."""

import hashlib
import hmac
import ipaddress
from datetime import datetime

from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from devvisual_api.store import ScenarioStore


class BodyLimitMiddleware:
    """Refuse large bodies while they arrive, before anything parses them."""

    def __init__(self, app: ASGIApp, max_bytes: int) -> None:
        self.app = app
        self.max_bytes = max_bytes

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or scope["method"] in ("GET", "HEAD", "OPTIONS"):
            await self.app(scope, receive, send)
            return
        body = b""
        more = True
        while more:
            message = await receive()
            if message["type"] != "http.request":
                return
            body += message.get("body", b"")
            more = message.get("more_body", False)
            if len(body) > self.max_bytes:
                response = JSONResponse(
                    {"code": "too_large", "message": "The request body is too large."},
                    status_code=413,
                    headers={"Connection": "close"},
                )
                await response(scope, receive, send)
                return
        sent = False

        async def replay() -> Message:
            nonlocal sent
            if sent:
                return await receive()
            sent = True
            return {"type": "http.request", "body": body, "more_body": False}

        await self.app(scope, replay, send)


def client_identity(host: str | None, key: bytes, window_start: datetime) -> str:
    """Return a value that cannot be linked to an address or to another window."""
    network = host or "unknown"
    try:
        address = ipaddress.ip_address(network)
        if address.version == 6:
            # One subscriber usually controls a whole /64.
            network = str(ipaddress.ip_network((address, 64), strict=False))
    except ValueError:
        pass
    message = f"{network}|{window_start.isoformat()}".encode()
    return hmac.new(key, message, hashlib.sha256).hexdigest()[:40]


def allow(store: ScenarioStore, key: str, window_start: datetime, limit: int) -> bool:
    return store.count_hit(key, window_start) <= limit
