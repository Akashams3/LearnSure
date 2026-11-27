"""Reusable thread-safe sliding-window rate limiter dependency for FastAPI routes."""

import threading
import time
from collections import defaultdict, deque
from typing import Deque, Dict
from fastapi import HTTPException, Request, status
from app.core.config import settings


class RateLimiter:
    """Per-IP sliding window rate limiter usable via FastAPI Depends(...)."""

    def __init__(self, max_requests: int, window_seconds: int = 60, scope: str = "default"):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.scope = scope
        self._lock = threading.Lock()
        self._buckets: Dict[str, Deque[float]] = defaultdict(deque)

    def _client_key(self, request: Request) -> str:
        forwarded = request.headers.get("X-Forwarded-For", "").split(",")[0].strip()
        ip = forwarded or (request.client.host if request.client else "unknown")
        return f"{self.scope}:{ip}"

    def __call__(self, request: Request) -> None:
        if not settings.RATE_LIMIT_ENABLED:
            return

        now = time.monotonic()
        cutoff = now - self.window_seconds
        key = self._client_key(request)

        with self._lock:
            bucket = self._buckets[key]
            while bucket and bucket[0] < cutoff:
                bucket.popleft()

            if len(bucket) >= self.max_requests:
                retry_after = max(1, int(self.window_seconds - (now - bucket[0])))
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Rate limit exceeded for {self.scope}. Please retry in {retry_after}s.",
                    headers={"Retry-After": str(retry_after)},
                )
            bucket.append(now)


auth_rate_limiter = RateLimiter(
    max_requests=settings.AUTH_RATE_LIMIT_PER_MIN,
    window_seconds=60,
    scope="auth",
)

submit_rate_limiter = RateLimiter(
    max_requests=settings.SUBMIT_RATE_LIMIT_PER_MIN,
    window_seconds=60,
    scope="project_submit",
)
