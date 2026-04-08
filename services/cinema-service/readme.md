# Cinema Service

Python (FastAPI) microservice: **cinemas**, **showtimes**, and **seat maps** (per screen). Includes **gRPC** for `booking-service` to resolve showtimes and seating layout quickly, with **Redis** caching for hot reads.

## Data model (service-owned)

- `cinemas` → `screens` → `seats` (row/number/type)
- `showtimes` link a `movie_id` (logical reference to **movie-service**, no cross-DB FK) to a `screen` with `starts_at` and `base_price`.

## Features

- `GET /health` → `{"status":"ok"}`
- `GET /api/v1/cinemas`
- `GET /api/v1/showtimes` — optional `movie_id`, `cinema_id`
- `GET /api/v1/showtimes/{id}`
- `GET /api/v1/showtimes/{id}/seats` — seat map for that showtime’s screen
- gRPC `CinemaBooking` on `50051`: `GetShowtime`, `ListShowtimes`, `GetSeatMap`

## Configuration

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL (cinema DB) |
| `REDIS_URL` | Redis cache |
| `CACHE_TTL_SECONDS` | TTL (default `120`) |
| `HTTP_PORT` | REST (default `5000`) |
| `GRPC_PORT` | gRPC (default `50051`) |

## Docker Compose

- REST: `http://cinema-service:5000`
- gRPC: `cinema-service:50051`

## Proto

`proto/cinema_booking.proto` — stubs are generated in the Docker image build.
