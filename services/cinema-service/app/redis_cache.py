import json

import redis

from app.config import CACHE_TTL_SECONDS, REDIS_URL

_client: redis.Redis | None = None


def get_redis() -> redis.Redis:
    global _client
    if _client is None:
        _client = redis.from_url(REDIS_URL, decode_responses=True)
    return _client


def cache_key_cinemas() -> str:
    return "cinema:list:all"


def cache_key_showtimes(movie_id: int | None, cinema_id: int | None) -> str:
    mid = "any" if movie_id is None else str(movie_id)
    cid = "any" if cinema_id is None else str(cinema_id)
    return f"showtime:list:m:{mid}:c:{cid}"


def cache_key_seatmap(showtime_id: int) -> str:
    return f"showtime:seats:{showtime_id}"


def get_json(key: str):
    raw = get_redis().get(key)
    if raw is None:
        return None
    return json.loads(raw)


def set_json(key: str, value, ttl: int = CACHE_TTL_SECONDS) -> None:
    get_redis().setex(key, ttl, json.dumps(value, default=str))
