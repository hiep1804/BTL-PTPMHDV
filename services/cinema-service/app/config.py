import os

HTTP_PORT = int(os.getenv("HTTP_PORT", "5000"))
GRPC_PORT = int(os.getenv("GRPC_PORT", "50051"))
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://admin:changeme@localhost:5432/cinema_db",
)
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")
CACHE_TTL_SECONDS = int(os.getenv("CACHE_TTL_SECONDS", "120"))
