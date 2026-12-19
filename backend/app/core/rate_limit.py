from collections import defaultdict, deque
import threading
import time

from fastapi import Request, status

from app.core.exceptions import AppException


class InMemoryRateLimiter:
    """Thread-safe sliding-window rate limiter keyed by client IP and route."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str, max_requests: int, window_seconds: int) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] < cutoff:
                bucket.popleft()
            if len(bucket) >= max_requests:
                raise AppException(
                    "Too many requests. Please try again shortly.",
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    code="RATE_LIMIT_EXCEEDED",
                )
            bucket.append(now)


rate_limiter = InMemoryRateLimiter()


def enforce_rate_limit(scope: str, max_requests: int = 30, window_seconds: int = 60):
    """Return a FastAPI dependency enforcing rate limits per client IP."""

    def dependency(request: Request) -> None:
        client_ip = request.client.host if request.client else "unknown"
        rate_limiter.check(f"{scope}:{client_ip}", max_requests, window_seconds)

    return dependency
