# Movie Service

Python (FastAPI) microservice: **movie catalog** with Redis-backed caching and **gRPC** for high-throughput reads from `booking-service`.

## Features

- `GET /health` → `{"status":"ok"}`
- `GET /api/v1/movies` — list movies (optional `q` title filter)
- `GET /api/v1/movies/{id}` — movie detail
- gRPC `MovieCatalog` on port `50051`: `GetMovie`, `ListMovies`

## Configuration (environment)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL URL (service-owned DB) |
| `REDIS_URL` | Redis for list/detail cache |
| `CACHE_TTL_SECONDS` | Cache TTL (default `120`) |
| `HTTP_PORT` | REST (default `5000`) |
| `GRPC_PORT` | gRPC (default `50051`) |

## Docker Compose

Service name: **`movie-service`**. Inter-service calls use this hostname.

- REST: `http://movie-service:5000`
- gRPC: `movie-service:50051`

## Proto

`proto/movie_catalog.proto` — generate stubs with:

```bash
python -m grpc_tools.protoc -I proto --python_out=. --grpc_python_out=. proto/movie_catalog.proto
```

(Run from a directory where generated modules match `PYTHONPATH`; the Docker build does this automatically.)
